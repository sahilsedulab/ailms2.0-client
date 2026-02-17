import React, { useEffect, useState } from 'react';

interface StunOverlayProps {
  isStunned: boolean;
  stunnedUntil: string | null;
}

export const StunOverlay: React.FC<StunOverlayProps> = ({ isStunned, stunnedUntil }) => {
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  useEffect(() => {
    if (!isStunned || !stunnedUntil) {
      setRemainingSeconds(0);
      return;
    }

    const updateRemaining = () => {
      const now = Date.now();
      const until = new Date(stunnedUntil).getTime();
      const remaining = Math.max(0, Math.ceil((until - now) / 1000));
      setRemainingSeconds(remaining);
    };

    updateRemaining();
    const interval = setInterval(updateRemaining, 100);

    return () => clearInterval(interval);
  }, [isStunned, stunnedUntil]);

  if (!isStunned || remainingSeconds <= 0) return null;

  return (
    <div className="absolute inset-0 pointer-events-none z-[200] overflow-hidden">
      {/* Intense Red Glitch Overlay */}
      <div 
        className="absolute inset-0 bg-red-950/40 backdrop-blur-[2px]"
        style={{
          animation: 'redVignette 0.3s ease-in-out infinite alternate'
        }}
      />
      
      {/* CRT Scanline Effect for "System Failure" vibe */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[size:100%_4px,3px_100%] pointer-events-none" />

      {/* Centered Stun Alert */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative group">
          {/* Outer Neon Glow */}
          <div className="absolute inset-0 bg-red-600 blur-3xl opacity-20 animate-pulse" />
          
          <div className="relative bg-black/90 border-y-4 border-red-600 px-12 py-8 text-center backdrop-blur-xl shadow-[0_0_50px_rgba(220,38,38,0.5)]">
            {/* Warning Icon */}
            <div className="text-red-500 text-sm font-black uppercase tracking-[0.5em] mb-4 animate-bounce">
              System Breach Detected
            </div>
            
            <div className="text-6xl font-black text-white mb-4 italic uppercase tracking-tighter drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]">
              STUNNED
            </div>
            
            {/* Progress/Timer Display */}
            <div className="flex flex-col items-center">
              <div className="text-4xl font-mono font-black text-red-500 tabular-nums">
                0{remainingSeconds}:00
              </div>
              <div className="w-48 h-1 bg-zinc-800 mt-4 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-red-600 transition-all duration-1000 ease-linear"
                  style={{ width: `${(remainingSeconds / 5) * 100}%` }}
                />
              </div>
              <p className="text-[10px] text-red-400 font-bold uppercase tracking-widest mt-4 opacity-70">
                Rebooting Locomotion Systems...
              </p>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes redVignette {
          from { box-shadow: inset 0 0 100px rgba(220,38,38,0.4); }
          to { box-shadow: inset 0 0 150px rgba(220,38,38,0.7); }
        }
      `}</style>
    </div>
  );
};