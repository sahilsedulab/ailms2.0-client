import { API_BASE_URL } from './config';

export interface TokenOverview {
  overall: {
    totalTokens: number;
    totalUsers: number;
    totalUsages: number;
    averageTokensPerUser: number;
    averageTokensPerUsage: number;
  };
  byFeature: {
    feature: string;
    totalTokens: number;
    userCount: number;
  }[];
  byUserType: {
    userType: 'STUDENT' | 'FACULTY';
    totalTokens: number;
    userCount: number;
    averageTokensPerUser: number;
  }[];
  // These will be added from date range calls
  todayTokens?: number;
  weekTokens?: number;
  monthTokens?: number;
}

export interface TopUser {
  userId: string;
  userType: 'STUDENT' | 'FACULTY';
  totalTokens: number;
  usageCount?: number; // For feature-specific top users
}

export interface FeatureStats {
  feature: string;
  totalTokens: number;
  userCount: number;
}

export interface UserTypeStats {
  userType: 'STUDENT' | 'FACULTY';
  totalTokens: number;
  userCount: number;
  averageTokensPerUser: number;
}

export interface UserFeatureMatrix {
  userId: string;
  userName?: string; // This might need to be resolved from userId
  userType: 'STUDENT' | 'FACULTY';
  feature: string;
  totalTokens: number;
  usageCount: number;
  // Additional fields for filtering - these might need to be resolved from user data
  universityName?: string;
  collegeName?: string;
  departmentName?: string;
}

export interface DateRangeStats {
  startDate: string;
  endDate: string;
  dailyStats: {
    date: string;
    totalTokens: number;
    usageCount: number;
  }[];
  totalDays: number;
  summary: {
    totalTokens: number;
    totalUsages: number;
    averageTokensPerDay: number;
  };
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  error?: any;
}

class TokenAnalyticsApi {
  private getAuthHeaders() {
    const token = localStorage.getItem('access_token') || localStorage.getItem('token');
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    };
  }

  private async makeRequest<T>(endpoint: string): Promise<ApiResponse<T>> {
    const url = `${API_BASE_URL}/api/token-analytics${endpoint}`;
    
    try {
      const response = await fetch(url, {
        headers: this.getAuthHeaders(),
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }
      
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('API call failed:', error);
      throw error;
    }
  }

  // Overview and general statistics
  async getOverview(): Promise<ApiResponse<TokenOverview>> {
    return this.makeRequest('/overview');
  }

  async getLeaderboard(limit: number = 20): Promise<ApiResponse<{
    overallLeaderboard: { rank: number; userId: string; userType: 'STUDENT' | 'FACULTY'; totalTokens: number; }[];
    featureLeaderboards: { feature: string; leaderboard: { rank: number; userId: string; userType: 'STUDENT' | 'FACULTY'; totalTokens: number; usageCount: number; }[]; }[];
    featureStats: FeatureStats[];
  }>> {
    return this.makeRequest(`/leaderboard?limit=${limit}`);
  }

  // User-based analytics
  async getTopUsers(limit: number = 10): Promise<ApiResponse<{ 
    topUsers: TopUser[];
    limit: number;
    count: number;
  }>> {
    return this.makeRequest(`/top-users?limit=${limit}`);
  }

  async getUserStats(userId: string): Promise<ApiResponse<any>> {
    return this.makeRequest(`/users/${userId}`);
  }

  async getUserFeatureStats(userId: string, feature: string): Promise<ApiResponse<any>> {
    return this.makeRequest(`/users/${userId}/features/${feature}`);
  }

  async getUserFeatureMatrix(): Promise<ApiResponse<{ rawMatrix: UserFeatureMatrix[] }>> {
    return this.makeRequest('/user-feature-matrix');
  }

  // Feature-based analytics
  async getFeatureStats(): Promise<ApiResponse<{ 
    features: FeatureStats[];
    totalFeatures: number;
  }>> {
    return this.makeRequest('/features');
  }

  async getTopUsersByFeature(feature: string, limit: number = 10): Promise<ApiResponse<{ 
    feature: string;
    topUsers: TopUser[];
    limit: number;
    count: number;
  }>> {
    return this.makeRequest(`/features/${feature}/top-users?limit=${limit}`);
  }

  // User type analytics
  async getUserTypeStats(): Promise<ApiResponse<{ 
    userTypes: UserTypeStats[];
    totalUserTypes: number;
  }>> {
    return this.makeRequest('/user-types');
  }

  // Date range analytics
  async getDateRangeStats(startDate: string, endDate: string): Promise<ApiResponse<DateRangeStats>> {
    return this.makeRequest(`/date-range?startDate=${startDate}&endDate=${endDate}`);
  }
}

export const tokenAnalyticsApi = new TokenAnalyticsApi();