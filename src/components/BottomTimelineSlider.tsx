import React, { useState, useEffect } from 'react';
import { Clock, Play, Pause, RotateCcw } from 'lucide-react';

interface BottomTimelineSliderProps {
  selectedOffsetMin: number;
  setSelectedOffsetMin: (offset: number) => void;
}

export const BottomTimelineSlider: React.FC<BottomTimelineSliderProps> = ({
  selectedOffsetMin,
  setSelectedOffsetMin,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);

  const timeSteps = [
    { label: 'Now', offset: 0 },
    { label: '+30m', offset: 30 },
    { label: '+1h', offset: 60 },
    { label: '+2h', offset: 120 },
    { label: '+6h', offset: 360 },
    { label: '+12h', offset: 720 },
    { label: '+24h', offset: 1440 },
  ];

  const getTargetTimeStr = (offsetMin: number) => {
    const d = new Date();
    d.setMinutes(d.getMinutes() + offsetMin);
    return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }) + ' IST';
  };

  // Playback loop over preset steps
  useEffect(() => {
    if (!isPlaying) return;

    const interval = setInterval(() => {
      setSelectedOffsetMin((prev) => {
        const offsets = timeSteps.map((s) => s.offset);
        const currentIndex = offsets.indexOf(prev);
        if (currentIndex === -1 || currentIndex >= offsets.length - 1) {
          return 0; // Loop back to start
        }
        return offsets[currentIndex + 1];
      });
    }, 1500);

    return () => clearInterval(interval);
  }, [isPlaying, setSelectedOffsetMin]);

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[400] w-full max-w-xl px-4 pointer-events-none">
      <div className="pointer-events-auto bg-white/95 backdrop-blur-2xl border border-slate-200/80 rounded-[20px] shadow-material-lg p-3.5 space-y-2 text-slate-800">
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className="w-7 h-7 rounded-xl bg-[#1A73E8] text-white hover:bg-[#1557B0] flex items-center justify-center font-bold shadow-sm transition-all active:scale-95 cursor-pointer"
              title={isPlaying ? 'Pause Simulation' : 'Play Simulation'}
              aria-label={isPlaying ? 'Pause Simulation' : 'Play Simulation'}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5 fill-white" /> : <Play className="w-3.5 h-3.5 fill-white ml-0.5" />}
            </button>
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#1A73E8]" />
              <span className="font-extrabold text-slate-900">
                Traffic Horizon Forecast
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono text-slate-500 font-bold">
              Target Time:
            </span>
            <span className="font-mono font-extrabold text-xs text-[#1A73E8] bg-blue-50/80 px-2.5 py-0.5 rounded-lg border border-blue-200/80 shadow-2xs">
              {getTargetTimeStr(selectedOffsetMin)}
            </span>
          </div>
        </div>

        {/* Timeline Slider Track */}
        <div className="space-y-1.5 pt-1">
          <input
            type="range"
            min="0"
            max="1440"
            step="30"
            value={selectedOffsetMin}
            onChange={(e) => {
              setIsPlaying(false);
              setSelectedOffsetMin(Number(e.target.value));
            }}
            className="w-full accent-[#1A73E8] bg-slate-200/90 h-2 rounded-lg appearance-none cursor-pointer"
          />

          {/* Quick Preset Pills */}
          <div className="flex items-center justify-between gap-1 pt-1">
            {timeSteps.map((step) => {
              const isSelected = selectedOffsetMin === step.offset;
              return (
                <button
                  key={step.offset}
                  onClick={() => {
                    setIsPlaying(false);
                    setSelectedOffsetMin(step.offset);
                  }}
                  className={`py-1 px-3 rounded-xl text-[11px] font-extrabold transition-all cursor-pointer active:scale-95 ${
                    isSelected
                      ? 'bg-[#1A73E8] text-white shadow-sm scale-105'
                      : 'bg-slate-100/80 text-slate-600 hover:bg-slate-200/80'
                  }`}
                >
                  {step.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

