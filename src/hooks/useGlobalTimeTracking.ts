// src/hooks/useGlobalTimeTracking.ts
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { globalTimeTracker } from '../services/globalTimeTracker';

interface FeaturePathMapping {
  [path: string]: string;
}

const FEATURE_MAPPINGS: FeaturePathMapping = {
  '/dashboard/study-plan': 'AI_STUDY_PLANNER',
  '/dashboard/brainwave-entertainment': 'BRAINWAVE_ENTERTAINMENT',
  '/dashboard/ai-learning': 'AI_LEARNING_HUB',
  '/dashboard/posts': 'POSTS_FEED',
  '/dashboard/challenges': 'AI_CHALLENGE_ARENA',
  // '/dashboard/create-challenge': 'CHALLENGES',
  '/dashboard/assignments': 'ASSIGNMENT',
  '/dashboard/videos': 'VIDEOS',
  '/dashboard/study-materials': 'STUDY_MATERIAL',
  '/dashboard/courses': 'MY_COURSES',
  '/dashboard/attendance': 'ATTENDANCE',
  '/dashboard/grades': 'GRADES',
  '/dashboard/schedule': 'SCHEDULE',
  '/dashboard/my-tests': 'MY_TESTS',
  '/dashboard/parent-approvals': 'MY_PARENTS',
  '/dashboard': 'DASHBOARD',
  // Add more mappings as needed
};

interface UseGlobalTimeTrackingReturn {
  currentFeature: string | null;
  timeSpent: number;
  isTracking: boolean;
  startTracking: (feature: string, path: string) => void;
  stopTracking: () => void;
}

export const useGlobalTimeTracking = (
  userRole: string = 'student',
  enabled: boolean = true
): UseGlobalTimeTrackingReturn => {
  const location = useLocation();
  const [currentFeature, setCurrentFeature] = useState<string | null>(null);
  const [timeSpent, setTimeSpent] = useState<number>(0);
  const [isTracking, setIsTracking] = useState<boolean>(false);

  useEffect(() => {
    // Subscribe to global tracker updates
    const unsubscribe = globalTimeTracker.subscribe((time, feature) => {
      setTimeSpent(time);
      setCurrentFeature(feature);
      setIsTracking(feature !== null);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!enabled || userRole !== 'student') {
      globalTimeTracker.stopTracking();
      return;
    }

    const currentPath = location.pathname;
    const feature = FEATURE_MAPPINGS[currentPath];

    if (feature) {
      globalTimeTracker.startTracking(feature, currentPath);
    } else {
      globalTimeTracker.stopTracking();
    }

    // Cleanup on unmount
    return () => {
      globalTimeTracker.stopTracking();
    };
  }, [location.pathname, userRole, enabled]);

  return {
    currentFeature,
    timeSpent,
    isTracking,
    startTracking: globalTimeTracker.startTracking.bind(globalTimeTracker),
    stopTracking: globalTimeTracker.stopTracking.bind(globalTimeTracker)
  };
};
