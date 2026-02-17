import React from 'react';

interface ProximityIndicatorProps {
  proximityData: {
    signalStrength: number;
    cluesFound: number;
    treasureLocked: boolean;
    nearestNode: {
      type: string;
      direction: string;
      distance: number;
    } | null;
  } | null;
  signalColor: string;
  pulseSpeed: number;
}

export const ProximityIndicator: React.FC<ProximityIndicatorProps> = ({
  proximityData,
  signalColor,
  pulseSpeed
}) => {
  if (!proximityData) return null;

  return (
    <div className="bg-black/80 border-b-2 border-r-2 border-emerald-500/30 rounded-br-2xl p-3 backdrop-blur-md shadow-2xl relative overflow-hidden">
      {/* Animated Radar Scanning Sweep */}
      <div className="absolute top-0 left-0 w-full h-[1px] bg-emerald-500/20 animate-radar-sweep pointer-events-none" />

      {/* Header with Pulsing Signal */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="relative">
            <div 
              className="w-2.5 h-2.5 rounded-full relative z-10"
              style={{
                backgroundColor: signalColor,
                boxShadow: `0 0 12px ${signalColor}`
              }}
            />
            <div 
              className="absolute inset-0 rounded-full animate-ping opacity-75"
              style={{ 
                backgroundColor: signalColor,
                animationDuration: `${pulseSpeed}s` 
              }}
            />
          </div>
          <span className="font-black text-green-500 text-[9px] uppercase tracking-[0.15em]">Signal Link</span>
        </div>
        <span 
          className="font-black text-sm tabular-nums italic"
          style={{ color: signalColor, textShadow: `0 0 8px ${signalColor}44` }}
        >
          {proximityData.signalStrength}%
        </span>
      </div>
      
      {/* Nearest Node Telemetry */}
      {proximityData.nearestNode && (
        <div className="space-y-2 mb-2.5 bg-white/5 p-2 rounded-lg border border-white/5">
          <div className="flex justify-between items-center">
            <span className="text-[8px] font-bold text-zinc-500 uppercase italic">Nearest Object</span>
            <span className="text-[9px] font-black text-emerald-400 uppercase tracking-tighter">
              {proximityData.nearestNode.type}
            </span>
          </div>
          
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="bg-black/40 p-1.5 rounded border border-white/5">
              <div className="text-[7px] text-zinc-600 font-bold uppercase mb-0.5">Bearing</div>
              <div className="text-[10px] text-orange-500 font-mono font-bold uppercase">
                {proximityData.nearestNode.direction}
              </div>
            </div>
            <div className="bg-black/40 p-1.5 rounded border border-white/5">
              <div className="text-[7px] text-zinc-600 font-bold uppercase mb-0.5">Range</div>
              <div className="text-[10px] text-orange-500 font-mono font-bold uppercase tabular-nums">
                {Math.round(proximityData.nearestNode.distance)}m
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Strategic Lock Status */}
      {proximityData.treasureLocked && (
        <div className="mt-2 py-2 px-2.5 bg-amber-900/20 border border-amber-500/30 rounded-lg flex items-center gap-2 animate-pulse">
          <span className="text-sm">🔒</span>
          <div className="flex flex-col">
            <span className="text-[8px] font-black text-amber-400 uppercase leading-none mb-0.5">Target Locked</span>
            <span className="text-[9px] text-amber-200/70 font-bold">
               {proximityData.cluesFound} of 3 Intel Keys
            </span>
          </div>
        </div>
      )}

      <style>{`
        @keyframes radar-sweep {
          0% { transform: translateY(0); opacity: 0; }
          50% { opacity: 1; }
          100% { transform: translateY(100px); opacity: 0; }
        }
        .animate-radar-sweep {
          animation: radar-sweep 3s infinite linear;
        }
      `}</style>
    </div>
  );
};