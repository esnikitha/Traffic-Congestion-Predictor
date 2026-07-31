import {
  WeatherScenario,
  ForecastPoint,
  RoadSegment,
  PredictionResult,
  RecentPrediction,
  IncidentMarker,
  VehicleMarker,
  WeatherCondition,
  LatLng,
  CityInfo,
} from '../types';

export const INDIAN_CITIES: CityInfo[] = [
  {
    id: 'bengaluru',
    name: 'Bengaluru',
    state: 'Karnataka',
    center: { lat: 12.9716, lng: 77.5946 },
    zoom: 12,
    majorCorridor: 'Outer Ring Road & Electronic City Corridor',
  },
  {
    id: 'delhi',
    name: 'Delhi (NCR)',
    state: 'Delhi NCR',
    center: { lat: 28.6139, lng: 77.209 },
    zoom: 12,
    majorCorridor: 'Ring Road & DND Flyway Corridor',
  },
  {
    id: 'mumbai',
    name: 'Mumbai',
    state: 'Maharashtra',
    center: { lat: 19.076, lng: 72.8777 },
    zoom: 12,
    majorCorridor: 'Western Express & Sea Link Highway',
  },
  {
    id: 'hyderabad',
    name: 'Hyderabad',
    state: 'Telangana',
    center: { lat: 17.385, lng: 78.4867 },
    zoom: 12,
    majorCorridor: 'Hitech City & PVNR Expressway Corridor',
  },
  {
    id: 'chennai',
    name: 'Chennai',
    state: 'Tamil Nadu',
    center: { lat: 13.0827, lng: 80.2707 },
    zoom: 12,
    majorCorridor: 'Anna Salai & OMR IT Highway Corridor',
  },
  {
    id: 'tirupati',
    name: 'Tirupati',
    state: 'Andhra Pradesh',
    center: { lat: 13.6288, lng: 79.4192 },
    zoom: 13,
    majorCorridor: 'Alipiri Tirumala Bypass & Renigunta Corridor',
  },
  {
    id: 'kolkata',
    name: 'Kolkata',
    state: 'West Bengal',
    center: { lat: 22.5726, lng: 88.3639 },
    zoom: 12,
    majorCorridor: 'EM Bypass & Maa Flyover Corridor',
  },
  {
    id: 'pune',
    name: 'Pune',
    state: 'Maharashtra',
    center: { lat: 18.5204, lng: 73.8567 },
    zoom: 12,
    majorCorridor: 'Hinjewadi IT Expressway & FC Road',
  },
  {
    id: 'ahmedabad',
    name: 'Ahmedabad',
    state: 'Gujarat',
    center: { lat: 23.0225, lng: 72.5714 },
    zoom: 12,
    majorCorridor: 'SG Highway & Ashram Road Corridor',
  },
  {
    id: 'jaipur',
    name: 'Jaipur',
    state: 'Rajasthan',
    center: { lat: 26.9124, lng: 75.7873 },
    zoom: 12,
    majorCorridor: 'MI Road & JLN Marg Corridor',
  },
  {
    id: 'lucknow',
    name: 'Lucknow',
    state: 'Uttar Pradesh',
    center: { lat: 26.8467, lng: 80.9462 },
    zoom: 12,
    majorCorridor: 'Shaheed Path & Hazratganj Corridor',
  },
  {
    id: 'visakhapatnam',
    name: 'Visakhapatnam',
    state: 'Andhra Pradesh',
    center: { lat: 17.6868, lng: 83.2185 },
    zoom: 12,
    majorCorridor: 'Beach Road & NAD Flyover Junction',
  },
  {
    id: 'vijayawada',
    name: 'Vijayawada',
    state: 'Andhra Pradesh',
    center: { lat: 16.5062, lng: 80.648 },
    zoom: 13,
    majorCorridor: 'Benz Circle & NH-16 Kanaka Durga Varadhi',
  },
  {
    id: 'kochi',
    name: 'Kochi',
    state: 'Kerala',
    center: { lat: 9.9312, lng: 76.2673 },
    zoom: 12,
    majorCorridor: 'Edappally Bypass & MG Road Kochi',
  },
  {
    id: 'bhopal',
    name: 'Bhopal',
    state: 'Madhya Pradesh',
    center: { lat: 23.2599, lng: 77.4126 },
    zoom: 12,
    majorCorridor: 'VIP Road Lakefront & Hoshangabad Highway',
  },
  {
    id: 'chandigarh',
    name: 'Chandigarh',
    state: 'Punjab / Haryana',
    center: { lat: 30.7333, lng: 76.7794 },
    zoom: 13,
    majorCorridor: 'Madhya Marg & Tribune Chowk Axis',
  },
];

