import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface AncientCurseProps {
  children: React.ReactNode;
  timeLimit?: number; // seconds
  onTimerExpire?: () => void;
  isActive?: boolean;
}

/**
 * Level 2: Ancient Curse
 * A timer counts down, and if it expires, answer options start swapping positions
 */
export const AncientCurse: React.FC<AncientCurseProps> = ({ 
  children, 
  timeLimit = 10,
  onTimerExpire,
  isActive = true
}) => {
  const [timeLeft, setTimeLeft] = useState(timeLimit);
  const [isCursed, setIsCursed] = useState(false);

  useEffect(() => {
    if (!isActive) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setIsCursed(true);
          onTimerExpire?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isActive, onTimerExpire]);

  const progress = (timeLeft / timeLimit) * 100;
  const isWarning = timeLeft <= 10;
  const isCritical = timeLeft <= 5;

  return (
    <div className="relative w-full h-full">
      {children}
      
      {/* Timer Display */}
      <AnimatePresence>
        {isActive && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="absolute top-4 right-4 z-50"
          >
            <div className={`relative ${isCursed ? 'animate-pulse' : ''}`}>
              {/* Circular timer */}
              <svg width="80" height="80" className="transform -rotate-90">
                {/* Background circle */}
                <circle
                  cx="40"
                  cy="40"
                  r="35"
                  fill="none"
                  stroke="rgba(255,255,255,0.1)"
                  strokeWidth="6"
                />
                {/* Progress circle */}
                <motion.circle
                  cx="40"
                  cy="40"
                  r="35"
                  fill="none"
                  stroke={isCursed ? '#dc2626' : isCritical ? '#f59e0b' : isWarning ? '#eab308' : '#10b981'}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={`${2 * Math.PI * 35}`}
                  strokeDashoffset={`${2 * Math.PI * 35 * (1 - progress / 100)}`}
                  animate={isCritical ? { 
                    strokeWidth: [6, 8, 6],
                    filter: ['drop-shadow(0 0 0px rgba(245, 158, 11, 0))', 'drop-shadow(0 0 10px rgba(245, 158, 11, 0.8))', 'drop-shadow(0 0 0px rgba(245, 158, 11, 0))']
                  } : {}}
                  transition={{ duration: 1, repeat: isCritical ? Infinity : 0 }}
                />
              </svg>
              
              {/* Time text */}
              <div className="absolute inset-0 flex items-center justify-center">
                <motion.span
                  className={`text-2xl font-black ${isCursed ? 'text-red-500' : isCritical ? 'text-orange-500' : isWarning ? 'text-yellow-500' : 'text-green-500'}`}
                  animate={isCritical ? { scale: [1, 1.2, 1] } : {}}
                  transition={{ duration: 0.5, repeat: isCritical ? Infinity : 0 }}
                >
                  {timeLeft}
                </motion.span>
              </div>
            </div>
            
            {/* Curse warning */}
            {isCursed && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 whitespace-nowrap"
              >
                <span className="text-red-500 text-xs font-bold animate-pulse">
                  ⚠️ CURSED!
                </span>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Curse effect overlay */}
      <AnimatePresence>
        {isCursed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.3, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="absolute inset-0 pointer-events-none z-40"
            style={{
              background: 'radial-gradient(circle, rgba(220, 38, 38, 0.2) 0%, transparent 70%)'
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

/**
 * Hook to shuffle answer positions when cursed
 */
export const useAncientCurse = (isCursed: boolean, answerCount: number) => {
  const [positions, setPositions] = useState<number[]>([]);

  useEffect(() => {
    // Initialize positions
    setPositions(Array.from({ length: answerCount }, (_, i) => i));
  }, [answerCount]);

  useEffect(() => {
    if (!isCursed) return;

    // Shuffle positions every 3 seconds when cursed
    const interval = setInterval(() => {
      setPositions((prev) => {
        const newPositions = [...prev];
        // Fisher-Yates shuffle
        for (let i = newPositions.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [newPositions[i], newPositions[j]] = [newPositions[j], newPositions[i]];
        }
        return newPositions;
      });
    }, 3000);

    return () => clearInterval(interval);
  }, [isCursed]);

  return positions;
};
