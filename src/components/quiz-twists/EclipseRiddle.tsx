import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

interface EclipseRiddleProps {
  children: React.ReactNode;
  flashlightSize?: number;
}

/**
 * Level 5: Eclipse Riddles
 * The screen is dark except for a flashlight circle following the cursor
 */
export const EclipseRiddle: React.FC<EclipseRiddleProps> = ({ 
  children, 
  flashlightSize = 150 
}) => {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [isRevealed, setIsRevealed] = useState(false);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePosition({ x: e.clientX, y: e.clientY });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // Reveal after 30 seconds of exploration
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsRevealed(true);
    }, 30000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="relative w-full h-full">
      {/* Content */}
      <div className="relative z-0">
        {children}
      </div>
      
      {/* Dark overlay with flashlight effect */}
      {!isRevealed && (
        <motion.div
          className="absolute inset-0 z-10 pointer-events-none"
          style={{
            background: '#000',
            maskImage: `radial-gradient(circle ${flashlightSize}px at ${mousePosition.x}px ${mousePosition.y}px, transparent 0%, transparent ${flashlightSize}px, black ${flashlightSize + 50}px)`,
            WebkitMaskImage: `radial-gradient(circle ${flashlightSize}px at ${mousePosition.x}px ${mousePosition.y}px, transparent 0%, transparent ${flashlightSize}px, black ${flashlightSize + 50}px)`
          }}
          animate={{ opacity: isRevealed ? 0 : 0.95 }}
          transition={{ duration: 1 }}
        />
      )}
      
      {/* Flashlight glow effect */}
      {!isRevealed && (
        <motion.div
          className="absolute z-20 pointer-events-none"
          style={{
            left: mousePosition.x - flashlightSize,
            top: mousePosition.y - flashlightSize,
            width: flashlightSize * 2,
            height: flashlightSize * 2,
            background: 'radial-gradient(circle, rgba(255, 255, 200, 0.1) 0%, transparent 70%)',
            filter: 'blur(20px)'
          }}
        />
      )}
      
      {/* Flashlight beam indicator */}
      {!isRevealed && (
        <motion.div
          className="absolute z-30 pointer-events-none"
          style={{
            left: mousePosition.x,
            top: mousePosition.y,
            transform: 'translate(-50%, -50%)'
          }}
        >
          <motion.div
            className="w-4 h-4 rounded-full bg-yellow-300/50 border-2 border-yellow-400"
            animate={{
              scale: [1, 1.2, 1],
              opacity: [0.5, 0.8, 0.5]
            }}
            transition={{
              duration: 2,
              repeat: Infinity
            }}
          />
        </motion.div>
      )}
      
      {/* Eclipse warning */}
      {!isRevealed && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute top-4 left-1/2 transform -translate-x-1/2 z-40 bg-black/90 backdrop-blur-sm px-6 py-3 rounded-full border border-yellow-500/30"
        >
          <div className="flex items-center gap-3">
            <motion.span
              className="text-2xl"
              animate={{ rotate: 360 }}
              transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
            >
              🌑
            </motion.span>
            <span className="text-yellow-400 text-sm font-bold">
              Eclipse in progress... Use your light to find the question!
            </span>
          </div>
        </motion.div>
      )}
      
      {/* Stars in the darkness */}
      {!isRevealed && (
        <div className="absolute inset-0 z-5 pointer-events-none">
          {[...Array(50)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-1 h-1 bg-white rounded-full"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
              }}
              animate={{
                opacity: [0.2, 1, 0.2],
                scale: [0.5, 1, 0.5]
              }}
              transition={{
                duration: 2 + Math.random() * 2,
                repeat: Infinity,
                delay: Math.random() * 2
              }}
            />
          ))}
        </div>
      )}
      
      {/* Reveal animation */}
      {isRevealed && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute top-4 left-1/2 transform -translate-x-1/2 z-40 bg-green-900/90 backdrop-blur-sm px-6 py-3 rounded-full"
        >
          <span className="text-green-400 text-sm font-bold">
            ☀️ The eclipse has passed!
          </span>
        </motion.div>
      )}
    </div>
  );
};

/**
 * Alternative implementation using CSS mask for better performance
 */
export const EclipseRiddleCSS: React.FC<EclipseRiddleProps> = ({ 
  children, 
  flashlightSize = 150 
}) => {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePosition({ x: e.clientX, y: e.clientY });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <div 
      className="relative w-full h-full"
      style={{
        '--mouse-x': `${mousePosition.x}px`,
        '--mouse-y': `${mousePosition.y}px`,
        '--flashlight-size': `${flashlightSize}px`
      } as React.CSSProperties}
    >
      <div 
        className="relative z-0"
        style={{
          maskImage: `radial-gradient(circle var(--flashlight-size) at var(--mouse-x) var(--mouse-y), black 0%, black 100%, transparent 100%)`,
          WebkitMaskImage: `radial-gradient(circle var(--flashlight-size) at var(--mouse-x) var(--mouse-y), black 0%, black 100%, transparent 100%)`
        }}
      >
        {children}
      </div>
      
      {/* Dark background */}
      <div className="absolute inset-0 -z-10 bg-black" />
    </div>
  );
};
