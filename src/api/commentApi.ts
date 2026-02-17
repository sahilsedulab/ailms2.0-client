import { apiRequest } from './config.js';

export interface Comment {
  id: string;
  content: string;
  postId: string;
  userId: string;
  authorId?: string; // For backward compatibility
  user?: {
    id: string;
    userId: string;
    fullname: string;
    email?: string;
    profilePicture?: string;
    bio?: string;
    city?: string;
    state?: string;
    country?: string;
  };
  authorName?: string;
  authorProfilePicture?: string;
   likesCount?: number;
  isLikedByCurrentUser?: boolean;
  repliesCount: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  replies?: Reply[];
}

export interface Reply {
  id: string;
  content: string;
  commentId: string;
  userId: string;
  authorId?: string; // For backward compatibility
  user?: {
    id: string;
    userId: string;
    fullname: string;
    email?: string;
    profilePicture?: string;
    bio?: string;
    city?: string;
    state?: string;
    country?: string;
  };
  authorName?: string;
  authorProfilePicture?: string;
   likesCount?: number;
  isLikedByCurrentUser?: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCommentData {
  content: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}



// Create a comment on a post
export const createComment = async (postId: string, commentData: CreateCommentData): Promise<ApiResponse<{ comment: Comment }>> => {
  try {
    const result = await apiRequest<{ message: string; comment: Comment }>(`/posts/${postId}/comments`, {
      method: 'POST',
      body: JSON.stringify(commentData),
    });
    return {
      success: true,
      data: result,
      message: result.message || 'Comment created successfully',
    };
  } catch (error) {
    console.error('Create comment error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create comment',
    };
  }
};

// Get comments for a post
export const getCommentsByPost = async (postId: string): Promise<ApiResponse<{ comments: Comment[]; count: number }>> => {
  try {
    const result = await apiRequest<{ comments: Comment[]; count: number }>(`/posts/${postId}/comments`);
    return {
      success: true,
      data: result,
    };
  } catch (error) {
    console.error('Get comments error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch comments',
    };
  }
};

// Update a comment
export const updateComment = async (commentId: string, commentData: CreateCommentData): Promise<ApiResponse<{ comment: Comment }>> => {
  try {
    const result = await apiRequest<{ message: string; comment: Comment }>(`/comments/${commentId}`, {
      method: 'PUT',
      body: JSON.stringify(commentData),
    });
    return {
      success: true,
      data: result,
      message: result.message || 'Comment updated successfully',
    };
  } catch (error) {
    console.error('Update comment error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update comment',
    };
  }
};

// Delete a comment
export const deleteComment = async (commentId: string): Promise<ApiResponse> => {
  try {
    const result = await apiRequest(`/comments/${commentId}`, {
      method: 'DELETE',
    });
    return {
      success: true,
      data: result,
      message: 'Comment deleted successfully',
    };
  } catch (error) {
    console.error('Delete comment error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete comment',
    };
  }
};

// Create a reply to a comment
export const createReply = async (commentId: string, replyData: CreateCommentData): Promise<ApiResponse<{ reply: Reply }>> => {
  try {
    const result = await apiRequest<{ message: string; reply: Reply }>(`/comments/${commentId}/replies`, {
      method: 'POST',
      body: JSON.stringify(replyData),
    });
    return {
      success: true,
      data: result,
      message: result.message || 'Reply created successfully',
    };
  } catch (error) {
    console.error('Create reply error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create reply',
    };
  }
};

// Get replies for a comment
export const getRepliesByComment = async (commentId: string): Promise<ApiResponse<{ replies: Reply[]; count: number }>> => {
  try {
    const result = await apiRequest<{ replies: Reply[]; count: number }>(`/comments/${commentId}/replies`);
    return {
      success: true,
      data: result,
    };
  } catch (error) {
    console.error('Get replies error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch replies',
    };
  }
};

//Get like comment 
export const likeComment = async (
  commentId: string
): Promise<ApiResponse<{ like: any }>> => {
  try {
    const result = await apiRequest<{ message: string; like: any }>(
      `/comments/${commentId}/like`,
      {
        method: 'POST',
      }
    );

    return {
      success: true,
      data: result,
      message: result.message,
    };
  } catch (error) {
    console.error('Like comment error:', error);
    console.error('Comment ID:', commentId);
    console.error('Full error details:', error);
    
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to like comment',
    };
  }
};

//unlike comment 
export const unlikeComment = async (
  commentId: string
): Promise<ApiResponse> => {
  try {
    const result = await apiRequest<{ message: string }>(
      `/comments/${commentId}/like`,
      {
        method: 'DELETE',
      }
    );

    return {
      success: true,
      message: result.message,
    };
  } catch (error) {
    console.error('Unlike comment error:', error);
    console.error('Comment ID:', commentId);
    console.error('Full error details:', error);
    
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to unlike comment',
    };
  }
};

//like reply
export const likeReply = async (
  replyId: string
): Promise<ApiResponse<{ like: any }>> => {
  try {
    const result = await apiRequest<{ message: string; like: any }>(
      `/replies/${replyId}/like`,
      {
        method: 'POST',
      }
    );

    return {
      success: true,
      data: result,
      message: result.message,
    };
  } catch (error) {
    console.error('Like reply error:', error);
    console.error('Reply ID:', replyId);
    console.error('Full error details:', error);
    
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to like reply',
    };
  }
};

//unlike reply 
export const unlikeReply = async (
  replyId: string
): Promise<ApiResponse> => {
  try {
    const result = await apiRequest<{ message: string }>(
      `/replies/${replyId}/like`,
      {
        method: 'DELETE',
      }
    );

    return {
      success: true,
      message: result.message,
    };
  } catch (error) {
    console.error('Unlike reply error:', error);
    console.error('Reply ID:', replyId);
    console.error('Full error details:', error);
    
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to unlike reply',
    };
  }
};

