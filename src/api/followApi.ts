import { apiRequest } from './config';

export interface FollowProfile {
  id: string;
  userId: string;
  fullname: string;
  enrollmentNumber?: string;
  profilePicture?: string;
}

export interface FollowStats {
  followers: number;
  following: number;
  mutualFollowers: number;
}

export interface FollowStatus {
  isFollowing: boolean;
  isFollowedBy: boolean;
  isMutual: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// Follow a profile
export const followProfile = async (profileId: string): Promise<ApiResponse<any>> => {
  try {
    const data = await apiRequest(`/follows/${profileId}`, {
      method: 'POST',
    });
    return { success: true, data };
  } catch (error) {
    console.error('Error following profile:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to follow profile' 
    };
  }
};

// Unfollow a profile
export const unfollowProfile = async (profileId: string): Promise<ApiResponse<any>> => {
  try {
    const data = await apiRequest(`/follows/${profileId}`, {
      method: 'DELETE',
    });
    return { success: true, data };
  } catch (error) {
    console.error('Error unfollowing profile:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to unfollow profile' 
    };
  }
};

// Get followers of a profile
export const getFollowers = async (profileId: string): Promise<ApiResponse<{ count: number; followers: FollowProfile[] }>> => {
  try {
    const data = await apiRequest(`/follows/${profileId}/followers`);
    return { success: true, data };
  } catch (error) {
    console.error('Error fetching followers:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to fetch followers' 
    };
  }
};

// Get profiles that a user is following
export const getFollowing = async (profileId: string): Promise<ApiResponse<{ count: number; following: FollowProfile[] }>> => {
  try {
    const data = await apiRequest(`/follows/${profileId}/following`);
    return { success: true, data };
  } catch (error) {
    console.error('Error fetching following:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to fetch following' 
    };
  }
};

// Check follow status between current user and a profile
export const checkFollowStatus = async (profileId: string): Promise<ApiResponse<FollowStatus>> => {
  try {
    const data = await apiRequest(`/follows/${profileId}/status`);
    return { success: true, data };
  } catch (error) {
    console.error('Error checking follow status:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to check follow status' 
    };
  }
};

// Get follow statistics for a profile
export const getFollowStats = async (profileId: string): Promise<ApiResponse<{ profileId: string; stats: FollowStats }>> => {
  try {
    const data = await apiRequest(`/follows/${profileId}/stats`);
    return { success: true, data };
  } catch (error) {
    console.error('Error fetching follow stats:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to fetch follow stats' 
    };
  }
};

// Get mutual followers
export const getMutualFollowers = async (profileId: string): Promise<ApiResponse<{ count: number; mutualFollowers: FollowProfile[] }>> => {
  try {
    const data = await apiRequest(`/follows/${profileId}/mutual`);
    return { success: true, data };
  } catch (error) {
    console.error('Error fetching mutual followers:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to fetch mutual followers' 
    };
  }
};