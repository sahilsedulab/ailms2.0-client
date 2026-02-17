// Feature flags configuration
export const FEATURES = {
  // Story tracking and viewers feature
  STORY_TRACKING: import.meta.env.VITE_ENABLE_STORY_TRACKING !== 'false',
  
  // Other features can be added here
  COMMENTS_LIKE: true,
  POST_SHARING: true,
} as const;

// Helper function to check if a feature is enabled
export const isFeatureEnabled = (feature: keyof typeof FEATURES): boolean => {
  return FEATURES[feature];
};

// Development mode check
export const isDevelopment = import.meta.env.DEV;

// API configuration
export const API_CONFIG = {
  BASE_URL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
  TIMEOUT: 10000, // 10 seconds
} as const;