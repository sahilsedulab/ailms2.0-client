import React, { useState, useEffect } from 'react';
import type { Achievement } from '../api/achievementApi';

interface AchievementToastProps {
  achievement: Achievement;
  points: number;
  isVisible: boolean;
  onClose: () => void;
}

const AchievementToast: React.FC<AchievementToastProps> = ({
  achievement,
  points,
  isVisible,
  onClose
}) => {
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    if (isVisible) {
      setIsAnimating(true);
      // Auto-close after 4 seconds
      const timer = setTimeout(() => {
        handleClose();
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [isVisible]);

  const handleClose = () => {
    setIsAnimating(false);
    setTimeout(onClose, 300);
  };

  const getRarityColor = (rarity: string) => {
    switch (rarity) {
      case 'common': return 'from-gray-500 to-gray-600';
      case 'rare': return 'from-blue-500 to-blue-600';
      case 'epic': return 'from-purple-500 to-purple-600';
      case 'legendary': return 'from-yellow-500 to-orange-500';
      default: return 'from-gray-500 to-gray-600';
    }
  };

  if (!isVisible) return null;

  return (
    <div className="fixed top-4 right-4 z-50 pointer-events-none">
      <div 
        className={`pointer-events-auto transform transition-all duration-300 ${
          isAnimating 
            ? 'translate-x-0 opacity-100' 
            : 'translate-x-full opacity-0'
        }`}
      >
        <div className="glass-effect rounded-2xl border border-white/20 p-4 max-w-sm shadow-2xl">
          {/* Close Button */}
          <button
            onClick={handleClose}
            className="absolute top-2 right-2 w-6 h-6 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white/60 hover:text-white transition-colors"
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          <div className="flex items-start gap-3 pr-6">
            {/* Achievement Icon */}
            <div 
              className={`w-12 h-12 bg-gradient-to-r ${getRarityColor(achievement.rarity)} rounded-full flex items-center justify-center text-xl shadow-lg flex-shrink-0 overflow-hidden`}
            >
              {achievement.icon ? (
                achievement.icon.startsWith('http') || achievement.icon.startsWith('data:') ? (
                  <img 
                    src={achievement.icon} 
                    alt={achievement.title}
                    className="w-10 h-10 object-cover rounded-full"
                  />
                ) : (
                  <div className="text-xl">{achievement.icon}</div>
                )
              ) : (
                <div className="text-xl">🏆</div>
              )}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="text-yellow-400 font-semibold text-sm mb-1">
                Achievement Unlocked!
              </div>
              <h4 className="text-white font-semibold text-sm mb-1 truncate">
                {achievement.title}
              </h4>
              <p className="text-gray-400 text-xs mb-2 line-clamp-2">
                {achievement.description}
              </p>
              <div className="flex items-center gap-2">
                <span className={`px-2 py-0.5 rounded text-xs font-medium bg-gradient-to-r ${getRarityColor(achievement.rarity)} text-white`}>
                  {achievement.rarity}
                </span>
                <span className="text-yellow-400 text-xs font-semibold">
                  +{points} pts
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AchievementToast;