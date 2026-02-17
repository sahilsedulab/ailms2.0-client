import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { initOdyssey, type OdysseyJourney } from '@/api/odysseyApi';

interface Props {
  studentProfileId: string;
  onJourneyStarted: (journey: OdysseyJourney) => void;
}

export const SubjectSelector: React.FC<Props> = ({ studentProfileId, onJourneyStarted }) => {
  const [subject, setSubject] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleStart = async () => {
    if (!subject.trim()) return;
    
    setIsLoading(true);
    setError(null);
    
    const result = await initOdyssey(subject, studentProfileId);
    
    if (result.success && result.data) {
      onJourneyStarted(result.data);
    } else {
      setError(result.error || 'Failed to initialize the odyssey');
    }
    setIsLoading(false);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-md mx-auto mt-20 p-8 bg-white/90 dark:bg-zinc-900/50 rounded-[2rem] border border-zinc-300 dark:border-white/10 backdrop-blur-md text-center shadow-xl"
    >
      <h2 className="text-3xl font-black text-zinc-900 dark:text-white italic tracking-tighter mb-2">BEGIN YOUR QUEST</h2>
      <p className="text-zinc-600 dark:text-zinc-500 text-sm mb-8 font-medium">Enter a subject to generate your unique learning world.</p>

      <div className="relative mb-6">
        <input 
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="e.g., Quantum Physics..."
          className="w-full bg-white dark:bg-black border border-zinc-300 dark:border-zinc-800 rounded-xl px-4 py-4 text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500 transition-colors"
          onKeyPress={(e) => e.key === 'Enter' && handleStart()}
        />
        <AnimatePresence>
          {error && (
            <motion.p 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="text-red-500 dark:text-red-400 text-xs mt-2 absolute w-full"
            >
              {error}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        disabled={isLoading}
        onClick={handleStart}
        className={`w-full py-4 rounded-xl font-black uppercase tracking-widest transition-all
          ${isLoading ? 'bg-zinc-300 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-600' : 'bg-cyan-600 text-white shadow-[0_0_20px_rgba(8,145,178,0.4)] hover:bg-cyan-500'}`}
      >
        {isLoading ? 'GENERATING WORLD...' : 'START JOURNEY'}
      </motion.button>
    </motion.div>
  );
};