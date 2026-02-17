import { useEffect, useRef, useState } from 'react';

/**
 * Custom hook to manage background music for Odyssey Quiz and Boss Encounters
 * @param audioUrl - The URL of the audio file to play
 * @param isActive - Whether the music should be playing (e.g., overlay is visible)
 * @returns Object with isMuted state and toggleMute function
 */
export const useOdysseyMusic = (audioUrl: string, isActive: boolean) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    // Create audio element if it doesn't exist
    if (!audioRef.current) {
      audioRef.current = new Audio(audioUrl);
      audioRef.current.loop = true;
      audioRef.current.volume = 0.3; // Set default volume to 30%
    }

    // Update audio source if URL changes
    if (audioRef.current.src !== audioUrl) {
      audioRef.current.src = audioUrl;
    }

    // Play or pause based on isActive state
    if (isActive && !isMuted) {
      audioRef.current.play().catch((error) => {
        console.warn('Failed to play background music:', error);
      });
    } else {
      audioRef.current.pause();
    }

    // Cleanup function
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
    };
  }, [audioUrl, isActive, isMuted]);

  // Toggle mute function
  const toggleMute = () => {
    setIsMuted((prev) => {
      const newMutedState = !prev;
      if (audioRef.current) {
        if (newMutedState) {
          audioRef.current.pause();
        } else if (isActive) {
          audioRef.current.play().catch((error) => {
            console.warn('Failed to play background music:', error);
          });
        }
      }
      return newMutedState;
    });
  };

  return { isMuted, toggleMute };
};
