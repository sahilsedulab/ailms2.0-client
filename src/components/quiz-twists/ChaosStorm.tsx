import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface ChaosStormProps {
  children: React.ReactNode;
  isActive: boolean;
}

export const ChaosStorm: React.FC<ChaosStormProps> = ({ children, isActive }) => {
  const [shake, setShake] = useState(false);
  const [glitch, setGlitch] = useState(false);
  const [flicker, setFlicker] = useState(false);
  const [timeLeft, setTimeLeft] = useState(30);

  useEffect(() => {
    if (!isActive) return;

    const shakeInterval = setInterval(() => {
      setShake(true);
      setTimeout(() => setShake(false), 400);
    }, timeLeft > 10 ? 2000 : 800);

    const glitchInterval = setInterval(() => {
      setGlitch(true);
      setTimeout(() => setGlitch(false), 200);
    }, timeLeft > 10 ? 3500 : 1200);

    const flickerInterval = setInterval(() => {
      setFlicker(true);
      setTimeout(() => setFlicker(false), 100);
    }, 4000);

    const timerInterval = setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => {
      clearInterval(shakeInterval);
      clearInterval(glitchInterval);
      clearInterval(flickerInterval);
      clearInterval(timerInterval);
    };
  }, [isActive, timeLeft]);

  useEffect(() => { setTimeLeft(30); }, [children]);

  if (!isActive) return <>{children}</>;

  return (
    <div className="relative w-full h-full bg-black overflow-hidden flex flex-col">
      {/* 1. BOSS HEALTH/TIMER BAR - Stay at the very top */}
      <div className="absolute top-0 left-0 w-full h-3 bg-gray-900 z-[100]">
        <motion.div
          className="h-full shadow-[0_0_15px_#ff4500]"
          animate={{ 
            width: `${(timeLeft / 30) * 100}%`,
            backgroundColor: timeLeft < 10 ? '#ff0000' : '#ff8c00'
          }}
          transition={{ duration: 1, ease: "linear" }}
        />
      </div>

      {/* 2. BACKGROUND EFFECTS (Magma/Ash) */}
      <div className="absolute inset-0 z-0">
         <div className="absolute inset-0 pointer-events-none">
          {[...Array(6)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute bottom-0 w-1 bg-gradient-to-t from-red-600 via-orange-500 to-transparent"
              style={{ 
                left: `${18 * i + 5}%`, 
                filter: 'blur(2px)',
                boxShadow: '0 0 20px #ff4500' 
              }}
              animate={{
                height: timeLeft < 10 ? ['40%', '100%', '40%'] : ['10%', '30%', '10%'],
                opacity: [0.3, 0.8, 0.3]
              }}
              transition={{ duration: 2, repeat: Infinity, delay: i * 0.3 }}
            />
          ))}
        </div>
      </div>

      {/* 3. MAIN CONTENT AREA */}
      <div className="relative flex-1 flex items-center justify-center p-4">
        <motion.div
          className="relative w-full max-w-4xl"
          animate={shake ? {
            x: [0, -8, 8, -8, 8, 0],
            y: [0, 4, -4, 4, -4, 0],
          } : {}}
          transition={{ duration: 0.2 }}
        >
          {/* Chromatic Aberration Layers - Positioned absolutely relative to the quiz box */}
          <AnimatePresence>
            {glitch && (
              <>
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.4, x: 10 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 pointer-events-none mix-blend-screen saturate-200 z-10"
                  style={{ color: '#ff0000', filter: 'blur(1px)' }}
                >
                  {children}
                </motion.div>
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.4, x: -10 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 pointer-events-none mix-blend-screen saturate-200 z-10"
                  style={{ color: '#00ffff', filter: 'blur(1px)' }}
                >
                  {children}
                </motion.div>
              </>
            )}
          </AnimatePresence>

          {/* Actual Interactive Quiz UI */}
          <div className={`relative z-20 transition-all duration-200 ${glitch ? 'scale-[1.01] brightness-110' : ''}`}>
             {children}
          </div>
        </motion.div>
      </div>

      {/* 4. TOP OVERLAYS */}
      <div className="absolute inset-0 pointer-events-none z-50">
        {/* Ash Particles */}
        {[...Array(15)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 bg-orange-500 rounded-full"
            initial={{ x: `${Math.random() * 100}%`, y: '100%' }}
            animate={{ y: '-10%', opacity: [0, 1, 0] }}
            transition={{ duration: 3, repeat: Infinity, delay: Math.random() * 5 }}
          />
        ))}

        {/* Danger Vignette */}
        <motion.div
          animate={{ opacity: timeLeft < 10 ? [0.2, 0.5, 0.2] : 0.1 }}
          transition={{ duration: 1, repeat: Infinity }}
          className="absolute inset-0"
          style={{ background: 'radial-gradient(circle, transparent 50%, rgba(200, 0, 0, 0.4) 100%)' }}
        />

        {/* Lightning/Flicker Effect */}
        {flicker && (
          <div className="absolute inset-0 bg-white/10" />
        )}
      </div>
    </div>
  );
};