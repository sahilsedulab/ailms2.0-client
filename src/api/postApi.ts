import { apiRequest, getAuthToken, API_BASE_URL } from './config.js';

export interface Post {
  id: string;
  caption?: string;
  type: 'text' | 'image' | 'video' | 'mixed';
  imageUrls?: string[];
  videoUrl?: string;
  youtubeVideoId?: string;
  authorId: string;
  author?: {
    id: string;
    userId: string;
    user?: {
      id: string;
      fullname: string;
      email: string;
    };
    profilePicture?: string;
  };
  authorName?: string;
  authorProfilePicture?: string;
  likesCount: number;
  commentsCount: number;
  isLiked?: boolean;
  isLikedByCurrentUser?: boolean;
  likesPreview?: Array<{
    id: string;
    userId: string;
    fullname: string;
    profilePicture?: string;
    createdAt: string;
  }>;
  commentsPreview?: Array<{
    id: string;
    userId: string;
    fullname: string;
    profilePicture?: string;
    content: string;
    repliesCount: number;
    createdAt: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePostData {
  content: string; // This will be sent as 'caption' to the server
  files?: File[];
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

// Create a new post with optional file uploads
export const createPost = async (postData: CreatePostData): Promise<ApiResponse<{ post: Post }>> => {
  try {
    const token = getAuthToken();
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const formData = new FormData();
    formData.append('caption', postData.content);
    
    // Add files if provided - separate images and videos
    if (postData.files && postData.files.length > 0) {
      postData.files.forEach((file) => {
        if (file.type.startsWith('image/')) {
          formData.append('images', file);
        } else if (file.type.startsWith('video/')) {
          formData.append('video', file);
        }
      });
    }

    const response = await fetch(`${API_BASE_URL}/api/posts`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        // Don't set Content-Type for FormData, let browser set it with boundary
      },
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    return {
      success: true,
      data: result,
      message: result.message || 'Post created successfully',
    };
  } catch (error) {
    console.error('Create post error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create post',
    };
  }
};

// Get all posts (feed)
export const getAllPosts = async (): Promise<ApiResponse<{ posts: Post[]; count: number }>> => {
  try {
    const result = await apiRequest<{ posts: Post[]; count: number }>('/posts');
    return {
      success: true,
      data: result,
    };
  } catch (error) {
    console.error('Get posts error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch posts',
    };
  }
};

// Get posts by author
export const getPostsByAuthor = async (profileId: string): Promise<ApiResponse<{ posts: Post[]; count: number }>> => {
  try {
    const result = await apiRequest<{ posts: Post[]; count: number }>(`/posts/author/${profileId}`);
    return {
      success: true,
      data: result,
    };
  } catch (error) {
    console.error('Get posts by author error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch posts',
    };
  }
};

// Like a post
export const likePost = async (postId: string): Promise<ApiResponse> => {
  try {
    const result = await apiRequest(`/posts/${postId}/like`, {
      method: 'POST',
    });
    return {
      success: true,
      data: result,
      message: 'Post liked successfully',
    };
  } catch (error) {
    console.error('Like post error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to like post',
    };
  }
};

// Unlike a post
export const unlikePost = async (postId: string): Promise<ApiResponse> => {
  try {
    const result = await apiRequest(`/posts/${postId}/like`, {
      method: 'DELETE',
    });
    return {
      success: true,
      data: result,
      message: 'Post unliked successfully',
    };
  } catch (error) {
    console.error('Unlike post error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to unlike post',
    };
  }
};

// Delete a post
export const deletePost = async (postId: string): Promise<ApiResponse> => {
  try {
    const result = await apiRequest(`/posts/${postId}`, {
      method: 'DELETE',
    });
    return {
      success: true,
      data: result,
      message: 'Post deleted successfully',
    };
  } catch (error) {
    console.error('Delete post error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete post',
    };
  }
};