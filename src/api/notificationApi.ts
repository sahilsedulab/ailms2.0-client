import { getAccessToken } from './authApi';

const getApiUrl = () => {
  const mode = import.meta.env.VITE_APP_MODE || 'development';
  return mode === 'production' 
    ? import.meta.env.VITE_PROD_API_URL 
    : import.meta.env.VITE_API_URL;
};

const API_BASE_URL = getApiUrl();

export type ActivityType = 
  | 'like' 
  | 'comment' 
  | 'reply'
  | 'follow'
  | 'new_post'
  | 'mutual_like'
  | 'mutual_comment'
  | 'mutual_reply'
  | 'new_follower'
  | 'comment_like'
  | 'reply_like'
  | 'mutual_comment_like'
  | 'mutual_reply_like'
  | 'story_like'
  | 'mutual_story_like'
  | 'new_study_material'
  | 'challenge_received'
  | 'challenge_accepted'
  | 'challenge_completed'
  | 'challenge_won'
  | 'challenge_lost'
  | 'challenge_tied'
  | 'challenge_declined'
  | 'new_department_notice'
  | 'new_test'
  | 'parent_approval_request';

export interface Notification {
  id: string;
  type: ActivityType;
  actorType: 'student' | 'user';
  isRead: boolean;
  createdAt: string;
  noticeId?: string;
  testId?: string;
  parentLinkId?: string;

  actor: {
    id: string;
    username?: string | null;
    fullName?: string;
    profilePicture?: string | null;
    type: 'student' | 'user';
  } | null;

  secondaryActor?: {
    id: string;
    username: string;
    fullName?: string;
    profilePicture?: string;
  } | null;

  post?: {
    id: string;
    caption?: string;
    type?: string;
    imageUrls?: string[];
  } | null;

  comment?: {
    id: string;
    content: string;
  } | null;

  reply?: {
    id: string;
    content: string;
  } | null;

  story?: {
    id: string;
    mediaUrl: string;
    mediaType: 'image' | 'video';
  } | null;

  notice?: {
    id: string;
    title: string;
    message: string;
  } | null;

  test?: {
    id: string;
    testname: string;
    test_duration: number;
  } | null;

  parentLink?: {
    id: string;
    parentName: string;
    parentEmail: string;
    parentMobile: string;
    relationshipType: string;
  } | null;

  /** frontend-only */
  message: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

const authHeaders = () => {
  const token = getAccessToken();
  if (!token) throw new Error('Not authenticated');

  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
};


// Get all notifications for current user
export const getNotifications = async (): Promise<
  ApiResponse<Notification[]>
> => {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/activities`,
      {
        method: 'GET',
        headers: authHeaders(),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || 'Failed to fetch activities',
      };
    }

    const notifications: Notification[] =
      result.activities?.map((activity: any) => ({
        id: activity.id,
        type: activity.type,
        actorType: activity.actorType,
        isRead: activity.isRead,
        createdAt: activity.createdAt,
        noticeId: activity.noticeId,
        testId: activity.testId,
        parentLinkId: activity.parentLinkId,

        actor: activity.actor ? {
          id: activity.actor.id,
          username: activity.actor.username,
          fullName: activity.actor.fullName,
          profilePicture: activity.actor.profilePicture,
          type: activity.actor.type,
        } : null,

        secondaryActor: activity.secondaryActor ?? null,
        post: activity.post ?? null,
        comment: activity.comment ?? null,
        reply: activity.reply ?? null,
        story: activity.story ?? null,
        notice: activity.notice ?? null,
        test: activity.test ?? null,
        parentLink: activity.parentLink ?? null,

        message: generateActivityMessage(activity),
      })) || [];

    return {
      success: true,
      data: notifications,
    };
  } catch (error) {
    console.error('Get notifications error:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Network error',
    };
  }
};

// Helper function to generate activity message
const generateActivityMessage = (activity: any): string => {
  const name =
    activity.actor?.fullName ||
    activity.actor?.username ||
    'Someone';

  const secondaryName = 
    activity.secondaryActor?.fullName ||
    activity.secondaryActor?.username ||
    'Someone';

  switch (activity.type) {
    case 'like':
      return `${name} liked your post`;
    case 'comment':
      return `${name} commented on your post`;
    case 'reply':
      return `${name} replied to your comment`;
    case 'follow':
    case 'new_follower':
      return `${name} started following you`;
    case 'new_post':
      return `${name} shared a new post`;
    case 'mutual_like':
      return `${name} liked ${secondaryName}'s post`;
    case 'mutual_comment':
      return `${name} commented on ${secondaryName}'s post`;
    case 'mutual_reply':
      return `${name} replied to a comment on ${secondaryName}'s post`;
    case 'comment_like':
      return `${name} liked your comment`;
    case 'reply_like':
      return `${name} liked your reply`;
    case 'mutual_comment_like':
      return `${name} liked ${secondaryName}'s comment`;
    case 'mutual_reply_like':
      return `${name} liked ${secondaryName}'s reply`;
    case 'story_like':
      return `${name} liked your story`;
    case 'mutual_story_like':
      return `${name} liked ${secondaryName}'s story`;
    case 'new_study_material':
      return `${name} uploaded new study material`;
    case 'challenge_received':
      return `${name} challenged you to a quiz`;
    case 'challenge_accepted':
      return `${name} accepted your challenge`;
    case 'challenge_completed':
      return `Challenge with ${name} is completed`;
    case 'challenge_won':
      return `You won the challenge against ${name}`;
    case 'challenge_lost':
      return `You lost the challenge against ${name}`;
    case 'challenge_tied':
      return `Challenge with ${name} ended in a tie`;
    case 'challenge_declined':
      return `${name} declined your challenge`;
    case 'new_department_notice':
      return `${name} posted a new department notice`;
    case 'new_test':
      return `${name} created a new test for you`;
    case 'parent_approval_request':
      return `${name} wants to link as your parent/guardian`;
    default:
      return `${name} interacted with your content`;
  }
};


