import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';

interface VoidDarknessProps {
  children: React.ReactNode;
  isActive: boolean;
}

export const VoidDarkness: React.FC<VoidDarknessProps> = ({ children, isActive }) => {
  const [flash, setFlash] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const maskRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isActive) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (containerRef.current && maskRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        // Using direct DOM manipulation for the mask position to bypass React's render cycle
        // This makes the "flashlight" follow the cursor with zero lag.
        maskRef.current.style.setProperty('--x', `${x}px`);
        maskRef.current.style.setProperty('--y', `${y}px`);
      }
    };

    window.addEventListener('mousemove', handleMouseMove);

    const flashInterval = setInterval(() => {
      setFlash(true);
      setTimeout(() => setFlash(false), 150);
    }, 7000 + Math.random() * 5000);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      clearInterval(flashInterval);
    };
  }, [isActive]);

  if (!isActive) return <>{children}</>;

  return (
    <div 
      ref={containerRef} 
      className="relative w-full h-full cursor-none overflow-hidden bg-[#050505]"
    >
      {/* THE ACTUAL DARKNESS MASK */}
      <div
        ref={maskRef}
        className="absolute inset-0 pointer-events-none z-40 transition-opacity duration-700"
        style={{
          // We use a high-performance radial gradient mask
          background: `radial-gradient(circle 120px at var(--x, 50%) var(--y, 50%), transparent 10%, rgba(0, 0, 0, 0.99) 100%)`,
        }}
      />

      {/* LIGHTNING FLASH - Briefly reveals everything */}
      <motion.div
        className="absolute inset-0 bg-white pointer-events-none z-50"
        animate={{ opacity: flash ? 0.3 : 0 }}
        transition={{ duration: 0.1 }}
      />

      {/* VOID PARTICLES */}
      <div className="absolute inset-0 pointer-events-none z-30">
        {[...Array(12)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 bg-indigo-500/20 rounded-full blur-[1px]"
            initial={{ x: Math.random() * 100 + "%", y: "110%" }}
            animate={{ y: "-10%" }}
            transition={{ duration: 5 + Math.random() * 5, repeat: Infinity, ease: "linear" }}
          />
        ))}
      </div>

      {/* QUIZ CONTENT */}
      <div className="relative z-10">
        {children}
      </div>

      {/* THE TORCH GLOW (Replaces the blue circle with a soft flare) */}
      <div
        className="absolute w-8 h-8 pointer-events-none z-50 mix-blend-screen"
        style={{
          left: 'var(--x)',
          top: 'var(--y)',
          transform: 'translate(-50%, -50%)',
          background: 'radial-gradient(circle, rgba(99, 102, 241, 0.4) 0%, transparent 70%)',
        }}
      />
    </div>
  );
};