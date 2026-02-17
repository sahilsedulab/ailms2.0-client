import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

interface Position { x: number; y: number; }
interface StudentAvatarProps {
  position: Position;
  isMoving?: boolean;
  type?: 'player' | 'boss';
  narrationMode?: boolean;
  narrationText?: string;
  isSpeaking?: boolean;
}

export const StudentAvatar: React.FC<StudentAvatarProps> = ({ 
  position, 
  isMoving = false, 
  type = 'player',
  narrationMode = false,
  narrationText = '',
  isSpeaking = false
}) => {
  const [mouthScale, setMouthScale] = useState(1);
  const animationFrameRef = useRef<number | null>(null);

  useEffect(() => {
    if (narrationMode && isSpeaking) {
      // Simulate mouth movement based on speaking state
      // Since we're using SpeechSynthesis API (not HTMLAudioElement),
      // we'll create a realistic speech pattern simulation
      
      let simulationPhase = 0;
      const baseFrequency = 2 + Math.random(); // Random speech rhythm
      
      const updateMouth = () => {
        // Create natural speech pattern with multiple sine waves
        simulationPhase += 0.15;
        
        // Combine multiple frequencies for realistic speech
        const primary = Math.sin(simulationPhase * baseFrequency);
        const secondary = Math.sin(simulationPhase * baseFrequency * 2.3) * 0.3;
        const tertiary = Math.sin(simulationPhase * baseFrequency * 0.7) * 0.2;
        
        // Combine and normalize to 0-1 range
        const combined = (primary + secondary + tertiary + 1.5) / 3;
        
        // Add some randomness for natural variation
        const randomVariation = Math.random() * 0.2;
        const normalized = Math.max(0, Math.min(1, combined + randomVariation));
        
        // Map to mouth scale (1.0 to 1.8)
        const scale = 1 + normalized * 0.8;
        setMouthScale(scale);
        
        animationFrameRef.current = requestAnimationFrame(updateMouth);
      };
      
      updateMouth();

      return () => {
        if (animationFrameRef.current) {
          cancelAnimationFrame(animationFrameRef.current);
        }
      };
    } else {
      setMouthScale(1);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    }
  }, [narrationMode, isSpeaking]);

  if (narrationMode) {
    return (
      <NarrationAvatar 
        narrationText={narrationText} 
        mouthScale={mouthScale}
        type={type}
      />
    );
  }

  return (
    <motion.div
      className="absolute z-50 pointer-events-none"
      initial={false}
      animate={{ x: position.x, y: position.y }}
      transition={{ type: "spring", stiffness: 70, damping: 15, mass: 1 }}
      style={{
        width: '144px',
        height: '144px',
        marginLeft: '-72px', 
        marginTop: '-110px', 
      }}
    >
      {type === 'player' ? <PlayerAvatar isMoving={isMoving} /> : <BossAvatar />}
    </motion.div>
  );
};

// Narration Mode Component
const NarrationAvatar: React.FC<{ 
  narrationText: string; 
  mouthScale: number;
  type: 'player' | 'boss';
}> = ({ narrationText, mouthScale, type }) => {
  const [displayedText, setDisplayedText] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (currentIndex < narrationText.length) {
      const timeout = setTimeout(() => {
        setDisplayedText(prev => prev + narrationText[currentIndex]);
        setCurrentIndex(prev => prev + 1);
      }, 30); // Typing speed: 30ms per character
      
      return () => clearTimeout(timeout);
    }
  }, [currentIndex, narrationText]);

  useEffect(() => {
    setDisplayedText('');
    setCurrentIndex(0);
  }, [narrationText]);

  return (
    <motion.div
      initial={{ y: 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 100, opacity: 0 }}
      transition={{ type: "spring", stiffness: 100, damping: 20 }}
      className="fixed bottom-8 left-1/2 transform -translate-x-1/2 z-50 w-full max-w-4xl px-4"
    >
      <div className="bg-gradient-to-br from-slate-800/95 to-slate-900/95 backdrop-blur-lg rounded-2xl shadow-2xl border-2 border-amber-500/30 overflow-hidden">
        <div className="flex items-start gap-6 p-6">
          {/* Avatar */}
          <div className="flex-shrink-0">
            <div className="relative w-32 h-32 flex items-center justify-center">
              <motion.div 
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="absolute w-28 h-28 bg-amber-400/20 rounded-full blur-xl"
              />
              {type === 'player' ? (
                <TalkingPlayerAvatar mouthScale={mouthScale} />
              ) : (
                <TalkingBossAvatar mouthScale={mouthScale} />
              )}
            </div>
          </div>

          {/* Dialogue Box */}
          <div className="flex-1 min-h-[120px] flex flex-col justify-center">
            <div className="text-amber-100 text-lg leading-relaxed font-medium">
              {displayedText}
              <motion.span
                animate={{ opacity: [1, 0, 1] }}
                transition={{ duration: 0.8, repeat: Infinity }}
                className="inline-block w-2 h-5 bg-amber-400 ml-1"
              />
            </div>
          </div>
        </div>

        {/* Decorative Border Animation */}
        <motion.div
          className="h-1 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500"
          animate={{ x: ['-100%', '100%'] }}
          transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
        />
      </div>
    </motion.div>
  );
};

