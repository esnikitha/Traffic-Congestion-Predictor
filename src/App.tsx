import React, { useState, useEffect, useMemo } from 'react';
import { InteractiveMap } from './components/InteractiveMap';
import { LeftPanel } from './components/LeftPanel';
import { TopHeader } from './components/TopHeader';
import { BottomTimelineSlider } from './components/BottomTimelineSlider';
import { FloatingOverlayWidgets } from './components/FloatingOverlayWidgets';

import {
  WeatherCondition,
  RoadSegment,
  VehicleMarker,
  IncidentMarker,
  PredictionResult,
  RecentPrediction,
  WeatherScenario,
  CityInfo,
} from './types';

import {
  INDIAN_CITIES,
  getInitialRoadSegments,
  getInitialIncidents,
  getInitialVehicles,
  getRecentPredictions,
  interpolatePolyline,
} from './services/trafficEngine';
import { fetchPredictionFromApi, fetchOsmRoadsForCity } from './services/osmService';

export default function App() {
  // Active City State (Default Bengaluru)
  const defaultCity = INDIAN_CITIES.find((c) => c.id === 'bengaluru') || INDIAN_CITIES[0];
  const [activeCity, setActiveCity] = useState<CityInfo>(defaultCity);

  // Map Data State
  const [roads, setRoads] = useState<RoadSegment[]>(getInitialRoadSegments());
  const [incidents] = useState<IncidentMarker[]>(getInitialIncidents());
  const [vehicles, setVehicles] = useState<VehicleMarker[]>(() =>
    getInitialVehicles(getInitialRoadSegments())
  );
  const [selectedRoad, setSelectedRoad] = useState<RoadSegment | null>(
    () => roads.find((r) => r.cityId === defaultCity.id) || roads[0]
  );

  // Model Inputs State
  const [selectedLocation, setSelectedLocation] = useState<string>(
    selectedRoad ? selectedRoad.name : roads[0].name
  );
  const [weatherCondition, setWeatherCondition] = useState<WeatherCondition>('Rain');
  const [vehicleDensity, setVehicleDensity] = useState<number>(2100);
  const [eventToggle, setEventToggle] = useState<boolean>(true);
  const [targetDate, setTargetDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [targetTime, setTargetTime] = useState<string>('17:30');

  // Timeline Slider State (offset in minutes)
  const [selectedOffsetMin, setSelectedOffsetMin] = useState<number>(0);

  // Smart Layer Toggles
  const [showTraffic, setShowTraffic] = useState<boolean>(true);
  const [showHeatmap, setShowHeatmap] = useState<boolean>(false);
  const [showSatellite, setShowSatellite] = useState<boolean>(false);
  const [showIncidents, setShowIncidents] = useState<boolean>(true);
  const [showCameras, setShowCameras] = useState<boolean>(true);
  const [showPolice, setShowPolice] = useState<boolean>(true);
  const [showEV, setShowEV] = useState<boolean>(true);
  const [showLandmarks, setShowLandmarks] = useState<boolean>(true);
  const [showConstruction, setShowConstruction] = useState<boolean>(true);
  const [showWeatherWidget, setShowWeatherWidget] = useState<boolean>(true);

  // Prediction State
  const [isPredicting, setIsPredicting] = useState<boolean>(false);
  const [predictionResult, setPredictionResult] = useState<PredictionResult | null>(null);
  const [recentPredictions, setRecentPredictions] = useState<RecentPrediction[]>(
    getRecentPredictions()
  );

  // Sync selected road & fetch real OpenStreetMap road geometry when active city changes
  useEffect(() => {
    let isMounted = true;

    async function loadCityOsmRoads() {
      const osmRoads = await fetchOsmRoadsForCity(activeCity);
      if (isMounted && osmRoads && osmRoads.length > 0) {
        setRoads((prevRoads) => {
          // Filter out previous OSM roads for this city to prevent duplication
          const otherRoads = prevRoads.filter((r) => r.cityId !== activeCity.id || !r.id.startsWith('osm-road-'));
          const merged = [...otherRoads, ...osmRoads];
          return merged;
        });
      }
    }

    loadCityOsmRoads();

    const cityRoads = roads.filter((r) => r.cityId === activeCity.id);
    if (cityRoads.length > 0) {
      setSelectedRoad(cityRoads[0]);
      setSelectedLocation(cityRoads[0].name);
    } else {
      setSelectedLocation(activeCity.majorCorridor);
    }

    return () => {
      isMounted = false;
    };
  }, [activeCity]);

  // Initial prediction on load
  useEffect(() => {
    fetchPredictionFromApi(
      selectedRoad ? selectedRoad.name : activeCity.majorCorridor,
      new Date().toISOString().split('T')[0],
      '17:30',
      'Rain',
      2100,
      true,
      0
    ).then((pred) => {
      setPredictionResult(pred);
    });
  }, []);

  // Time-Series Forecast Calculation
  const weatherScenario: WeatherScenario = useMemo(
    () => ({
      condition: weatherCondition,
      temperatureC: weatherCondition === 'Heat Wave' ? 42.0 : 28.5,
      precipitationMm:
        weatherCondition === 'Rain'
          ? 12.0
          : weatherCondition === 'Thunderstorm' || weatherCondition === 'Cyclone'
          ? 35.0
          : 0.0,
      visibilityKm: weatherCondition === 'Fog' ? 1.2 : 8.0,
      windSpeedKmh: weatherCondition === 'Cyclone' ? 65.0 : 16.0,
      rushHourSurge: eventToggle,
      vehicleDensity,
      lookbackHours: 24,
      forecastHorizonHours: 24,
    }),
    [weatherCondition, vehicleDensity, eventToggle]
  );

  // Live Vehicle Animation Loop
  useEffect(() => {
    const interval = setInterval(() => {
      setVehicles((prevVehicles) =>
        prevVehicles.map((v) => {
          const road = roads.find((r) => r.id === v.segmentId);
          if (!road || !road.coordinates) return v;

          const speed = typeof v.speedKmh === 'number' && !isNaN(v.speedKmh) ? v.speedKmh : 30;
          const currentProg = typeof v.progress === 'number' && !isNaN(v.progress) ? v.progress : 0;
          const step = (speed / 3600) * 0.15;
          const nextProgress = isNaN(currentProg + step) ? 0 : (currentProg + step) % 1;
          const newPos = interpolatePolyline(road.coordinates, nextProgress);

          if (!newPos || isNaN(newPos.lat) || isNaN(newPos.lng)) return v;

          return {
            ...v,
            progress: nextProgress,
            position: newPos,
          };
        })
      );
    }, 150);

    return () => clearInterval(interval);
  }, [roads]);

  // Ensure root element does not have dark class
  useEffect(() => {
    document.documentElement.classList.remove('dark');
  }, []);

  // Handle Predict Button Action
  const handlePredict = async () => {
    setIsPredicting(true);

    try {
      const newPred = await fetchPredictionFromApi(
        selectedLocation,
        targetDate,
        targetTime,
        weatherCondition,
        vehicleDensity,
        eventToggle,
        selectedOffsetMin
      );

      setPredictionResult(newPred);

      // Update target road segment congestion index
      setRoads((prevRoads) =>
        prevRoads.map((r) => {
          if (r.name.toLowerCase() === selectedLocation.toLowerCase()) {
            const levelStatus =
              newPred.congestionIndex > 78
                ? 'severe'
                : newPred.congestionIndex > 58
                ? 'congested'
                : newPred.congestionIndex > 38
                ? 'moderate'
                : 'clear';

            const updatedRoad = {
              ...r,
              congestionIndex: newPred.congestionIndex,
              status: levelStatus,
              currentSpeedKmh: newPred.estimatedSpeedKmh,
            };

            setSelectedRoad(updatedRoad);
            return updatedRoad;
          }
          return r;
        })
      );

      // Prepend to recent list
      const newRecent: RecentPrediction = {
        id: `rec-${Date.now()}`,
        location: `${selectedLocation} (${activeCity.name})`,
        timeLabel: `Target: ${targetTime} IST`,
        level: newPred.congestionLevel,
        delay: `+${newPred.expectedDelayMinutes}m`,
        timestamp: 'Just now',
      };

      setRecentPredictions((prev) => [newRecent, ...prev.slice(0, 3)]);
    } catch (err) {
      console.error('Error in prediction handlePredict:', err);
    } finally {
      setIsPredicting(false);
    }
  };

  // Sync selected location dropdown when clicking road on map
  const handleSelectRoad = (road: RoadSegment) => {
    setSelectedRoad(road);
    setSelectedLocation(road.name);
    // Switch city if clicked road belongs to a different city
    if (road.cityId) {
      const matchedCity = INDIAN_CITIES.find((c) => c.id === road.cityId);
      if (matchedCity) setActiveCity(matchedCity);
    }
  };

  // Quick load from recent history
  const handleSelectRecent = (recent: RecentPrediction) => {
    const rawLoc = recent.location.split(' (')[0];
    setSelectedLocation(rawLoc);
    const matchedRoad = roads.find((r) => r.name.toLowerCase() === rawLoc.toLowerCase());
    if (matchedRoad) {
      setSelectedRoad(matchedRoad);
      if (matchedRoad.cityId) {
        const matchedCity = INDIAN_CITIES.find((c) => c.id === matchedRoad.cityId);
        if (matchedCity) setActiveCity(matchedCity);
      }
    }
  };

  const currentTimeStr = new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  return (
    <div className="relative w-screen h-screen overflow-hidden select-none font-sans bg-[#F8F9FA] text-slate-800">
      {/* 1. Full Screen Interactive Map Background */}
      <div className="absolute inset-0 z-0">
        <InteractiveMap
          roads={roads}
          vehicles={vehicles}
          incidents={incidents}
          selectedRoad={selectedRoad}
          onSelectRoad={handleSelectRoad}
          activeCity={activeCity}
          showTraffic={showTraffic}
          showHeatmap={showHeatmap}
          showSatellite={showSatellite}
          showIncidents={showIncidents}
          showCameras={showCameras}
          showPolice={showPolice}
          showEV={showEV}
          showLandmarks={showLandmarks}
          showConstruction={showConstruction}
          weatherCondition={weatherCondition}
        />
      </div>

      {/* 2. Left Floating Prediction Control Panel */}
      <LeftPanel
        roads={roads}
        activeCity={activeCity}
        setActiveCity={setActiveCity}
        selectedLocation={selectedLocation}
        setSelectedLocation={setSelectedLocation}
        weatherCondition={weatherCondition}
        setWeatherCondition={setWeatherCondition}
        vehicleDensity={vehicleDensity}
        setVehicleDensity={setVehicleDensity}
        eventToggle={eventToggle}
        setEventToggle={setEventToggle}
        targetDate={targetDate}
        setTargetDate={setTargetDate}
        targetTime={targetTime}
        setTargetTime={setTargetTime}
        onPredict={handlePredict}
        isPredicting={isPredicting}
        predictionResult={predictionResult}
        recentPredictions={recentPredictions}
        onSelectRecent={handleSelectRecent}
      />

      {/* 3. Top Search & Smart Controls Floating Bar */}
      <TopHeader
        activeCity={activeCity}
        setActiveCity={setActiveCity}
        showTraffic={showTraffic}
        setShowTraffic={setShowTraffic}
        showHeatmap={showHeatmap}
        setShowHeatmap={setShowHeatmap}
        showSatellite={showSatellite}
        setShowSatellite={setShowSatellite}
        showWeatherWidget={showWeatherWidget}
        setShowWeatherWidget={setShowWeatherWidget}
        showIncidents={showIncidents}
        setShowIncidents={setShowIncidents}
        showCameras={showCameras}
        setShowCameras={setShowCameras}
        showPolice={showPolice}
        setShowPolice={setShowPolice}
        showEV={showEV}
        setShowEV={setShowEV}
        showLandmarks={showLandmarks}
        setShowLandmarks={setShowLandmarks}
        showConstruction={showConstruction}
        setShowConstruction={setShowConstruction}
        currentTimeStr={currentTimeStr}
      />

      {/* 4. Bottom Center Timeline Slider */}
      <BottomTimelineSlider
        selectedOffsetMin={selectedOffsetMin}
        setSelectedOffsetMin={setSelectedOffsetMin}
      />

      {/* 5. Floating Legend & Weather Overlays */}
      <FloatingOverlayWidgets
        showWeatherWidget={showWeatherWidget}
        scenario={weatherScenario}
      />
    </div>
  );
}