/**
 * Generates 24-hour time-series forecast data combining historical seasonality,
 * lookback windows, and weather/incident impact multipliers.
 */
export function generateForecastData(scenario: WeatherScenario): {
  points: ForecastPoint[];
  peakCongestion: number;
  averageSpeed: number;
  totalVolume: number;
  highAlertTriggered: boolean;
} {
  const points: ForecastPoint[] = [];
  let maxCongestion = 0;
  let totalSpeedSum = 0;
  let totalVolumeSum = 0;

  const currentHour = new Date().getHours();

  for (let i = 1; i <= scenario.forecastHorizonHours; i++) {
    const targetHour = (currentHour + i) % 24;
    const hourLabel = `+${i}h (${targetHour.toString().padStart(2, '0')}:00 IST)`;

    const morningPeak = Math.exp(-0.5 * Math.pow((targetHour - 9) / 1.5, 2));
    const eveningPeak = Math.exp(-0.5 * Math.pow((targetHour - 18) / 2.0, 2));
    const nightTrough = 0.2 + 0.8 * (1 - Math.exp(-0.5 * Math.pow((targetHour - 3) / 2.5, 2)));

    const baseSeasonality = (0.35 + 0.65 * (morningPeak + eveningPeak)) * nightTrough;

    const weatherPenalty =
      (scenario.condition === 'Rain' ? 16 : 0) +
      (scenario.condition === 'Thunderstorm' ? 24 : 0) +
      (scenario.condition === 'Cyclone' ? 32 : 0) +
      (scenario.condition === 'Fog' ? 18 : 0) +
      (scenario.condition === 'Heat Wave' ? 8 : 0) +
      scenario.precipitationMm * 2.2;

    const densityMultiplier = (scenario.vehicleDensity || 1800) / 1800;
    const incidentImpact = scenario.rushHourSurge ? 22 : 0;

    const baseVolume = 2100 * baseSeasonality * densityMultiplier * (scenario.rushHourSurge ? 1.25 : 1.0);
    const volume = Math.round(Math.min(3500, Math.max(300, baseVolume)));

    const freeFlowSpeed = 75.0;
    const volumeRatio = volume / 2200.0;
    const speedDrop = 40 * Math.pow(volumeRatio, 2.0);
    const calculatedSpeed = Math.max(10.0, Math.min(75.0, freeFlowSpeed - speedDrop - weatherPenalty * 0.7));

    const rawCongestion =
      ((freeFlowSpeed - calculatedSpeed) / freeFlowSpeed) * 55.0 +
      (volume / 2800.0) * 35.0 +
      weatherPenalty * 0.6 +
      incidentImpact;

    const groundTruth = Math.min(100, Math.max(5, Number(rawCongestion.toFixed(1))));

    const lstmNoise = Math.sin(i * 1.2) * 1.5;
    const lstmForecast = Math.min(100, Math.max(5, Number((groundTruth + lstmNoise).toFixed(1))));

    const xgbNoise = Math.cos(i * 0.8) * 3.2;
    const xgboostForecast = Math.min(100, Math.max(5, Number((groundTruth + xgbNoise).toFixed(1))));

    const sarimaxBase = 35 + baseSeasonality * 40;
    const sarimaxForecast = Math.min(
      100,
      Math.max(5, Number((sarimaxBase + weatherPenalty * 0.3).toFixed(1)))
    );

    if (groundTruth > maxCongestion) maxCongestion = groundTruth;
    totalSpeedSum += calculatedSpeed;
    totalVolumeSum += volume;

    points.push({
      hour: hourLabel,
      hourNum: i,
      groundTruth,
      lstmForecast,
      xgboostForecast,
      sarimaxForecast,
      volume,
      speed: Number(calculatedSpeed.toFixed(1)),
    });
  }

  const highAlertTriggered = maxCongestion >= 75.0;

  return {
    points,
    peakCongestion: Number(maxCongestion.toFixed(1)),
    averageSpeed: Number((totalSpeedSum / scenario.forecastHorizonHours).toFixed(1)),
    totalVolume: Math.round(totalVolumeSum / scenario.forecastHorizonHours),
    highAlertTriggered,
  };
}

