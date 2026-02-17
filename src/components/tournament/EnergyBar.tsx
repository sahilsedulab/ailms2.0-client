import React from 'react';

// Unified interface to clean up type warnings
interface EnergyBarProps {
  energy: number;
  isExhausted?: boolean;
}

export const EnergyBar: React.FC<EnergyBarProps> = ({ energy, isExhausted = false }) => {
  // Determine color and glow intensity based on current energy percentage
  const getEnergyStatus = (val: number) => {
    if (isExhausted) return { color: '#ef4444', shadow: 'rgba(239, 68, 68, 0.8)', label: 'RECOVERING...' }; // Pulsing Red
    if (val > 50) return { color: '#22d3ee', shadow: 'rgba(34, 211, 238, 0.5)', label: 'OPTIMAL' }; // Cyan
    if (val > 20) return { color: '#fbbf24', shadow: 'rgba(251, 191, 36, 0.5)', label: 'STAMINA LOW' }; // Yellow/Amber
    return { color: '#ef4444', shadow: 'rgba(239, 68, 68, 0.5)', label: 'CRITICAL DRAIN' }; // Red
  };

  const status = getEnergyStatus(energy);

  return (
    <div className="bg-black/80 border-b-2 border-r-2 border-cyan-500/30 rounded-br-2xl p-2.5 backdrop-blur-md shadow-2xl">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className={`text-cyan-400 text-sm ${isExhausted ? 'animate-pulse' : ''}`}>⚡</span>
          <span className="font-black text-blue-500 text-[9px] uppercase tracking-[0.15em]">Core Stability</span>
        </div>
        <span 
          className={`font-black text-sm tabular-nums ${isExhausted ? 'animate-pulse' : ''}`}
          style={{ color: status.color, textShadow: `0 0 6px ${status.shadow}` }}
        >
          {Math.round(energy)}%
        </span>
      </div>

      {/* Main Bar Container with shimmer effect */}
      <div className="relative w-full h-3 bg-gray-900 rounded-full border border-white/5 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent animate-shimmer pointer-events-none" />
        
        {/* Progress Fill with neon glow */}
        <div 
          className={`h-full transition-all duration-1000 ease-out relative ${isExhausted ? 'animate-pulse' : ''}`}
          style={{
            width: `${energy}%`,
            backgroundColor: status.color,
            boxShadow: `0 0 12px ${status.shadow}`,
          }}
        >
          <div className="absolute top-0 left-0 w-full h-[1px] bg-white/40" />
        </div>
      </div>

      {/* Status Alert Footer showing speed penalties */}
      <div className="mt-2 flex justify-between items-center h-4">
        <span className={`text-[8px] font-bold uppercase tracking-tighter ${isExhausted ? 'text-red-400 animate-pulse' : 'text-gray-500'}`}>
          {status.label}
        </span>
        {energy < 30 && !isExhausted && (
          <div className="flex items-center gap-1 animate-bounce">
            <span className="w-1 h-1 bg-red-500 rounded-full" />
            <span className="text-[9px] font-black text-red-400 uppercase italic">
              Speed Penalized
            </span>
          </div>
        )}
        {isExhausted && (
          <div className="flex items-center gap-1">
            <span className="text-[9px] font-black text-red-400 uppercase italic animate-pulse">
              Need 20% to Move
            </span>
          </div>
        )}
      </div>

      <style>{`
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        .animate-shimmer {
          animation: shimmer 2s infinite linear;
        }
      `}</style>
    </div>
  );
};