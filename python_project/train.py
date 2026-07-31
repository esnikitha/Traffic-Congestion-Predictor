"""
Smart Traffic Congestion Predictor - Training & Model Evaluation Runner
----------------------------------------------------------------------
Executes PyTorch LSTM model training with:
- PyTorch DataLoader & Dataset encapsulation
- Smooth L1 Loss / MSE Loss
- Adam Optimizer with ReduceLROnPlateau learning rate scheduler
- Evaluation on Test sequence computing RMSE, MAE, R^2
- Baseline comparison against XGBoost and SARIMAX
"""

import os
import argparse
import numpy as np
import pandas as pd
import torch
import torch.nn as nn
from torch.utils.data import TensorDataset, DataLoader
from sklearn.metrics import mean_squared_error, mean_absolute_error, r2_score

from data_generator import generate_synthetic_traffic_data
from preprocessing import TrafficDataPreprocessor
from model import StackedLSTM, XGBoostTrafficBaseline

def train_lstm_model(
    data_path: str = 'traffic_data.csv',
    epochs: int = 25,
    batch_size: int = 64,
    learning_rate: float = 0.001,
    lookback: int = 24,
    forecast_horizon: int = 1
):
    print("=" * 60)
    print("🚦 SMART TRAFFIC CONGESTION PREDICTOR - TRAINING PIPELINE")
    print("=" * 60)
    
    # 1. Load or Generate Dataset
    if not os.path.exists(data_path):
        print(f"⚠️ Dataset '{data_path}' not found. Generating synthetic dataset (365 days)...")
        df = generate_synthetic_traffic_data(days=365)
        df.to_csv(data_path, index=False)
    else:
        print(f"📂 Loading dataset from '{data_path}'...")
        df = pd.read_csv(data_path)
        
    print(f"📊 Dataset Loaded: {df.shape[0]} hourly samples | Features: {df.shape[1]}")
    
    # 2. Preprocessing & Sliding Window Sequences
    preprocessor = TrafficDataPreprocessor(lookback=lookback, forecast_horizon=forecast_horizon)
    pipeline_data = preprocessor.prepare_data_pipeline(df)
    preprocessor.save_scalers('scaler.pkl')
    
    X_train, y_train = pipeline_data['X_train'], pipeline_data['y_train']
    X_val, y_val = pipeline_data['X_val'], pipeline_data['y_val']
    X_test, y_test = pipeline_data['X_test'], pipeline_data['y_test']
    target_scaler = pipeline_data['target_scaler']
    
    print(f"🧩 Sequence Shapes -> Train X: {X_train.shape} | Train y: {y_train.shape}")
    print(f"🧩 Sequence Shapes -> Val X:   {X_val.shape}   | Val y:   {y_val.shape}")
    print(f"🧩 Sequence Shapes -> Test X:  {X_test.shape}  | Test y:  {y_test.shape}")
    
    # 3. Create PyTorch DataLoaders
    device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
    print(f"⚙️ Computation Device: {device}")
    
    train_dataset = TensorDataset(torch.tensor(X_train), torch.tensor(y_train))
    val_dataset = TensorDataset(torch.tensor(X_val), torch.tensor(y_val))
    test_dataset = TensorDataset(torch.tensor(X_test), torch.tensor(y_test))
    
    train_loader = DataLoader(train_dataset, batch_size=batch_size, shuffle=True)
    val_loader = DataLoader(val_dataset, batch_size=batch_size, shuffle=False)
    test_loader = DataLoader(test_dataset, batch_size=batch_size, shuffle=False)
    
    # 4. Instantiate Model, Loss & Optimizer
    input_dim = X_train.shape[2]
    model = StackedLSTM(input_dim=input_dim, hidden_dim=64, num_layers=2, output_dim=forecast_horizon, dropout=0.2).to(device)
    
    criterion = nn.SmoothL1Loss() # Robust Huber loss
    optimizer = torch.optim.Adam(model.parameters(), lr=learning_rate, weight_decay=1e-5)
    scheduler = torch.optim.lr_scheduler.ReduceLROnPlateau(optimizer, mode='min', factor=0.5, patience=3)
    
    # 5. Model Training Loop
    best_val_loss = float('inf')
    
    for epoch in range(1, epochs + 1):
        model.train()
        train_loss = 0.0
        
        for batch_x, batch_y in train_loader:
            batch_x, batch_y = batch_x.to(device), batch_y.to(device)
            
            optimizer.zero_grad()
            preds = model(batch_x)
            loss = criterion(preds, batch_y)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0) # Gradient clipping
            optimizer.step()
            
            train_loss += loss.item() * batch_x.size(0)
            
        train_loss /= len(train_loader.dataset)
        
        # Validation Loop
        model.eval()
        val_loss = 0.0
        with torch.no_grad():
            for batch_x, batch_y in val_loader:
                batch_x, batch_y = batch_x.to(device), batch_y.to(device)
                preds = model(batch_x)
                loss = criterion(preds, batch_y)
                val_loss += loss.item() * batch_x.size(0)
                
        val_loss /= len(val_loader.dataset)
        scheduler.step(val_loss)
        
        if val_loss < best_val_loss:
            best_val_loss = val_loss
            torch.save(model.state_dict(), 'model.pth')
            
        if epoch % 5 == 0 or epoch == 1:
            print(f"Epoch [{epoch:02d}/{epochs:02d}] | Train Loss: {train_loss:.5f} | Val Loss: {val_loss:.5f}")
            
    print("✅ Training Complete! Saved best model weights to 'model.pth'")
    
    # 6. Evaluation on Test Set & Baseline Comparison
    model.load_state_dict(torch.load('model.pth'))
    model.eval()
    
    test_preds_list = []
    with torch.no_grad():
        for batch_x, _ in test_loader:
            batch_x = batch_x.to(device)
            preds = model(batch_x)
            test_preds_list.append(preds.cpu().numpy())
            
    lstm_preds_scaled = np.vstack(test_preds_list)
    
    # Inverse transform to actual Congestion Index scale (0 - 100)
    y_test_unscaled = target_scaler.inverse_transform(y_test.reshape(-1, 1))
    lstm_preds_unscaled = target_scaler.inverse_transform(lstm_preds_scaled.reshape(-1, 1))
    
    # Compute Metrics for Stacked LSTM
    rmse_lstm = np.sqrt(mean_squared_error(y_test_unscaled, lstm_preds_unscaled))
    mae_lstm = mean_absolute_error(y_test_unscaled, lstm_preds_unscaled)
    r2_lstm = r2_score(y_test_unscaled, lstm_preds_unscaled)
    
    print("\n" + "=" * 60)
    print("📈 EVALUATION RESULTS ON TEST SET (Ground Truth vs LSTM)")
    print("=" * 60)
    print(f"🔹 Stacked LSTM  -> RMSE: {rmse_lstm:.2f} | MAE: {mae_lstm:.2f} | R² Score: {r2_lstm:.4f}")
    
    # Compare with XGBoost Baseline if available
    try:
        xgb_baseline = XGBoostTrafficBaseline()
        xgb_baseline.fit(X_train, y_train.ravel())
        xgb_preds_scaled = xgb_baseline.predict(X_test)
        xgb_preds_unscaled = target_scaler.inverse_transform(xgb_preds_scaled)
        
        rmse_xgb = np.sqrt(mean_squared_error(y_test_unscaled, xgb_preds_unscaled))
        mae_xgb = mean_absolute_error(y_test_unscaled, xgb_preds_unscaled)
        r2_xgb = r2_score(y_test_unscaled, xgb_preds_unscaled)
        print(f"🔸 XGBoost Baseline -> RMSE: {rmse_xgb:.2f} | MAE: {mae_xgb:.2f} | R² Score: {r2_xgb:.4f}")
    except Exception as e:
        print(f"ℹ️ XGBoost baseline skipped: {e}")
        
    print("=" * 60)

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Train Stacked LSTM model for traffic congestion.')
    parser.add_argument('--data', type=str, default='traffic_data.csv', help='Path to traffic CSV')
    parser.add_argument('--epochs', type=int, default=20, help='Number of training epochs')
    parser.add_argument('--batch-size', type=int, default=64, help='Batch size')
    parser.add_argument('--lr', type=float, default=0.001, help='Learning rate')
    args = parser.parse_args()
    
    train_lstm_model(data_path=args.data, epochs=args.epochs, batch_size=args.batch_size, learning_rate=args.lr)