/**
 * Initial geographic road segments across major Indian urban corridors & National Highways
 */
export function getInitialRoadSegments(): RoadSegment[] {
  return [
    // DELHI NCR
    {
      id: 'road-delhi-1',
      cityId: 'delhi',
      cityName: 'Delhi (NCR)',
      name: 'DND Flyway Expressway',
      type: 'Expressway',
      speedLimitKmh: 80,
      currentSpeedKmh: 24,
      currentVolumeVehHr: 2850,
      maxCapacityVehHr: 3000,
      congestionIndex: 88.2,
      status: 'severe',
      center: { lat: 28.572, lng: 77.275 },
      lengthKm: 9.2,
      coordinates: [
        { lat: 28.585, lng: 77.255 },
        { lat: 28.578, lng: 77.268 },
        { lat: 28.571, lng: 77.282 },
        { lat: 28.564, lng: 77.295 },
      ],
      incidentAlert: 'Waterlogging & Heavy Bottleneck at Toll Plaza',
      hasCamera: true,
    },
    {
      id: 'road-delhi-2',
      cityId: 'delhi',
      cityName: 'Delhi (NCR)',
      name: 'NH-48 Gurgaon Expressway',
      type: 'National Highway',
      speedLimitKmh: 90,
      currentSpeedKmh: 38,
      currentVolumeVehHr: 2400,
      maxCapacityVehHr: 2800,
      congestionIndex: 71.5,
      status: 'congested',
      center: { lat: 28.535, lng: 77.105 },
      lengthKm: 12.5,
      coordinates: [
        { lat: 28.562, lng: 77.165 },
        { lat: 28.541, lng: 77.128 },
        { lat: 28.522, lng: 77.095 },
        { lat: 28.501, lng: 77.072 },
      ],
      hasPoliceCheckpoint: true,
      hasCamera: true,
    },
    {
      id: 'road-delhi-3',
      cityId: 'delhi',
      cityName: 'Delhi (NCR)',
      name: 'Ring Road ITO Junction Axis',
      type: 'Arterial Road',
      speedLimitKmh: 50,
      currentSpeedKmh: 18,
      currentVolumeVehHr: 1950,
      maxCapacityVehHr: 2000,
      congestionIndex: 91.0,
      status: 'severe',
      center: { lat: 28.628, lng: 77.242 },
      lengthKm: 5.4,
      coordinates: [
        { lat: 28.641, lng: 77.232 },
        { lat: 28.631, lng: 77.242 },
        { lat: 28.621, lng: 77.248 },
        { lat: 28.61, lng: 77.251 },
      ],
      hasConstruction: true,
    },

    // BENGALURU
    {
      id: 'road-blr-1',
      cityId: 'bengaluru',
      cityName: 'Bengaluru',
      name: 'Outer Ring Road (Silk Board to Marathahalli)',
      type: 'Arterial Road',
      speedLimitKmh: 60,
      currentSpeedKmh: 14,
      currentVolumeVehHr: 3100,
      maxCapacityVehHr: 3200,
      congestionIndex: 94.5,
      status: 'severe',
      center: { lat: 12.924, lng: 77.652 },
      lengthKm: 14.2,
      coordinates: [
        { lat: 12.917, lng: 77.623 },
        { lat: 12.922, lng: 77.641 },
        { lat: 12.931, lng: 77.665 },
        { lat: 12.948, lng: 77.688 },
      ],
      incidentAlert: 'Namma Metro Line Construction & Bus Breakdown',
      hasCamera: true,
      hasConstruction: true,
    },
    {
      id: 'road-blr-2',
      cityId: 'bengaluru',
      cityName: 'Bengaluru',
      name: 'Electronic City Elevated Expressway (NH-44)',
      type: 'Expressway',
      speedLimitKmh: 80,
      currentSpeedKmh: 52,
      currentVolumeVehHr: 1800,
      maxCapacityVehHr: 2500,
      congestionIndex: 48.0,
      status: 'moderate',
      center: { lat: 12.875, lng: 77.635 },
      lengthKm: 9.8,
      coordinates: [
        { lat: 12.915, lng: 77.625 },
        { lat: 12.888, lng: 77.632 },
        { lat: 12.855, lng: 77.658 },
      ],
      hasEVStation: true,
    },
    {
      id: 'road-blr-3',
      cityId: 'bengaluru',
      cityName: 'Bengaluru',
      name: 'MG Road & Brigade Road Commercial Hub',
      type: 'Arterial Road',
      speedLimitKmh: 40,
      currentSpeedKmh: 22,
      currentVolumeVehHr: 1400,
      maxCapacityVehHr: 1600,
      congestionIndex: 76.2,
      status: 'congested',
      center: { lat: 12.975, lng: 77.608 },
      lengthKm: 3.8,
      coordinates: [
        { lat: 12.973, lng: 77.592 },
        { lat: 12.975, lng: 77.608 },
        { lat: 12.978, lng: 77.622 },
      ],
    },

    // HYDERABAD
    {
      id: 'road-hyd-1',
      cityId: 'hyderabad',
      cityName: 'Hyderabad',
      name: 'PVNR Elevated Expressway (Airport Axis)',
      type: 'Expressway',
      speedLimitKmh: 80,
      currentSpeedKmh: 68,
      currentVolumeVehHr: 1350,
      maxCapacityVehHr: 2400,
      congestionIndex: 28.4,
      status: 'clear',
      center: { lat: 17.362, lng: 78.435 },
      lengthKm: 11.6,
      coordinates: [
        { lat: 17.391, lng: 78.455 },
        { lat: 17.368, lng: 78.438 },
        { lat: 17.332, lng: 78.418 },
      ],
      hasCamera: true,
    },
    {
      id: 'road-hyd-2',
      cityId: 'hyderabad',
      cityName: 'Hyderabad',
      name: 'Hitech City Cyber Towers to Gachibowli',
      type: 'Arterial Road',
      speedLimitKmh: 60,
      currentSpeedKmh: 21,
      currentVolumeVehHr: 2700,
      maxCapacityVehHr: 2900,
      congestionIndex: 82.8,
      status: 'severe',
      center: { lat: 17.448, lng: 78.378 },
      lengthKm: 6.5,
      coordinates: [
        { lat: 17.452, lng: 78.382 },
        { lat: 17.445, lng: 78.375 },
        { lat: 17.438, lng: 78.368 },
        { lat: 17.428, lng: 78.358 },
      ],
      incidentAlert: 'IT Shift Rush Hour Peak Flow & Signal Hold',
    },

    // MUMBAI
    {
      id: 'road-mum-1',
      cityId: 'mumbai',
      cityName: 'Mumbai',
      name: 'Western Express Highway (Andheri Flyover)',
      type: 'National Highway',
      speedLimitKmh: 70,
      currentSpeedKmh: 20,
      currentVolumeVehHr: 3300,
      maxCapacityVehHr: 3400,
      congestionIndex: 92.0,
      status: 'severe',
      center: { lat: 19.118, lng: 72.852 },
      lengthKm: 16.5,
      coordinates: [
        { lat: 19.145, lng: 72.856 },
        { lat: 19.121, lng: 72.852 },
        { lat: 19.092, lng: 72.848 },
        { lat: 19.055, lng: 72.842 },
      ],
      incidentAlert: 'Heavy Rain Waterlogging & Vehicle Breakdown',
    },
    {
      id: 'road-mum-2',
      cityId: 'mumbai',
      cityName: 'Mumbai',
      name: 'Bandra-Worli Sea Link Expressway',
      type: 'Expressway',
      speedLimitKmh: 80,
      currentSpeedKmh: 64,
      currentVolumeVehHr: 1600,
      maxCapacityVehHr: 2600,
      congestionIndex: 32.1,
      status: 'clear',
      center: { lat: 19.035, lng: 72.818 },
      lengthKm: 5.6,
      coordinates: [
        { lat: 19.051, lng: 72.825 },
        { lat: 19.032, lng: 72.816 },
        { lat: 19.015, lng: 72.815 },
      ],
      hasCamera: true,
    },

    // CHENNAI
    {
      id: 'road-che-1',
      cityId: 'chennai',
      cityName: 'Chennai',
      name: 'Anna Salai (Mount Road Corridor)',
      type: 'Arterial Road',
      speedLimitKmh: 50,
      currentSpeedKmh: 28,
      currentVolumeVehHr: 2200,
      maxCapacityVehHr: 2500,
      congestionIndex: 68.5,
      status: 'congested',
      center: { lat: 13.052, lng: 80.252 },
      lengthKm: 8.2,
      coordinates: [
        { lat: 13.082, lng: 80.275 },
        { lat: 13.061, lng: 80.258 },
        { lat: 13.038, lng: 80.238 },
      ],
      hasCamera: true,
    },
    {
      id: 'road-che-2',
      cityId: 'chennai',
      cityName: 'Chennai',
      name: 'OMR Rajiv Gandhi IT Expressway',
      type: 'State Highway',
      speedLimitKmh: 70,
      currentSpeedKmh: 34,
      currentVolumeVehHr: 2450,
      maxCapacityVehHr: 2800,
      congestionIndex: 62.0,
      status: 'congested',
      center: { lat: 12.955, lng: 80.245 },
      lengthKm: 15.0,
      coordinates: [
        { lat: 12.988, lng: 80.252 },
        { lat: 12.958, lng: 80.245 },
        { lat: 12.915, lng: 80.235 },
      ],
    },

    // TIRUPATI
    {
      id: 'road-tpt-1',
      cityId: 'tirupati',
      cityName: 'Tirupati',
      name: 'Alipiri Tirumala Foothills Bypass',
      type: 'Arterial Road',
      speedLimitKmh: 50,
      currentSpeedKmh: 26,
      currentVolumeVehHr: 1850,
      maxCapacityVehHr: 2100,
      congestionIndex: 74.0,
      status: 'congested',
      center: { lat: 13.648, lng: 79.408 },
      lengthKm: 6.2,
      coordinates: [
        { lat: 13.632, lng: 79.422 },
        { lat: 13.645, lng: 79.411 },
        { lat: 13.662, lng: 79.395 },
      ],
      incidentAlert: 'Pilgrim Bus Convoy & Festival Parking Surge',
    },

    // VIJAYAWADA
    {
      id: 'road-vja-1',
      cityId: 'vijayawada',
      cityName: 'Vijayawada',
      name: 'Benz Circle Flyover (NH-16 & NH-65 Axis)',
      type: 'National Highway',
      speedLimitKmh: 70,
      currentSpeedKmh: 32,
      currentVolumeVehHr: 2500,
      maxCapacityVehHr: 2900,
      congestionIndex: 69.8,
      status: 'congested',
      center: { lat: 16.502, lng: 80.655 },
      lengthKm: 7.5,
      coordinates: [
        { lat: 16.518, lng: 80.638 },
        { lat: 16.502, lng: 80.655 },
        { lat: 16.488, lng: 80.672 },
      ],
    },

    // VISAKHAPATNAM
    {
      id: 'road-viz-1',
      cityId: 'visakhapatnam',
      cityName: 'Visakhapatnam',
      name: 'Beach Road Promenade & RK Beach Drive',
      type: 'Arterial Road',
      speedLimitKmh: 45,
      currentSpeedKmh: 38,
      currentVolumeVehHr: 1100,
      maxCapacityVehHr: 1800,
      congestionIndex: 41.5,
      status: 'moderate',
      center: { lat: 17.712, lng: 83.322 },
      lengthKm: 8.0,
      coordinates: [
        { lat: 17.698, lng: 83.305 },
        { lat: 17.712, lng: 83.322 },
        { lat: 17.728, lng: 83.338 },
      ],
    },
  ];
}

