// src/api/aiDoubtApi.ts
import { getAccessToken } from './authApi';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export interface Document {
  id: string;
  filename: string;
  uploadedAt: string;
  processed: boolean;
}

export interface MindMapNode {
  id: string;
  label: string;
  children?: MindMapNode[];
}

export interface Flashcard {
  id: string;
  question: string;
  answer: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}

export interface AiContent {
  documentId: string;
  mindMap: MindMapNode;
  audioOverview: string;
  videoOverview: string;
  flashcards: Flashcard[];
  quiz: QuizQuestion[];
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

// Upload PDF
export const uploadDocument = async (file: File): Promise<ApiResponse<{ documentId: string; filename: string }>> => {
  try {
    const token = getAccessToken();
    if (!token) return { success: false, error: 'Not authenticated. Please login.' };

    const formData = new FormData();
    formData.append('document', file, file.name);

    const response = await fetch(`${API_BASE_URL}/api/ai-doubt-solver/upload`, {
      method: 'POST',
      headers: { 
        Authorization: `Bearer ${token}`,
        // Don't set Content-Type header - let browser set it with boundary for multipart/form-data
      },
      body: formData,
    });

    const data = await response.json();
    
    if (!response.ok) return { success: false, error: data.error || 'Failed to upload document' };

    return { success: true, data: { documentId: data.documentId, filename: data.filename }, message: data.message };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Network error' };
  }
};

// Process document
export const processDocument = async (documentId: string): Promise<ApiResponse<AiContent>> => {
  try {
    const token = getAccessToken();
    if (!token) return { success: false, error: 'Not authenticated. Please login.' };

    const response = await fetch(`${API_BASE_URL}/api/ai-doubt-solver/process`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ documentId }),
    });

    const data = await response.json();
    if (!response.ok) return { success: false, error: data.error || 'Failed to process document' };

    return { success: true, data, message: 'Document processed successfully' };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Network error' };
  }
};

// Get my documents
export const getMyDocuments = async (): Promise<ApiResponse<Document[]>> => {
  try {
    const token = getAccessToken();
    if (!token) return { success: false, error: 'Not authenticated. Please login.' };

    const response = await fetch(`${API_BASE_URL}/api/ai-doubt-solver/documents`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await response.json();
    if (!response.ok) return { success: false, error: data.error || 'Failed to fetch documents' };

    return { success: true, data: data.documents, message: `Found ${data.documents.length} documents` };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Network error' };
  }
};

// Get content of a document
export const getContent = async (documentId: string): Promise<ApiResponse<AiContent>> => {
  try {
    const token = getAccessToken();
    if (!token) return { success: false, error: 'Not authenticated. Please login.' };

    const response = await fetch(`${API_BASE_URL}/api/ai-doubt-solver/content/${documentId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await response.json();
    if (!response.ok) return { success: false, error: data.error || 'Failed to fetch content' };

    return { success: true, data, message: 'Content fetched successfully' };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Network error' };
  }
};

// Delete a document
export const deleteDocument = async (documentId: string): Promise<ApiResponse> => {
  try {
    const token = getAccessToken();
    if (!token) return { success: false, error: 'Not authenticated. Please login.' };

    const response = await fetch(`${API_BASE_URL}/api/ai-doubt-solver/documents/${documentId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await response.json();
    if (!response.ok) return { success: false, error: data.error || 'Failed to delete document' };

    return { success: true, message: data.message || 'Document deleted successfully' };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Network error' };
  }
};

// Chat with document
export const chatWithDocument = async (documentId: string, question: string, history: ChatMessage[] = []): Promise<ApiResponse<{ answer: string }>> => {
  try {
    const token = getAccessToken();
    if (!token) return { success: false, error: 'Not authenticated. Please login.' };

    const response = await fetch(`${API_BASE_URL}/api/ai-doubt-solver/chat`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ documentId, question, history }),
    });

    const data = await response.json();
    if (!response.ok) return { success: false, error: data.error || 'Failed to chat with document' };

    return { success: true, data: { answer: data.answer }, message: 'Chat response received' };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Network error' };
  }
};

// Generate content from topic
export const generateFromTopic = async (topic: string, contentTypes: string[] = []): Promise<ApiResponse<AiContent>> => {
  try {
    const token = getAccessToken();
    if (!token) return { success: false, error: 'Not authenticated. Please login.' };

    const response = await fetch(`${API_BASE_URL}/api/ai-doubt-solver/generate-from-topic`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ topic, contentTypes }),
    });

    const data = await response.json();
    if (!response.ok) return { success: false, error: data.error || 'Failed to generate content' };

    return { success: true, data, message: 'Content generated successfully' };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Network error' };
  }
};
