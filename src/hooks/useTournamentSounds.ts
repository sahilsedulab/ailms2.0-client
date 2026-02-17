import { useRef, useCallback, useEffect } from 'react';

/**
 * Tournament sound effects using public folder paths
 * Assets load on-demand when sounds are initialized
 */

// Sound file paths from public folder
const SOUND_PATHS = {
  clueFound: '/audio/clue-found.mp3',
  voidDarkness: '/audio/void-darkness.mp3',
  chaosStorm: '/audio/chaos-storm.mp3',
  mirage: '/audio/mirage.mp3',
  treasureFound: '/audio/treasure-found.mp3',
} as const;

type TrapType = 'VOID_DARKNESS' | 'CHAOS_STORM' | 'MIRAGE';

interface SoundEffects {
  clueFound: HTMLAudioElement | null;
  voidDarkness: HTMLAudioElement | null;
  chaosStorm: HTMLAudioElement | null;
  mirage: HTMLAudioElement | null;
  treasureFound: HTMLAudioElement | null;
}

export const useTournamentSounds = () => {
  const soundsRef = useRef<SoundEffects>({
    clueFound: null,
    voidDarkness: null,
    chaosStorm: null,
    mirage: null,
    treasureFound: null,
  });

  // Initialize sounds on mount
  useEffect(() => {
    // Delay initialization slightly to ensure DOM is ready
    const timer = setTimeout(() => {
      initializeSounds();
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  // Initialize sounds
  const initializeSounds = useCallback(() => {
    try {
      // Clue Found Sound
      try {
        soundsRef.current.clueFound = new Audio(SOUND_PATHS.clueFound);
        soundsRef.current.clueFound.volume = 0.6;
        soundsRef.current.clueFound.load();
      } catch (err) {
        console.warn('Clue sound file failed to load:', err);
      }

      // Void Darkness Trap Sound
      try {
        soundsRef.current.voidDarkness = new Audio(SOUND_PATHS.voidDarkness);
        soundsRef.current.voidDarkness.volume = 0.7;
        soundsRef.current.voidDarkness.load();
      } catch (err) {
        console.warn('Void Darkness sound file failed to load:', err);
      }

      // Chaos Storm Trap Sound
      try {
        soundsRef.current.chaosStorm = new Audio(SOUND_PATHS.chaosStorm);
        soundsRef.current.chaosStorm.volume = 0.7;
        soundsRef.current.chaosStorm.load();
      } catch (err) {
        console.warn('Chaos Storm sound file failed to load:', err);
      }

      // Mirage Trap Sound
      try {
        soundsRef.current.mirage = new Audio(SOUND_PATHS.mirage);
        soundsRef.current.mirage.volume = 0.7;
        soundsRef.current.mirage.load();
      } catch (err) {
        console.warn('Mirage sound file failed to load:', err);
      }

      // Treasure Found Sound
      try {
        soundsRef.current.treasureFound = new Audio(SOUND_PATHS.treasureFound);
        soundsRef.current.treasureFound.volume = 0.8;
        soundsRef.current.treasureFound.load();
      } catch (err) {
        console.warn('Treasure sound file failed to load:', err);
      }
    } catch (error) {
      console.warn('Failed to initialize tournament sounds:', error);
    }
  }, []);

  // Play clue found sound
  const playClueSound = useCallback(() => {
    try {
      const sound = soundsRef.current.clueFound;
      if (sound) {
        sound.currentTime = 0; // Reset to start
        sound.play().catch(err => {
          console.warn('Failed to play clue sound:', err);
        });
        
        // Stop sound after 7 seconds
        setTimeout(() => {
          sound.pause();
          sound.currentTime = 0;
        }, 7000);
      }
    } catch (error) {
      console.warn('Error playing clue sound:', error);
    }
  }, []);

  // Play trap triggered sound based on trap type
  const playTrapSound = useCallback((trapType: TrapType) => {
    try {
      let sound: HTMLAudioElement | null = null;
      
      switch (trapType) {
        case 'VOID_DARKNESS':
          sound = soundsRef.current.voidDarkness;
          break;
        case 'CHAOS_STORM':
          sound = soundsRef.current.chaosStorm;
          break;
        case 'MIRAGE':
          sound = soundsRef.current.mirage;
          break;
      }
      
      if (sound) {
        sound.currentTime = 0; // Reset to start
        sound.play().catch(err => {
          console.warn(`Failed to play ${trapType} trap sound:`, err);
        });
        
        // Stop sound after 10 seconds
        setTimeout(() => {
          sound.pause();
          sound.currentTime = 0;
        }, 10000);
      }
    } catch (error) {
      console.warn('Error playing trap sound:', error);
    }
  }, []);

  // Play treasure found sound
  const playTreasureSound = useCallback(() => {
    try {
      const sound = soundsRef.current.treasureFound;
      if (sound) {
        sound.currentTime = 0; // Reset to start
        sound.play().catch(err => {
          console.warn('Failed to play treasure sound:', err);
        });
        
        // Stop sound after 7 seconds
        setTimeout(() => {
          sound.pause();
          sound.currentTime = 0;
        }, 7000);
      }
    } catch (error) {
      console.warn('Error playing treasure sound:', error);
    }
  }, []);

  return {
    playClueSound,
    playTrapSound,
    playTreasureSound,
  };
};
