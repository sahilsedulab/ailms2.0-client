import { apiRequest } from './config';

/**
 * Pure AI Chatbot API
 * Simplified to only handle chat commands
 */

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

/**
 * Execute chat command with conversation history
 * This is the only endpoint needed for the pure AI chatbot
 */
export const executeChatCommand = async (
  prompt: string, 
  conversationHistory?: ChatMessage[]
): Promise<ApiResponse<any>> => {
  return apiRequest<ApiResponse<any>>('/topic-cover/command', {
    method: 'POST',
    body: JSON.stringify({ 
      prompt,
      conversationHistory: conversationHistory || []
    }),
  });
};

/**
 * Stream chat command - receives response word by word
 */
export const streamChatCommand = async (
  prompt: string,
  conversationHistory: ChatMessage[],
  onChunk: (chunk: string) => void,
  onError?: (error: string) => void
): Promise<void> => {
  try {
    const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5019';
    const token = localStorage.getItem('access_token');
    
    const response = await fetch(`${API_BASE_URL}/api/topic-cover/command`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` }),
      },
      body: JSON.stringify({
        prompt,
        conversationHistory: conversationHistory || [],
        stream: true
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    if (!response.body) {
      throw new Error('Response body is not readable');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');

        for (let i = 0; i < lines.length - 1; i++) {
          const line = lines[i].trim();
          if (line.startsWith('data: ')) {
            try {
              const jsonStr = line.slice(6);
              const data = JSON.parse(jsonStr);
              
              if (data.chunk) {
                onChunk(data.chunk);
              } else if (data.error) {
                throw new Error(data.error);
              } else if (data.done) {
                return;
              }
            } catch (e) {
              // Skip parse errors
            }
          }
        }

        buffer = lines[lines.length - 1];
      }

      if (buffer.trim().startsWith('data: ')) {
        try {
          const jsonStr = buffer.trim().slice(6);
          const data = JSON.parse(jsonStr);
          if (data.chunk) {
            onChunk(data.chunk);
          }
        } catch (e) {
          // Ignore
        }
      }
    } finally {
      reader.releaseLock();
    }
  } catch (error: any) {
    if (onError) {
      onError(error.message || 'Stream failed');
    }
    throw error;
  }
};
