import { apiRequest } from './config';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export interface ChatHistory {
  id: string;
  userId: string;
  title: string;
  messages: ChatMessage[];
  chatType: string;
  isArchived: boolean;
  createdAt: Date;
  lastUpdated: Date;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  synced?: number;
}

// Get all chat histories
export const getAllChats = async (includeArchived: boolean = false, type?: string): Promise<ApiResponse<ChatHistory[]>> => {
  const params = new URLSearchParams();
  if (includeArchived) params.append('includeArchived', 'true');
  if (type) params.append('type', type);
  
  const queryString = params.toString();
  return apiRequest<ApiResponse<ChatHistory[]>>(`/chat-history${queryString ? `?${queryString}` : ''}`, {
    method: 'GET',
  });
};

// Get recent chat histories
export const getRecentChats = async (limit: number = 10): Promise<ApiResponse<ChatHistory[]>> => {
  return apiRequest<ApiResponse<ChatHistory[]>>(`/chat-history/recent?limit=${limit}`, {
    method: 'GET',
  });
};

// Get a specific chat history
export const getChatById = async (id: string): Promise<ApiResponse<ChatHistory>> => {
  return apiRequest<ApiResponse<ChatHistory>>(`/chat-history/${id}`, {
    method: 'GET',
  });
};

// Create a new chat history
export const createChat = async (data: {
  title: string;
  messages?: ChatMessage[];
  chatType?: string;
}): Promise<ApiResponse<ChatHistory>> => {
  return apiRequest<ApiResponse<ChatHistory>>('/chat-history', {
    method: 'POST',
    body: JSON.stringify(data),
  });
};

// Update a chat history
export const updateChat = async (id: string, data: {
  title?: string;
  messages?: ChatMessage[];
}): Promise<ApiResponse<ChatHistory>> => {
  return apiRequest<ApiResponse<ChatHistory>>(`/chat-history/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
};

// Update only messages in a chat
export const updateMessages = async (id: string, messages: ChatMessage[]): Promise<ApiResponse<ChatHistory>> => {
  return apiRequest<ApiResponse<ChatHistory>>(`/chat-history/${id}/messages`, {
    method: 'PATCH',
    body: JSON.stringify({ messages }),
  });
};

// Delete a chat history
export const deleteChat = async (id: string): Promise<ApiResponse<void>> => {
  return apiRequest<ApiResponse<void>>(`/chat-history/${id}`, {
    method: 'DELETE',
  });
};

// Archive a chat history
export const archiveChat = async (id: string): Promise<ApiResponse<ChatHistory>> => {
  return apiRequest<ApiResponse<ChatHistory>>(`/chat-history/${id}/archive`, {
    method: 'PATCH',
  });
};

// Search chat histories
export const searchChats = async (searchTerm: string): Promise<ApiResponse<ChatHistory[]>> => {
  return apiRequest<ApiResponse<ChatHistory[]>>(`/chat-history/search?q=${encodeURIComponent(searchTerm)}`, {
    method: 'GET',
  });
};

// Sync local chats with server
export const syncChats = async (localChats: any[]): Promise<ApiResponse<ChatHistory[]>> => {
  return apiRequest<ApiResponse<ChatHistory[]>>('/chat-history/sync', {
    method: 'POST',
    body: JSON.stringify({ localChats }),
  });
};
