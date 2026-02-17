import { useState, useEffect, useCallback, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import {
  getStudentTournamentStatus,
  joinTournament,
  moveAvatar,
  getLeaderboard,
  type TournamentStatus,
  type MoveTrigger,
  type LeaderboardEntry,
} from '@/api/tournamentApi';

const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const MOVE_THROTTLE_MS = 400; // 2.5 moves per second max

interface UseTournamentReturn {
  // State
  status: TournamentStatus | null;
  leaderboard: LeaderboardEntry[];
  currentTrigger: MoveTrigger | null;
  trapEffect: 'VOID_DARKNESS' | 'CHAOS_STORM' | 'MIRAGE' | null;
  isLoading: boolean;
  error: string | null;
  isConnected: boolean;

  // Actions
  move: (x: number, y: number) => Promise<void>;
  refreshLeaderboard: () => Promise<void>;
  clearTrigger: () => void;
  clearTrapEffect: () => void; // NEW: Manual clear function
  rejoin: () => Promise<void>;
  updateScore: (points: number) => void;
}

export const useTournament = (tournamentId: string): UseTournamentReturn => {
  const [status, setStatus] = useState<TournamentStatus | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [currentTrigger, setCurrentTrigger] = useState<MoveTrigger | null>(null);
  const [trapEffect, setTrapEffect] = useState<'VOID_DARKNESS' | 'CHAOS_STORM' | 'MIRAGE' | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  const socketRef = useRef<Socket | null>(null);
  const lastMoveTimeRef = useRef<number>(0);
  const moveQueueRef = useRef<{ x: number; y: number } | null>(null);
  const trapEffectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null); // Track trap effect timeout

  // Initialize tournament status
  const initializeTournament = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Try to get existing status first
      const statusResult = await getStudentTournamentStatus(tournamentId);

      if (statusResult.success && statusResult.data) {
        setStatus(statusResult.data);
        setIsLoading(false);
        return;
      }

      // If not joined yet (404 or any error), try to join
      console.log('Not joined yet, attempting to join tournament...');
      const joinResult = await joinTournament(tournamentId);
      
      if (joinResult.success && joinResult.data) {
        setStatus(joinResult.data);
        setIsLoading(false);
        return;
      }

      // If join failed, show the error
      setError(joinResult.error || 'Failed to join tournament');
      setIsLoading(false);
    } catch (err: any) {
      console.error('Error initializing tournament:', err);
      setError(err.message || 'Failed to initialize tournament');
      setIsLoading(false);
    }
  }, [tournamentId]);

  // Fetch leaderboard
  const refreshLeaderboard = useCallback(async () => {
    try {
      console.log('Fetching leaderboard for tournament:', tournamentId);
      const result = await getLeaderboard(tournamentId);
      console.log('Leaderboard result:', result);
      
      if (result.success && result.data) {
        // Remove duplicates based on studentName and score
        const uniqueData = result.data.filter((entry, index, self) =>
          index === self.findIndex((e) => 
            e.studentName === entry.studentName && e.score === entry.score
          )
        );
        console.log('Setting leaderboard with', uniqueData.length, 'entries:', uniqueData);
        setLeaderboard(uniqueData);
      } else {
        console.error('Failed to fetch leaderboard:', result.error);
        setLeaderboard([]);
      }
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
      setLeaderboard([]);
    }
  }, [tournamentId]);

  // Throttled move function
  const move = useCallback(async (x: number, y: number) => {
    const now = Date.now();
    const timeSinceLastMove = now - lastMoveTimeRef.current;

    // If we're within throttle window, queue the move
    if (timeSinceLastMove < MOVE_THROTTLE_MS) {
      moveQueueRef.current = { x, y };
      return;
    }

    // Execute move
    lastMoveTimeRef.current = now;
    const result = await moveAvatar(tournamentId, x, y);

    if (result.success && result.data) {
      // Update position and game state immediately
      const moveData = result.data as any;
      
      setStatus((prev) => {
        if (!prev) return null;
        
        return {
          ...prev,
          currentX: moveData.x || x,
          currentY: moveData.y || y,
          progressState: {
            ...prev.progressState,
            currentX: moveData.x || x,
            currentY: moveData.y || y,
            energy: moveData.energy !== undefined ? moveData.energy : prev.progressState.energy,
            isStunned: moveData.isStunned !== undefined ? moveData.isStunned : prev.progressState.isStunned,
            stunnedUntil: moveData.stunnedUntil || prev.progressState.stunnedUntil,
            cluesFound: moveData.cluesFound !== undefined ? moveData.cluesFound : prev.progressState.cluesFound,
          }
        };
      });

      // Handle trigger - the data contains { x, y, trigger, energy, isStunned, cluesFound }
      if (moveData.trigger) {
        setCurrentTrigger(moveData.trigger);
        
        // Update score immediately for traps (negative points)
        if (moveData.trigger.type === 'TRAP' && moveData.trigger.points) {
          setStatus((prev) => prev ? { 
            ...prev, 
            score: prev.score + moveData.trigger.points 
          } : null);
          
          // Set trap effect and clear after 10 seconds
          if (moveData.trigger.effect) {
            // Clear any existing timeout
            if (trapEffectTimeoutRef.current) {
              console.log('🧹 Clearing previous trap effect timeout');
              clearTimeout(trapEffectTimeoutRef.current);
              trapEffectTimeoutRef.current = null;
            }
            
            // Extract the type from the effect object
            const effectType = typeof moveData.trigger.effect === 'string' 
              ? moveData.trigger.effect 
              : moveData.trigger.effect.type;
            
            console.log(`🎨 Setting trap effect: ${effectType}`);
            setTrapEffect(effectType as 'VOID_DARKNESS' | 'CHAOS_STORM' | 'MIRAGE');
            
            // Set new timeout and store reference
            trapEffectTimeoutRef.current = setTimeout(() => {
              console.log(`⏰ Trap effect timeout expired, clearing ${effectType}`);
              setTrapEffect(null);
              trapEffectTimeoutRef.current = null;
            }, 10000);
            
            console.log(`⏱️ Trap effect will clear in 10 seconds`);
          }
        }
        
        // For treasure, refresh to get final score
        if (moveData.trigger.type === 'TREASURE') {
          const statusResult = await getStudentTournamentStatus(tournamentId);
          if (statusResult.success && statusResult.data) {
            setStatus(statusResult.data);
          }
        }
      }
    } else if (result.error === 'EXHAUSTED') {
      // Handle exhaustion error - don't show as error, just log
      console.log('Movement blocked: Energy exhausted');
      // Update energy from error response
      const exhaustedResult = result as any;
      if (exhaustedResult.energy !== undefined) {
        setStatus((prev) => {
          if (!prev) return null;
          return {
            ...prev,
            progressState: {
              ...prev.progressState,
              energy: exhaustedResult.energy
            }
          };
        });
      }
    } else {
      console.error('Move failed:', result.error);
      setError(result.error || 'Movement failed');
    }
  }, [tournamentId]);

  // Process queued moves
  useEffect(() => {
    const interval = setInterval(() => {
      if (moveQueueRef.current) {
        const { x, y } = moveQueueRef.current;
        moveQueueRef.current = null;
        move(x, y);
      }
    }, MOVE_THROTTLE_MS);

    return () => clearInterval(interval);
  }, [move]);

  // Socket.IO connection
  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (!token) return;

    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('Tournament socket connected');
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      console.log('Tournament socket disconnected');
      setIsConnected(false);
    });

    // Listen for leaderboard updates
    socket.on(`leaderboardUpdate:${tournamentId}`, (data: any) => {
      console.log('Leaderboard updated:', data);
      // Ensure data is an array before setting
      if (Array.isArray(data)) {
        // Remove duplicates based on studentName and score
        const uniqueData = data.filter((entry, index, self) =>
          index === self.findIndex((e) => 
            e.studentName === entry.studentName && e.score === entry.score
          )
        );
        setLeaderboard(uniqueData);
      } else {
        console.warn('Received non-array leaderboard data:', data);
        // Refresh leaderboard manually if data is invalid
        refreshLeaderboard();
      }
    });

    // Listen for tournament completion
    socket.on(`tournamentCompleted:${tournamentId}`, (data: any) => {
      console.log('Tournament completed:', data);
      // Refresh status to get updated tournament status
      const refreshStatus = async () => {
        const statusResult = await getStudentTournamentStatus(tournamentId);
        if (statusResult.success && statusResult.data) {
          setStatus(statusResult.data);
        }
      };
      refreshStatus();
    });

    return () => {
      socket.disconnect();
      // Clear trap effect timeout on unmount
      if (trapEffectTimeoutRef.current) {
        clearTimeout(trapEffectTimeoutRef.current);
      }
    };
  }, [tournamentId, refreshLeaderboard]);

  // Initialize on mount
  useEffect(() => {
    initializeTournament();
    refreshLeaderboard();
  }, [initializeTournament, refreshLeaderboard]);

  const clearTrigger = useCallback(() => {
    setCurrentTrigger(null);
  }, []);

  const rejoin = useCallback(async () => {
    await initializeTournament();
  }, [initializeTournament]);

  const updateScore = useCallback((points: number) => {
    setStatus((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        score: prev.score + points
      };
    });
  }, []);

  // Manual clear trap effect function
  const clearTrapEffect = useCallback(() => {
    console.log('🧹 Manually clearing trap effect');
    if (trapEffectTimeoutRef.current) {
      clearTimeout(trapEffectTimeoutRef.current);
      trapEffectTimeoutRef.current = null;
    }
    setTrapEffect(null);
  }, []);

  return {
    status,
    leaderboard,
    currentTrigger,
    trapEffect,
    isLoading,
    error,
    isConnected,
    move,
    refreshLeaderboard,
    clearTrigger,
    clearTrapEffect,
    rejoin,
    updateScore,
  };
};
