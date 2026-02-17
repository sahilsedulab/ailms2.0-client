import { useEffect, useRef, useState } from 'react';

// Tournament music paths from public folder
const TOURNAMENT_TRACKS = [
  '/audio/cyber-city.mp3',
  '/audio/neon-labyrinth.mp3',
  '/audio/industrial-core.mp3'
];

export const useTournamentMusic = () => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isMusicEnabled, setIsMusicEnabled] = useState(() => {
    // Get saved preference from localStorage
    const saved = localStorage.getItem('tournamentMusicEnabled');
    return saved !== null ? saved === 'true' : true; // Default: enabled
  });
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    // Create audio element
    const audio = new Audio();
    audio.loop = true;
    audio.volume = 0.4; // 40% volume for background music
    
    // Select random track
    const randomTrack = TOURNAMENT_TRACKS[Math.floor(Math.random() * TOURNAMENT_TRACKS.length)];
    audio.src = randomTrack;
    
    audioRef.current = audio;

    // Cleanup on unmount
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!audioRef.current) return;

    if (isMusicEnabled) {
      // Play music
      audioRef.current.play().catch((error) => {
        console.warn('Failed to play tournament music:', error);
        // Browser might block autoplay, user needs to interact first
      });
      setIsPlaying(true);
    } else {
      // Pause music
      audioRef.current.pause();
      setIsPlaying(false);
    }
  }, [isMusicEnabled]);

  const toggleMusic = () => {
    const newState = !isMusicEnabled;
    setIsMusicEnabled(newState);
    localStorage.setItem('tournamentMusicEnabled', String(newState));
  };

  const setVolume = (volume: number) => {
    if (audioRef.current) {
      audioRef.current.volume = Math.max(0, Math.min(1, volume));
    }
  };

  return {
    isMusicEnabled,
    isPlaying,
    toggleMusic,
    setVolume
  };
};
