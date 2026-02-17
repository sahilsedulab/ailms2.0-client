const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const TOURNAMENT_URL = `${API_URL}/api/tournament`;

export interface TournamentNode {
  id: string;
  type: 'TREASURE' | 'CLUE' | 'TRAP';
  x: number;
  y: number;
  challengeConfig?: any;
  trapEffect?: 'VOID_DARKNESS' | 'CHAOS_STORM' | 'MIRAGE';
}

export interface TournamentStatus {
  tournamentId: string;
  status: 'SCHEDULED' | 'ACTIVE' | 'COMPLETED';
  currentX: number;
  currentY: number;
  score: number;
  progressState: {
    visitedNodeIds: string[];
    triggeredTrapIds: string[];
    currentX: number;
    currentY: number;
    energy: number;
    isStunned: boolean;
    stunnedUntil: string | null;
    cluesFound: number;
    lastMoveTime: string;
  };
  startTime: string;
  endTime?: string;
  finishedAt?: string;
  hasCompletedTournament?: boolean;
}

export interface MoveTrigger {
  type: 'TREASURE' | 'CLUE' | 'TRAP' | 'TREASURE_LOCKED' | null;
  node?: TournamentNode;
  message?: string;
  points?: number;
  energy?: number;
  isStunned?: boolean;
  stunnedUntil?: string;
  energyLoss?: number;
  cluesFound?: number;
  cluesNeeded?: number;
}

export interface ProximityData {
  nearestNode: {
    type: 'TREASURE' | 'CLUE';
    distance: number;
    direction: string;
  } | null;
  signalStrength: number;
  treasureLocked: boolean;
  cluesFound: number;
}

// Leaderboard entry type
export interface LeaderboardEntry {
  rank: number;
  studentName: string;
  score: number;
  completedAt?: string;
}

export interface TournamentListItem {
  id: string;
  name: string;
  status: 'SCHEDULED' | 'ACTIVE' | 'COMPLETED';
  startTime: string;
  endTime?: string;
  participantCount?: number;
  maxParticipants?: number;
  isJoined?: boolean;
}

/**
 * Get list of all tournaments with join status
 */
export const getTournamentList = async (): Promise<{ 
  success: boolean; 
  data?: TournamentListItem[]; 
  error?: string 
}> => {
  try {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${TOURNAMENT_URL}/list`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const result = await response.json();
    
    if (!response.ok) {
      return { success: false, error: result.error || 'Failed to get tournament list' };
    }

    return { success: true, data: result.data };
  } catch (error) {
    console.error('Error getting tournament list:', error);
    return { success: false, error: 'Network error' };
  }
};

/**
 * Get student's tournament status (resume game state)
 */
export const getStudentTournamentStatus = async (
  tournamentId: string
): Promise<{ success: boolean; data?: TournamentStatus; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${TOURNAMENT_URL}/${tournamentId}/status`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const result = await response.json();
    
    if (!response.ok) {
      return { success: false, error: result.error || 'Failed to get tournament status' };
    }

    return { success: true, data: result.data };
  } catch (error) {
    console.error('Error getting tournament status:', error);
    return { success: false, error: 'Network error' };
  }
};

/**
 * Join a tournament
 */
export const joinTournament = async (
  tournamentId: string
): Promise<{ success: boolean; data?: TournamentStatus; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${TOURNAMENT_URL}/${tournamentId}/join`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const result = await response.json();
    
    if (!response.ok) {
      return { success: false, error: result.error || 'Failed to join tournament' };
    }

    return { success: true, data: result.data };
  } catch (error) {
    console.error('Error joining tournament:', error);
    return { success: false, error: 'Network error' };
  }
};

/**
 * Move avatar and get trigger effects
 */
export const moveAvatar = async (
  tournamentId: string,
  x: number,
  y: number
): Promise<{ success: boolean; data?: MoveTrigger; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${TOURNAMENT_URL}/${tournamentId}/move`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ x, y }),
    });

    const result = await response.json();
    
    if (!response.ok) {
      return { success: false, error: result.error || 'Failed to move avatar' };
    }

    return { success: true, data: result.data };
  } catch (error) {
    console.error('Error moving avatar:', error);
    return { success: false, error: 'Network error' };
  }
};

/**
 * Solve a clue
 */
export const solveClue = async (
  tournamentId: string,
  nodeId: string,
  isCorrect: boolean
): Promise<{ success: boolean; points?: number; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${TOURNAMENT_URL}/${tournamentId}/solve-clue`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ nodeId, isCorrect }),
    });

    const result = await response.json();
    
    if (!response.ok) {
      return { success: false, error: result.error || 'Failed to solve clue' };
    }

    return result;
  } catch (error) {
    console.error('Error solving clue:', error);
    return { success: false, error: 'Network error' };
  }
};

/**
 * Get tournament leaderboard
 */
export const getLeaderboard = async (
  tournamentId: string
): Promise<{ success: boolean; data?: LeaderboardEntry[]; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${TOURNAMENT_URL}/${tournamentId}/leaderboard`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const result = await response.json();
    
    if (!response.ok) {
      return { success: false, error: result.error || 'Failed to get leaderboard' };
    }

    return { success: true, data: result.data };
  } catch (error) {
    console.error('Error getting leaderboard:', error);
    return { success: false, error: 'Network error' };
  }
};

/**
 * Get proximity radar data
 */
export const getProximity = async (
  tournamentId: string
): Promise<{ success: boolean; data?: ProximityData; error?: string }> => {
  try {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${TOURNAMENT_URL}/${tournamentId}/proximity`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    const result = await response.json();
    
    if (!response.ok) {
      return { success: false, error: result.error || 'Failed to get proximity' };
    }

    return { success: true, data: result.data };
  } catch (error) {
    console.error('Error getting proximity:', error);
    return { success: false, error: 'Network error' };
  }
};
