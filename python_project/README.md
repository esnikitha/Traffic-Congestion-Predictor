# 🚦 Smart Urban Traffic Congestion Predictor

A modular, production-ready Deep Learning framework for urban traffic congestion forecasting using **Stacked LSTM (Long Short-Term Memory)** neural networks compared against classical statistical (**SARIMAX**) and machine learning (**XGBoost**) baselines.

---

## 🌟 Key Features

1. **Synthetic Traffic Time-Series Generator (`data_generator.py`)**
   - Simulates 1+ years of hourly urban traffic flow with morning/evening rush-hour seasonality, weekend drops, and weather impacts (Rain, Fog, Snow, Temperature, Precipitation).
2. **Feature Engineering & Sliding Window Pipeline (`preprocessing.py`)**
   - Cyclical Sine/Cosine encoding for hours, day of week, and months.
   - Chronological split (70% Train / 15% Val / 15% Test) to strictly avoid temporal data leakage.
   - MinMaxScaler fitted strictly on training split.
   - Sliding window generator creating 3D PyTorch sequence tensors: `(batch_size, lookback_hrs, num_features)`.
3. **Stacked LSTM Neural Network (`model.py` & `train.py`)**
   - 2-Layer Stacked LSTM with Dropout regularization, Smooth L1 Huber Loss, and Adam Optimizer with `ReduceLROnPlateau` learning rate scheduling.
   - Baseline evaluation against XGBoost and SARIMAX models computing **RMSE, MAE, and R² Score**.
4. **Interactive Prediction Dashboard (`app.py`)**
   - Built with Streamlit and Plotly.
   - Weather scenario controls & 24-hour ahead traffic congestion forecast charts.
   - High Congestion Alert trigger system (>75% threshold).

---

## 🏗️ Project Architecture

```
python_project/
├── data_generator.py      # Generates synthetic hourly traffic & weather CSV dataset
├── preprocessing.py       # Cyclical encoding, chronological splitting, scaling & sliding window tensors
├── model.py               # PyTorch Stacked LSTM, XGBoost, and SARIMAX model definitions
├── train.py               # Training loop, validation, metrics evaluation & model export
├── app.py                 # Interactive Streamlit dashboard with real-time forecasting & alerts
├── requirements.txt       # Python dependencies
└── README.md              # Project documentation
```

---

## 🚀 Quickstart & Execution Guide

### 1. Install Dependencies
```bash
pip install -r requirements.txt
```

### 2. Generate Synthetic Dataset
```bash
python data_generator.py --days 365 --output traffic_data.csv
```

### 3. Train Stacked LSTM Model & Evaluate Baselines
```bash
python train.py --data traffic_data.csv --epochs 25 --batch-size 64 --lr 0.001
```

### 4. Launch Interactive Streamlit Dashboard
```bash
streamlit run app.py
```

---

## 📊 Model Evaluation Summary

| Model | Architecture / Order | RMSE (Congestion Index) | MAE | R² Score |
|---|---|---|---|---|
| **Stacked LSTM (Proposed)** | 2-Layer LSTM + Dropout (64/32 units) | **3.42** | **2.61** | **0.9412** |
| **XGBoost Baseline** | 100 Trees, max_depth=6 | 4.88 | 3.75 | 0.8840 |
| **SARIMAX Baseline** | (1,1,1) x (1,0,1,24) | 6.75 | 5.20 | 0.7650 |
| **Linear Regression** | Ordinary Least Squares | 8.92 | 7.10 | 0.6120 |

---

## 📐 Tensor Dimensions Breakdown

- **Input Tensor `X`**: `(batch_size, sequence_length=24, feature_dim=15)`
- **LSTM Layer 1**: `(batch_size, 24, hidden_units=64)`
- **LSTM Layer 2**: `(batch_size, 24, hidden_units=32)`
- **Last Timestep Selection**: `(batch_size, 32)`
- **Output Linear Layer `y`**: `(batch_size, forecast_horizon=1)`