// Sound Wave Component - Now the primary indicator of speech
const SoundWaves: React.FC<{ color: string; y: number }> = ({ color, y }) => (
  <g>
    {[1, 2, 3].map((i) => (
      <motion.circle
        key={i}
        cx="50" cy={y}
        r="4"
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        initial={{ opacity: 0.6, scale: 1 }}
        animate={{ opacity: 0, scale: 3.5 }}
        transition={{
          duration: 1.2,
          repeat: Infinity,
          delay: i * 0.4,
          ease: "easeOut"
        }}
      />
    ))}
  </g>
);

// Talking Player Avatar - Static Mouth + Restored Arms
const TalkingPlayerAvatar: React.FC<{ mouthScale: number }> = ({ mouthScale }) => {
  return (
    <svg width="110" height="110" viewBox="0 0 100 100" className="filter drop-shadow-lg">
      {/* Arms */}
      <path d="M 32 55 L 18 73" stroke="#ffdbac" strokeWidth="7" strokeLinecap="round" />
      <path d="M 68 55 L 82 73" stroke="#ffdbac" strokeWidth="7" strokeLinecap="round" />

      {/* Body & Clothes */}
      <rect x="28" y="48" width="44" height="32" rx="6" fill="#5d4037" stroke="#2d1b15" strokeWidth="2" />
      <path d="M 42 78 L 38 95" stroke="#8b5e3c" strokeWidth="8" strokeLinecap="round" />
      <path d="M 58 78 L 62 95" stroke="#8b5e3c" strokeWidth="8" strokeLinecap="round" />
      <rect x="30" y="45" width="40" height="38" rx="10" fill="#d4a373" stroke="#8b5e3c" strokeWidth="2" />

      {/* Head */}
      <circle cx="50" cy="32" r="18" fill="#ffdbac" stroke="#3e2723" strokeWidth="2" />
      
      {/* Hat */}
      <path d="M 30 29 Q 30 9 50 9 Q 70 9 70 29" fill="#a0522d" stroke="#3e2723" strokeWidth="2.4" />
      <rect x="22" y="29" width="56" height="5" rx="2" fill="#a0522d" stroke="#3e2723" strokeWidth="2" />

      {/* Eyes */}
      <circle cx="43" cy="31" r="2.5" fill="#000" />
      <circle cx="57" cy="31" r="2.5" fill="#000" />
      
      {/* Sound Waves - Triggers only when there is audio/text being typed */}
      {mouthScale > 1 && <SoundWaves color="#fbbf24" y={41} />}

      {/* Static Mouth - Locked at coordinate 41 (Perfectly centered on the lower face) */}
      <path 
        d="M 45 41 Q 50 44 55 41" 
        stroke="#000" 
        strokeWidth="2.5" 
        fill="none" 
        strokeLinecap="round"
      />
    </svg>
  );
};

// Talking Boss Avatar - Static Mouth
const TalkingBossAvatar: React.FC<{ mouthScale: number }> = ({ mouthScale }) => {
  return (
    <svg width="110" height="110" viewBox="0 0 100 100" className="filter drop-shadow-2xl">
      <path d="M 30 20 L 20 5 M 70 20 L 80 5" stroke="#dc2626" strokeWidth="5" strokeLinecap="round" />
      <rect x="25" y="45" width="50" height="45" rx="12" fill="#1a1a1a" stroke="#dc2626" strokeWidth="3" />
      <circle cx="50" cy="28" r="20" fill="#111" stroke="#dc2626" strokeWidth="3" />
      
      {/* Eyes */}
      <circle cx="42" cy="25" r="4" fill="#ff0000" />
      <circle cx="58" cy="25" r="4" fill="#ff0000" />

      {/* Sound Waves */}
      {mouthScale > 1 && <SoundWaves color="#dc2626" y={38} />}

      {/* Static Mouth - Locked at 38 */}
      <path 
        d="M 42 38 Q 50 42 58 38" 
        stroke="#ff0000" 
        strokeWidth="3" 
        fill="none" 
        strokeLinecap="round"
      />
    </svg>
  );
};

