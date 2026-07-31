import React, { useState } from 'react';
import {
  Navigation,
  Bell,
  Layers,
  Flame,
  Globe,
  CloudRain,
  Activity,
  AlertTriangle,
  Construction,
  Building2,
  ShieldAlert,
  Zap,
  Video,
  Compass,
} from 'lucide-react';
import { CityInfo } from '../types';
import { INDIAN_CITIES } from '../services/trafficEngine';

interface TopHeaderProps {
  activeCity: CityInfo;
  setActiveCity: (city: CityInfo) => void;
  showTraffic: boolean;
  setShowTraffic: (v: boolean) => void;
  showHeatmap: boolean;
  setShowHeatmap: (v: boolean) => void;
  showSatellite: boolean;
  setShowSatellite: (v: boolean) => void;
  showWeatherWidget: boolean;
  setShowWeatherWidget: (v: boolean) => void;
  showIncidents: boolean;
  setShowIncidents: (v: boolean) => void;
  showCameras: boolean;
  setShowCameras: (v: boolean) => void;
  showPolice: boolean;
  setShowPolice: (v: boolean) => void;
  showEV: boolean;
  setShowEV: (v: boolean) => void;
  showLandmarks: boolean;
  setShowLandmarks: (v: boolean) => void;
  showConstruction: boolean;
  setShowConstruction: (v: boolean) => void;
  currentTimeStr: string;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  activeCity,
  setActiveCity,
  showTraffic,
  setShowTraffic,
  showHeatmap,
  setShowHeatmap,
  showSatellite,
  setShowSatellite,
  showWeatherWidget,
  setShowWeatherWidget,
  showIncidents,
  setShowIncidents,
  showCameras,
  setShowCameras,
  showPolice,
  setShowPolice,
  showEV,
  setShowEV,
  showLandmarks,
  setShowLandmarks,
  showConstruction,
  setShowConstruction,
  currentTimeStr,
}) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showLayerMenu, setShowLayerMenu] = useState(false);

  return (
    <div className="fixed top-4 right-4 left-[420px] z-[400] flex items-center justify-between gap-4 pointer-events-none">
      {/* Top Floating Live Command Status Bar */}
      <div className="pointer-events-auto bg-white/95 backdrop-blur-2xl border border-slate-200/90 rounded-full shadow-material px-4 py-2 flex items-center gap-3">
        <div className="w-8 h-8 rounded-full bg-[#1A73E8] text-white flex items-center justify-center shrink-0 font-extrabold shadow-sm">
          <Navigation className="w-4 h-4 fill-white/20" />
        </div>

        {/* City Select Dropdown Quick Switcher */}
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#34A853] animate-pulse" />
          <div className="flex items-center gap-1">
            <select
              value={activeCity.id}
              onChange={(e) => {
                const found = INDIAN_CITIES.find((c) => c.id === e.target.value);
                if (found) setActiveCity(found);
              }}
              className="text-xs font-extrabold text-[#1A73E8] bg-blue-50/80 px-2.5 py-1 rounded-full border border-blue-200/80 cursor-pointer focus:outline-none hover:bg-blue-100/80 transition-all"
            >
              {INDIAN_CITIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.state})
                </option>
              ))}
            </select>
          </div>
          <span className="text-xs text-slate-500 font-mono font-bold hidden lg:inline">
            • {currentTimeStr} IST
          </span>
        </div>

        <div className="h-4 w-px bg-slate-200 mx-0.5 hidden sm:block" />

        {/* Live Indian Incident Alerts Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 text-slate-700 hover:bg-slate-100/80 rounded-full transition-all relative active:scale-95 cursor-pointer flex items-center gap-1"
            title="System Incident Alerts"
            aria-label="System Incident Alerts"
          >
            <Bell className="w-4 h-4 text-slate-800" />
            <span className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-[#EA4335] border-2 border-white" />
          </button>

          {showNotifications && (
            <div className="absolute top-full mt-3 left-0 w-80 bg-white/95 backdrop-blur-2xl border border-slate-200/90 rounded-2xl shadow-material-xl p-4 text-xs space-y-3 z-50 text-slate-800">
              <div className="flex items-center justify-between border-b pb-2 border-slate-100">
                <span className="font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-[#EA4335]" /> Live Network Alerts ({activeCity.name})
                </span>
                <span className="text-[10px] bg-red-100 text-red-700 font-extrabold px-2 py-0.5 rounded-full">
                  3 Active
                </span>
              </div>
              <div className="space-y-2 text-[11px] text-slate-700">
                <div className="p-2.5 bg-red-50/90 rounded-xl border border-red-200/80 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block text-red-900">Monsoon Waterlogging</span>
                    <span>Submerged underpass corridor. Diverting heavy vehicles.</span>
                  </div>
                </div>
                <div className="p-2.5 bg-amber-50/90 rounded-xl border border-amber-200/80 flex items-start gap-2">
                  <Construction className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block text-amber-900">Metro Line Extension</span>
                    <span>Left lane blocked for pillar girder installation.</span>
                  </div>
                </div>
                <div className="p-2.5 bg-purple-50/90 rounded-xl border border-purple-200/80 flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block text-purple-900">VIP Convoy Route</span>
                    <span>High priority security escort movement active.</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* TOP RIGHT SMART CITY LAYER TOGGLES */}
      <div className="pointer-events-auto flex items-center gap-2">
        {/* Smart City Layers Menu Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowLayerMenu(!showLayerMenu)}
            className="px-3 py-2 bg-white/95 backdrop-blur-2xl text-slate-800 hover:bg-slate-50 border border-slate-200/90 rounded-full shadow-material text-xs font-extrabold flex items-center gap-1.5 active:scale-95 cursor-pointer"
            title="Smart City Map Layers"
          >
            <Compass className="w-4 h-4 text-[#1A73E8]" />
            <span className="hidden sm:inline">Smart Layers</span>
          </button>

          {showLayerMenu && (
            <div className="absolute top-full mt-3 right-0 w-64 bg-white/95 backdrop-blur-2xl border border-slate-200/90 rounded-2xl shadow-material-xl p-3.5 space-y-2 z-50 text-slate-800 text-xs">
              <span className="font-extrabold text-slate-900 block text-[11px] uppercase tracking-wider border-b pb-1 border-slate-100">
                Layer Overlays
              </span>
              <div className="grid grid-cols-1 gap-1.5 pt-1">
                <button
                  onClick={() => setShowTraffic(!showTraffic)}
                  className={`flex items-center justify-between p-2 rounded-xl text-left font-bold transition-all ${
                    showTraffic ? 'bg-blue-50 text-[#1A73E8]' : 'hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Layers className="w-3.5 h-3.5" /> Traffic Flow
                  </span>
                  <span className="text-[10px] uppercase font-mono">{showTraffic ? 'ON' : 'OFF'}</span>
                </button>

                <button
                  onClick={() => setShowHeatmap(!showHeatmap)}
                  className={`flex items-center justify-between p-2 rounded-xl text-left font-bold transition-all ${
                    showHeatmap ? 'bg-amber-50 text-amber-700' : 'hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Flame className="w-3.5 h-3.5" /> Congestion Heatmap
                  </span>
                  <span className="text-[10px] uppercase font-mono">{showHeatmap ? 'ON' : 'OFF'}</span>
                </button>

                <button
                  onClick={() => setShowIncidents(!showIncidents)}
                  className={`flex items-center justify-between p-2 rounded-xl text-left font-bold transition-all ${
                    showIncidents ? 'bg-red-50 text-red-700' : 'hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <AlertTriangle className="w-3.5 h-3.5" /> Incidents & Events
                  </span>
                  <span className="text-[10px] uppercase font-mono">{showIncidents ? 'ON' : 'OFF'}</span>
                </button>

                <button
                  onClick={() => setShowConstruction(!showConstruction)}
                  className={`flex items-center justify-between p-2 rounded-xl text-left font-bold transition-all ${
                    showConstruction ? 'bg-orange-50 text-orange-700' : 'hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Construction className="w-3.5 h-3.5" /> Construction & Metro
                  </span>
                  <span className="text-[10px] uppercase font-mono">{showConstruction ? 'ON' : 'OFF'}</span>
                </button>

                <button
                  onClick={() => setShowCameras(!showCameras)}
                  className={`flex items-center justify-between p-2 rounded-xl text-left font-bold transition-all ${
                    showCameras ? 'bg-indigo-50 text-indigo-700' : 'hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Video className="w-3.5 h-3.5" /> ITMS AI Cameras
                  </span>
                  <span className="text-[10px] uppercase font-mono">{showCameras ? 'ON' : 'OFF'}</span>
                </button>

                <button
                  onClick={() => setShowPolice(!showPolice)}
                  className={`flex items-center justify-between p-2 rounded-xl text-left font-bold transition-all ${
                    showPolice ? 'bg-purple-50 text-purple-700' : 'hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <ShieldAlert className="w-3.5 h-3.5" /> Police Checkpoints
                  </span>
                  <span className="text-[10px] uppercase font-mono">{showPolice ? 'ON' : 'OFF'}</span>
                </button>

                <button
                  onClick={() => setShowEV(!showEV)}
                  className={`flex items-center justify-between p-2 rounded-xl text-left font-bold transition-all ${
                    showEV ? 'bg-emerald-50 text-emerald-700' : 'hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Zap className="w-3.5 h-3.5" /> EV Charging Stations
                  </span>
                  <span className="text-[10px] uppercase font-mono">{showEV ? 'ON' : 'OFF'}</span>
                </button>

                <button
                  onClick={() => setShowLandmarks(!showLandmarks)}
                  className={`flex items-center justify-between p-2 rounded-xl text-left font-bold transition-all ${
                    showLandmarks ? 'bg-teal-50 text-teal-700' : 'hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Building2 className="w-3.5 h-3.5" /> Key Landmarks
                  </span>
                  <span className="text-[10px] uppercase font-mono">{showLandmarks ? 'ON' : 'OFF'}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Quick Traffic Layer Button */}
        <button
          onClick={() => setShowTraffic(!showTraffic)}
          className={`p-2.5 rounded-full shadow-material border transition-all active:scale-95 cursor-pointer ${
            showTraffic
              ? 'bg-[#1A73E8] text-white border-[#1A73E8]'
              : 'bg-white/95 text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
          title="Toggle Traffic Layer"
          aria-label="Toggle Traffic Layer"
        >
          <Layers className="w-4 h-4" />
        </button>

        {/* Heatmap Toggle */}
        <button
          onClick={() => setShowHeatmap(!showHeatmap)}
          className={`p-2.5 rounded-full shadow-material border transition-all active:scale-95 cursor-pointer ${
            showHeatmap
              ? 'bg-[#FBBC04] text-slate-900 border-[#FBBC04]'
              : 'bg-white/95 text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
          title="Toggle Heatmap"
          aria-label="Toggle Heatmap"
        >
          <Flame className="w-4 h-4" />
        </button>

        {/* Satellite Map Toggle */}
        <button
          onClick={() => setShowSatellite(!showSatellite)}
          className={`p-2.5 rounded-full shadow-material border transition-all active:scale-95 cursor-pointer ${
            showSatellite
              ? 'bg-purple-600 text-white border-purple-600'
              : 'bg-white/95 text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
          title="Toggle Satellite Base Map"
          aria-label="Toggle Satellite Base Map"
        >
          <Globe className="w-4 h-4" />
        </button>

        {/* Weather Overlay Toggle */}
        <button
          onClick={() => setShowWeatherWidget(!showWeatherWidget)}
          className={`p-2.5 rounded-full shadow-material border transition-all active:scale-95 cursor-pointer ${
            showWeatherWidget
              ? 'bg-sky-500 text-white border-sky-500'
              : 'bg-white/95 text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
          title="Toggle Weather Widget"
          aria-label="Toggle Weather Widget"
        >
          <CloudRain className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
