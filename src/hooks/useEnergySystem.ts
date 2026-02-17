import { useState, useCallback, useEffect, useRef } from 'react';

const ENERGY_REGEN_PER_SECOND = 5;
const MAX_ENERGY = 100;
const RECOVERY_THRESHOLD = 20; // Need 20% energy to move again after exhaustion

export const useEnergySystem = (initialEnergy: number = 100) => {
  const [energy, setEnergy] = useState(initialEnergy);
  const [isExhausted, setIsExhausted] = useState(false);
  const [lastMoveTime, setLastMoveTime] = useState<number>(Date.now());
  const lastUpdateRef = useRef<number>(Date.now());

  // Update energy from external source (e.g., move response)
  const updateEnergy = useCallback((newEnergy: number, isMoving: boolean = false) => {
    const clampedEnergy = Math.max(0, Math.min(MAX_ENERGY, newEnergy));
    setEnergy(clampedEnergy);
    
    // Check exhaustion state
    if (clampedEnergy === 0) {
      setIsExhausted(true);
    } else if (clampedEnergy >= RECOVERY_THRESHOLD) {
      setIsExhausted(false);
    }
    
    if (isMoving) {
      setLastMoveTime(Date.now());
      lastUpdateRef.current = Date.now();
    }
  }, []);

  // Real-time energy regeneration (client-side smoothing only)
  useEffect(() => {
    const interval = setInterval(() => {
      setEnergy((currentEnergy) => {
        // Don't regenerate if already at max
        if (currentEnergy >= MAX_ENERGY) return MAX_ENERGY;
        
        // Calculate time since last update
        const now = Date.now();
        const timeSinceLastUpdate = (now - lastUpdateRef.current) / 1000; // in seconds
        lastUpdateRef.current = now;
        
        // Calculate regeneration
        const regenAmount = ENERGY_REGEN_PER_SECOND * timeSinceLastUpdate;
        const newEnergy = Math.min(MAX_ENERGY, currentEnergy + regenAmount);
        
        // Update exhaustion state
        if (newEnergy >= RECOVERY_THRESHOLD && isExhausted) {
          setIsExhausted(false);
        }
        
        return newEnergy;
      });
    }, 1000); // Update every second

    return () => clearInterval(interval);
  }, [isExhausted]);

  // Calculate energy bar color
  const getEnergyColor = useCallback((energyValue: number): string => {
    if (energyValue >= 70) return '#00ff00'; // Green
    if (energyValue >= 40) return '#ffff00'; // Yellow
    if (energyValue >= 20) return '#ff9900'; // Orange
    return '#ff0000'; // Red
  }, []);

  // Check if player has low energy
  const hasLowEnergy = useCallback((energyValue: number): boolean => {
    return energyValue < 30;
  }, []);

  // Get energy percentage
  const getEnergyPercentage = useCallback((energyValue: number): number => {
    return Math.round(energyValue);
  }, []);

  // Check if can move (not exhausted and has energy)
  const canMove = !isExhausted && energy > 0;

  return {
    energy,
    updateEnergy,
    getEnergyColor,
    hasLowEnergy,
    getEnergyPercentage,
    isExhausted,
    canMove,
    recoveryThreshold: RECOVERY_THRESHOLD,
    lastMoveTime
  };
};
