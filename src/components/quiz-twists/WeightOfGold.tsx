import React, { useState, useRef } from 'react';
import { motion, useMotionValue } from 'framer-motion';

interface WeightOfGoldProps {
  children: React.ReactNode;
  onButtonClick?: () => void;
  disabled?: boolean;
}

/**
 * Level 4: Weight of Gold
 * Buttons flee from cursor once, then stay still with heavy physics
 */
export const WeightOfGold: React.FC<WeightOfGoldProps> = ({ 
  children, 
  onButtonClick,
  disabled = false
}) => {
  const [hasFled, setHasFled] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const buttonRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const handleMouseEnter = (e: React.MouseEvent) => {
    if (hasFled || disabled) {
      setIsHovering(true);
      return;
    }

    // Calculate flee direction (away from cursor)
    const button = buttonRef.current;
    if (!button) return;

    const rect = button.getBoundingClientRect();
    const buttonCenterX = rect.left + rect.width / 2;
    const buttonCenterY = rect.top + rect.height / 2;
    
    const deltaX = buttonCenterX - e.clientX;
    const deltaY = buttonCenterY - e.clientY;
    
    // Normalize and multiply by flee distance
    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
    const fleeDistance = 150;
    
    const fleeX = (deltaX / distance) * fleeDistance;
    const fleeY = (deltaY / distance) * fleeDistance;
    
    x.set(fleeX);
    y.set(fleeY);
    
    setHasFled(true);
    
    // Return to original position after fleeing
    setTimeout(() => {
      x.set(0);
      y.set(0);
    }, 800);
  };

  const handleMouseLeave = () => {
    setIsHovering(false);
  };

  const handleClick = () => {
    if (!disabled && hasFled) {
      onButtonClick?.();
    }
  };

  return (
    <motion.div
      ref={buttonRef}
      className="relative"
      style={{ x, y }}
      animate={isHovering && hasFled ? { scale: 1.05 } : { scale: 1 }}
      transition={{
        type: 'spring',
        stiffness: 50,
        damping: 20,
        mass: 5 // Heavy mass for "weight" effect
      }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
    >
      {/* Heavy weight indicator */}
      {!hasFled && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute -top-8 left-1/2 transform -translate-x-1/2 whitespace-nowrap"
        >
          <span className="text-yellow-500 text-xs font-bold">
            ⚖️ Heavy with gold...
          </span>
        </motion.div>
      )}
      
      {/* Chains effect when not fled */}
      {!hasFled && (
        <motion.div
          className="absolute inset-0 pointer-events-none rounded-xl border-2 border-yellow-600/50"
          animate={{
            boxShadow: [
              '0 0 0px rgba(202, 138, 4, 0)',
              '0 0 20px rgba(202, 138, 4, 0.5)',
              '0 0 0px rgba(202, 138, 4, 0)'
            ]
          }}
          transition={{ duration: 2, repeat: Infinity }}
        />
      )}
      
      <div className={`${!hasFled ? 'cursor-pointer' : disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
        {children}
      </div>
      
      {/* Gold particles when hovering after fled */}
      {isHovering && hasFled && (
        <>
          {[...Array(6)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-2 h-2 bg-yellow-400 rounded-full"
              style={{
                left: '50%',
                top: '50%'
              }}
              initial={{ scale: 0, x: 0, y: 0 }}
              animate={{
                scale: [0, 1, 0],
                x: Math.cos((i / 6) * Math.PI * 2) * 30,
                y: Math.sin((i / 6) * Math.PI * 2) * 30,
                opacity: [0, 1, 0]
              }}
              transition={{
                duration: 1,
                repeat: Infinity,
                delay: i * 0.1
              }}
            />
          ))}
        </>
      )}
    </motion.div>
  );
};

/**
 * Submit button with weight effect
 */
export const HeavySubmitButton: React.FC<{
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}> = ({ onClick, disabled, children }) => {
  const [hasFled, setHasFled] = useState(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (hasFled || disabled) return;

    const button = e.currentTarget;
    const rect = button.getBoundingClientRect();
    const buttonCenterX = rect.left + rect.width / 2;
    const buttonCenterY = rect.top + rect.height / 2;
    
    const deltaX = e.clientX - buttonCenterX;
    const deltaY = e.clientY - buttonCenterY;
    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
    
    // Flee when cursor gets close (within 100px)
    if (distance < 100) {
      const fleeX = -deltaX * 2;
      const fleeY = -deltaY * 2;
      
      x.set(fleeX);
      y.set(fleeY);
      
      setTimeout(() => {
        x.set(0);
        y.set(0);
        setHasFled(true);
      }, 600);
    }
  };

  return (
    <motion.button
      onClick={onClick}
      disabled={disabled || !hasFled}
      onMouseMove={handleMouseMove}
      style={{ x, y }}
      className={`w-full py-4 rounded-xl font-bold uppercase tracking-widest transition-all ${
        disabled || !hasFled
          ? 'bg-zinc-700 text-zinc-500 cursor-not-allowed'
          : 'bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-500 hover:to-orange-500 text-white'
      }`}
      whileHover={hasFled && !disabled ? { scale: 1.02 } : {}}
      whileTap={hasFled && !disabled ? { scale: 0.98 } : {}}
      transition={{
        type: 'spring',
        stiffness: 50,
        damping: 20,
        mass: 5
      }}
    >
      {!hasFled ? '⚖️ Too Heavy to Click...' : children}
    </motion.button>
  );
};
