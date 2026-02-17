import { useState, useEffect, useRef } from 'react';
import { Volume2, Play, Pause, RotateCcw, Sparkles } from 'lucide-react';

interface Props {
  text: string;
}

export default function AudioOverview({ text }: Props) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentScene, setCurrentScene] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isReading, setIsReading] = useState(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const progressInterval = useRef<number | null>(null);

  // Parse the text into scenes - handle multiple formats
  const parseScenes = (text: string): string[] => {
    // Try splitting by "Scene X:" pattern first
    let scenes = text.split(/Scene\s+\d+:/i).filter(s => s.trim().length > 0);
    
    // If that didn't work, try splitting by numbered lines
    if (scenes.length <= 1) {
      scenes = text.split(/^\d+\.\s+/gm).filter(s => s.trim().length > 0);
    }
    
    // If still only one scene, try splitting by newlines with numbers
    if (scenes.length <= 1) {
      scenes = text.split(/\n\s*\d+\.\s+/).filter(s => s.trim().length > 0);
    }
    
    // If still only one scene, split by double newlines
    if (scenes.length <= 1) {
      scenes = text.split(/\n\n+/).filter(s => s.trim().length > 0);
    }
    
    // Clean up each scene
    return scenes.map(s => s.trim());
  };

  const scenes = parseScenes(text);
  const totalScenes = scenes.length;

  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel();
      if (progressInterval.current) {
        clearInterval(progressInterval.current);
      }
    };
  }, []);

  const handlePlayPause = () => {
    if (isPlaying) {
      window.speechSynthesis.cancel();
      setIsPlaying(false);
      setIsReading(false);
      if (progressInterval.current) {
        clearInterval(progressInterval.current);
      }
    } else {
      playScene(currentScene);
    }
  };

  const playScene = (sceneIndex: number) => {
    const sceneText = scenes[sceneIndex];
    const utterance = new SpeechSynthesisUtterance(sceneText);
    utterance.rate = 0.9;
    utterance.pitch = 1;
    
    utterance.onstart = () => {
      setIsPlaying(true);
      setIsReading(true);
      const duration = (sceneText.length / 15) * 1000; // Approximate duration
      const startTime = Date.now();
      
      progressInterval.current = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const sceneProgress = Math.min((elapsed / duration) * 100, 100);
        const totalProgress = ((sceneIndex + sceneProgress / 100) / totalScenes) * 100;
        setProgress(Math.min(totalProgress, 100));
      }, 100);
    };
    
    utterance.onend = () => {
      setIsReading(false);
      if (progressInterval.current) {
        clearInterval(progressInterval.current);
      }
      
      // Move to next scene or stop
      if (sceneIndex < totalScenes - 1) {
        setTimeout(() => {
          setCurrentScene(sceneIndex + 1);
          playScene(sceneIndex + 1);
        }, 500);
      } else {
        setIsPlaying(false);
        setProgress(100);
      }
    };
    
    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  };

  const handleRestart = () => {
    window.speechSynthesis.cancel();
    setIsPlaying(false);
    setIsReading(false);
    setProgress(0);
    setCurrentScene(0);
    if (progressInterval.current) {
      clearInterval(progressInterval.current);
    }
  };

  // Generate waveform bars
  const bars = Array.from({ length: 60 }, (_, i) => {
    const baseHeight = 20 + Math.sin(i * 0.5) * 15;
    const variation = Math.sin(i * 0.3) * 10;
    return baseHeight + variation;
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-indigo-900 to-blue-900 p-6">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20 shadow-2xl">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center space-x-4">
              <div className="p-4 bg-gradient-to-br from-purple-500 to-pink-600 rounded-2xl shadow-lg">
                <Volume2 className="w-8 h-8 text-white ai-doubt-white-text" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-white ai-doubt-white-text mb-1">Audio Overview</h1>
                <p className="text-white/70 ai-doubt-white-text text-sm">AI-narrated summary with text-to-speech</p>
              </div>
            </div>
            <div className="flex items-center space-x-2 bg-gradient-to-r from-yellow-500/20 to-orange-500/20 backdrop-blur-md rounded-full px-5 py-2.5 border border-yellow-500/30 shadow-lg">
              <Sparkles className="w-5 h-5 text-yellow-300 animate-pulse" />
              <span className="text-white ai-doubt-white-text font-semibold">AI Generated</span>
            </div>
          </div>
        </div>

        {/* Audio Player */}
        <div className="bg-gradient-to-br from-slate-800/50 to-purple-900/30 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl overflow-hidden">
          {/* Waveform Visualization */}
          <div className="relative bg-gradient-to-br from-purple-900/50 to-indigo-900/50 p-12">
            {/* Animated Background */}
            <div className="absolute inset-0 overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-r from-purple-500/10 via-pink-500/10 to-blue-500/10 animate-pulse" />
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(139,92,246,0.1),transparent_70%)]" />
            </div>

            {/* Waveform */}
            <div className="relative flex items-center justify-center space-x-1 h-48">
              {bars.map((height, index) => {
                const isActive = (index / bars.length) * 100 <= progress;
                return (
                  <div
                    key={index}
                    className="relative flex-1 rounded-full transition-all duration-300"
                    style={{
                      height: `${height}%`,
                      maxWidth: '8px',
                      background: isActive
                        ? 'linear-gradient(to top, #ec4899, #8b5cf6)'
                        : 'rgba(255, 255, 255, 0.2)',
                      transform: isPlaying && isActive ? 'scaleY(1.2)' : 'scaleY(1)',
                      opacity: isActive ? 1 : 0.5,
                    }}
                  >
                    {isPlaying && isActive && (
                      <div className="absolute inset-0 bg-gradient-to-t from-pink-400 to-purple-400 rounded-full animate-pulse" />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Progress Indicator */}
            <div className="relative mt-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-white/60 ai-doubt-white-text text-sm">
                  Scene {currentScene + 1} of {totalScenes}
                </span>
                <span className="text-white/60 ai-doubt-white-text text-sm">
                  {Math.round(progress)}%
                </span>
              </div>
              <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-purple-500 to-pink-500 rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            {/* Reading Indicator */}
            {isReading && (
              <div className="flex items-center justify-center space-x-2 mt-4 animate-pulse">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-2 h-2 bg-green-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-2 h-2 bg-green-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                <span className="text-green-400 text-sm font-medium ml-2">Speaking...</span>
              </div>
            )}
          </div>

          {/* Controls */}
          <div className="bg-gray-900/80 backdrop-blur-xl p-8">
            <div className="flex items-center justify-center space-x-6">
              <button
                onClick={handleRestart}
                className="p-4 bg-white/10 hover:bg-white/20 rounded-full border border-white/20 transition-all duration-300 transform hover:scale-110"
                title="Restart"
              >
                <RotateCcw className="w-6 h-6 text-white ai-doubt-white-text" />
              </button>

              <button
                onClick={handlePlayPause}
                className="p-8 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 rounded-full shadow-2xl transition-all duration-300 transform hover:scale-110"
              >
                {isPlaying ? (
                  <Pause className="w-10 h-10 text-white ai-doubt-white-text" fill="white" />
                ) : (
                  <Play className="w-10 h-10 text-white ai-doubt-white-text" fill="white" />
                )}
              </button>

              <button
                className="p-4 bg-white/10 rounded-full border border-white/20 opacity-50 cursor-not-allowed"
                disabled
                title="Volume (Coming soon)"
              >
                <Volume2 className="w-6 h-6 text-white ai-doubt-white-text" />
              </button>
            </div>

            {/* Status */}
            <div className="text-center mt-6">
              <p className="text-white/80 ai-doubt-white-text text-lg font-medium">
                {isPlaying ? `🎙️ Playing Scene ${currentScene + 1} of ${totalScenes}...` : progress === 100 ? '✅ Completed' : '⏸️ Ready to play'}
              </p>
            </div>
          </div>
        </div>

        {/* Info Card */}
        {/* <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20 shadow-xl">
          <div className="flex items-start space-x-4">
            <div className="p-3 bg-blue-500/20 rounded-xl">
              <Volume2 className="w-6 h-6 text-blue-300" />
            </div>
            <div className="flex-1">
              <h3 className="text-white ai-doubt-white-text font-bold text-lg mb-2">How it works</h3>
              <p className="text-white/70 ai-doubt-white-text leading-relaxed">
                This audio overview uses your browser's built-in text-to-speech technology to narrate the AI-generated summary. 
                Click the play button to listen, and watch the waveform visualize the audio in real-time.
              </p>
            </div>
          </div>
        </div> */}

        {/* Scene List */}
        {totalScenes > 1 && (
          <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20 shadow-2xl">
            <h3 className="text-xl font-bold text-white ai-doubt-white-text mb-4">Audio Scenes ({totalScenes})</h3>
            <div className="space-y-3">
              {scenes.map((scene, index) => (
                <div
                  key={index}
                  className={`p-4 rounded-xl border transition-all duration-300 cursor-pointer ${
                    index === currentScene
                      ? 'bg-gradient-to-r from-purple-500/20 to-pink-500/20 border-purple-500/50'
                      : 'bg-white/5 border-white/10 hover:bg-white/10'
                  }`}
                  onClick={() => {
                    window.speechSynthesis.cancel();
                    setCurrentScene(index);
                    setIsPlaying(false);
                    setIsReading(false);
                    if (progressInterval.current) {
                      clearInterval(progressInterval.current);
                    }
                  }}
                >
                  <div className="flex items-start space-x-3">
                    <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                      index === currentScene
                        ? 'bg-purple-500 text-white ai-doubt-white-text'
                        : 'bg-white/10 text-white/60 ai-doubt-white-text'
                    }`}>
                      {index + 1}
                    </div>
                    <p className="text-white/90 ai-doubt-white-text text-sm leading-relaxed flex-1">
                      {scene.substring(0, 150)}{scene.length > 150 ? '...' : ''}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Features */}
        {/* <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white/5 backdrop-blur-xl rounded-xl p-4 border border-white/10 text-center">
            <p className="text-white/60 ai-doubt-white-text text-sm mb-1">🎵 Waveform</p>
            <p className="text-white ai-doubt-white-text font-semibold">Real-time visualization</p>
          </div>
          <div className="bg-white/5 backdrop-blur-xl rounded-xl p-4 border border-white/10 text-center">
            <p className="text-white/60 ai-doubt-white-text text-sm mb-1">🎙️ Natural Voice</p>
            <p className="text-white ai-doubt-white-text font-semibold">Text-to-speech</p>
          </div>
          <div className="bg-white/5 backdrop-blur-xl rounded-xl p-4 border border-white/10 text-center">
            <p className="text-white/60 ai-doubt-white-text text-sm mb-1">⚡ Instant</p>
            <p className="text-white ai-doubt-white-text font-semibold">No downloads needed</p>
          </div>
        </div> */}
      </div>
    </div>
  );
}