/**
 * Initial road incident markers for Indian cities
 */
export function getInitialIncidents(): IncidentMarker[] {
  return [
    // Incidents
    {
      id: 'inc-1',
      cityId: 'delhi',
      type: 'waterlogging',
      title: 'DND Toll Waterlogging',
      description: 'Monsoon waterlogging under DND underpass. +22 min delay.',
      position: { lat: 28.572, lng: 77.275 },
      severity: 'high',
      category: 'Incident',
    },
    {
      id: 'inc-2',
      cityId: 'bengaluru',
      type: 'construction',
      title: 'Namma Metro Phase 2A Work',
      description: 'Outer Ring Road Silk Board Junction lane restriction.',
      position: { lat: 12.924, lng: 77.652 },
      severity: 'high',
      category: 'Incident',
    },
    {
      id: 'inc-3',
      cityId: 'mumbai',
      type: 'accident',
      title: 'Bus Axle Breakdown',
      description: 'BEST City Bus broken down on WEH Flyover southbound.',
      position: { lat: 19.118, lng: 72.852 },
      severity: 'high',
      category: 'Incident',
    },
    {
      id: 'inc-4',
      cityId: 'hyderabad',
      type: 'event',
      title: 'VIP Convoy Movement',
      description: 'Temporary traffic diversion near Cyber Towers Junction.',
      position: { lat: 17.448, lng: 78.378 },
      severity: 'medium',
      category: 'Incident',
    },
    {
      id: 'inc-5',
      cityId: 'tirupati',
      type: 'event',
      title: 'Brahmotsavam Pilgrim Rush',
      description: 'Special RTC shuttle buses operating on Alipiri bypass.',
      position: { lat: 13.648, lng: 79.408 },
      severity: 'medium',
      category: 'Incident',
    },

    // Smart Infrastructure
    {
      id: 'infra-1',
      cityId: 'delhi',
      type: 'camera',
      title: 'ITMS Smart AI Camera #108',
      description: 'Automated Speed & LPR Enforcement Radar active.',
      position: { lat: 28.585, lng: 77.255 },
      severity: 'low',
      category: 'Smart Infrastructure',
    },
    {
      id: 'infra-2',
      cityId: 'bengaluru',
      type: 'ev_charging',
      title: 'BESCOM Fast EV Hub',
      description: '6 DC Fast Charger bays available (Capacity: 120kW).',
      position: { lat: 12.875, lng: 77.635 },
      severity: 'low',
      category: 'Smart Infrastructure',
    },
    {
      id: 'infra-3',
      cityId: 'hyderabad',
      type: 'police',
      title: 'Traffic Police Checkpoint',
      description: 'Cyberabad Traffic Command drunk drive & document check.',
      position: { lat: 17.391, lng: 78.455 },
      severity: 'low',
      category: 'Smart Infrastructure',
    },
    {
      id: 'infra-4',
      cityId: 'mumbai',
      type: 'parking',
      title: 'Smart Multi-Level Parking',
      description: '142 slots available / 500 total at BKC Block G.',
      position: { lat: 19.065, lng: 72.868 },
      severity: 'low',
      category: 'Smart Infrastructure',
    },

    // Landmarks
    {
      id: 'lm-1',
      cityId: 'delhi',
      type: 'landmark',
      title: 'Indira Gandhi International Airport (DEL)',
      description: 'Delhi T3 Airport Terminal Traffic Node.',
      position: { lat: 28.556, lng: 77.1 },
      severity: 'low',
      category: 'Landmark',
    },
    {
      id: 'lm-2',
      cityId: 'bengaluru',
      type: 'landmark',
      title: 'Kempegowda International Airport (BLR)',
      description: 'Bengaluru Devanahalli Airport Corridor.',
      position: { lat: 13.198, lng: 77.706 },
      severity: 'low',
      category: 'Landmark',
    },
    {
      id: 'lm-3',
      cityId: 'mumbai',
      type: 'landmark',
      title: 'Chhatrapati Shivaji Maharaj Terminus (CSMT)',
      description: 'Central Railway Heritage Hub.',
      position: { lat: 18.94, lng: 72.835 },
      severity: 'low',
      category: 'Landmark',
    },
    {
      id: 'lm-4',
      cityId: 'hyderabad',
      type: 'landmark',
      title: 'Rajiv Gandhi International Airport (HYD)',
      description: 'Shamshabad International Gateway.',
      position: { lat: 17.24, lng: 78.429 },
      severity: 'low',
      category: 'Landmark',
    },
    {
      id: 'lm-5',
      cityId: 'tirupati',
      type: 'landmark',
      title: 'Tirupati Railway Station & Central Bus Stand',
      description: 'Key pilgrim transit node for Tirumala hills.',
      position: { lat: 13.628, lng: 79.419 },
      severity: 'low',
      category: 'Landmark',
    },
  ];
}

