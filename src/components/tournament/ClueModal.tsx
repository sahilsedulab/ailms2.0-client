import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { TournamentNode } from '@/api/tournamentApi';
import { solveClue } from '@/api/tournamentApi';

interface ClueModalProps {
  node: TournamentNode;
  tournamentId: string;
  onClose: () => void;
  onSolved: (points: number) => void;
}

export const ClueModal: React.FC<ClueModalProps> = ({ node, tournamentId, onClose, onSolved }) => {
  const [answer, setAnswer] = useState('');
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const challenge = node.challengeConfig || {};
  
  // Handle both old and new data formats
  // New format: challengeConfig.data contains { pattern, question, correctAnswer, hint }
  // Old format: challengeConfig contains { pattern, question, correctAnswer, hint } directly
  const clueData = challenge.data || challenge;
  const { pattern, question, correctAnswer, hint } = clueData;

  const handleSubmit = async () => {
    if (isSubmitting) return;
    
    setIsSubmitting(true);
    const correct = answer.trim().toLowerCase() === correctAnswer?.toLowerCase();
    setIsCorrect(correct);

    // Call backend to award points
    const result = await solveClue(tournamentId, node.id, correct);
    
    if (result.success && correct) {
      onSolved(result.points || 50);
      setTimeout(() => {
        onClose();
      }, 2000);
    }
    
    setIsSubmitting(false);
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[400] flex items-center justify-center bg-black/80 backdrop-blur-sm p-6"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.8, y: 50 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.8, y: 50 }}
          onClick={(e) => e.stopPropagation()}
          className="relative max-w-2xl w-full bg-gradient-to-br from-purple-900/90 to-indigo-900/90 border-2 border-purple-500 rounded-2xl p-8 shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <span className="text-4xl">🧩</span>
              <h2 className="text-3xl font-black text-purple-200 uppercase tracking-tight">
                Logic Clue
              </h2>
            </div>
            <button
              onClick={onClose}
              className="text-purple-300 hover:text-white transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Pattern Display - Enhanced with Glow and Glassmorphism */}
          {pattern && (
            <div className="mb-6 p-5 bg-purple-900/20 rounded-xl border-l-4 border-purple-500 shadow-[0_0_15px_rgba(168,85,247,0.2)] backdrop-blur-sm">
              <div className="flex items-center gap-2 mb-2">
                <span className="w-2 h-2 bg-purple-400 rounded-full animate-pulse"></span>
                <p className="text-purple-400 text-xs font-bold uppercase tracking-widest">Logic Pattern Detected</p>
              </div>
              <p className="text-white text-2xl font-mono tracking-wider bg-black/40 p-3 rounded-md border border-purple-500/20">
                {pattern}
              </p>
            </div>
          )}

          {/* Question Section - High Readability */}
          <div className="mb-8">
            <h3 className="text-purple-100 text-xl font-semibold leading-relaxed drop-shadow-md">
              {question || 'Decrypt the sequence to unlock the next sector.'}
            </h3>
            
            {/* Data Warning - Styled as a System Alert */}
            {!pattern && !question && !correctAnswer && (
              <div className="mt-4 p-4 bg-red-900/20 border border-red-500/50 rounded-lg flex items-start gap-3">
                <span className="text-xl">⚠️</span>
                <p className="text-red-200 text-sm leading-tight">
                  <span className="font-bold block mb-1">SYSTEM INCOMPATIBILITY:</span> 
                  Legacy data format detected. Re-initialize tournament parameters for valid clues.
                </p>
              </div>
            )}
          </div>

          {/* Hint Section - Styled as an Intelligence Feed */}
          {hint && (
            <div className="mb-8 p-4 bg-blue-900/20 border-t border-b border-blue-500/30 flex gap-3 items-center">
              <div className="bg-blue-500/20 p-2 rounded-full">
                <span className="text-blue-400">💡</span>
              </div>
              <p className="text-blue-200 text-sm italic">
                <span className="font-bold text-blue-400 not-italic mr-1">INTEL:</span> {hint}
              </p>
            </div>
          )}

          {/* Answer Input - High Visibility & Focus Effects */}
          <div className="relative group mb-6">
            <label className="block text-purple-400 text-xs font-black uppercase tracking-widest mb-2 ml-1">
              Input Decryption Key
            </label>
            <input
              type="text"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSubmit()}
              placeholder="ENTER ANSWER..."
              className="w-full px-6 py-4 bg-black/80 border-2 border-purple-600 rounded-xl 
                        text-white text-xl font-bold tracking-widest uppercase
                        placeholder:text-purple-900/50
                        focus:outline-none focus:border-cyan-400 focus:ring-4 focus:ring-cyan-500/20
                        transition-all duration-300 shadow-inner"
              autoFocus
            />
          </div>

          {/* Feedback */}
          <AnimatePresence>
            {isCorrect !== null && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className={`mb-6 p-4 rounded-lg border-2 ${
                  isCorrect
                    ? 'bg-green-900/50 border-green-500 text-green-200'
                    : 'bg-red-900/50 border-red-500 text-red-200'
                }`}
              >
                {isCorrect ? (
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">✅</span>
                    <span className="font-bold">Correct! +50 points</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">❌</span>
                    <span className="font-bold">Incorrect. Try again!</span>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={handleSubmit}
              disabled={!answer.trim() || isCorrect === true || !correctAnswer}
              className="flex-1 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed text-white rounded-lg font-bold uppercase tracking-wider transition-all shadow-lg"
            >
              {!correctAnswer ? 'Invalid Clue Data' : 'Submit Answer'}
            </button>
            <button
              onClick={onClose}
              className="px-6 py-3 bg-zinc-700 hover:bg-zinc-600 text-white rounded-lg font-bold uppercase tracking-wider transition-colors"
            >
              {!correctAnswer ? 'Close' : 'Skip'}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
