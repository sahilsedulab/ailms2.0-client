import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface TournamentHUDProps {
  score: number;
  startTime: string;
  endTime?: string;
  status: 'SCHEDULED' | 'ACTIVE' | 'COMPLETED';
  events: Array<{ id: string; message: string; type: 'info' | 'warning' | 'success' | 'danger' }>;
}

export const TournamentHUD: React.FC<TournamentHUDProps> = ({ 
  score, 
  startTime, 
  endTime,
  status, 
  events 
}) => {
  const [timeRemaining, setTimeRemaining] = useState<string>('');
  const [scoreChange, setScoreChange] = useState<number | null>(null);
  const [prevScore, setPrevScore] = useState(score);

  // Time Calculation Logic
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date().getTime();
      const start = new Date(startTime).getTime();
      
      if (status === 'SCHEDULED') {
        const diff = start - now;
        if (diff > 0) {
          const hours = Math.floor(diff / (1000 * 60 * 60));
          const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
          const seconds = Math.floor((diff % (1000 * 60)) / 1000);
          setTimeRemaining(`${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
        }
      } else if (status === 'ACTIVE') {
        const end = start + (60 * 60 * 1000); // 60-minute duration
        const diff = end - now;
        if (diff > 0) {
          const minutes = Math.floor(diff / (1000 * 60));
          const seconds = Math.floor((diff % (1000 * 60)) / 1000);
          setTimeRemaining(`${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
        } else {
          setTimeRemaining('00:00');
        }
      } else {
        setTimeRemaining('--:--');
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [startTime, endTime, status]);

  // Score Animation Logic
  useEffect(() => {
    if (score !== prevScore) {
      const change = score - prevScore;
      setScoreChange(change);
      setPrevScore(score);
      setTimeout(() => setScoreChange(null), 2000);
    }
  }, [score, prevScore]);

  return (
    <>
      {/* Tactical Timer - Top Center */}
      <motion.div
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        className="absolute top-0 left-1/2 transform -translate-x-1/2 z-[100]"
      >
        <div className="bg-black/80 backdrop-blur-xl px-10 py-4 border-b-2 border-x-2 border-cyan-500 rounded-b-3xl shadow-[0_0_30px_rgba(34,211,238,0.2)]">
          <div className="flex flex-col items-center">
            <span className="text-[10px] font-black text-cyan-400 uppercase tracking-[0.4em] mb-1">
              {status === 'SCHEDULED' ? 'System Boot' : status === 'ACTIVE' ? 'Field Time' : 'Mission Over'}
            </span>
            <div className="flex items-center gap-3">
              <span className="text-3xl font-black text-white font-mono tabular-nums tracking-tighter">
                {timeRemaining}
              </span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Credit Counter - Top Right */}
      <motion.div
        initial={{ x: 100 }}
        animate={{ x: 0 }}
        className="absolute top-6 right-6 z-[100]"
      >
        <div className="bg-black/90 backdrop-blur-md px-6 py-4 rounded-2xl border-r-4 border-yellow-500 shadow-2xl flex items-center gap-5">
          <div className="flex flex-col items-end">
            <span className="text-[10px] text-yellow-500 font-black uppercase tracking-widest">Score Credits</span>
            <span className="text-4xl font-black text-white italic tabular-nums drop-shadow-[0_0_10px_rgba(234,179,8,0.4)]">
              {score.toLocaleString()}
            </span>
          </div>
          <div className="w-10 h-10 bg-yellow-500 rounded-lg flex items-center justify-center text-black text-xl">⭐</div>
        </div>

        {/* Floating Score Popup */}
        <AnimatePresence>
          {scoreChange !== null && (
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.5 }}
              animate={{ opacity: 1, y: -60, scale: 1.2 }}
              exit={{ opacity: 0 }}
              className={`absolute -bottom-10 right-0 text-3xl font-black italic ${
                scoreChange > 0 ? 'text-green-400' : 'text-red-500'
              }`}
              style={{ textShadow: `0 0 20px ${scoreChange > 0 ? '#4ade80' : '#ef4444'}` }}
            >
              {scoreChange > 0 ? `+${scoreChange}` : scoreChange}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Field Intel (Event Log) - Bottom Left */}
      <motion.div
        initial={{ x: -100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="absolute bottom-8 left-8 z-[100] w-72"
      >
        <div className="bg-black/80 backdrop-blur-xl rounded-2xl border-l-4 border-cyan-500 shadow-2xl overflow-hidden">
          <div className="bg-white/5 px-4 py-2 border-b border-white/10 flex justify-between items-center">
            <span className="text-[10px] text-cyan-400 uppercase font-black tracking-widest italic">
              Field Intelligence
            </span>
            <div className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse shadow-[0_0_5px_#22d3ee]" />
          </div>
          
          <div className="p-3 space-y-2 max-h-40 overflow-y-auto custom-scrollbar">
            <AnimatePresence mode="popLayout">
              {events.slice(-4).reverse().map((event) => (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  className={`text-[10px] p-2 rounded-lg font-bold border flex gap-2 ${
                    event.type === 'success' ? 'text-green-400 bg-green-500/10 border-green-500/20' :
                    event.type === 'warning' ? 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20' :
                    event.type === 'danger' ? 'text-red-400 bg-red-500/10 border-red-500/20' :
                    'text-cyan-100 bg-white/5 border-white/10'
                  }`}
                >
                  <span className="opacity-50 font-mono">[{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}]</span>
                  <span className="uppercase tracking-tight truncate">{event.message}</span>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
    </>
  );
};