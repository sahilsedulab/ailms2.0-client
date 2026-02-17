import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { LeaderboardEntry } from '@/api/tournamentApi';

interface LeaderboardProps {
  entries: LeaderboardEntry[];
  isConnected: boolean;
}

export const Leaderboard: React.FC<LeaderboardProps> = ({ entries, isConnected }) => {
  const safeEntries = Array.isArray(entries) ? entries : [];
  
  return (
    <div className="w-80 h-full bg-zinc-950/90 backdrop-blur-xl border-l border-cyan-500/30 p-6 overflow-y-auto shadow-[inset_-10px_0_30px_rgba(0,0,0,0.5)]">
      {/* Header Section */}
      <div className="mb-8 border-b border-zinc-800 pb-4">
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-3xl font-black text-white italic uppercase tracking-tighter">
            Live <span className="text-cyan-400">Rankings</span>
          </h2>
          <div className="flex flex-col items-end">
             <div className={`w-2.5 h-2.5 rounded-full ${isConnected ? 'bg-cyan-400 shadow-[0_0_10px_#22d3ee]' : 'bg-red-500'} animate-pulse`} />
          </div>
        </div>
        <div className="flex justify-between items-center">
          <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">
            {isConnected ? 'System Online' : 'Connection Lost'}
          </p>
          <span className="text-[10px] text-cyan-400/50 font-mono">v2.0.4</span>
        </div>
      </div>

      {/* Entries List */}
      <div className="space-y-4">
        <AnimatePresence mode="popLayout">
          {safeEntries.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-20 border-2 border-dashed border-zinc-800 rounded-2xl"
            >
              <p className="text-5xl mb-4 grayscale opacity-50">🏆</p>
              <p className="text-zinc-500 text-xs font-bold uppercase tracking-widest">Awaiting Participants</p>
            </motion.div>
          ) : (
            safeEntries.map((entry, index) => {
              const isFirst = index === 0;
              const isSecond = index === 1;
              const isThird = index === 2;

              return (
                <motion.div
                  key={`${entry.studentName}-${entry.score}-${index}`}
                  layout
                  initial={{ opacity: 0, x: 30 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  className={`relative p-4 rounded-xl border-l-4 transition-all duration-300 group ${
                    isFirst 
                      ? 'bg-gradient-to-r from-yellow-500/20 to-transparent border-yellow-500 shadow-[0_0_20px_rgba(234,179,8,0.1)]' 
                      : isSecond 
                      ? 'bg-gradient-to-r from-zinc-400/10 to-transparent border-zinc-400' 
                      : isThird 
                      ? 'bg-gradient-to-r from-orange-700/20 to-transparent border-orange-700' 
                      : 'bg-zinc-900/40 border-zinc-700 hover:bg-zinc-900/60'
                  }`}
                >
                  {/* Rank Indicator */}
                  <div className={`absolute -top-2 -left-3 w-7 h-7 rounded-md rotate-3 flex items-center justify-center font-black text-xs shadow-lg ${
                    isFirst ? 'bg-yellow-500 text-black' : 
                    isSecond ? 'bg-zinc-400 text-black' : 
                    isThird ? 'bg-orange-700 text-white' : 
                    'bg-zinc-800 text-zinc-400'
                  }`}>
                    {index + 1}
                  </div>

                  {/* Content Layout */}
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <p className={`font-black uppercase tracking-tight truncate max-w-[140px] ${
                        isFirst ? 'text-yellow-400' : 
                        isSecond ? 'text-zinc-200' : 
                        isThird ? 'text-orange-400' : 
                        'text-zinc-300 group-hover:text-white'
                      }`}>
                        {entry.studentName}
                      </p>
                      <p className={`text-2xl font-black italic tabular-nums leading-none ${
                        isFirst ? 'text-yellow-500' : 
                        isSecond ? 'text-zinc-300' : 
                        isThird ? 'text-orange-500' : 
                        'text-cyan-400'
                      }`}>
                        {entry.score}
                      </p>
                    </div>
                    
                    <div className="flex justify-between items-center">
                      <span className="text-[9px] text-zinc-600 font-bold uppercase tracking-tighter">
                        {entry.completedAt ? 'Mission Complete' : 'Active Field Data'}
                      </span>
                      {entry.completedAt && (
                        <p className="text-[9px] text-zinc-500 font-mono">
                          {new Date(entry.completedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Winner Visuals */}
                  {isFirst && (
                    <motion.div
                      animate={{ scale: [1, 1.1, 1] }}
                      transition={{ duration: 2, repeat: Infinity }}
                      className="absolute -right-1 -top-2 text-xl filter drop-shadow-[0_0_5px_rgba(234,179,8,0.5)]"
                    >
                      🏆
                    </motion.div>
                  )}
                </motion.div>
              );
            })
          )}
        </AnimatePresence>
      </div>

      {/* System Footer */}
      <div className="mt-8 pt-4 border-t border-zinc-900 flex flex-col gap-2">
        <p className="text-[9px] text-zinc-700 text-center font-black uppercase tracking-[0.3em]">
          Top 10 High-Command Data
        </p>
        <div className="h-1 w-full bg-zinc-900 rounded-full overflow-hidden">
          <motion.div 
            animate={{ x: [-80, 240] }}
            transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
            className="h-full w-20 bg-gradient-to-r from-transparent via-cyan-500/40 to-transparent"
          />
        </div>
      </div>
    </div>
  );
};