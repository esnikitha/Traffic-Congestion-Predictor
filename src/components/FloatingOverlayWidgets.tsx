import React from 'react';
import { WeatherScenario } from '../types';
import { CloudRain, Wind, Eye, Thermometer } from 'lucide-react';

interface FloatingOverlayWidgetsProps {
  showWeatherWidget: boolean;
  scenario: WeatherScenario;
}

export const FloatingOverlayWidgets: React.FC<FloatingOverlayWidgetsProps> = ({
  showWeatherWidget,
  scenario,
}) => {
  return (
    <>
      {/* Top Right Floating Smart Insights Panel (Command Center Metrics) */}
      <div className="fixed top-20 right-4 z-[400] flex flex-col gap-3.5 pointer-events-none max-w-xs w-full items-end">
        {/* Floating Weather Overlay Widget */}
        {showWeatherWidget && (
          <div className="pointer-events-auto bg-white/95 backdrop-blur-2xl border border-slate-200/80 rounded-2xl shadow-material-lg p-3.5 space-y-2.5 text-xs w-72 text-slate-800 transition-all">
            <div className="flex items-center justify-between border-b pb-2 border-slate-100">
              <span className="font-extrabold text-slate-900 flex items-center gap-1.5">
                <CloudRain className="w-4 h-4 text-[#1A73E8]" /> Weather Impact
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-50 text-[#1A73E8] border border-blue-200/60">
                {scenario.condition}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
              <div className="flex items-center gap-1.5 text-slate-700 bg-slate-50 p-1.5 rounded-lg border border-slate-100">
                <Thermometer className="w-3.5 h-3.5 text-amber-500" />
                <span className="font-extrabold">{scenario.temperatureC}°C</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-700 bg-slate-50 p-1.5 rounded-lg border border-slate-100">
                <CloudRain className="w-3.5 h-3.5 text-[#1A73E8]" />
                <span className="font-extrabold">{scenario.precipitationMm} mm</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-700 bg-slate-50 p-1.5 rounded-lg border border-slate-100">
                <Eye className="w-3.5 h-3.5 text-purple-500" />
                <span className="font-extrabold">{scenario.visibilityKm} km</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-700 bg-slate-50 p-1.5 rounded-lg border border-slate-100">
                <Wind className="w-3.5 h-3.5 text-emerald-500" />
                <span className="font-extrabold">{scenario.windSpeedKmh} km/h</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Floating Traffic Density Legend (Bottom Right above zoom) */}
      <div className="fixed bottom-28 right-20 z-[400] hidden sm:block pointer-events-none">
        <div className="pointer-events-auto bg-white/95 backdrop-blur-2xl border border-slate-200/80 rounded-2xl shadow-material p-3 text-xs space-y-2 text-slate-800">
          <span className="font-extrabold text-slate-800 block text-[11px] uppercase tracking-wider">
            Traffic Congestion Legend
          </span>
          <div className="flex items-center gap-2.5 text-[11px]">
            <span className="flex items-center gap-1.5 text-emerald-700 font-extrabold">
              <span className="w-2.5 h-2.5 rounded-full bg-[#34A853]" /> Free Flow
            </span>
            <span className="flex items-center gap-1.5 text-amber-700 font-extrabold">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FBBC04]" /> Moderate
            </span>
            <span className="flex items-center gap-1.5 text-orange-600 font-extrabold">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FA7B17]" /> Heavy
            </span>
            <span className="flex items-center gap-1.5 text-red-600 font-extrabold">
              <span className="w-2.5 h-2.5 rounded-full bg-[#EA4335]" /> Severe
            </span>
          </div>
        </div>
      </div>
    </>
  );
};
