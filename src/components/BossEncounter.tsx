import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getBiomeUITheme } from '@/config/odysseyThemes';
import { useOdysseyMusic } from '@/hooks/useOdysseyMusic';
import { Volume2, VolumeX } from 'lucide-react';

interface BossData {
  name: string;
  lore: string;
  introLine: string;
}

interface BossEncounterProps {
  boss: BossData;
  biomeType: string;
  isSpeaking: boolean;
  onClose: () => void;
  onAcceptChallenge: () => void;
}

export const BossEncounter: React.FC<BossEncounterProps> = ({ boss, biomeType, isSpeaking, onClose, onAcceptChallenge }) => {
  // Get biome-based UI theme
  const uiTheme = useMemo(() => getBiomeUITheme(biomeType), [biomeType]);

  // Background music hook
  const { isMuted, toggleMute } = useOdysseyMusic(uiTheme.backgroundMusic, true);

  // Screen Shake Animation Variants (intensity based on biome)
  const shakeVariants = {
    shake: {
      x: [0, -uiTheme.screenShake.intensity, uiTheme.screenShake.intensity, -uiTheme.screenShake.intensity, uiTheme.screenShake.intensity, 0],
      y: [0, uiTheme.screenShake.intensity / 2, -uiTheme.screenShake.intensity / 2, uiTheme.screenShake.intensity / 2, -uiTheme.screenShake.intensity / 2, 0],
      transition: {
        duration: 0.4,
        repeat: Infinity,
      },
    },
    idle: { x: 0, y: 0 }
  };

  // Glitch overlay variants (only if enabled for biome)
  const glitchVariants = {
    hidden: { opacity: 0, x: -5 },
    visible: { 
      opacity: [0, 0.8, 0], 
      x: [-5, 5, -5],
      transition: {
        duration: 0.1,
        repeat: Infinity
      }
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/90 backdrop-blur-xl p-6"
      style={{
        backgroundColor: isSpeaking ? uiTheme.screenShake.tint : undefined,
      }}
    >
      {/* Mute Button */}
      <motion.button
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={toggleMute}
        className="absolute top-6 right-6 z-10 p-3 bg-black/50 hover:bg-black/70 rounded-full border border-white/20 transition-colors"
        aria-label={isMuted ? 'Unmute music' : 'Mute music'}
      >
        {isMuted ? (
          <VolumeX className="w-6 h-6 text-white" />
        ) : (
          <Volume2 className="w-6 h-6 text-white" />
        )}
      </motion.button>

      {/* Background Glow (biome-specific) */}
      <motion.div 
        animate={isSpeaking ? { 
          opacity: [0.1, 0.5, 0.1],
          scale: [1, 1.2, 1],
          filter: ["hue-rotate(0deg)", "hue-rotate(90deg)", "hue-rotate(0deg)"]
        } : { opacity: 0.1 }}
        transition={{ duration: 0.2, repeat: Infinity }}
        className={`absolute inset-0 ${uiTheme.overlayGlow} blur-[100px]`}
      />

      <motion.div
        variants={shakeVariants}
        animate={isSpeaking ? "shake" : "idle"}
        className="relative max-w-2xl w-full text-center space-y-8"
      >
        {/* Boss Portrait Area */}
        <div className="relative inline-block">
          <motion.div 
            animate={isSpeaking ? { 
              scale: [1, 1.05, 1], 
              rotate: [0, 1, -1, 0] 
            } : {}}
            transition={{ duration: 0.3, repeat: Infinity }}
            className="w-48 h-48 mx-auto rounded-full border-4 border-red-500 shadow-[0_0_50px_rgba(239,68,68,0.5)] overflow-hidden bg-zinc-900 flex items-center justify-center"
          >
             <span className="text-7xl filter drop-shadow-lg">👹</span>
          </motion.div>
          
          {/* Glitch Overlay Effect (only if enabled for biome) */}
          <AnimatePresence>
            {isSpeaking && uiTheme.glitchEffect.enabled && (
              <motion.div 
                variants={glitchVariants}
                initial="hidden"
                animate="visible"
                exit="hidden"
                className={`absolute inset-0 ${uiTheme.glitchEffect.color} mix-blend-overlay rounded-full`}
              />
            )}
          </AnimatePresence>
        </div>

        {/* Boss Info */}
        <div className="space-y-4">
          <motion.h2 
            className="text-6xl font-black italic tracking-tighter text-red-500 uppercase"
            animate={isSpeaking ? { skewX: [-2, 2, -2] } : {}}
            transition={{ duration: 0.2, repeat: Infinity }}
          >
            {boss.name}
          </motion.h2>
          <p className="text-zinc-400 font-mono text-sm uppercase tracking-widest">{boss.lore}</p>
        </div>

        {/* Dialogue Box (biome-styled) */}
        <div className={`${uiTheme.dialogueBoxStyle.background} ${uiTheme.dialogueBoxStyle.border} p-8 min-h-[120px] flex items-center justify-center`}>
          <AnimatePresence mode="wait">
            <motion.p 
              key={boss.introLine}
              initial={{ opacity: 0, filter: 'blur(10px)' }}
              animate={{ opacity: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, filter: 'blur(10px)' }}
              transition={{ duration: 0.3 }}
              className={`text-2xl font-bold ${uiTheme.fontEffect} ${uiTheme.dialogueBoxStyle.textColor}`}
            >
              "{boss.introLine}"
            </motion.p>
          </AnimatePresence>
        </div>

        <AnimatePresence>
          {!isSpeaking && (
            <motion.button
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                onClose();
                onAcceptChallenge();
              }}
              className={`px-12 py-4 ${uiTheme.buttonStyle.background} hover:${uiTheme.buttonStyle.hoverBackground} font-black uppercase tracking-widest rounded-lg transition-colors ${uiTheme.buttonStyle.shadow}`}
            >
              ACCEPT CHALLENGE
            </motion.button>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
};