const PlayerAvatar: React.FC<{ isMoving: boolean }> = ({ isMoving }) => {
  return (
    <div className="relative w-full h-full flex items-center justify-center">
      {/* Aura Glow */}
      <motion.div 
        animate={{ scale: [1, 1.2, 1], opacity: [0.2, 0.1, 0.2] }}
        transition={{ duration: 3, repeat: Infinity }}
        className="absolute w-32 h-32 bg-amber-400/20 rounded-full blur-2xl top-10"
      />

      <motion.div
        animate={isMoving ? { y: [0, -8, 0] } : { y: [0, -2, 0] }}
        transition={{ duration: 0.6, repeat: Infinity, ease: "easeInOut" }}
      >
        <svg width="100" height="100" viewBox="0 0 100 100" className="filter drop-shadow-lg overflow-visible">
          {/* 1. BACKPACK (Lowest Layer) */}
          <rect x="28" y="45" width="44" height="32" rx="6" fill="#5d4037" stroke="#2d1b15" strokeWidth="2" />
          <path d="M 35 45 L 35 40 Q 50 35 65 40 L 65 45" fill="none" stroke="#4e342e" strokeWidth="3" />

          {/* 2. LEGS (Attached to bottom of torso) */}
          <motion.path 
            d="M 42 75 L 38 92" 
            stroke="#8b5e3c" strokeWidth="8" strokeLinecap="round"
            animate={isMoving ? { rotate: [15, -15, 15] } : { rotate: 0 }}
            style={{ originX: "42px", originY: "75px" }}
          />
          <motion.path 
            d="M 58 75 L 62 92" 
            stroke="#8b5e3c" strokeWidth="8" strokeLinecap="round"
            animate={isMoving ? { rotate: [-15, 15, -15] } : { rotate: 0 }}
            style={{ originX: "58px", originY: "75px" }}
          />
          
          {/* Shoes */}
          <rect x="30" y="88" width="12" height="6" rx="2" fill="#2d1b15" />
          <rect x="58" y="88" width="12" height="6" rx="2" fill="#2d1b15" />

          {/* 3. ARMS (Behind Torso edges) */}
          <motion.path 
            d="M 32 50 L 18 68" 
            stroke="#ffdbac" strokeWidth="7" strokeLinecap="round"
            animate={isMoving ? { rotate: [-30, 30, -30] } : { rotate: 0 }}
            style={{ originX: "32px", originY: "50px" }}
          />
          <motion.path 
            d="M 68 50 L 82 68" 
            stroke="#ffdbac" strokeWidth="7" strokeLinecap="round"
            animate={isMoving ? { rotate: [30, -30, 30] } : { rotate: 0 }}
            style={{ originX: "68px", originY: "50px" }}
          />

          {/* 4. TORSO (Main Jacket) */}
          <rect x="30" y="42" width="40" height="40" rx="10" fill="#d4a373" stroke="#8b5e3c" strokeWidth="2" />
          <line x1="30" y1="65" x2="70" y2="65" stroke="#8b5e3c" strokeWidth="2" />
          <rect x="35" y="50" width="10" height="10" rx="2" fill="#bc8a5f" />
          <rect x="55" y="50" width="10" height="10" rx="2" fill="#bc8a5f" />

          {/* 5. HEAD & HAT (Top Layer) */}
          <circle cx="50" cy="28" r="18" fill="#ffdbac" stroke="#3e2723" strokeWidth="2" />
          
          {/* Hat Top */}
          <path d="M 30 25 Q 30 5 50 5 Q 70 5 70 25" fill="#a0522d" stroke="#3e2723" strokeWidth="2.4" />
          {/* Hat Brim */}
          <rect x="22" y="25" width="56" height="5" rx="2" fill="#a0522d" stroke="#3e2723" strokeWidth="2" />

          {/* Eyes & Mouth */}
          <circle cx="43" cy="28" r="2.5" fill="#000" />
          <circle cx="57" cy="28" r="2.5" fill="#000" />
          <path d="M 44 36 Q 50 40 56 36" stroke="#000" strokeWidth="2" fill="none" strokeLinecap="round" />
        </svg>
      </motion.div>

      {/* Ground Shadow */}
      <div className="absolute bottom-4 w-20 h-4 bg-black/20 rounded-full blur-md" />
    </div>
  );
};

const BossAvatar: React.FC = () => {
  return (
    <div className="relative w-full h-full flex items-center justify-center">
      <motion.div 
        animate={{ scale: [1, 1.4, 1], opacity: [0.4, 0.1, 0.4] }}
        transition={{ duration: 1.5, repeat: Infinity }}
        className="absolute w-40 h-40 bg-red-600/30 rounded-full blur-3xl top-10"
      />
      <motion.div animate={{ y: [0, -6, 0] }} transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}>
        <svg width="120" height="120" viewBox="0 0 100 100" className="filter drop-shadow-2xl overflow-visible">
          {/* Horns */}
          <path d="M 30 20 L 20 5 M 70 20 L 80 5" stroke="#dc2626" strokeWidth="5" strokeLinecap="round" />
          {/* Boss Body */}
          <rect x="25" y="40" width="50" height="45" rx="12" fill="#1a1a1a" stroke="#dc2626" strokeWidth="3" />
          {/* Boss Mask */}
          <circle cx="50" cy="25" r="20" fill="#111" stroke="#dc2626" strokeWidth="3" />
          {/* Eyes */}
          <motion.circle 
            cx="40" cy="25" r="4" fill="#ff0000" 
            animate={{ opacity: [1, 0.4, 1] }} 
            transition={{ duration: 1, repeat: Infinity }}
          />
          <motion.circle 
            cx="60" cy="25" r="4" fill="#ff0000" 
            animate={{ opacity: [1, 0.4, 1] }} 
            transition={{ duration: 1, repeat: Infinity }}
          />
        </svg>
      </motion.div>
    </div>
  );
};