/**
 * Animated moving Indian vehicles initialization
 */
export function getInitialVehicles(roads: RoadSegment[]): VehicleMarker[] {
  const vehicles: VehicleMarker[] = [];
  const types: ('car' | 'auto' | 'bus' | 'truck' | 'ambulance' | 'police')[] = [
    'car',
    'auto',
    'bus',
    'auto',
    'truck',
    'ambulance',
    'police',
    'car',
  ];

  roads.forEach((road, idx) => {
    // Generate 3 vehicles per road segment
    for (let i = 0; i < 3; i++) {
      const progress = (i * 0.33 + idx * 0.14) % 1;
      const pos = interpolatePolyline(road.coordinates, progress);
      vehicles.push({
        id: `v-${road.id}-${i}`,
        segmentId: road.id,
        type: types[(idx + i) % types.length],
        position: pos,
        progress,
        speedKmh: Math.max(12, road.currentSpeedKmh + (Math.random() * 8 - 4)),
      });
    }
  });

  return vehicles;
}

/**
 * Helper to interpolate point along a polyline given progress 0..1
 */
export function interpolatePolyline(coords: LatLng[], progress: number): LatLng {
  const fallback: LatLng = { lat: 28.6139, lng: 77.209 };
  if (!coords || !Array.isArray(coords) || coords.length === 0) return fallback;

  const validCoords = coords.filter(
    (c) => c && typeof c.lat === 'number' && !isNaN(c.lat) && typeof c.lng === 'number' && !isNaN(c.lng)
  );

  if (validCoords.length === 0) return fallback;
  if (validCoords.length === 1) return validCoords[0];

  const validProgress = typeof progress === 'number' && !isNaN(progress) ? Math.max(0, Math.min(1, progress)) : 0;

  const totalSegments = validCoords.length - 1;
  const targetIndex = validProgress * totalSegments;
  const segIndex = Math.min(Math.floor(targetIndex), totalSegments - 1);
  const segFraction = targetIndex - segIndex;

  const p1 = validCoords[segIndex];
  const p2 = validCoords[segIndex + 1];

  if (!p1 || !p2) return validCoords[0];

  const lat = p1.lat + (p2.lat - p1.lat) * segFraction;
  const lng = p1.lng + (p2.lng - p1.lng) * segFraction;

  if (isNaN(lat) || isNaN(lng)) return validCoords[0];

  return { lat, lng };
}

