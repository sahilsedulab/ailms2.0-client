import React, { useState, useEffect } from 'react';

interface TournamentTimerProps {
  startTime: string;
  duration?: number; // in minutes, default 60
}

export const TournamentTimer: React.FC<TournamentTimerProps> = ({ 
  startTime, 
  duration = 60 
}) => {
  const [timeRemaining, setTimeRemaining] = useState('');
  const [isLowTime, setIsLowTime] = useState(false);

  useEffect(() => {
    const updateTimer = () => {
      const now = new Date().getTime();
      const start = new Date(startTime).getTime();
      const end = start + (duration * 60 * 1000);
      const remaining = Math.max(0, end - now);
      
      const minutes = Math.floor(remaining / 60000);
      const seconds = Math.floor((remaining % 60000) / 1000);
      
      // Trigger danger state if less than 5 minutes remain
      setIsLowTime(remaining > 0 && remaining < 300000);
      
      setTimeRemaining(`${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [startTime, duration]);

  return (
    <div className="flex flex-col items-center select-none">
      
      {/* Digital Countdown */}
      <div className={`relative px-4 py-1 rounded-md border-b-2 transition-all duration-500 ${
        isLowTime 
          ? 'bg-red-900/20 border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.3)]' 
          : 'bg-green-900/50 border-cyan-500 shadow-[0_0_15px_rgba(34,211,238,0.2)]'
      }`}>
        <span 
          className={`text-2xl font-bold font-mono tabular-nums tracking-tighter transition-colors duration-500 ${
            isLowTime ? 'text-red-500 animate-pulse' : 'text-white'
          }`}
          style={{ 
            textShadow: isLowTime 
              ? '0 0 10px rgba(239,68,68,0.8)' 
              : '0 0 10px rgba(255,255,255,0.4)' 
          }}
        >
          {timeRemaining}
        </span>
        
        {/* Subtle decorative corners */}
        <div className={`absolute top-0 left-0 w-1 h-1 border-t border-l ${isLowTime ? 'border-red-500' : 'border-cyan-500'}`} />
        <div className={`absolute bottom-0 right-0 w-1 h-1 border-b border-r ${isLowTime ? 'border-red-500' : 'border-cyan-500'}`} />
      </div>
    </div>
  );
};