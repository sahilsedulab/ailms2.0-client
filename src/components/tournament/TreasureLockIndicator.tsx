import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface TreasureLockIndicatorProps {
  cluesFound: number;
  cluesNeeded: number;
}

export const TreasureLockIndicator: React.FC<TreasureLockIndicatorProps> = ({
  cluesFound,
  cluesNeeded
}) => {
  const isUnlocked = cluesFound >= cluesNeeded;
  const remaining = cluesNeeded - cluesFound;

  return (
    <div className={`relative overflow-hidden bg-black/80 backdrop-blur-md border-b-2 border-r-2 rounded-br-2xl p-3 transition-all duration-500 shadow-2xl ${
      isUnlocked ? 'border-emerald-500/50 shadow-emerald-500/10' : 'border-amber-500/50 shadow-amber-500/10'
    }`}>
      
      {/* Background Animated Logic Grid */}
      <div className={`absolute inset-0 opacity-5 pointer-events-none ${isUnlocked ? 'bg-emerald-500' : 'bg-amber-500'}`} 
           style={{ maskImage: 'radial-gradient(circle, black 1px, transparent 1px)', maskSize: '8px 8px' }} />

      <div className="flex items-center gap-3 relative z-10">
        {/* Animated Lock Icon */}
        <motion.div 
          initial={false}
          animate={{ 
            scale: isUnlocked ? [1, 1.2, 1] : 1,
            rotate: isUnlocked ? [0, -10, 10, 0] : 0 
          }}
          className={`text-2xl filter drop-shadow-md`}
        >
          {isUnlocked ? '🔓' : '🔒'}
        </motion.div>

        <div className="flex flex-col flex-1">
          <div className={`font-black italic uppercase tracking-tighter text-[11px] ${
            isUnlocked ? 'text-emerald-400' : 'text-amber-400'
          }`}>
            {isUnlocked ? 'Vault Access' : 'Vault Protocol'}
          </div>
          
          <div className="flex items-center gap-2 mt-1.5">
            <div className="h-2 flex-1 bg-zinc-900 rounded-full overflow-hidden border border-white/5">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${(cluesFound / cluesNeeded) * 100}%` }}
                className={`h-full ${isUnlocked ? 'bg-emerald-500 shadow-[0_0_8px_#10b981]' : 'bg-amber-500 shadow-[0_0_8px_#f59e0b]'}`}
              />
            </div>
            <span className="text-[10px] font-mono font-bold text-white tabular-nums">
              {cluesFound}<span className="opacity-40">/{cluesNeeded}</span>
            </span>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {!isUnlocked && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="mt-2.5 pt-2.5 border-t border-white/5"
          >
            <div className="flex items-center gap-2 text-[9px] font-black text-amber-200/60 uppercase tracking-widest italic animate-pulse">
              <span className="w-1 h-1 bg-amber-500 rounded-full" />
              Required: {remaining} Key{remaining !== 1 ? 's' : ''}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edge Decorator */}
      <div className={`absolute top-0 right-0 w-6 h-6 border-t border-r rounded-tr-xl opacity-20 ${
        isUnlocked ? 'border-emerald-400' : 'border-amber-400'
      }`} />
    </div>
  );
};