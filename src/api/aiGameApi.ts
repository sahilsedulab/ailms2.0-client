import { API_BASE_URL } from './config';

const API_URL = `${API_BASE_URL}/api/games`;

export interface GameSession {
  sessionId: string;
  topic: string;
  maxScore: number;
  difficulty: string;
  currentTurn: {
    turnId: string;
    aiTranscribedText: string;
    options: string[];
    audioUrl: string;
    turnNumber: number;
    correctOption?: string; // 'A', 'B', 'C', or 'D' for local validation
    correctAnswer?: string; // Full text of correct answer for fuzzy matching
  };
}

export interface AnswerResult {
  gameStatus: 'CONTINUE' | 'COMPLETED';
  result: {
    isCorrect: boolean;
    studentSaid: string;
    correctAnswer: string;
  };
  nextTurn?: {
    turnId: string;
    aiTranscribedText: string;
    options: string[];
    audioUrl: string;
    turnNumber: number;
    correctOption?: string; // 'A', 'B', 'C', or 'D' for local validation
    correctAnswer?: string; // Full text of correct answer for fuzzy matching
  };
  summary?: {
    totalScore: number;
    maxScore: number;
    message: string;
  };
}

export const startGame = async (
  topic: string,
  maxScore: number = 5,
  difficulty: string = 'medium'
): Promise<{ success: boolean; data?: GameSession; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_URL}/start`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ topic, maxScore, difficulty }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return {
        success: false,
        error: errorData.message || 'Failed to start game',
      };
    }

    const data = await response.json();
    return { success: true, data };
  } catch (error: any) {
    console.error('Error starting game:', error);
    return {
      success: false,
      error: error.message || 'Failed to start game',
    };
  }
};

export const submitAnswer = async (
  sessionId: string,
  audioBlob: Blob
): Promise<{ success: boolean; data?: AnswerResult; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    const formData = new FormData();
    formData.append('sessionId', sessionId);
    formData.append('audio', audioBlob, 'answer.m4a');

    const response = await fetch(`${API_URL}/answer`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return {
        success: false,
        error: errorData.message || 'Failed to submit answer',
      };
    }

    const data = await response.json();
    return { success: true, data };
  } catch (error: any) {
    console.error('Error submitting answer:', error);
    return {
      success: false,
      error: error.message || 'Failed to submit answer',
    };
  }
};

/**
 * Generate Practice Question (NO DATABASE OPERATIONS)
 * This endpoint generates questions without saving anything to the database.
 * Perfect for practice mode where results don't need to be tracked.
 */
export const generatePracticeQuestion = async (
  topic: string,
  difficulty: string = 'medium'
): Promise<{ 
  success: boolean; 
  data?: {
    question: string;
    options: string[];
    audioUrl: string;
    correctOption: string;
    correctAnswer: string;
    tokensUsed: number;
  }; 
  error?: string 
}> => {
  try {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_URL}/practice/question`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ topic, difficulty }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return {
        success: false,
        error: errorData.message || 'Failed to generate practice question',
      };
    }

    const data = await response.json();
    return { success: true, data };
  } catch (error: any) {
    console.error('Error generating practice question:', error);
    return {
      success: false,
      error: error.message || 'Failed to generate practice question',
    };
  }
};
