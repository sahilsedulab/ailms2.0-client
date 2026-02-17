import React from 'react';
import { motion } from 'framer-motion';

interface ProgressTrackerProps {
  cluesFound: number;
  totalClues: number;
  score: number;
}

export const ProgressTracker: React.FC<ProgressTrackerProps> = ({
  cluesFound,
  totalClues,
  score
}) => {
  const progress = (cluesFound / totalClues) * 100;
  const isTreasureUnlocked = cluesFound >= 3; // Skill-based mechanic

  return (
    <div className="bg-black/80 border-b-2 border-l-2 border-purple-500/30 rounded-bl-2xl p-2.5 backdrop-blur-md shadow-2xl relative overflow-hidden">
      {/* Subtle Background Grid for "Radar" vibe */}
      <div className="absolute inset-0 opacity-10 pointer-events-none bg-[linear-gradient(rgba(168,85,247,0.1)_1px,transparent_1px),linear-gradient(90deg,rgba(168,85,247,0.1)_1px,transparent_1px)] bg-[size:10px_10px]" />

      <div className="flex items-center justify-between mb-2.5 relative z-10">
        <div className="flex items-center gap-2">
          <span className={`text-purple-400 text-sm ${cluesFound > 0 ? 'animate-pulse' : ''}`}>🔍</span>
          <span className="font-black text-purple-500 text-[9px] uppercase tracking-[0.15em]">Intel Collection</span>
        </div>
        <div className="text-right">
          <span className="font-black text-purple-400 text-sm tabular-nums italic">
            {cluesFound} <span className="text-zinc-600">/ {totalClues}</span>
          </span>
        </div>
      </div>

      {/* Progress Bar with "Scanner" Glow */}
      <div className="relative w-full h-2.5 bg-zinc-900 rounded-full border border-white/5 overflow-hidden mb-2.5">
        <motion.div 
          className="h-full bg-gradient-to-r from-purple-600 to-fuchsia-400 relative"
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 1, ease: "easeOut" }}
          style={{
            boxShadow: cluesFound > 0 ? '0 0 12px rgba(168, 85, 247, 0.6)' : 'none'
          }}
        >
          {/* Internal Shimmer */}
          <div className="absolute inset-0 bg-white/20 opacity-30 animate-[shimmer_2s_infinite_linear]" />
        </motion.div>
      </div>

      {/* Footer Stats */}
      <div className="flex justify-between items-end relative z-10">
        <div className="flex flex-col">
          <span className="text-[8px] font-black text-zinc-500 uppercase tracking-widest mb-1">Total Earnings</span>
          <span className="text-lg font-black text-white italic tabular-nums leading-none">
            {score.toLocaleString()} <span className="text-[9px] text-purple-400 not-italic">PTS</span>
          </span>
        </div>

        {/* Dynamic Status Indicator */}
        <div className="text-right flex flex-col items-end">
          <span className={`text-[8px] font-black uppercase italic ${isTreasureUnlocked ? 'text-cyan-400' : 'text-zinc-600'}`}>
            {isTreasureUnlocked ? 'Treasure Localized' : 'Scanning Field...'}
          </span>
          <div className={`w-12 h-1 mt-1 rounded-full ${isTreasureUnlocked ? 'bg-cyan-400 shadow-[0_0_6px_#22d3ee]' : 'bg-zinc-800'}`} />
        </div>
      </div>

      <style>{`
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
      `}</style>
    </div>
  );
};