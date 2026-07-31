"""
Smart Traffic Congestion Predictor - Neural Network Architecture & Baselines
----------------------------------------------------------------------------
Contains:
1. PyTorch Stacked LSTM Neural Network (StackedLSTM) with Dropout regularization.
2. XGBoost Gradient Boosting Baseline (XGBoostTrafficBaseline).
3. SARIMAX Seasonal AutoRegressive Integrated Moving Average Baseline.

Tensor Shape Notation:
- Input X:  (batch_size, sequence_length, feature_dim) -> e.g., (32, 24, 15)
- LSTM Out: (batch_size, sequence_length, hidden_dim)    -> e.g., (32, 24, 64)
- Last State: (batch_size, hidden_dim)                   -> e.g., (32, 64)
- Output y: (batch_size, forecast_horizon)             -> e.g., (32, 1) or (32, 6)
"""

import torch
import torch.nn as nn
import numpy as np
from typing import Tuple, Optional

class StackedLSTM(nn.Module):
    def __init__(
        self,
        input_dim: int,
        hidden_dim: int = 64,
        num_layers: int = 2,
        output_dim: int = 1,
        dropout: float = 0.2
    ):
        """
        Stacked LSTM architecture for multi-step time-series forecasting.
        
        Args:
            input_dim (int): Number of input features (e.g. 15 features).
            hidden_dim (int): Number of hidden units per LSTM layer (e.g. 64 units).
            num_layers (int): Number of stacked LSTM layers (e.g. 2 layers).
            output_dim (int): Forecast horizon output size (e.g. 1 hour or 6 hours).
            dropout (float): Dropout probability between LSTM layers.
        """
        super(StackedLSTM, self).__init__()
        
        self.input_dim = input_dim
        self.hidden_dim = hidden_dim
        self.num_layers = num_layers
        self.output_dim = output_dim
        
        # 1. Stacked LSTM Layers
        # Input shape:  (batch_size, seq_len, input_dim)
        # Output shape: (batch_size, seq_len, hidden_dim)
        self.lstm = nn.LSTM(
            input_size=input_dim,
            hidden_size=hidden_dim,
            num_layers=num_layers,
            batch_first=True,
            dropout=dropout if num_layers > 1 else 0.0
        )
        
        # 2. Fully Connected Dense Projection Stack
        self.fc_layers = nn.Sequential(
            nn.Linear(hidden_dim, 32),
            nn.ReLU(),
            nn.Dropout(p=dropout),
            nn.Linear(32, output_dim)
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        """
        Forward pass through Stacked LSTM.
        
        Args:
            x (torch.Tensor): Shape (batch_size, sequence_length, input_dim)
            
        Returns:
            torch.Tensor: Shape (batch_size, output_dim)
        """
        # Initialize hidden state h0 and cell state c0 with zeros
        # Shapes: (num_layers, batch_size, hidden_dim)
        h0 = torch.zeros(self.num_layers, x.size(0), self.hidden_dim).to(x.device)
        c0 = torch.zeros(self.num_layers, x.size(0), self.hidden_dim).to(x.device)
        
        # Out shape: (batch_size, seq_len, hidden_dim)
        lstm_out, (hn, cn) = self.lstm(x, (h0, c0))
        
        # Extract last time step output from sequence
        # Shape: (batch_size, hidden_dim)
        last_timestep_out = lstm_out[:, -1, :]
        
        # Dense layers projection
        # Shape: (batch_size, output_dim)
        out = self.fc_layers(last_timestep_out)
        
        return out


class XGBoostTrafficBaseline:
    """XGBoost Regressor Baseline for tabular time-series comparison."""
    def __init__(self, n_estimators: int = 100, max_depth: int = 6):
        try:
            from xgboost import XGBRegressor
            self.model = XGBRegressor(n_estimators=n_estimators, max_depth=max_depth, learning_rate=0.05, random_state=42)
        except ImportError:
            self.model = None

    def fit(self, X_2d: np.ndarray, y: np.ndarray):
        """Fits XGBoost model on flattened sequence windows."""
        if self.model is None:
            raise ImportError("XGBoost package is not installed.")
        # Flatten X from (batch_size, seq_len, feat_dim) to (batch_size, seq_len * feat_dim)
        N, S, F = X_2d.shape
        X_flat = X_2d.reshape(N, S * F)
        self.model.fit(X_flat, y)

    def predict(self, X_2d: np.ndarray) -> np.ndarray:
        N, S, F = X_2d.shape
        X_flat = X_2d.reshape(N, S * F)
        return self.model.predict(X_flat).reshape(-1, 1)


class SARIMAXTrafficBaseline:
    """SARIMAX Baseline model wrapper for seasonal time-series analysis."""
    def __init__(self, order: Tuple[int, int, int] = (1, 1, 1), seasonal_order: Tuple[int, int, int, int] = (1, 0, 1, 24)):
        self.order = order
        self.seasonal_order = seasonal_order
        self.fitted_model = None

    def fit(self, endog: np.ndarray, exog: Optional[np.ndarray] = None):
        try:
            from statsmodels.tsa.statespace.sarimax import SARIMAX
            model = SARIMAX(endog, exog=exog, order=self.order, seasonal_order=self.seasonal_order)
            self.fitted_model = model.fit(disp=False)
        except Exception as e:
            print(f"⚠️ SARIMAX fitting warning: {e}")

    def predict(self, steps: int, exog: Optional[np.ndarray] = None) -> np.ndarray:
        if self.fitted_model is not None:
            return self.fitted_model.forecast(steps=steps, exog=exog)
        # Fallback naive seasonal persistence
        return np.repeat(np.mean(steps), steps)
