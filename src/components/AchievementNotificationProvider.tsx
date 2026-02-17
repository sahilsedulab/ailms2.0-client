import React from 'react';
import AchievementNotification from './AchievementNotification';
import { useAchievementNotifications } from '../hooks/useAchievementNotifications';

interface AchievementNotificationProviderProps {
  children: React.ReactNode;
}

const AchievementNotificationProvider: React.FC<AchievementNotificationProviderProps> = ({ children }) => {
  const { currentNotification, closeCurrentNotification } = useAchievementNotifications();

  return (
    <>
      {children}
      {currentNotification && (
        <AchievementNotification
          achievement={currentNotification.achievement}
          points={currentNotification.points}
          isVisible={true}
          onClose={closeCurrentNotification}
        />
      )}
    </>
  );
};

export default AchievementNotificationProvider;