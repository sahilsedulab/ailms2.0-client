import { API_BASE_URL } from './config';

export interface Achievement {
  id: number;
  title: string;
  description: string;
  icon?: string;
  triggerType: string;
  conditionType: string;
  conditionValue: number;
  meta?: {
    [key: string]: any;
  };
  isActive: boolean;
  points: number;
  rarity: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserAchievement {
  id: number;
  userId: string;
  achievementId: number;
  achievement: Achievement;
  earnedData?: {
    score?: number;
    accuracy?: number;
    streak?: number;
    metadata?: { [key: string]: any };
  };
  earnedAt: string;
}

export interface AchievementStats {
  totalAchievements: number;
  totalPoints: number;
  recentAchievements: UserAchievement[];
  byRarity: {
    rarity: string;
    count: number;
    totalPoints: number;
  }[];
}

export interface CreateAchievementData {
  title: string;
  description: string;
  icon?: string;
  triggerType: string;
  conditionType: string;
  conditionValue: number;
  meta?: any;
  points?: number;
  rarity?: string;
}

// Achievement Enums (matching backend - simplified)
export const ACHIEVEMENT_TRIGGERS = {
  // Post-related achievements (content creation only)
  POST_CREATED: "POST_CREATED",
  POST_LIKE_RECEIVED: "POST_LIKE_RECEIVED",
  POST_COMMENT_RECEIVED: "POST_COMMENT_RECEIVED",
  
  // Story-related achievements (content creation only)
  STORY_CREATED: "STORY_CREATED",
  STORY_VIEW_RECEIVED: "STORY_VIEW_RECEIVED",
  STORY_LIKE_RECEIVED: "STORY_LIKE_RECEIVED",
  
  // Challenge-related achievements (content creation and participation)
  CHALLENGE_CREATED: "CHALLENGE_CREATED",
  CHALLENGE_ACCEPTED: "CHALLENGE_ACCEPTED",
  CHALLENGE_WON: "CHALLENGE_WON",
  
  // Game-related achievements (content creation and completion)
  GAME_CREATED: "GAME_CREATED",
  GAME_COMPLETED: "GAME_COMPLETED",
  CHAPTER_COMPLETED: "CHAPTER_COMPLETED",
  BOSS_DEFEATED: "BOSS_DEFEATED"
} as const;

export const ACHIEVEMENT_CONDITIONS = {
  COUNT: "COUNT",
  FIRST_TIME: "FIRST_TIME"
} as const;

export const ACHIEVEMENT_RARITIES = {
  COMMON: "common",
  RARE: "rare",
  EPIC: "epic",
  LEGENDARY: "legendary"
} as const;

// API Functions
export const achievementApi = {
  // Public endpoints
  async getAllAchievements(activeOnly = false) {
    const response = await fetch(`${API_BASE_URL}/api/achievements?active=${activeOnly}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    return await response.json();
  },

  async getAchievementById(id: number) {
    const response = await fetch(`${API_BASE_URL}/api/achievements/${id}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    return await response.json();
  },

  // User endpoints (authenticated)
  async getUserAchievements() {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/api/achievements/user/achievements`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    });
    return await response.json();
  },

  async getUserAchievementStats() {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/api/achievements/user/achievements/stats`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    });
    return await response.json();
  },

  async getUserAchievementProgress() {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/api/achievements/user/progress`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    });
    return await response.json();
  },

  // Admin endpoints
  async createAchievement(data: CreateAchievementData, iconFile?: File) {
    const token = localStorage.getItem('access_token');
    
    // Create FormData for file upload
    const formData = new FormData();
    formData.append('title', data.title);
    formData.append('description', data.description);
    formData.append('triggerType', data.triggerType);
    formData.append('conditionType', data.conditionType);
    formData.append('conditionValue', data.conditionValue.toString());
    formData.append('points', (data.points || 10).toString());
    formData.append('rarity', data.rarity || 'common');
    
    if (data.meta) {
      formData.append('meta', JSON.stringify(data.meta));
    }
    
    if (iconFile) {
      formData.append('achievementIcon', iconFile);
    } else if (data.icon) {
      formData.append('icon', data.icon);
    }

    const response = await fetch(`${API_BASE_URL}/api/achievements/admin/achievements`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: formData,
    });
    return await response.json();
  },

  async updateAchievement(id: number, data: Partial<CreateAchievementData>, iconFile?: File) {
    const token = localStorage.getItem('access_token');
    
    // Create FormData for file upload
    const formData = new FormData();
    
    if (data.title) formData.append('title', data.title);
    if (data.description) formData.append('description', data.description);
    if (data.triggerType) formData.append('triggerType', data.triggerType);
    if (data.conditionType) formData.append('conditionType', data.conditionType);
    if (data.conditionValue !== undefined) formData.append('conditionValue', data.conditionValue.toString());
    if (data.points !== undefined) formData.append('points', data.points.toString());
    if (data.rarity) formData.append('rarity', data.rarity);
    
    if (data.meta) {
      formData.append('meta', JSON.stringify(data.meta));
    }
    
    if (iconFile) {
      formData.append('achievementIcon', iconFile);
    } else if (data.icon !== undefined) {
      formData.append('icon', data.icon);
    }

    const response = await fetch(`${API_BASE_URL}/api/achievements/admin/achievements/${id}`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: formData,
    });
    return await response.json();
  },

  async toggleAchievementActive(id: number) {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/api/achievements/admin/achievements/${id}/toggle`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    });
    return await response.json();
  },

  async deleteAchievement(id: number) {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/api/achievements/admin/achievements/${id}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    });
    return await response.json();
  },

  async getAchievementStats() {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/api/achievements/admin/achievements/stats`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    });
    return await response.json();
  },

  // Development/Testing
  async testAchievementTrigger(trigger: string, metadata?: any) {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/api/achievements/test/achievement-trigger`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ trigger, metadata }),
    });
    return await response.json();
  },

  // Debug user achievements
  async debugUserAchievements() {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/api/achievements/debug/user-achievements`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    });
    return await response.json();
  },
};

export default achievementApi;