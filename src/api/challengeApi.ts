import { apiRequest } from './config';

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface ChallengeQuestion {
  question: string;
  options: string[];
  correctAnswer: number;
}

export interface CreateChallengePayload {
  opponentId: string;
  subject: string;
  topic: string;
}

export interface CreateChallengeResponse {
  success: boolean;
  data: {
    challengeId: string;
    questions: ChallengeQuestion[];
  };
}

export interface ChallengeDetails {
  id: string;
  challengerId: string;
  opponentId: string;
  subject: string;
  topic: string;
  questions: ChallengeQuestion[];
  status: 'pending' | 'completed';
  challengerScore?: number;
  opponentScore?: number;
  winnerId?: string;
  createdAt: string;
}

export interface SubmitChallengePayload {
  challengeId: string;
  score: number;
  timeTaken: number;
}

export interface SubmitChallengeResponse {
  success: boolean;
  data: {
    status: string;
    result?: {
      winnerId: string | null;
      myScore: number;
      opponentScore: number;
    };
  };
}

export interface UserStats {
  totalWins: number;
  totalLosses: number;
  totalDraws: number;
  winRate: number;
  totalScore: number;
  totalChallenges: number;
}

export interface HeadToHeadMatch {
  id: string;
  challengerId: string;
  opponentId: string;
  subject: string;
  topic: string;
  status: string;
  result?: string; // VICTORY, DEFEAT, DRAW, PENDING
  challengerScore: number;
  opponentScore: number;
  winnerId: string | null;
  createdAt: string;
  scores?: {
    me: number;
    them: number;
  };
}

export interface HeadToHeadHistory {
  matches: HeadToHeadMatch[];
  stats: {
    wins: number;
    losses: number;
    draws: number;
  };
}

export interface PendingChallenge {
  id: string;
  challengerId: string;
  challengerName: string;
  challengerAvatar?: string;
  subject: string;
  topic: string;
  createdAt: string;
  hasOpponentPlayed: boolean;
}

// ============================================
// API FUNCTIONS
// ============================================

export const createChallenge = async (
  payload: CreateChallengePayload
): Promise<CreateChallengeResponse> => {
  return apiRequest<CreateChallengeResponse>('/challenges/create', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
};

export const getChallengeById = async (
  challengeId: string
): Promise<{ success: boolean; data: ChallengeDetails }> => {
  return apiRequest<{ success: boolean; data: ChallengeDetails }>(
    `/challenges/${challengeId}`
  );
};

export const submitChallenge = async (
  payload: SubmitChallengePayload
): Promise<SubmitChallengeResponse> => {
  return apiRequest<SubmitChallengeResponse>('/challenges/submit', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
};

export const getMyStats = async (): Promise<{ success: boolean; data: UserStats }> => {
  return apiRequest<{ success: boolean; data: UserStats }>('/challenges/stats/me');
};

export const getHeadToHeadHistory = async (
  targetProfileId: string
): Promise<{ success: boolean; data: HeadToHeadHistory }> => {
  return apiRequest<{ success: boolean; data: HeadToHeadHistory }>(
    `/challenges/history/${targetProfileId}`
  );
};

export const getPendingChallenges = async (): Promise<{ success: boolean; data: PendingChallenge[] }> => {
  return apiRequest<{ success: boolean; data: PendingChallenge[] }>('/challenges/pending');
};

export const acceptChallenge = async (
  challengeId: string
): Promise<CreateChallengeResponse> => {
  return apiRequest<CreateChallengeResponse>(`/challenges/${challengeId}/accept`, {
    method: 'POST',
  });
};

export const rejectChallenge = async (
  challengeId: string
): Promise<{ success: boolean; message: string }> => {
  return apiRequest<{ success: boolean; message: string }>(`/challenges/${challengeId}/reject`, {
    method: 'POST',
  });
};
