import React from 'react';
import { motion } from 'framer-motion';

interface MirageEffectWrapperProps {
  children: React.ReactNode;
  isActive: boolean;
}

/**
 * Level 3: Mirage Effect
 * Heat waves distort the screen, making it harder to focus
 */
export const MirageEffectWrapper: React.FC<MirageEffectWrapperProps> = ({ children, isActive }) => {
  console.log('🌡️ MirageEffectWrapper rendered, isActive:', isActive);

  if (!isActive) {
    console.log('⚠️ MirageEffect not active, returning plain children');
    return <>{children}</>;
  }

  console.log('✅ MirageEffect IS ACTIVE - rendering effects!');

  return (
    <div className="relative w-full h-full">
      {/* Heat shimmer overlay */}
      <div className="absolute inset-0 pointer-events-none z-30 overflow-hidden">
        <motion.div
          className="absolute inset-0"
          animate={{
            background: [
              'linear-gradient(0deg, transparent 0%, rgba(251, 146, 60, 0.1) 50%, transparent 100%)',
              'linear-gradient(180deg, transparent 0%, rgba(251, 146, 60, 0.1) 50%, transparent 100%)',
              'linear-gradient(0deg, transparent 0%, rgba(251, 146, 60, 0.1) 50%, transparent 100%)',
            ]
          }}
          transition={{
            duration: 3,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        />
      </div>

      {/* Floating heat particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-20">
        {[...Array(15)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-2 h-2 bg-orange-400/30 rounded-full blur-sm"
            style={{
              left: `${Math.random() * 100}%`,
              bottom: '-5%',
            }}
            animate={{
              y: [0, -window.innerHeight * 1.1],
              x: [0, Math.sin(i) * 30, 0],
              opacity: [0, 0.6, 0],
              scale: [0.5, 1.5, 0.5]
            }}
            transition={{
              duration: 4 + Math.random() * 2,
              repeat: Infinity,
              delay: Math.random() * 3,
              ease: "easeInOut"
            }}
          />
        ))}
      </div>

      {/* Content with subtle distortion */}
      <motion.div
        animate={{
          filter: [
            'blur(0px) hue-rotate(0deg)',
            'blur(0.5px) hue-rotate(5deg)',
            'blur(0px) hue-rotate(0deg)',
            'blur(0.5px) hue-rotate(-5deg)',
            'blur(0px) hue-rotate(0deg)',
          ]
        }}
        transition={{
          duration: 4,
          repeat: Infinity,
          ease: "easeInOut"
        }}
        className="relative z-10"
      >
        {children}
      </motion.div>

    </div>
  );
};
