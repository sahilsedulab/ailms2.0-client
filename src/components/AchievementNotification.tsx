import React, { useState, useEffect } from 'react';
import type { Achievement } from '../api/achievementApi';

interface AchievementNotificationProps {
  achievement: Achievement;
  isVisible: boolean;
  onClose: () => void;
  points: number;
}

const AchievementNotification: React.FC<AchievementNotificationProps> = ({
  achievement,
  isVisible,
  onClose,
  points
}) => {
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    if (isVisible) {
      setIsAnimating(true);
      // Auto-close after 5 seconds
      const timer = setTimeout(() => {
        handleClose();
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [isVisible]);

  const handleClose = () => {
    setIsAnimating(false);
    setTimeout(onClose, 300); // Wait for animation to complete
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

  const getRarityGlow = (rarity: string) => {
    switch (rarity) {
      case 'common': return 'shadow-gray-500/50';
      case 'rare': return 'shadow-blue-500/50';
      case 'epic': return 'shadow-purple-500/50';
      case 'legendary': return 'shadow-yellow-500/50';
      default: return 'shadow-gray-500/50';
    }
  };

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
      {/* Backdrop */}
      <div 
        className={`absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${
          isAnimating ? 'opacity-100' : 'opacity-0'
        }`} 
      />
      
      {/* Notification Card */}
      <div 
        className={`relative pointer-events-auto transform transition-all duration-500 ${
          isAnimating 
            ? 'scale-100 opacity-100 translate-y-0' 
            : 'scale-75 opacity-0 translate-y-8'
        }`}
      >
        {/* Celebration Effects */}
        <div className="absolute inset-0 pointer-events-none">
          {/* Confetti particles */}
          {[...Array(12)].map((_, i) => (
            <div
              key={i}
              className={`absolute w-2 h-2 bg-gradient-to-r ${getRarityColor(achievement.rarity)} rounded-full animate-bounce`}
              style={{
                left: `${20 + (i * 5)}%`,
                top: `${10 + (i % 3) * 20}%`,
                animationDelay: `${i * 0.1}s`,
                animationDuration: '2s'
              }}
            />
          ))}
          
          {/* Glow effect */}
          <div 
            className={`absolute inset-0 bg-gradient-to-r ${getRarityColor(achievement.rarity)} rounded-3xl blur-3xl opacity-30 animate-pulse`}
          />
        </div>

        {/* Main Card */}
        <div className={`relative glass-effect rounded-3xl border-2 border-white/20 p-8 max-w-md w-full shadow-2xl ${getRarityGlow(achievement.rarity)}`}>
          {/* Close Button */}
          <button
            onClick={handleClose}
            className="absolute top-4 right-4 w-8 h-8 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white/60 hover:text-white transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* Achievement Unlocked Header */}
          <div className="text-center mb-6">
            <div className="text-yellow-400 font-bold text-lg mb-2 animate-pulse">
              🎉 ACHIEVEMENT UNLOCKED! 🎉
            </div>
            <div className="w-16 h-1 bg-gradient-to-r from-yellow-400 to-orange-400 mx-auto rounded-full"></div>
          </div>

          {/* Achievement Icon */}
          <div className="text-center mb-6">
            <div 
              className={`w-24 h-24 bg-gradient-to-r ${getRarityColor(achievement.rarity)} rounded-full flex items-center justify-center mx-auto text-4xl shadow-2xl animate-bounce mb-4 overflow-hidden`}
            >
              {achievement.icon ? (
                achievement.icon.startsWith('http') || achievement.icon.startsWith('data:') ? (
                  <img 
                    src={achievement.icon} 
                    alt={achievement.title}
                    className="w-20 h-20 object-cover rounded-full"
                  />
                ) : (
                  <div className="text-4xl">{achievement.icon}</div>
                )
              ) : (
                <div className="text-4xl">🏆</div>
              )}
            </div>
            
            {/* Rarity Badge */}
            <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-bold bg-gradient-to-r ${getRarityColor(achievement.rarity)} text-white shadow-lg`}>
              {achievement.rarity.toUpperCase()}
            </div>
          </div>

          {/* Achievement Details */}
          <div className="text-center space-y-4">
            <h3 className="text-2xl font-bold text-white">{achievement.title}</h3>
            <p className="text-gray-300 text-sm leading-relaxed">{achievement.description}</p>
            
            {/* Points Earned */}
            <div className="bg-white/10 rounded-2xl p-4 border border-white/20">
              <div className="text-3xl font-bold text-yellow-400 mb-1">+{points}</div>
              <div className="text-sm text-gray-400">Points Earned</div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 mt-6">
            <button
              onClick={handleClose}
              className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-600 to-cyan-600 text-white font-semibold rounded-xl hover:from-purple-700 hover:to-cyan-700 transition-all duration-200 shadow-lg"
            >
              Awesome!
            </button>
            <button
              onClick={() => {
                // Navigate to achievements page
                handleClose();
              }}
              className="px-6 py-3 bg-white/10 text-white font-semibold rounded-xl hover:bg-white/20 transition-all duration-200 border border-white/20"
            >
              View All
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AchievementNotification;