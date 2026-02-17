import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface MirageEffectProps {
  options: string[];
  correctAnswer: number;
  onOptionsReady?: (visibleIndices: number[]) => void;
}

/**
 * Level 3: Mirage Effect
 * Two of the four answers are "mirages" that fade away, leaving only real options
 */
export const MirageEffect: React.FC<MirageEffectProps> = ({ 
  options, 
  correctAnswer,
  onOptionsReady 
}) => {
  const [mirageIndices, setMirageIndices] = useState<number[]>([]);
  const [fadedMirages, setFadedMirages] = useState<Set<number>>(new Set());

  useEffect(() => {
    // Select 2 random indices (excluding correct answer) to be mirages
    const availableIndices = options
      .map((_, i) => i)
      .filter(i => i !== correctAnswer);
    
    const shuffled = [...availableIndices].sort(() => Math.random() - 0.5);
    const mirages = shuffled.slice(0, 2);
    
    setMirageIndices(mirages);
    setFadedMirages(new Set());

    // Fade mirages one by one
    mirages.forEach((index, i) => {
      setTimeout(() => {
        setFadedMirages(prev => new Set([...prev, index]));
      }, 3000 + i * 2000); // First at 3s, second at 5s
    });

    // Notify when all mirages have faded
    setTimeout(() => {
      const visibleIndices = options
        .map((_, i) => i)
        .filter(i => !mirages.includes(i));
      onOptionsReady?.(visibleIndices);
    }, 7000);
  }, [options, correctAnswer, onOptionsReady]);

  const isMirage = (index: number) => mirageIndices.includes(index);
  const hasFaded = (index: number) => fadedMirages.has(index);

  return (
    <div className="space-y-3">
      <AnimatePresence mode="popLayout">
        {options.map((option, index) => {
          const mirage = isMirage(index);
          const faded = hasFaded(index);

          return (
            <motion.div
              key={index}
              layout
              initial={{ opacity: 1, scale: 1 }}
              animate={{ 
                opacity: faded ? 0 : mirage ? [1, 0.7, 1, 0.7, 1] : 1,
                scale: faded ? 0.8 : 1,
                filter: mirage && !faded ? [
                  'blur(0px) brightness(1)',
                  'blur(2px) brightness(1.2)',
                  'blur(0px) brightness(1)',
                  'blur(2px) brightness(1.2)',
                  'blur(0px) brightness(1)'
                ] : 'blur(0px) brightness(1)'
              }}
              exit={{ opacity: 0, scale: 0.5, height: 0, marginBottom: 0 }}
              transition={{ 
                opacity: { duration: faded ? 1 : 2, repeat: mirage && !faded ? Infinity : 0 },
                filter: { duration: 2, repeat: mirage && !faded ? Infinity : 0 },
                layout: { duration: 0.3 }
              }}
              className="relative"
            >
              <button
                disabled={faded}
                className={`w-full p-4 rounded-xl text-left transition-all ${
                  faded 
                    ? 'pointer-events-none' 
                    : mirage
                    ? 'bg-gradient-to-r from-yellow-900/30 to-orange-900/30 border-2 border-yellow-500/30 hover:border-yellow-500/50'
                    : 'bg-zinc-700 hover:bg-zinc-600 border-2 border-zinc-600'
                }`}
              >
                <span className={`font-medium ${mirage && !faded ? 'text-yellow-200' : 'text-white'}`}>
                  {option}
                </span>
                
                {/* Mirage shimmer effect */}
                {mirage && !faded && (
                  <motion.div
                    className="absolute inset-0 rounded-xl pointer-events-none"
                    style={{
                      background: 'linear-gradient(90deg, transparent, rgba(250, 95, 47, 0.8), transparent)',
                      backgroundSize: '200% 100%'
                    }}
                    animate={{
                      backgroundPosition: ['200% 0', '-200% 0']
                    }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      ease: 'linear'
                    }}
                  />
                )}
              </button>
              
              {/* Mirage indicator */}
              {mirage && !faded && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0, 1, 0] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="absolute -top-2 -right-2 bg-yellow-500 text-black text-xs font-bold px-2 py-1 rounded-full"
                >
                  ✨
                </motion.div>
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
      
      {/* Heat wave effect */}
      <motion.div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'linear-gradient(0deg, transparent 0%, rgba(255, 200, 0, 0.05) 50%, transparent 100%)',
          backgroundSize: '100% 200%'
        }}
        animate={{
          backgroundPosition: ['0% 0%', '0% 100%', '0% 0%']
        }}
        transition={{
          duration: 3,
          repeat: Infinity,
          ease: 'easeInOut'
        }}
      />
    </div>
  );
};
