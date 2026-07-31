import React, { useState } from 'react';
import {
  WeatherCondition,
  PredictionResult,
  RecentPrediction,
  RoadSegment,
  CityInfo,
} from '../types';
import { INDIAN_CITIES } from '../services/trafficEngine';
import {
  Search,
  MapPin,
  Calendar,
  Clock,
  CloudRain,
  Sliders,
  Flag,
  RotateCcw,
  Route,
  ChevronRight,
  Gauge,
  Navigation,
  Activity,
  CheckCircle2,
  Building2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface LeftPanelProps {
  roads: RoadSegment[];
  activeCity: CityInfo;
  setActiveCity: (city: CityInfo) => void;
  selectedLocation: string;
  setSelectedLocation: (loc: string) => void;
  weatherCondition: WeatherCondition;
  setWeatherCondition: (cond: WeatherCondition) => void;
  vehicleDensity: number;
  setVehicleDensity: (density: number) => void;
  eventToggle: boolean;
  setEventToggle: (event: boolean) => void;
  targetDate: string;
  setTargetDate: (date: string) => void;
  targetTime: string;
  setTargetTime: (time: string) => void;
  onPredict: () => void;
  isPredicting: boolean;
  predictionResult: PredictionResult | null;
  recentPredictions: RecentPrediction[];
  onSelectRecent: (recent: RecentPrediction) => void;
}

export const LeftPanel: React.FC<LeftPanelProps> = ({
  roads,
  activeCity,
  setActiveCity,
  selectedLocation,
  setSelectedLocation,
  weatherCondition,
  setWeatherCondition,
  vehicleDensity,
  setVehicleDensity,
  eventToggle,
  setEventToggle,
  targetDate,
  setTargetDate,
  targetTime,
  setTargetTime,
  onPredict,
  isPredicting,
  predictionResult,
  recentPredictions,
  onSelectRecent,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Filter roads by current active city and search term
  const cityRoads = roads.filter((r) => !r.cityId || r.cityId === activeCity.id);
  const filteredRoads = cityRoads.filter((r) =>
    r.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getLevelBadge = (level: string) => {
    switch (level) {
      case 'Low':
        return {
          bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          dotBg: 'bg-[#34A853]',
        };
      case 'Moderate':
        return {
          bg: 'bg-amber-50 text-amber-700 border-amber-200',
          dotBg: 'bg-[#FBBC04]',
        };
      case 'High':
        return {
          bg: 'bg-orange-50 text-orange-700 border-orange-200',
          dotBg: 'bg-[#EA4335]',
        };
      case 'Severe':
        return {
          bg: 'bg-red-50 text-red-800 border-red-200',
          dotBg: 'bg-[#A50E0E]',
        };
      default:
        return {
          bg: 'bg-slate-100 text-slate-700 border-slate-200',
          dotBg: 'bg-slate-400',
        };
    }
  };

  return (
    <div className="fixed top-4 left-4 z-[450] w-[390px] max-h-[calc(100vh-2rem)] flex flex-col transition-all duration-300 text-slate-800">
      <div className="bg-white/95 backdrop-blur-2xl border border-slate-200/80 rounded-[22px] shadow-material-xl overflow-hidden flex flex-col max-h-[calc(100vh-2rem)]">
        {/* Header Title Section */}
        <div className="p-4 border-b border-slate-100 bg-gradient-to-r from-blue-50/60 via-white to-slate-50/50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#1A73E8] text-white flex items-center justify-center shadow-md shadow-blue-500/20 shrink-0">
              <Navigation className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight text-slate-900 leading-tight">
                Bharat Traffic Predictor
              </h1>
            </div>
          </div>

          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 transition-colors"
            title={isCollapsed ? 'Expand Panel' : 'Collapse Panel'}
            aria-label={isCollapsed ? 'Expand Panel' : 'Collapse Panel'}
          >
            <ChevronRight
              className={`w-5 h-5 transition-transform ${isCollapsed ? '' : 'rotate-90'}`}
            />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <AnimatePresence>
          {!isCollapsed && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="p-4 overflow-y-auto space-y-4 flex-1 divide-y divide-slate-100"
            >
              {/* 1. City & Search Selection */}
              <div className="pt-0 space-y-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-[#1A73E8]" /> Select State / Smart City
                  </label>
                  <select
                    value={activeCity.id}
                    onChange={(e) => {
                      const found = INDIAN_CITIES.find((c) => c.id === e.target.value);
                      if (found) {
                        setActiveCity(found);
                        const newCityRoads = roads.filter((r) => r.cityId === found.id);
                        if (newCityRoads.length > 0) {
                          setSelectedLocation(newCityRoads[0].name);
                        }
                      }
                    }}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200/90 rounded-xl text-xs font-bold text-slate-900 focus:ring-2 focus:ring-[#1A73E8]/20 focus:outline-none cursor-pointer"
                  >
                    {INDIAN_CITIES.map((city) => (
                      <option key={city.id} value={city.id}>
                        {city.name} ({city.state})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={`Search road or corridor in ${activeCity.name}...`}
                    className="w-full pl-10 pr-4 py-2 bg-slate-100/80 border border-slate-200/60 focus:border-[#1A73E8] focus:bg-white rounded-2xl text-xs font-semibold text-slate-800 placeholder:text-slate-400 focus:outline-none transition-all shadow-inner"
                  />
                </div>
              </div>

              {/* 2. Model Parameters */}
              <div className="pt-4 space-y-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-[#1A73E8]" /> Forecast Parameters
                </span>

                {/* Road Corridor Selection */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#1A73E8]" /> Road / Highway Corridor
                  </label>
                  <select
                    value={selectedLocation}
                    onChange={(e) => setSelectedLocation(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200/80 rounded-xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-[#1A73E8]/20 focus:outline-none cursor-pointer"
                  >
                    {filteredRoads.length > 0 ? (
                      filteredRoads.map((r) => (
                        <option key={r.id} value={r.name}>
                          {r.name} ({r.type})
                        </option>
                      ))
                    ) : (
                      <option value={activeCity.majorCorridor}>
                        {activeCity.majorCorridor}
                      </option>
                    )}
                  </select>
                </div>

                {/* Target Date & IST Time Row */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[#1A73E8]" /> Date
                    </label>
                    <input
                      type="date"
                      value={targetDate}
                      onChange={(e) => setTargetDate(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200/80 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#1A73E8]" /> Time (IST)
                    </label>
                    <input
                      type="time"
                      value={targetTime}
                      onChange={(e) => setTargetTime(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200/80 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Weather Condition Grid */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                    <CloudRain className="w-3.5 h-3.5 text-[#1A73E8]" /> Weather Scenario
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        'Clear',
                        'Rain',
                        'Fog',
                        'Heat Wave',
                        'Thunderstorm',
                        'Cyclone',
                      ] as WeatherCondition[]
                    ).map((cond) => (
                      <button
                        key={cond}
                        type="button"
                        onClick={() => setWeatherCondition(cond)}
                        className={`py-1.5 px-2 rounded-xl text-[11px] font-extrabold border transition-all active:scale-95 cursor-pointer ${
                          weatherCondition === cond
                            ? 'bg-[#1A73E8] text-white border-[#1A73E8] shadow-sm'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {cond}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Vehicle Density Slider */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-slate-700">
                      Vehicle Load Density
                    </span>
                    <span className="font-mono font-extrabold text-[#1A73E8]">
                      {vehicleDensity.toLocaleString()} veh/h
                    </span>
                  </div>
                  <input
                    type="range"
                    min="500"
                    max="3500"
                    step="50"
                    value={vehicleDensity}
                    onChange={(e) => setVehicleDensity(Number(e.target.value))}
                    className="w-full accent-[#1A73E8] bg-slate-200 h-2 rounded-lg appearance-none cursor-pointer"
                  />
                </div>

                {/* Festival / Event Surge Toggle */}
                <div className="flex items-center justify-between pt-1 p-2.5 rounded-xl bg-purple-50/70 border border-purple-100">
                  <div className="flex items-center gap-1.5">
                    <Flag className="w-3.5 h-3.5 text-purple-600" />
                    <span className="text-xs font-bold text-purple-950">
                      Festival & Rally Surge (+25%)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEventToggle(!eventToggle)}
                    className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
                      eventToggle ? 'bg-[#1A73E8]' : 'bg-slate-300'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full bg-white transition-transform shadow-sm ${
                        eventToggle ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Predict Button (NO STAR EMOJI) */}
                <motion.button
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={onPredict}
                  disabled={isPredicting}
                  className="w-full py-3.5 px-4 rounded-2xl bg-[#1A73E8] hover:bg-[#1557B0] text-white font-extrabold text-xs shadow-material-lg flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60 mt-2"
                >
                  {isPredicting ? (
                    <>
                      <RotateCcw className="w-4 h-4 animate-spin" />
                      <span>Computing Neural Traffic Forecast...</span>
                    </>
                  ) : (
                    <span>Predict Traffic</span>
                  )}
                </motion.button>
              </div>

              {/* 3. Prediction Result Output Card */}
              {predictionResult && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="pt-4 space-y-3"
                >
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-3.5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                        <Gauge className="w-3.5 h-3.5 text-[#1A73E8]" /> Smart City Forecast
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-blue-100 text-[#1A73E8] font-extrabold border border-blue-200 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-[#1A73E8]" /> ITMS Validated
                      </span>
                    </div>

                    {/* Congestion Level & Confidence */}
                    <div className="grid grid-cols-2 gap-2">
                      <div className="p-3 rounded-xl bg-white border border-slate-100 shadow-2xs">
                        <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">
                          Congestion Level
                        </span>
                        <div className="flex items-center gap-2 mt-1">
                          <span
                            className={`w-2.5 h-2.5 rounded-full inline-block ${
                              getLevelBadge(predictionResult.congestionLevel).dotBg
                            }`}
                          />
                          <span className="text-sm font-black text-slate-900">
                            {predictionResult.congestionLevel}
                          </span>
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-white border border-slate-100 shadow-2xs">
                        <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">
                          Accuracy Confidence
                        </span>
                        <div className="text-sm font-black text-[#34A853] mt-1 font-mono">
                          {predictionResult.confidenceScore}%
                        </div>
                      </div>
                    </div>

                    {/* Expected Travel Delay & Speed */}
                    <div className="grid grid-cols-2 gap-2">
                      <div className="p-3 rounded-xl bg-white border border-slate-100 shadow-2xs">
                        <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">
                          Est. Delay
                        </span>
                        <span className="text-xs font-black text-[#EA4335] mt-1 block font-mono">
                          +{predictionResult.expectedDelayMinutes} min
                        </span>
                      </div>

                      <div className="p-3 rounded-xl bg-white border border-slate-100 shadow-2xs">
                        <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">
                          Avg Corridor Speed
                        </span>
                        <span className="text-xs font-black text-[#1A73E8] mt-1 block font-mono">
                          {predictionResult.estimatedSpeedKmh} km/h
                        </span>
                      </div>
                    </div>

                    {/* Alternative Routes Info */}
                    <div className="p-2.5 rounded-xl bg-indigo-50/70 border border-indigo-100 text-xs text-indigo-950 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold flex items-center gap-1.5">
                          <Route className="w-4 h-4 text-indigo-600" /> Bypass Diversions
                        </span>
                        <span className="font-bold font-mono text-indigo-700 bg-indigo-100/80 px-2 py-0.5 rounded-md text-[10px]">
                          {predictionResult.alternativeRoutesCount} Suggested
                        </span>
                      </div>
                      <div className="text-[11px] text-indigo-900 font-medium pt-0.5">
                        • {predictionResult.alternativeRouteNames[0]}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* 4. Recent Predictions History List */}
              <div className="pt-4 space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-slate-400" /> Recent Corridor Forecasts
                </span>
                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                  {recentPredictions.map((rec) => {
                    const badge = getLevelBadge(rec.level);
                    return (
                      <button
                        key={rec.id}
                        onClick={() => onSelectRecent(rec)}
                        className="w-full p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100/90 border border-slate-200/60 text-xs flex items-center justify-between transition-all text-left active:scale-[0.99] cursor-pointer"
                      >
                        <div className="truncate pr-2">
                          <span className="font-bold text-slate-800 block truncate">
                            {rec.location}
                          </span>
                          <span className="text-[10px] text-slate-400 font-medium">
                            {rec.timeLabel} • {rec.timestamp}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border flex items-center gap-1 ${badge.bg}`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full inline-block ${badge.dotBg}`}
                            />
                            <span>{rec.delay}</span>
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
