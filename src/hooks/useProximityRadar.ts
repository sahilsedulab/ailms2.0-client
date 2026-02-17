import { useState, useEffect, useCallback } from 'react';
import { getProximity } from '../api/tournamentApi';
import type { ProximityData } from '../api/tournamentApi';

export const useProximityRadar = (tournamentId: string | null, isActive: boolean) => {
  const [proximityData, setProximityData] = useState<ProximityData | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const fetchProximity = useCallback(async () => {
    if (!tournamentId || !isActive) return;

    setIsLoading(true);
    try {
      const result = await getProximity(tournamentId);
      if (result.success && result.data) {
        setProximityData(result.data);
      }
    } catch (error) {
      console.error('Error fetching proximity:', error);
    } finally {
      setIsLoading(false);
    }
  }, [tournamentId, isActive]);

  useEffect(() => {
    if (!isActive || !tournamentId) return;

    // Initial fetch
    fetchProximity();

    // Poll every 500ms for real-time radar
    const interval = setInterval(fetchProximity, 500);

    return () => clearInterval(interval);
  }, [tournamentId, isActive, fetchProximity]);

  // Calculate signal color based on strength
  const getSignalColor = useCallback((strength: number): string => {
    if (strength >= 70) return '#00ff00'; // Green - Very close
    if (strength >= 40) return '#ffff00'; // Yellow - Near
    return '#ff0000'; // Red - Far
  }, []);

  // Calculate pulse speed based on signal strength
  const getPulseSpeed = useCallback((strength: number): number => {
    // Higher strength = faster pulse (lower duration)
    return Math.max(0.5, 2 - (strength / 50));
  }, []);

  return {
    proximityData,
    isLoading,
    getSignalColor,
    getPulseSpeed,
    refresh: fetchProximity
  };
};