// Get unread notifications count
export const getUnreadNotificationsCount = async (): Promise<ApiResponse<number>> => {
  try {
    const token = getAccessToken();
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/activities/unread-count`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || 'Failed to fetch unread count',
      };
    }

    return {
      success: true,
      data: result.unreadCount || 0,
    };
  } catch (error) {
    console.error('Get unread count error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Mark notification as read
export const markNotificationAsRead = async (notificationId: string): Promise<ApiResponse<boolean>> => {
  try {
    const token = getAccessToken();
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/activities/${notificationId}/read`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || 'Failed to mark notification as read',
      };
    }

    return {
      success: true,
      data: true,
      message: result.message,
    };
  } catch (error) {
    console.error('Mark notification as read error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Mark all notifications as read
export const markAllNotificationsAsRead = async (): Promise<ApiResponse<boolean>> => {
  try {
    const token = getAccessToken();
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/activities/read-all`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || 'Failed to mark all notifications as read',
      };
    }

    return {
      success: true,
      data: true,
      message: result.message,
    };
  } catch (error) {
    console.error('Mark all notifications as read error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Delete notification
export const deleteNotification = async (notificationId: string): Promise<ApiResponse<boolean>> => {
  try {
    const token = getAccessToken();
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/activities/${notificationId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || 'Failed to delete notification',
      };
    }

    return {
      success: true,
      data: true,
      message: result.message,
    };
  } catch (error) {
    console.error('Delete notification error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

// Delete all notifications - Not available in backend, so we'll delete them one by one
export const deleteAllNotifications = async (): Promise<ApiResponse<boolean>> => {
  try {
    // First get all notifications
    const notificationsResult = await getNotifications();
    if (!notificationsResult.success || !notificationsResult.data) {
      return {
        success: false,
        error: 'Failed to fetch notifications for deletion',
      };
    }

    // Delete each notification individually
    const deletePromises = notificationsResult.data.map(notification => 
      deleteNotification(notification.id)
    );

    const results = await Promise.all(deletePromises);
    const allSuccessful = results.every(result => result.success);

    if (!allSuccessful) {
      return {
        success: false,
        error: 'Some notifications could not be deleted',
      };
    }

    return {
      success: true,
      data: true,
      message: 'All notifications deleted successfully',
    };
  } catch (error) {
    console.error('Delete all notifications error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};