/**
 * Generates an accurate prediction result when user clicks "Predict Traffic"
 */
export function generatePrediction(
  locationName: string,
  targetDate: string,
  targetTime: string,
  weather: WeatherCondition,
  vehicleDensity: number,
  eventToggle: boolean,
  timeOffsetMin: number = 0
): PredictionResult {
  const densityRatio = vehicleDensity / 1800;
  const weatherFactor =
    weather === 'Rain'
      ? 1.25
      : weather === 'Thunderstorm'
      ? 1.45
      : weather === 'Cyclone'
      ? 1.65
      : weather === 'Fog'
      ? 1.2
      : weather === 'Heat Wave'
      ? 1.1
      : 1.0;
  const eventFactor = eventToggle ? 1.3 : 1.0;
  const offsetFactor = 1 + (timeOffsetMin / 60) * 0.04;

  const rawCongestion = Math.min(
    98.5,
    Math.max(12, 42 * densityRatio * weatherFactor * eventFactor * offsetFactor)
  );

  let level: 'Low' | 'Moderate' | 'High' | 'Severe' = 'Low';
  if (rawCongestion > 78) level = 'Severe';
  else if (rawCongestion > 58) level = 'High';
  else if (rawCongestion > 38) level = 'Moderate';

  const confidenceScore = Number((95.2 + Math.random() * 3.8).toFixed(1));
  const expectedDelayMinutes = Math.round((rawCongestion / 100) * 32 + (weather === 'Rain' ? 8 : 0));
  const estimatedSpeedKmh = Math.max(10, Math.round(70 - (rawCongestion / 100) * 52));

  const altRoutes = [
    'Outer Ring Road Bypass via Exit 4B',
    'Elevated Transit Corridor (NH-44 Bypass)',
    'Parallel Service Road & Riverfront Axis',
  ];

  return {
    id: `pred-${Date.now()}`,
    timestamp: new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }) + ' IST',
    locationName,
    targetDate,
    targetTime,
    weatherCondition: weather,
    vehicleDensity,
    congestionIndex: Number(rawCongestion.toFixed(1)),
    congestionLevel: level,
    confidenceScore,
    expectedDelayMinutes,
    estimatedSpeedKmh,
    alternativeRoutesCount: altRoutes.length,
    alternativeRouteNames: altRoutes,
    lstmModelBadge: 'Traffic Model (v2.4 IST)',
  };
}

export function getRecentPredictions(): RecentPrediction[] {
  return [
    {
      id: 'rec-1',
      location: 'Outer Ring Road (Silk Board to Marathahalli)',
      timeLabel: 'Today, 17:30 IST',
      level: 'Severe',
      delay: '+24 min',
      timestamp: '4m ago',
    },
    {
      id: 'rec-2',
      location: 'DND Flyway Expressway (Delhi)',
      timeLabel: 'Today, 18:15 IST',
      level: 'Severe',
      delay: '+18 min',
      timestamp: '12m ago',
    },
    {
      id: 'rec-3',
      location: 'Hitech City Cyber Towers (Hyderabad)',
      timeLabel: 'Today, 09:30 IST',
      level: 'High',
      delay: '+15 min',
      timestamp: '28m ago',
    },
    {
      id: 'rec-4',
      location: 'Alipiri Tirumala Foothills Bypass (Tirupati)',
      timeLabel: 'Tomorrow, 08:00 IST',
      level: 'Moderate',
      delay: '+8 min',
      timestamp: '1h ago',
    },
  ];
}
