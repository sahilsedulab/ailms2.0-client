import React from 'react';
import type { CombatTextItem } from '../../hooks/useCombatText';

interface CombatTextProps {
  texts: CombatTextItem[];
}

/**
 * CombatText Component
 * Renders floating point markers over the game grid with neon effects and smooth animations.
 */
export const CombatText: React.FC<CombatTextProps> = ({ texts }) => {
  return (
    <div className="absolute inset-0 pointer-events-none z-[100] overflow-hidden">
      {texts.map((item) => {
        const isNegative = item.text.startsWith('-');
        
        return (
          <div
            key={item.id}
            className="absolute font-black select-none pointer-events-none tracking-tighter"
            style={{
              left: `${item.x}px`,
              top: `${item.y}px`,
              color: item.color,
              // Multi-layered shadow for high visibility and neon "glow"
              textShadow: `
                0 0 5px ${item.color},
                0 0 15px ${item.color},
                0 2px 2px rgba(0,0,0,0.9)
              `,
              // Using a custom cubic-bezier for a "bouncy" pop effect
              animation: 'gameFloatUp 1.2s cubic-bezier(0.18, 0.89, 0.32, 1.28) forwards',
              fontSize: '1.75rem',
              whiteSpace: 'nowrap',
              willChange: 'transform, opacity'
            }}
          >
            {/* Visual Indicator: Arrow symbols based on value direction */}
            <span className="mr-1 inline-block transform -translate-y-[2px]">
              {isNegative ? '▼' : '▲'}
            </span>
            {item.text}
          </div>
        );
      })}

      <style>{`
        @keyframes gameFloatUp {
          0% {
            opacity: 0;
            transform: translate(-50%, 0) scale(0.4);
          }
          15% {
            opacity: 1;
            transform: translate(-50%, -30px) scale(1.3);
          }
          30% {
            transform: translate(-50%, -35px) scale(1);
          }
          100% {
            opacity: 0;
            transform: translate(-50%, -100px) scale(0.9);
          }
        }
      `}</style>
    </div>
  );
};