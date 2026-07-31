"""
Smart Traffic Congestion Predictor - Preprocessing & Pipeline Construction
-------------------------------------------------------------------------
Features:
- Cyclical sine/cosine transformations for hour, day of week, and month.
- One-hot encoding for categorical weather conditions.
- Strict chronological Train / Validation / Test splitting (70% / 15% / 15%) to prevent temporal data leakage.
- MinMaxScaler fit ONLY on training set and applied to validation/test sets.
- Sliding window generator producing PyTorch tensor shapes:
    X: (batch_size, lookback_window, feature_dim)
    y: (batch_size, forecast_horizon)
"""

import numpy as np
import pandas as pd
import joblib
from typing import Tuple, Dict, Any
from sklearn.preprocessing import MinMaxScaler

class TrafficDataPreprocessor:
    def __init__(self, lookback: int = 24, forecast_horizon: int = 1):
        """
        Args:
            lookback (int): Number of historical hourly timesteps (e.g. 24 hours).
            forecast_horizon (int): Number of future hours to predict (e.g. 1 to 6 hours).
        """
        self.lookback = lookback
        self.forecast_horizon = forecast_horizon
        self.feature_scaler = MinMaxScaler(feature_range=(0, 1))
        self.target_scaler = MinMaxScaler(feature_range=(0, 1))
        self.feature_columns = []
        self.weather_categories = ['Clear', 'Rain', 'Fog', 'Snow']

    def engineer_features(self, df: pd.DataFrame) -> pd.DataFrame:
        """Applies cyclical time encoding and one-hot encoding for weather."""
        data = df.copy()
        
        # Ensure timestamp is datetime
        if not pd.api.types.is_datetime64_any_dtype(data['timestamp']):
            data['timestamp'] = pd.to_datetime(data['timestamp'])
            
        # Extract calendar components
        hour = data['timestamp'].dt.hour
        day_of_week = data['timestamp'].dt.dayofweek
        month = data['timestamp'].dt.month
        
        # Cyclical Sine/Cosine transformations
        data['hour_sin'] = np.sin(2 * np.pi * hour / 24.0)
        data['hour_cos'] = np.cos(2 * np.pi * hour / 24.0)
        data['dow_sin'] = np.sin(2 * np.pi * day_of_week / 7.0)
        data['dow_cos'] = np.cos(2 * np.pi * day_of_week / 7.0)
        data['month_sin'] = np.sin(2 * np.pi * month / 12.0)
        data['month_cos'] = np.cos(2 * np.pi * month / 12.0)
        
        # One-Hot Encoding for Weather Conditions
        for cat in self.weather_categories:
            data[f'weather_{cat}'] = (data['weather_condition'] == cat).astype(float)
            
        # Define numerical features for scaling
        self.feature_columns = [
            'traffic_volume', 'average_speed', 'temperature_c',
            'precipitation_mm', 'visibility_km', 'wind_speed_kmh',
            'hour_sin', 'hour_cos', 'dow_sin', 'dow_cos', 'month_sin', 'month_cos',
            'weather_Clear', 'weather_Rain', 'weather_Fog', 'weather_Snow'
        ]
        
        return data

    def create_sliding_windows(
        self, features_arr: np.ndarray, target_arr: np.ndarray
    ) -> Tuple[np.ndarray, np.ndarray]:
        """
        Transforms 2D tabular features into 3D time-series sliding windows.
        
        Shape transition:
            features_arr: (N_samples, feature_dim)
            target_arr:   (N_samples,)
            -> Output X:  (N_windows, lookback, feature_dim)
            -> Output y:  (N_windows, forecast_horizon)
        """
        X, y = [], []
        total_len = len(features_arr)
        
        for i in range(total_len - self.lookback - self.forecast_horizon + 1):
            # Window of historical lookback features
            window_x = features_arr[i : i + self.lookback, :]
            # Target values over forecast horizon
            window_y = target_arr[i + self.lookback : i + self.lookback + self.forecast_horizon]
            
            X.append(window_x)
            y.append(window_y)
            
        return np.array(X, dtype=np.float32), np.array(y, dtype=np.float32)

    def prepare_data_pipeline(
        self, df: pd.DataFrame, train_ratio: float = 0.70, val_ratio: float = 0.15
    ) -> Dict[str, Any]:
        """
        Executes end-to-end preprocessing, chronological splitting, scaling, and windowing.
        """
        processed_df = self.engineer_features(df)
        
        # Extract raw arrays
        features_data = processed_df[self.feature_columns].values
        target_data = processed_df[['congestion_index']].values
        
        n_total = len(processed_df)
        n_train = int(n_total * train_ratio)
        n_val = int(n_total * val_ratio)
        
        # 1. Chronological Split (No random shuffling to preserve time sequence)
        train_feat = features_data[:n_train]
        train_target = target_data[:n_train]
        
        val_feat = features_data[n_train : n_train + n_val]
        val_target = target_data[n_train : n_train + n_val]
        
        test_feat = features_data[n_train + n_val :]
        test_target = target_data[n_train + n_val :]
        
        # 2. Fit Scalers ONLY on Training Set
        scaled_train_feat = self.feature_scaler.fit_transform(train_feat)
        scaled_train_target = self.target_scaler.fit_transform(train_target)
        
        # 3. Transform Validation and Test Sets
        scaled_val_feat = self.feature_scaler.transform(val_feat)
        scaled_val_target = self.target_scaler.transform(val_target)
        
        scaled_test_feat = self.feature_scaler.transform(test_feat)
        scaled_test_target = self.target_scaler.transform(test_target)
        
        # 4. Generate Sliding Window Sequences
        X_train, y_train = self.create_sliding_windows(scaled_train_feat, scaled_train_target)
        X_val, y_val = self.create_sliding_windows(scaled_val_feat, scaled_val_target)
        X_test, y_test = self.create_sliding_windows(scaled_test_feat, scaled_test_target)
        
        return {
            'X_train': X_train, 'y_train': y_train,
            'X_val': X_val, 'y_val': y_val,
            'X_test': X_test, 'y_test': y_test,
            'feature_scaler': self.feature_scaler,
            'target_scaler': self.target_scaler,
            'feature_columns': self.feature_columns,
            'processed_df': processed_df
        }

    def save_scalers(self, scaler_path: str = 'scaler.pkl'):
        """Saves fitted scalers for inference deployment."""
        joblib.dump({
            'feature_scaler': self.feature_scaler,
            'target_scaler': self.target_scaler,
            'feature_columns': self.feature_columns,
            'lookback': self.lookback,
            'forecast_horizon': self.forecast_horizon
        }, scaler_path)
        print(f"💾 Scalers saved successfully to '{scaler_path}'")
