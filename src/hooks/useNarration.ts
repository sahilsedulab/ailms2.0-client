import { useState, useRef, useCallback } from 'react';

interface NarrationState {
  isActive: boolean;
  text: string;
  audioElement: HTMLAudioElement | null;
}

interface UseNarrationReturn {
  narrationState: NarrationState;
  startNarration: (text: string, audioUrl: string) => void;
  stopNarration: () => void;
  isNarrating: boolean;
}

/**
 * Custom hook for managing narration state
 * Handles audio playback and cleanup
 * 
 * @example
 * ```tsx
 * const { narrationState, startNarration, stopNarration, isNarrating } = useNarration();
 * 
 * // Start narration
 * startNarration("Welcome to the quest!", "/audio/intro.mp3");
 * 
 * // In render
 * {isNarrating && (
 *   <StudentAvatar
 *     narrationMode={true}
 *     narrationText={narrationState.text}
 *     audioElement={narrationState.audioElement}
 *   />
 * )}
 * ```
 */
export const useNarration = (): UseNarrationReturn => {
  const [narrationState, setNarrationState] = useState<NarrationState>({
    isActive: false,
    text: '',
    audioElement: null,
  });

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const startNarration = useCallback((text: string, audioUrl: string) => {
    // Clean up previous audio if exists
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
    }

    // Create new audio element
    const audio = new Audio(audioUrl);
    audioRef.current = audio;

    // Set up event handlers
    audio.onended = () => {
      setNarrationState({
        isActive: false,
        text: '',
        audioElement: null,
      });
    };

    audio.onerror = (error) => {
      console.error('Audio playback error:', error);
      setNarrationState({
        isActive: false,
        text: '',
        audioElement: null,
      });
    };

    // Start playback
    audio.play().catch((error) => {
      console.error('Failed to play audio:', error);
    });

    // Update state
    setNarrationState({
      isActive: true,
      text,
      audioElement: audio,
    });
  }, []);

  const stopNarration = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
    }

    setNarrationState({
      isActive: false,
      text: '',
      audioElement: null,
    });
  }, []);

  return {
    narrationState,
    startNarration,
    stopNarration,
    isNarrating: narrationState.isActive,
  };
};

/**
 * Hook for integrating narration with TTS service
 * 
 * @example
 * ```tsx
 * const { narrationState, startNarrationWithTTS, isNarrating } = useNarrationWithTTS();
 * 
 * // Generate TTS and start narration
 * await startNarrationWithTTS("Hello, adventurer!");
 * ```
 */
export const useNarrationWithTTS = () => {
  const { narrationState, startNarration, stopNarration, isNarrating } = useNarration();
  const [isGenerating, setIsGenerating] = useState(false);

  const startNarrationWithTTS = useCallback(async (text: string, language: string = 'en') => {
    setIsGenerating(true);

    try {
      // Call your TTS API endpoint
      const response = await fetch('/api/tts/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, language }),
      });

      if (!response.ok) {
        throw new Error('TTS generation failed');
      }

      const blob = await response.blob();
      const audioUrl = URL.createObjectURL(blob);

      // Start narration with generated audio
      startNarration(text, audioUrl);

      // Clean up object URL when audio ends
      const audio = narrationState.audioElement;
      if (audio) {
        const originalOnEnded = audio.onended;
        audio.onended = (event) => {
          URL.revokeObjectURL(audioUrl);
          if (originalOnEnded) {
            originalOnEnded.call(audio, event);
          }
        };
      }
    } catch (error) {
      console.error('Failed to generate TTS:', error);
    } finally {
      setIsGenerating(false);
    }
  }, [narrationState.audioElement, startNarration]);

  return {
    narrationState,
    startNarrationWithTTS,
    stopNarration,
    isNarrating,
    isGenerating,
  };
};
