export type WeatherCondition = 'Clear' | 'Rain' | 'Fog' | 'Heat Wave' | 'Thunderstorm' | 'Cyclone';

export interface WeatherScenario {
  condition: WeatherCondition;
  temperatureC: number;
  precipitationMm: number;
  visibilityKm: number;
  windSpeedKmh: number;
  rushHourSurge: boolean;
  vehicleDensity: number; // vehicles per hour (500 - 3000)
  lookbackHours: number;
  forecastHorizonHours: number;
}

export interface CityInfo {
  id: string;
  name: string;
  state: string;
  center: LatLng;
  zoom: number;
  majorCorridor: string;
}

export interface ForecastPoint {
  hour: string;
  hourNum: number;
  groundTruth: number;
  lstmForecast: number;
  xgboostForecast: number;
  sarimaxForecast: number;
  volume: number;
  speed: number;
}

export interface LatLng {
  lat: number;
  lng: number;
}

export interface RoadSegment {
  id: string;
  cityId: string;
  cityName: string;
  name: string;
  type: 'National Highway' | 'State Highway' | 'Expressway' | 'Arterial Road' | 'Flyover Transit';
  speedLimitKmh: number;
  currentSpeedKmh: number;
  currentVolumeVehHr: number;
  maxCapacityVehHr: number;
  congestionIndex: number; // 0 - 100
  status: 'clear' | 'moderate' | 'congested' | 'severe';
  coordinates: LatLng[];
  center: LatLng;
  lengthKm: number;
  incidentAlert?: string;
  hasCamera?: boolean;
  hasConstruction?: boolean;
  hasPoliceCheckpoint?: boolean;
  hasEVStation?: boolean;
}

export interface VehicleMarker {
  id: string;
  segmentId: string;
  type: 'car' | 'auto' | 'bus' | 'truck' | 'ambulance' | 'police';
  position: LatLng;
  progress: number; // 0 to 1 along polyline
  speedKmh: number;
}

export interface IncidentMarker {
  id: string;
  cityId?: string;
  type: 'accident' | 'construction' | 'camera' | 'event' | 'waterlogging' | 'police' | 'ev_charging' | 'landmark' | 'parking';
  title: string;
  description: string;
  position: LatLng;
  severity: 'low' | 'medium' | 'high';
  category?: 'Incident' | 'Smart Infrastructure' | 'Landmark';
}

export interface PredictionResult {
  id: string;
  timestamp: string;
  locationName: string;
  targetDate: string;
  targetTime: string;
  weatherCondition: WeatherCondition;
  vehicleDensity: number;
  congestionIndex: number;
  congestionLevel: 'Low' | 'Moderate' | 'High' | 'Severe';
  confidenceScore: number;
  expectedDelayMinutes: number;
  estimatedSpeedKmh: number;
  alternativeRoutesCount: number;
  alternativeRouteNames: string[];
  lstmModelBadge: string;
}

export interface RecentPrediction {
  id: string;
  location: string;
  timeLabel: string;
  level: 'Low' | 'Moderate' | 'High' | 'Severe';
  delay: string;
  timestamp: string;
}

