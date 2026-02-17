import { useState, useEffect, useCallback } from 'react';
import type { Achievement } from '../api/achievementApi';

interface AchievementNotificationData {
  achievement: Achievement;
  points: number;
  timestamp: number;
}

export const useAchievementNotifications = () => {
  const [notifications, setNotifications] = useState<AchievementNotificationData[]>([]);
  const [currentNotification, setCurrentNotification] = useState<AchievementNotificationData | null>(null);

  // Show achievement notification
  const showAchievementNotification = useCallback((achievement: Achievement, points: number) => {
    const notification: AchievementNotificationData = {
      achievement,
      points,
      timestamp: Date.now()
    };

    setNotifications(prev => [...prev, notification]);
  }, []);

  // Process notification queue
  useEffect(() => {
    if (!currentNotification && notifications.length > 0) {
      const nextNotification = notifications[0];
      setCurrentNotification(nextNotification);
      setNotifications(prev => prev.slice(1));
    }
  }, [notifications, currentNotification]);

  // Close current notification
  const closeCurrentNotification = useCallback(() => {
    setCurrentNotification(null);
  }, []);

  // Listen for achievement events (WebSocket or polling)
  useEffect(() => {
    // This would be replaced with actual WebSocket connection or polling
    const handleAchievementEarned = (event: CustomEvent) => {
      const { achievement, points } = event.detail;
      showAchievementNotification(achievement, points);
    };

    // Listen for custom achievement events
    window.addEventListener('achievementEarned', handleAchievementEarned as EventListener);

    // In production, you would set up WebSocket connection here:
    // const socket = new WebSocket('ws://localhost:3001');
    // socket.onmessage = (event) => {
    //   const data = JSON.parse(event.data);
    //   if (data.type === 'ACHIEVEMENT_EARNED') {
    //     showAchievementNotification(data.achievement, data.points);
    //   }
    // };

    return () => {
      window.removeEventListener('achievementEarned', handleAchievementEarned as EventListener);
      // socket?.close();
    };
  }, [showAchievementNotification]);

  return {
    currentNotification,
    closeCurrentNotification,
    showAchievementNotification
  };
};

// Helper function to trigger achievement notifications from anywhere in the app
export const triggerAchievementNotification = (achievement: Achievement, points: number) => {
  const event = new CustomEvent('achievementEarned', {
    detail: { achievement, points }
  });
  window.dispatchEvent(event);
};

export default useAchievementNotifications;