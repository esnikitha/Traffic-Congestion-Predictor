"""
Smart Traffic Congestion Predictor - Synthetic Data Generator
--------------------------------------------------------------
Generates a realistic urban traffic time-series dataset featuring:
- Hourly timestamps over a configurable timeframe (default: 365 days)
- Traffic volume (vehicles/hour) with daily rush-hour & weekly seasonality
- Weather features (temperature, precipitation, condition, wind, visibility)
- Average speed (km/h) inversely correlated with volume & weather severity
- Congestion Index (0-100 target variable derived non-linearly)

Usage:
    python data_generator.py --days 365 --output traffic_data.csv
"""

import argparse
import numpy as np
import pandas as pd
from datetime import datetime, timedelta

def generate_synthetic_traffic_data(days: int = 365, seed: int = 42) -> pd.DataFrame:
    """
    Generates a realistic hourly traffic dataset for time-series modeling.
    
    Args:
        days (int): Number of days to simulate (24 hours per day).
        seed (int): Random seed for reproducibility.
        
    Returns:
        pd.DataFrame: DataFrame containing timestamp, volume, weather, speed, congestion.
    """
    np.random.seed(seed)
    total_hours = days * 24
    
    # 1. Generate Timestamps
    start_date = datetime(2025, 1, 1, 0, 0, 0)
    timestamps = [start_date + timedelta(hours=i) for i in range(total_hours)]
    df = pd.DataFrame({'timestamp': timestamps})
    
    # Time Features
    df['hour'] = df['timestamp'].dt.hour
    df['day_of_week'] = df['timestamp'].dt.dayofweek  # 0=Monday, 6=Sunday
    df['month'] = df['timestamp'].dt.month
    df['is_weekend'] = df['day_of_week'].isin([5, 6]).astype(int)
    
    # 2. Simulate Weather Conditions
    # Weather transition probabilities: 0=Clear, 1=Rain, 2=Fog, 3=Snow
    conditions = ['Clear', 'Rain', 'Fog', 'Snow']
    weather_series = []
    current_weather = 'Clear'
    
    for month in df['month']:
        # Seasonality effect on weather
        if month in [12, 1, 2]: # Winter
            weights = [0.50, 0.20, 0.15, 0.15]
        elif month in [6, 7, 8]: # Summer
            weights = [0.80, 0.15, 0.05, 0.00]
        else: # Spring / Autumn
            weights = [0.65, 0.25, 0.10, 0.00]
            
        # Markov chain transition with persistence
        if np.random.rand() < 0.75:
            weather_series.append(current_weather)
        else:
            current_weather = np.random.choice(conditions, p=weights)
            weather_series.append(current_weather)
            
    df['weather_condition'] = weather_series
    
    # Temperature (°C) with seasonal & daily cycles + noise
    base_temp = 15 + 10 * np.sin(2 * np.pi * (df['month'] - 4) / 12)
    daily_temp_cycle = 5 * np.sin(2 * np.pi * (df['hour'] - 9) / 24)
    df['temperature_c'] = np.round(base_temp + daily_temp_cycle + np.random.normal(0, 2, total_hours), 1)
    
    # Precipitation (mm) based on weather condition
    precip_map = {'Clear': 0.0, 'Fog': 0.1, 'Rain': 2.5, 'Snow': 4.0}
    df['precipitation_mm'] = [
        np.round(np.random.exponential(precip_map[w] + 0.1), 1) if w != 'Clear' else 0.0
        for w in df['weather_condition']
    ]
    
    # Visibility (km) & Wind Speed (km/h)
    vis_map = {'Clear': 10.0, 'Rain': 6.0, 'Fog': 1.5, 'Snow': 3.0}
    df['visibility_km'] = [
        np.round(np.clip(np.random.normal(vis_map[w], 1.0), 0.5, 10.0), 1)
        for w in df['weather_condition']
    ]
    df['wind_speed_kmh'] = np.round(np.clip(np.random.normal(15, 8, total_hours), 0, 60), 1)
    
    # 3. Simulate Traffic Volume (vehicles / hour)
    # Daily seasonality: Peak at 08:00 AM and 06:00 PM (18:00)
    morning_peak = np.exp(-0.5 * ((df['hour'] - 8) / 1.5) ** 2)
    evening_peak = np.exp(-0.5 * ((df['hour'] - 17) / 2.0) ** 2)
    night_trough = 0.15 + 0.85 * (1 - np.exp(-0.5 * ((df['hour'] - 3) / 2.5) ** 2))
    
    daily_pattern = (0.35 + 0.65 * (morning_peak + evening_peak)) * night_trough
    
    # Weekend reduction factor (30% lower volume)
    weekend_factor = np.where(df['is_weekend'] == 1, 0.70, 1.0)
    
    # Weather impact on traffic volume (people drive less during heavy snow/rain)
    weather_vol_impact = df['weather_condition'].map({'Clear': 1.0, 'Fog': 0.95, 'Rain': 0.90, 'Snow': 0.75})
    
    # Base highway capacity = 2500 vehicles/hr per corridor
    base_volume = 2200 * daily_pattern * weekend_factor * weather_vol_impact
    volume_noise = np.random.normal(1.0, 0.08, total_hours)
    df['traffic_volume'] = np.clip(np.round(base_volume * volume_noise), 50, 3000).astype(int)
    
    # 4. Simulate Average Speed (km/h)
    # Free-flow speed = 80 km/h. Speed drops non-linearly as volume approaches capacity
    volume_ratio = df['traffic_volume'] / 2200.0
    speed_drop = 50 * (volume_ratio ** 2.2)
    
    # Weather penalty on speed
    weather_speed_penalty = df['weather_condition'].map({'Clear': 0, 'Rain': 12, 'Fog': 18, 'Snow': 28})
    precip_penalty = df['precipitation_mm'] * 1.5
    
    free_flow_speed = 85.0
    calculated_speed = free_flow_speed - speed_drop - weather_speed_penalty - precip_penalty + np.random.normal(0, 3, total_hours)
    df['average_speed'] = np.round(np.clip(calculated_speed, 10.0, 90.0), 1)
    
    # 5. Target Variable: Congestion Index (0 - 100)
    # Non-linear composite of speed deficit, volume capacity ratio, and weather stress
    speed_factor = (free_flow_speed - df['average_speed']) / free_flow_speed * 60.0
    volume_factor = (df['traffic_volume'] / 2500.0) * 35.0
    weather_stress = (df['precipitation_mm'] * 1.2) + (10 - df['visibility_km']) * 0.8
    
    raw_congestion = speed_factor + volume_factor + weather_stress + np.random.normal(0, 2, total_hours)
    df['congestion_index'] = np.round(np.clip(raw_congestion, 0.0, 100.0), 2)
    
    # Drop auxiliary helper columns for clean dataset
    df = df.drop(columns=['hour', 'day_of_week', 'month', 'is_weekend'])
    
    return df

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Generate synthetic traffic dataset for LSTM modeling.')
    parser.add_argument('--days', type=int, default=365, help='Number of simulation days (default: 365)')
    parser.add_argument('--output', type=str, default='traffic_data.csv', help='Output CSV file path')
    args = parser.parse_args()
    
    print(f"⚡ Generating synthetic traffic data for {args.days} days...")
    dataset = generate_synthetic_traffic_data(days=args.days)
    dataset.to_csv(args.output, index=False)
    print(f"✅ Dataset saved to '{args.output}' | Shape: {dataset.shape}")
    print(dataset.head())
