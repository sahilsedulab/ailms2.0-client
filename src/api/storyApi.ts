import { apiRequest } from './config';

export interface Story {
  id: string;
  studentProfileId: string;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  expiresAt: string;
  createdAt: string;
  likesCount: number;
}

export interface CreateStoryResponse {
  message: string;
  data: Story;
}

export interface GetStoriesResponse {
  message: string;
  count: number;
  data: Story[];
}

export interface StoryViewer {
  id: string;
  storyId: string;
  viewerProfileId: string;
  seenAt: string; // Backend uses seenAt, not viewedAt
  viewer: {
    id: string;
    username: string;
    profilePicture?: string;
    user: {
      id: string;
      fullname: string;
      email: string;
    };
  };
}

export interface StoryLike {
  id: string;
  likeableType: string;
  likeableId: string;
  userId: string;
  storyId: string;
  createdAt: string;
  user: {
    id: string;
    username: string;
    profilePicture?: string;
    user: {
      id: string;
      fullname: string;
      email: string;
    };
  };
}

export interface GetStoryLikesResponse {
  message: string;
  likes: StoryLike[];
  page: number;
  totalPages: number;
  total: number;
}


export const storyApi = {
  // Create a new story
  createStory: async (profileId: string, file: File): Promise<CreateStoryResponse> => {
    const formData = new FormData();
    formData.append('profileId', profileId);
    formData.append('story-media', file);

    const token = localStorage.getItem('access_token');
    const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

    const response = await fetch(`${API_BASE_URL}/api/story/create-story`, {
      method: 'POST',
      headers: {
        ...(token && { 'Authorization': `Bearer ${token}` }),
        // Don't set Content-Type for FormData - let browser handle it
      },
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
    }

    return response.json();
  },

  // Get all stories from followed users
  getAllStories: async (profileId: string): Promise<GetStoriesResponse> => {
    return await apiRequest(`/story/get-all-story/${profileId}`);
  },

  // Get your own stories - matches backend route /get-my-own-story/:profileId
  getMyStories: async (profileId: string): Promise<GetStoriesResponse> => {
    return await apiRequest(`/story/get-my-own-story/${profileId}`);
  },

  // Delete a story
  deleteStory: async (storyId: string): Promise<{ message: string }> => {
    return await apiRequest(`/story/delete-story/${storyId}`, {
      method: 'DELETE',
    });
  },

  // Mark story as seen - matches backend route /story-seen
  markStoryAsSeen: async (storyId: string, viewerProfileId: string): Promise<{ message: string }> => {
    return await apiRequest('/story/story-seen', {
      method: 'POST',
      body: JSON.stringify({ storyId, viewerProfileId }),
    });
  },

  // Get story viewers - matches backend route /get-story-viewers/:storyId
  getStoryViewers: async (storyId: string, profileId: string): Promise<{ message: string; data: StoryViewer[]; totalViews: number }> => {
    return await apiRequest(`/story/get-story-viewers/${storyId}?profileId=${profileId}`);
  },

  // Like a story
  likeStory: async (storyId: string, profileId: string): Promise<{ message: string }> => {
    return await apiRequest('/story/like-story', {
      method: 'POST',
      body: JSON.stringify({ storyId, profileId }),
    });
  },

  // Unlike a story
  unlikeStory: async (storyId: string, profileId: string): Promise<{ message: string }> => {
    return await apiRequest('/story/unlike-story', {
      method: 'POST',
      body: JSON.stringify({ storyId, profileId }),
    });
  },

  // Get story likes - matches backend route /story-likes/:storyId
  getStoryLikes: async (storyId: string, page: number = 1, limit: number = 20): Promise<GetStoryLikesResponse> => {
    return await apiRequest(`/story/story-likes/${storyId}?page=${page}&limit=${limit}`);
  }


};
