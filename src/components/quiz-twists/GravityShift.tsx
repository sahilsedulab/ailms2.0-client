import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

interface GravityShiftProps {
  children: React.ReactNode;
  isActive: boolean;
}

/**
 * Level 4: Gravity Shift
 * The screen tilts and rotates, making it harder to focus
 */
export const GravityShift: React.FC<GravityShiftProps> = ({ children, isActive }) => {
  const [tilt, setTilt] = useState(0);

  console.log('🌀 GravityShift rendered, isActive:', isActive);

  useEffect(() => {
    if (!isActive) return;

    console.log('✅ GravityShift IS ACTIVE - starting tilt animation!');

    // Random tilt changes every 3-5 seconds
    const interval = setInterval(() => {
      const newTilt = (Math.random() - 0.5) * 6; // -3 to +3 degrees
      setTilt(newTilt);
    }, 3000 + Math.random() * 2000);

    return () => clearInterval(interval);
  }, [isActive]);

  if (!isActive) {
    console.log('⚠️ GravityShift not active, returning plain children');
    return <>{children}</>;
  }

  return (
    <div className="relative w-full h-full">
      {/* Floating debris */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-20">
        {[...Array(10)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute text-2xl opacity-30"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
            }}
            animate={{
              y: [0, -20, 0, 20, 0],
              x: [0, 15, 0, -15, 0],
              rotate: [0, 180, 360],
            }}
            transition={{
              duration: 5 + Math.random() * 3,
              repeat: Infinity,
              delay: Math.random() * 2,
              ease: "easeInOut"
            }}
          >
            {['📦', '🪨', '⚙️', '🔩', '📐'][i % 5]}
          </motion.div>
        ))}
      </div>

      {/* Purple vignette */}
      <div 
        className="absolute inset-0 pointer-events-none z-30"
        style={{
          background: 'radial-gradient(circle, transparent 50%, rgba(168, 85, 247, 0.15) 100%)'
        }}
      />

      {/* Content with tilt and float */}
      <motion.div
        animate={{
          rotate: tilt,
          y: [0, -5, 0, 5, 0],
        }}
        transition={{
          rotate: { duration: 1, ease: "easeOut" },
          y: { duration: 4, repeat: Infinity, ease: "easeInOut" }
        }}
        className="relative z-10"
      >
        {children}
      </motion.div>
    </div>
  );
};
