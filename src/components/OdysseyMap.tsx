import React, { useRef, useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { StudentAvatar } from './StudentAvatar';
import type { OdysseyJourney, QuestPathNode } from '@/api/odysseyApi';
import { getSubjectMapTheme } from '@/config/odysseyThemes';

interface OdysseyMapProps {
  journey: OdysseyJourney;
  onNodeClick: (node: QuestPathNode) => void;
  isFullscreen?: boolean;
}

export const OdysseyMap: React.FC<OdysseyMapProps> = ({ journey, onNodeClick, isFullscreen = false }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [avatarPos, setAvatarPos] = useState({ x: 0, y: 0 });
  const [isMoving, setIsMoving] = useState(false);

  // Get subject-based theme
  const mapTheme = useMemo(() => getSubjectMapTheme(journey.subjectName), [journey.subjectName]);

  // Zigzag coordinates starting bottom-left to top-right
  const nodePositions = useMemo(() => [
    { x: 18, y: 82 }, // Level 1
    { x: 48, y: 72 }, // Level 2
    { x: 28, y: 52 }, // Level 3
    { x: 62, y: 38 }, // Level 4
    { x: 38, y: 22 }, // Level 5
    { x: 82, y: 12 }, // Boss Node
  ], []);

  if (!journey.currentQuestPath) {
    return (
      <div className="relative w-full h-[800px] rounded-[2.5rem] overflow-hidden border border-white/10 bg-gray-950 flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          className="w-16 h-16 border-4 border-amber-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  const updateAvatarPosition = () => {
    if (!containerRef.current) return;
    
    // Use requestAnimationFrame to ensure DOM is ready
    requestAnimationFrame(() => {
      if (!containerRef.current) return;
      
      const rect = containerRef.current.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;
      
      const isBossActive = journey.status === 'BOSS_READY' || journey.status === 'COMPLETED';
      const activeIndex = isBossActive ? 5 : journey.currentQuestPath.order - 1;
      const pos = nodePositions[activeIndex];

      setAvatarPos({ x: (width * pos.x) / 100, y: (height * pos.y) / 100 });
      setIsMoving(true);
      setTimeout(() => setIsMoving(false), 800);
    });
  };

  useEffect(() => {
    // Initial position
    updateAvatarPosition();
    
    // Update on resize
    window.addEventListener('resize', updateAvatarPosition);
    
    // Update when fullscreen changes - add small delay for DOM to settle
    const timeoutId = setTimeout(updateAvatarPosition, 100);
    
    return () => {
      window.removeEventListener('resize', updateAvatarPosition);
      clearTimeout(timeoutId);
    };
  }, [journey, nodePositions, isFullscreen]);

  // Update avatar when journey changes
  useEffect(() => {
    updateAvatarPosition();
  }, [journey.currentQuestPath.order, journey.status]);

  return (
    <motion.div 
      ref={containerRef}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.8, ease: "easeOut" }}
      className={`relative ${isFullscreen ? 'w-full h-screen' : 'w-full h-[800px]'} rounded-[3rem] overflow-hidden border-8 ${mapTheme.containerBorder} ${mapTheme.containerBackground} shadow-[0_0_50px_rgba(0,0,0,0.8)]`}
      style={{ 
        backgroundImage: `${mapTheme.backgroundOverlay}, url(${mapTheme.backgroundImg})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      }}
    >
      {/* Animated background image effects */}
      <motion.div
        className="absolute inset-0"
        animate={{
          scale: [1, 1.05, 1],
        }}
        transition={{
          duration: 20,
          repeat: Infinity,
          ease: "easeInOut"
        }}
        style={{
          backgroundImage: `url(${mapTheme.backgroundImg})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          opacity: 0.3,
        }}
      />

      {/* Animated ambient particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(15)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 bg-white/30 rounded-full"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
            }}
            animate={{
              y: [0, -30, 0],
              opacity: [0, 0.6, 0],
              scale: [0, 1.5, 0],
            }}
            transition={{
              duration: 3 + Math.random() * 2,
              repeat: Infinity,
              delay: Math.random() * 2,
              ease: "easeInOut"
            }}
          />
        ))}
      </div>

      {/* Animated gradient overlay */}
      <motion.div 
        className="absolute inset-0 pointer-events-none"
        animate={{
          background: [
            'radial-gradient(circle at 20% 30%, rgba(255,255,255,0.03) 0%, transparent 50%)',
            'radial-gradient(circle at 80% 70%, rgba(255,255,255,0.03) 0%, transparent 50%)',
            'radial-gradient(circle at 20% 30%, rgba(255,255,255,0.03) 0%, transparent 50%)',
          ]
        }}
        transition={{
          duration: 8,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      />
      {/* DASHED PATH WITH FOOTSTEPS */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ zIndex: 5 }}>
        <defs>
          <filter id="softGlow">
            <feGaussianBlur stdDeviation="2" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        
        {/* Draw dashed lines between each consecutive node */}
        {nodePositions.slice(0, -1).map((pos, index) => {
          const nextPos = nodePositions[index + 1];
          const isCompleted = index < (journey.currentQuestPath.order - 1);
          const isCurrent = index === (journey.currentQuestPath.order - 2);
          
          return (
            <g key={index}>
              {/* Subtle shadow for depth */}
              <line
                x1={`${pos.x}%`}
                y1={`${pos.y}%`}
                x2={`${nextPos.x}%`}
                y2={`${nextPos.y}%`}
                stroke="rgba(0,0,0,0.2)"
                strokeWidth="5"
                strokeDasharray="15 10"
                strokeLinecap="round"
              />
              
              {/* Main dashed path */}
              <line
                x1={`${pos.x}%`}
                y1={`${pos.y}%`}
                x2={`${nextPos.x}%`}
                y2={`${nextPos.y}%`}
                stroke={mapTheme.pathStroke}
                strokeWidth="4"
                strokeOpacity={isCompleted ? "0.7" : "0.3"}
                strokeDasharray="15 10"
                strokeLinecap="round"
                filter="url(#softGlow)"
              />
              
              {/* Animated dashes on current segment */}
              {isCurrent && (
                <motion.line
                  x1={`${pos.x}%`}
                  y1={`${pos.y}%`}
                  x2={`${nextPos.x}%`}
                  y2={`${nextPos.y}%`}
                  stroke={mapTheme.pathStroke}
                  strokeWidth="5"
                  strokeOpacity="0.9"
                  strokeDasharray="20 15"
                  strokeLinecap="round"
                  filter="url(#softGlow)"
                  animate={{
                    strokeDashoffset: [0, -35]
                  }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    ease: "linear"
                  }}
                />
              )}
            </g>
          );
        })}
        
        {/* Footsteps along completed path */}
        {nodePositions.slice(0, journey.status === 'COMPLETED' ? 6 : journey.currentQuestPath.order).map((pos, index) => {
          if (index === 0) return null; // Skip first node
          
          const prevPos = nodePositions[index - 1];
          const steps = 5; // Number of footsteps between nodes
          
          return Array.from({ length: steps }).map((_, stepIndex) => {
            const progress = (stepIndex + 1) / (steps + 1);
            const x = prevPos.x + (pos.x - prevPos.x) * progress;
            const y = prevPos.y + (pos.y - prevPos.y) * progress;
            const isLeft = stepIndex % 2 === 0;
            
            return (
              <g key={`${index}-${stepIndex}`}>
                {/* Footstep shadow */}
                <text
                  x={`${x}%`}
                  y={`${y}%`}
                  fontSize="16"
                  fill="rgba(0,0,0,0.3)"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  transform={`translate(${isLeft ? -3 : 3}, 0) rotate(${isLeft ? -15 : 15}, ${x}%, ${y}%)`}
                >
                  👣
                </text>
                {/* Footstep */}
                <motion.text
                  x={`${x}%`}
                  y={`${y}%`}
                  fontSize="16"
                  fill={mapTheme.pathStroke}
                  fillOpacity="0.6"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  filter="url(#softGlow)"
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 0.6, scale: 1 }}
                  transition={{ 
                    delay: (index - 1) * 0.3 + stepIndex * 0.1,
                    duration: 0.3 
                  }}
                  transform={`translate(${isLeft ? -3 : 3}, 0) rotate(${isLeft ? -15 : 15}, ${x}%, ${y}%)`}
                >
                  👣
                </motion.text>
              </g>
            );
          });
        })}
        
        {/* Glowing marker at current position */}
        {journey.currentQuestPath.order > 1 && (
          <motion.circle
            cx={`${nodePositions[journey.currentQuestPath.order - 1].x}%`}
            cy={`${nodePositions[journey.currentQuestPath.order - 1].y}%`}
            r="8"
            fill={mapTheme.pathStroke}
            fillOpacity="0.4"
            filter="url(#softGlow)"
            animate={{
              scale: [1, 1.5, 1],
              opacity: [0.4, 0.1, 0.4]
            }}
            transition={{
              duration: 2,
              repeat: Infinity
            }}
          />
        )}
      </svg>

      <StudentAvatar position={avatarPos} isMoving={isMoving} />

      {nodePositions.map((pos, index) => {
        const order = index + 1;
        const isBossNode = index === 5;
        const isActive = !isBossNode && order === journey.currentQuestPath.order && journey.status !== 'BOSS_READY' && journey.status !== 'COMPLETED';
        const isCompleted = !isBossNode && (order < journey.currentQuestPath.order || journey.status === 'BOSS_READY' || journey.status === 'COMPLETED');
        const isBossActive = isBossNode && journey.status === 'BOSS_READY';
        const isBossDefeated = isBossNode && journey.status === 'COMPLETED';

        if (isBossNode && journey.status !== 'BOSS_READY' && journey.status !== 'COMPLETED' && journey.status !== 'EXPLORING') return null;

        // Get node styles based on state
        const getNodeClasses = () => {
          if (isBossNode) {
            if (isBossActive || isBossDefeated) {
              return `${mapTheme.nodeStyles.boss.border} ${mapTheme.nodeStyles.boss.background} ${mapTheme.nodeStyles.boss.text} ${mapTheme.nodeStyles.boss.shadow}`;
            }
          }
          if (isActive) {
            return `${mapTheme.nodeStyles.active.border} ${mapTheme.nodeStyles.active.background} ${mapTheme.nodeStyles.active.text} ${mapTheme.nodeStyles.active.shadow}`;
          }
          if (isCompleted) {
            return `${mapTheme.nodeStyles.completed.border} ${mapTheme.nodeStyles.completed.background} ${mapTheme.nodeStyles.completed.text} opacity-80`;
          }
          return `${mapTheme.nodeStyles.locked.border} ${mapTheme.nodeStyles.locked.background} ${mapTheme.nodeStyles.locked.text} cursor-not-allowed`;
        };

        return (
          <div key={index} className="absolute z-20 -translate-x-1/2 -translate-y-1/2" style={{ left: `${pos.x}%`, top: `${pos.y}%` }}>
            <div className="flex flex-col items-center">
              <motion.button
                whileHover={(isActive || isBossActive) ? { scale: 1.1, rotate: 5 } : {}}
                whileTap={(isActive || isBossActive) ? { scale: 0.95 } : {}}
                onClick={() => (isActive || isBossActive) && onNodeClick(journey.currentQuestPath)}
                className={`
                  relative transition-all duration-700 
                  ${isBossNode ? 'w-28 h-28 text-6xl' : 'w-20 h-20 text-2xl'} 
                  rounded-full border-4 flex items-center justify-center font-black
                  shadow-[0_10px_20px_rgba(0,0,0,0.6)]
                  ${getNodeClasses()}
                `}
              >
                {/* Visual texture overlay */}
                <div className="absolute inset-0 rounded-full opacity-20 bg-[url('https://www.transparenttextures.com/patterns/dark-matter.png')]" />
                
                <span className="relative z-10 drop-shadow-md">
                  {isBossNode ? (isBossDefeated ? '✓' : '👹') : (isCompleted ? '✓' : order)}
                </span>

                {(isActive || isBossActive) && (
                   <motion.span 
                    animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0, 0.5] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className={`absolute -inset-4 rounded-full border-4 ${mapTheme.nodeStyles.active.border}/40`}
                   />
                )}
              </motion.button>

              <span className={`
                mt-4 px-3 py-1 rounded-full text-[12px] font-black uppercase tracking-widest bg-white/90 dark:bg-black/60 backdrop-blur-sm border
                ${isBossActive ? 'text-red-600 dark:text-red-400 border-red-600 dark:border-red-500 animate-pulse' : 
                  isActive ? `${mapTheme.nodeStyles.active.text} ${mapTheme.nodeStyles.active.border}` : 'text-zinc-700 dark:text-zinc-500 border-zinc-400 dark:border-zinc-700'}
              `}>
                {isBossNode ? (isBossDefeated ? 'DEFEATED' : 'BOSS') : 
                 isActive ? journey.currentQuestPath.chapterName : `Lvl ${order}`}
              </span>
            </div>
          </div>
        );
      })}

      {/* Vignette effect */}
      <div className="absolute inset-0 pointer-events-none shadow-[inset_0_0_150px_rgba(0,0,0,0.7)]" />
      
      {/* Subtle animated border glow */}
      <motion.div 
        className="absolute inset-0 pointer-events-none rounded-[3rem]"
        animate={{
          boxShadow: [
            'inset 0 0 30px rgba(255,255,255,0.05)',
            'inset 0 0 50px rgba(255,255,255,0.1)',
            'inset 0 0 30px rgba(255,255,255,0.05)',
          ]
        }}
        transition={{
          duration: 4,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      />
    </motion.div>
  );
};