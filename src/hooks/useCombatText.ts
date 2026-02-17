import { useState, useCallback } from 'react';

export interface CombatTextItem {
  id: string;
  text: string;
  x: number;
  y: number;
  color: string;
  timestamp: number;
}

export const useCombatText = () => {
  const [combatTexts, setCombatTexts] = useState<CombatTextItem[]>([]);

  const addCombatText = useCallback((text: string, x: number, y: number, color: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    const newText: CombatTextItem = {
      id,
      text,
      x,
      y,
      color,
      timestamp: Date.now()
    };

    setCombatTexts(prev => [...prev, newText]);

    // Remove after 2 seconds
    setTimeout(() => {
      setCombatTexts(prev => prev.filter(item => item.id !== id));
    }, 2000);
  }, []);

  const clearAll = useCallback(() => {
    setCombatTexts([]);
  }, []);

  return {
    combatTexts,
    addCombatText,
    clearAll
  };
};
