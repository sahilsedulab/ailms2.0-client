import { getAccessToken } from './authApi';

const getApiUrl = () => {
  const mode = import.meta.env.VITE_APP_MODE || 'development';
  return mode === 'production' 
    ? import.meta.env.VITE_PROD_API_URL 
    : import.meta.env.VITE_API_URL;
};

const API_BASE_URL = getApiUrl();

export interface ChatMessage {
  id: string;
  senderId: string;
  receiverId: string;
  message: string;
  mediaUrl?: string;
  mediaType?: 'image' | 'video';
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
  sender?: {
    id: string;
    fullname: string;
    profilePhotoUrl?: string;
  };
  receiver?: {
    id: string;
    fullname: string;
    profilePhotoUrl?: string;
  };
}

export interface Conversation {
  userId: string;
  fullname: string;
  profilePicture?: string;
  lastMessage: string;
  lastMessageTime: string;
  lastMessageSenderId?: string;
  lastMessageIsRead?: boolean;
  unreadCount: number;
}

export interface SendMessageData {
  senderId: string;
  receiverId: string;
  message: string;
}

export interface SendMessageWithImageData {
  senderId: string;
  receiverId: string;
  message?: string;
  image?: File;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export const sendMessage = async (data: SendMessageData): Promise<ApiResponse<ChatMessage>> => {
  try {
    const token = getAccessToken();
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/chat/send`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || 'Failed to send message',
      };
    }

    return {
      success: true,
      data: result.data,
      message: result.message,
    };
  } catch (error) {
    console.error('Send message error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

export const sendMessageWithImage = async (data: SendMessageWithImageData): Promise<ApiResponse<ChatMessage>> => {
  try {
    const token = getAccessToken();
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const formData = new FormData();
    formData.append('senderId', data.senderId);
    formData.append('receiverId', data.receiverId);
    
    if (data.message) {
      formData.append('message', data.message);
    }
    
    if (data.image) {
      formData.append('chat-image', data.image);
    }

    const response = await fetch(`${API_BASE_URL}/api/chat/send`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        // Don't set Content-Type header - let browser set it with boundary for FormData
      },
      body: formData,
    });

    // Check if response is JSON
    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      const textResponse = await response.text();
      console.error('Non-JSON response:', textResponse);
      return {
        success: false,
        error: 'Server error: ' + textResponse.substring(0, 100),
      };
    }

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || 'Failed to send message',
      };
    }

    return {
      success: true,
      data: result.data,
      message: result.message,
    };
  } catch (error) {
    console.error('Send message with image error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

export const getChatHistory = async (user1: string, user2: string): Promise<ApiResponse<ChatMessage[]>> => {
  try {
    const token = getAccessToken();
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/chat/history/${user1}/${user2}`, {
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
        error: result.message || 'Failed to fetch chat history',
      };
    }

    return {
      success: true,
      data: result.data || [],
    };
  } catch (error) {
    console.error('Get chat history error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

export const getConversations = async (userId: string): Promise<ApiResponse<Conversation[]>> => {
  try {
    const token = getAccessToken();
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/chat/conversations/${userId}`, {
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
        error: result.message || 'Failed to fetch conversations',
      };
    }

    return {
      success: true,
      data: result.data || [],
    };
  } catch (error) {
    console.error('Get conversations error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

export const markAsRead = async (senderId: string, receiverId: string): Promise<ApiResponse<boolean>> => {
  try {
    const token = getAccessToken();
    
    if (!token) {
      return {
        success: false,
        error: 'Not authenticated. Please login.',
      };
    }

    const response = await fetch(`${API_BASE_URL}/api/chat/mark-read`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ senderId, receiverId }),
    });

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.message || 'Failed to mark messages as read',
      };
    }

    return {
      success: true,
      data: result.success,
      message: result.message,
    };
  } catch (error) {
    console.error('Mark as read error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error. Please try again.',
    };
  }
};

export const getUnreadMessageCount = async (userId: string): Promise<ApiResponse<number>> => {
  try {
    const result = await getConversations(userId);
    if (result.success && result.data) {
      // Process messages to get total unread count
      const messages: any[] = result.data || [];
      let totalUnreadCount = 0;

      const processedPartners = new Set();
      
      for (const message of messages) {
        const senderId = message.senderId || message.sender?.id;
        const receiverId = message.receiverId || message.receiver?.id;
        
        // Only count unread messages sent TO the current user
        if (receiverId === userId && !message.isRead) {
          const partnerId = senderId;
          
          // Count each partner's unread messages only once per partner
          if (!processedPartners.has(partnerId)) {
            const partnerUnreadCount = messages.filter((msg: any) => {
              const msgSenderId = msg.senderId || msg.sender?.id;
              const msgReceiverId = msg.receiverId || msg.receiver?.id;
              return msgSenderId === partnerId && 
                     msgReceiverId === userId && 
                     !msg.isRead;
            }).length;
            
            totalUnreadCount += partnerUnreadCount;
            processedPartners.add(partnerId);
          }
        }
      }

      return {
        success: true,
        data: totalUnreadCount,
      };
    }
    
    return {
      success: false,
      error: 'Failed to fetch conversations for unread count',
    };
  } catch (error) {
    console.error('Get unread count error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get unread count',
    };
  }
};