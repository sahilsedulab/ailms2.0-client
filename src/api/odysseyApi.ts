import { API_BASE_URL } from './config';

/**
 * TYPE DEFINITIONS
 */

export interface BossData {
  name: string;
  lore: string;
  introLine: string;
  appearance?: string;
}

export interface QuestPathNode {
  id: string;
  subjectName: string;
  chapterName: string;
  biomeType: string;
  order: number;
  isTemplate: number;
  bossData: BossData | null;
}

export interface OdysseyJourney {
  id: string;
  studentProfileId: string;
  subjectName: string;
  currentQuestPathId: string;
  experiencePoints: number;
  status: 'EXPLORING' | 'BOSS_READY' | 'COMPLETED';
  currentQuestPath: QuestPathNode;
  updatedAt: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}

export interface ChapterQuest {
  storyIntro: string;
  lesson: string;
  questions: QuizQuestion[];
}

export interface CompletionResult {
  xpGained: number;
  totalXP: number;
  status: string;
  passed: boolean;
  percentage: number;
  message: string;
  nextChapter?: QuestPathNode | null;
  currentProgress?: OdysseyJourney;
  worldCompleted?: boolean;
}

/**
 * API FUNCTIONS
 */

const ODYSSEY_URL = `${API_BASE_URL}/api/odyssey`;

/**
 * Initialize or Resume a Journey
 * POST /api/odyssey/init
 */
export const initOdyssey = async (
  subjectName: string,
  studentProfileId: string
): Promise<{ success: boolean; data?: OdysseyJourney; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${ODYSSEY_URL}/init`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ subjectName, studentProfileId }),
    });

    const data = await response.json();
    return response.ok ? { success: true, data: data.data } : { success: false, error: data.error };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
};

/**
 * Trigger Boss Generation
 * POST /api/odyssey/boss
 */
export const summonBoss = async (
  progressId: string
): Promise<{ success: boolean; data?: BossData; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${ODYSSEY_URL}/boss`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ progressId }),
    });

    const data = await response.json();
    return response.ok ? { success: true, data: data.data } : { success: false, error: data.error };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
};

/**
 * Generate Boss Battle Quest
 * POST /api/odyssey/boss-quest
 */
export const getBossQuest = async (
  progressId: string
): Promise<{ success: boolean; data?: ChapterQuest; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${ODYSSEY_URL}/boss-quest`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ progressId }),
    });

    const data = await response.json();
    return response.ok ? { success: true, data: data.data } : { success: false, error: data.error };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
};

/**
 * Get All Journeys for the Student
 * GET /api/odyssey/progress/:studentProfileId
 */
export const getAllMyOdysseyProgress = async (
  studentProfileId: string
): Promise<{ success: boolean; data?: OdysseyJourney[]; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${ODYSSEY_URL}/progress/${studentProfileId}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();
    return response.ok ? { success: true, data: data.data } : { success: false, error: data.error };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
};

/**
 * Generate Chapter Quest
 * POST /api/odyssey/quest
 */
export const getChapterQuest = async (
  progressId: string
): Promise<{ success: boolean; data?: ChapterQuest; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${ODYSSEY_URL}/quest`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ progressId }),
    });

    const data = await response.json();
    return response.ok ? { success: true, data: data.data } : { success: false, error: data.error };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
};

/**
 * Complete Chapter
 * POST /api/odyssey/complete-chapter
 */
export const completeChapter = async (
  progressId: string,
  score: number
): Promise<{ success: boolean; data?: CompletionResult; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${ODYSSEY_URL}/complete-chapter`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ progressId, score }),
    });

    const data = await response.json();
    return response.ok ? { success: true, data: data.data } : { success: false, error: data.error };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
};

/**
 * Complete Boss Battle
 * POST /api/odyssey/complete-boss
 */
export const completeBossBattle = async (
  progressId: string,
  score: number
): Promise<{ success: boolean; data?: CompletionResult; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${ODYSSEY_URL}/complete-boss`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ progressId, score }),
    });

    const data = await response.json();
    return response.ok ? { success: true, data: data.data } : { success: false, error: data.error };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
};