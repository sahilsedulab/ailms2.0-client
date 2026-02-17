import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTournament } from '@/hooks/useTournament';
import { useTournamentMusic } from '@/hooks/useTournamentMusic';
import { useProximityRadar } from '@/hooks/useProximityRadar';
import { useEnergySystem } from '@/hooks/useEnergySystem';
import { useCombatText } from '@/hooks/useCombatText';
import { useTournamentSounds } from '@/hooks/useTournamentSounds';
import { TournamentMap } from '@/components/tournament/TournamentMap';
import { ClueModal } from '@/components/tournament/ClueModal';
import { VictoryScreen } from '@/components/tournament/VictoryScreen';
import { TournamentList } from '@/components/tournament/TournamentList';
import { TournamentEndModal } from '@/components/tournament/TournamentEndModal';
import { ProximityIndicator } from '@/components/tournament/ProximityIndicator';
import { EnergyBar } from '@/components/tournament/EnergyBar';
import { CombatText } from '@/components/tournament/CombatText';
import { StunOverlay } from '@/components/tournament/StunOverlay';
import { TreasureLockIndicator } from '@/components/tournament/TreasureLockIndicator';
import { ProgressTracker } from '@/components/tournament/ProgressTracker';
import { TournamentTimer } from '@/components/tournament/TournamentTimer';

export const TournamentPage: React.FC = () => {
  const { tournamentId } = useParams<{ tournamentId: string }>();
  
  // If no tournament ID, show the list
  if (!tournamentId) {
    return <TournamentList />;
  }

  return <TournamentGameView tournamentId={tournamentId} />;
};

// Separate component for the game view to avoid hook order issues
const TournamentGameView: React.FC<{ tournamentId: string }> = ({ tournamentId }) => {
  const navigate = useNavigate();
  
  const {
    status,
    leaderboard,
    currentTrigger,
    trapEffect,
    isLoading,
    error,
    isConnected,
    move,
    clearTrigger,
    refreshLeaderboard,
    updateScore,
  } = useTournament(tournamentId);
  
  // Tournament music
  const { isMusicEnabled, toggleMusic } = useTournamentMusic();
  
  // Sound effects
  const { playClueSound, playTrapSound, playTreasureSound } = useTournamentSounds();
  
  // Proximity radar
  const { proximityData, getSignalColor, getPulseSpeed } = useProximityRadar(
    tournamentId,
    status?.status === 'ACTIVE'
  );
  
  // Energy system
  const { energy, updateEnergy, isExhausted } = useEnergySystem(
    status?.progressState?.energy || 100
  );
  
  // Combat text
  const { combatTexts, addCombatText } = useCombatText();
  
  const [showVictory, setShowVictory] = useState(false);
  const [events, setEvents] = useState<Array<{ id: string; message: string; type: 'info' | 'warning' | 'success' | 'danger' }>>([]);
  const [lastTriggerType, setLastTriggerType] = useState<'TREASURE' | 'CLUE' | 'TRAP' | null>(null);
  const [showEndModal, setShowEndModal] = useState(false);
  const [tournamentEnded, setTournamentEnded] = useState(false);
  const [isStunned, setIsStunned] = useState(false);
  const [stunnedUntil, setStunnedUntil] = useState<string | null>(null);

  // Add event to log
  const addEvent = (message: string, type: 'info' | 'warning' | 'success' | 'danger') => {
    const newEvent = {
      id: Date.now().toString() + Math.random(),
      message,
      type
    };
    setEvents((prev) => [...prev, newEvent]);
  };

  // Show non-critical errors as events (movement errors, etc.) - MUST BE BEFORE ANY RETURNS
  useEffect(() => {
    if (error) {
      const criticalErrors = ['Tournament not found', 'Not authorized', 'Tournament ended'];
      const isCritical = criticalErrors.some(msg => error.includes(msg));
      
      if (!isCritical) {
        // For non-critical errors (like movement validation), just show in event log
        addEvent(`⚠️ ${error}`, 'warning');
      }
    }
  }, [error]);

  // Update energy from status (when backend sends new value after movement)
  useEffect(() => {
    if (status?.progressState?.energy !== undefined) {
      // Mark as moving so regeneration timer resets
      updateEnergy(status.progressState.energy, true);
    }
  }, [status?.progressState?.energy, updateEnergy]);

  // Update stun state from status
  useEffect(() => {
    if (status?.progressState) {
      setIsStunned(status.progressState.isStunned || false);
      setStunnedUntil(status.progressState.stunnedUntil || null);
    }
  }, [status?.progressState?.isStunned, status?.progressState?.stunnedUntil]);

  // Auto-clear stun on frontend when timer expires
  useEffect(() => {
    if (!isStunned || !stunnedUntil) return;

    const checkStunExpiry = () => {
      const now = Date.now();
      const until = new Date(stunnedUntil).getTime();
      const remaining = until - now;
      
      console.log(`⏱️ Stun check: remaining=${remaining}ms, isStunned=${isStunned}`);
      
      if (now >= until) {
        console.log('⏰ Stun timer expired - Clearing stun (trap effect will clear separately after 10s)');
        
        // 1. Clear stun state
        setIsStunned(false);
        setStunnedUntil(null);
        
        // 2. Clear current trigger (modal/popup) if any
        if (currentTrigger) {
          console.log(`🧹 Clearing current trigger: ${currentTrigger.type}`);
          clearTrigger();
        }
        
        // 3. Add success message
        addEvent('✅ Movement restored', 'success');
        
        // NOTE: trapEffect will clear automatically after 10 seconds via useTournament hook
        console.log('✅ Stun cleared - trap effect will clear after 10 seconds total');
      }
    };

    // Check immediately
    checkStunExpiry();

    // Check every 100ms for precise timing
    const interval = setInterval(checkStunExpiry, 100);

    return () => {
      clearInterval(interval);
    };
  }, [isStunned, stunnedUntil, currentTrigger, clearTrigger]);

  // Check if tournament time expired
  useEffect(() => {
    if (!status) return;
    
    const checkTimeExpired = () => {
      const now = new Date().getTime();
      const start = new Date(status.startTime).getTime();
      const end = start + (60 * 60 * 1000); // 60 minutes
      
      if (now >= end && status.status === 'ACTIVE' && !tournamentEnded) {
        setTournamentEnded(true);
        setShowEndModal(true);
        addEvent('⏱️ Tournament time expired!', 'warning');
      }
    };

    const interval = setInterval(checkTimeExpired, 1000);
    return () => clearInterval(interval);
  }, [status, leaderboard, tournamentEnded]);

  // Handle triggers
  useEffect(() => {
    if (!currentTrigger) return;

    if (currentTrigger.type === 'TREASURE') {
      playTreasureSound(); // Play treasure sound
      setShowVictory(true);
      setLastTriggerType('TREASURE');
      addEvent('🏆 TREASURE FOUND! You won the tournament!', 'success');
      addCombatText('+500 VICTORY!', status?.currentX || 0, status?.currentY || 0, '#00ff00');
      
      // Navigate back to tournament list after showing victory screen
      setTimeout(() => {
        navigate('/dashboard/tournament');
      }, 5000); // 5 seconds to view victory screen
    } else if (currentTrigger.type === 'TREASURE_LOCKED') {
      addEvent(`🔒 Treasure is locked! Find ${currentTrigger.cluesNeeded! - currentTrigger.cluesFound!} more clues.`, 'warning');
      addCombatText('LOCKED!', status?.currentX || 0, status?.currentY || 0, '#ffff00');
    } else if (currentTrigger.type === 'TRAP' && currentTrigger.node?.trapEffect) {
      // Extract trap name from effect object or string
      const trapEffect = currentTrigger.node.trapEffect;
      const trapEffectType = typeof trapEffect === 'string' 
        ? trapEffect 
        : (trapEffect as any).type;
      
      console.log('🎯 Trap triggered:', trapEffectType, 'Full effect:', trapEffect);
      
      // Play trap-specific sound
      playTrapSound(trapEffectType as 'VOID_DARKNESS' | 'CHAOS_STORM' | 'MIRAGE');
      
      setLastTriggerType('TRAP');
      const trapName = trapEffectType.replace(/_/g, ' ');
      addEvent(`⚠️ TRAP TRIGGERED: ${trapName}! -25 points`, 'danger');
      addCombatText('-25 TRAP!', status?.currentX || 0, status?.currentY || 0, '#ff0000');
      
      // Show energy loss
      if (currentTrigger.energyLoss) {
        addCombatText(`-${currentTrigger.energyLoss} ENERGY`, status?.currentX || 0, (status?.currentY || 0) + 30, '#ff9900');
      }
      
      // Update energy and stun state
      if (currentTrigger.energy !== undefined) {
        updateEnergy(currentTrigger.energy, true); // Mark as moving to reset regen timer
      }
      if (currentTrigger.isStunned) {
        setIsStunned(true);
        setStunnedUntil(currentTrigger.stunnedUntil || null);
      }
      
      // Effect will be cleared automatically by the hook after 10 seconds
      setTimeout(() => {
        addEvent(`✓ ${trapName} effect cleared`, 'info');
      }, 10000);
    } else if (currentTrigger.type === 'CLUE') {
      playClueSound(); // Play clue sound
      setLastTriggerType('CLUE');
      addEvent('🧩 Logic Clue discovered! Solve it for +50 points.', 'warning');
      addCombatText('CLUE FOUND!', status?.currentX || 0, status?.currentY || 0, '#00ffff');
      
      // Update clues found
      if (currentTrigger.cluesFound !== undefined) {
        addEvent(`🔍 Clues found: ${currentTrigger.cluesFound}/3`, 'info');
      }
    }
  }, [currentTrigger, navigate, status?.currentX, status?.currentY, addCombatText, updateEnergy]);

  // Loading state
  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-zinc-950 z-[100] flex items-center justify-center">
        <div className="text-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            className="text-6xl mb-4"
          >
            🎯
          </motion.div>
          <p className="text-cyan-400 text-xl font-bold">Loading Tournament...</p>
        </div>
      </div>
    );
  }

  // Only show full-screen error for critical errors
  if (error) {
    const criticalErrors = ['Tournament not found', 'Not authorized', 'Tournament ended'];
    const isCritical = criticalErrors.some(msg => error.includes(msg));
    
    if (isCritical) {
      return (
        <div className="fixed inset-0 bg-zinc-950 z-[100] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-red-900/20 border-2 border-red-500 rounded-xl p-8 text-center">
            <p className="text-6xl mb-4">⚠️</p>
            <h2 className="text-2xl font-bold text-red-400 mb-4">Tournament Error</h2>
            <p className="text-red-200 mb-6">{error}</p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={() => navigate('/dashboard/tournament')}
                className="px-6 py-3 bg-red-600 hover:bg-red-500 text-white rounded-lg font-bold transition-colors"
              >
                Back to Tournaments
              </button>
              <button
                onClick={() => window.location.reload()}
                className="px-6 py-3 bg-zinc-700 hover:bg-zinc-600 text-white rounded-lg font-bold transition-colors"
              >
                Retry
              </button>
            </div>
          </div>
        </div>
      );
    }
  }

  // Not started yet
  if (!status) {
    return (
      <div className="fixed inset-0 bg-zinc-950 z-[100] flex items-center justify-center">
        <p className="text-zinc-400">Initializing...</p>
      </div>
    );
  }

  // Tournament not active OR participant has completed
  if (status.status !== 'ACTIVE' || status.hasCompletedTournament) {
    const isVictory = status.hasCompletedTournament;
    const isScheduled = status.status === 'SCHEDULED';
    
    return (
      <div className="fixed inset-0 bg-black z-[1000] flex items-center justify-center p-6 overflow-hidden">
        {/* Background Decorative Elements */}
        <div className="absolute inset-0 opacity-20 pointer-events-none">
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_center,_#22d3ee_1px,_transparent_1px)] bg-[size:40px_40px]" />
        </div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="max-w-md w-full relative"
        >
          {/* Glow Signature based on status */}
          <div className={`absolute -inset-4 blur-3xl opacity-20 rounded-full animate-pulse ${
            isVictory ? 'bg-yellow-500' : isScheduled ? 'bg-cyan-500' : 'bg-zinc-500'
          }`} />

          <div className={`relative bg-zinc-900/80 backdrop-blur-2xl border-2 rounded-[2.5rem] p-10 text-center shadow-2xl ${
            isVictory ? 'border-yellow-500/50' : isScheduled ? 'border-cyan-500/50' : 'border-zinc-700'
          }`}>
            
            {/* Animated Icon Container */}
            <motion.div 
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              className="text-8xl mb-8 filter drop-shadow-[0_0_15px_rgba(255,255,255,0.2)]"
            >
              {isVictory ? '🏆' : isScheduled ? '🛰️' : '⌛'}
            </motion.div>

            {/* Status Headline */}
            <h2 className={`text-3xl font-black italic uppercase tracking-tighter mb-4 ${
              isVictory ? 'text-yellow-400' : isScheduled ? 'text-cyan-400' : 'text-zinc-400'
            }`}>
              {isVictory 
                ? 'Mission Success' 
                : isScheduled 
                  ? 'Registered for the Hunt' 
                  : 'Tournament Finished'
              }
            </h2>

            {/* Context Message */}
            <div className="space-y-4 mb-10">
              <p className="text-zinc-300 font-medium leading-relaxed">
                {isVictory
                  ? `Extraction complete. You secured the treasure with a terminal score of ${status.score.toLocaleString()}.`
                  : isScheduled 
                    ? `Window opens at the scheduled timestamp.`
                    : 'The operational window for this sector has closed.'
                }
              </p>

              {/* Time/Score Detail Box - Refined for High Visibility */}
              <div className="bg-black/60 rounded-2xl border border-white/10 p-5 flex flex-col items-center gap-2 shadow-[inset_0_1px_1px_rgba(255,255,255,0.05)]">
                <span className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">
                  {isScheduled ? 'Deployment Time' : isVictory ? 'Final Standing' : 'Closure Time'}
                </span>
                
                <span className="text-orange-500 font-bold uppercase tracking-tight tabular-nums drop-shadow-[0_0_8px_rgba(255,255,255,0.3)]">
                  {isScheduled 
                    ? new Date(status.startTime).toLocaleString([], { 
                        year: 'numeric', 
                        month: 'short', 
                        day: '2-digit', 
                        hour: '2-digit', 
                        minute: '2-digit',
                        hour12: true 
                      })
                    : isVictory 
                      ? `Rank Secure // Score: ${status.score.toLocaleString()}`
                      : status.endTime 
                        ? new Date(status.endTime).toLocaleString([], { 
                            year: 'numeric', 
                            month: 'short', 
                            day: '2-digit', 
                            hour: '2-digit', 
                            minute: '2-digit',
                            hour12: true 
                          })
                        : 'Status Offline'
                  }
                </span>

                {/* Technical Underline Decorator */}
                <div className="w-12 h-0.5 bg-gradient-to-r from-transparent via-zinc-500 to-transparent opacity-30 mt-1" />
                </div>
            </div>

            {/* Primary Action Button */}
            <motion.button
              whileHover={{ scale: 1.02, x: 5 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => navigate('/dashboard/tournament')}
              className={`w-full py-4 rounded-xl font-black uppercase tracking-[0.2em] text-xs transition-all shadow-lg ${
                isVictory 
                  ? 'bg-yellow-500 text-black shadow-yellow-500/20 hover:bg-yellow-400' 
                  : isScheduled 
                    ? 'bg-cyan-500 text-black shadow-cyan-500/20 hover:bg-cyan-400'
                    : 'bg-zinc-800 text-zinc-400 border border-zinc-700 hover:bg-zinc-700 hover:text-white'
              }`}
            >
              Return to Tournaments
            </motion.button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black z-[100] flex flex-col overflow-hidden">
      {/* Compact Tactical Top Bar - Strictly Aligned */}
      <div className="bg-zinc-900/95 border-b border-cyan-500/30 px-6 py-2 flex items-center justify-between flex-shrink-0 z-[100] backdrop-blur-md h-20">
        
        {/* Left Section: Branding */}
        <div className="flex items-center gap-4 min-w-[240px]">
          <div className="bg-cyan-500/10 p-2.5 rounded-xl border border-cyan-500/30 shadow-[0_0_15px_rgba(34,211,238,0.1)] flex items-center justify-center w-12 h-12 flex-shrink-0">
            <span className="text-2xl">🏆</span>
          </div>
          <div className="flex flex-col justify-center overflow-hidden">
            <h1 className="text-sm font-black text-white uppercase tracking-tighter italic leading-none mb-1 truncate">
              Twisted <span className="text-cyan-400">Tournament</span>
            </h1>
            <p className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest leading-none truncate">Alpha-01 // Active</p>
          </div>
        </div>

        {/* Center Section: Bound-Fixed Data HUD */}
        <div className="flex items-center gap-4 flex-1 justify-center">
          {/* Scaled Timer - FIXED WIDTH to prevent overflow */}
          <div className="flex items-center gap-4 px-5 w-56 h-14 bg-black/60 rounded-xl border-2 border-cyan-500 shadow-[0_0_20px_rgba(34,211,238,0.2)] flex-shrink-0">
            <span className="text-2xl animate-pulse filter drop-shadow-[0_0_8px_rgba(34,211,238,0.6)] flex-shrink-0">⏱️</span>
            <div className="flex flex-col justify-center">
              <div className="text-2xl leading-none text-yellow-500 font-mono font-black tabular-nums">
                <TournamentTimer startTime={status.startTime} duration={60} />
              </div>
            </div>
          </div>

          {/* Scaled Score - Same dimensions */}
          <div className="flex items-center gap-4 px-5 w-48 h-14 bg-black/60 rounded-xl border-2 border-yellow-500 shadow-[0_0_15px_rgba(234,179,8,0.2)] flex-shrink-0">
            <span className="text-xl flex-shrink-0">⭐</span>
            <div className="flex flex-col justify-center">
              <span className="text-[8px] font-black text-yellow-500 uppercase tracking-[0.2em] leading-none mb-1 opacity-70">Credits</span>
              <span className="text-2xl font-mono font-black text-green-500 tabular-nums tracking-tighter leading-none" 
                    style={{ textShadow: '0 0 10px rgba(255,255,255,0.4)' }}>
                {status.score.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Connection Badge */}
          <div className={`flex items-center gap-3 px-4 h-14 bg-black/40 rounded-xl border-2 transition-all duration-500 flex-shrink-0 ${isConnected ? 'border-emerald-500/40' : 'border-red-500/40'}`}>
            <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-400 shadow-[0_0_10px_#34d399]' : 'bg-red-500 shadow-[0_0_10px_#ef4444]'} animate-pulse flex-shrink-0`} />
            <span className="text-[10px] font-black uppercase text-white tracking-[0.1em] whitespace-nowrap">
              {isConnected ? 'Link Active' : 'Offline'}
            </span>
          </div>
        </div>

        {/* Right Section: Controls */}
        <div className="flex items-center gap-3 min-w-[240px] justify-end flex-shrink-0">
          <button
            onClick={toggleMusic}
            className="flex items-center justify-center w-11 h-11 bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 rounded-xl transition-all group"
          >
            <span className="text-xl group-hover:scale-110 transition-transform">{isMusicEnabled ? '🔊' : '🔇'}</span>
          </button>

          <button
            onClick={() => navigate('/dashboard/tournament')}
            className="flex items-center gap-3 px-5 h-11 bg-red-600/10 hover:bg-red-600 border border-red-500/50 hover:border-red-400 rounded-xl text-red-500 hover:text-white transition-all group whitespace-nowrap"
          >
            <svg className="w-4 h-4 group-hover:rotate-90 transition-transform duration-300 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
            </svg>
            <span className="text-[10px] font-black uppercase tracking-[0.2em]">Abort Mission</span>
          </button>
        </div>
      </div>

      {/* Main Game Area */}
      <div className="flex-1 flex overflow-hidden min-h-0">
        {/* Left Sidebar: Game Stats - Compact */}
        <div className="w-56 bg-zinc-900/95 border-r border-cyan-500/30 flex flex-col gap-2.5 p-2.5 flex-shrink-0 overflow-y-auto custom-scrollbar">
          {/* Proximity Radar */}
          {proximityData && (
            <ProximityIndicator
              proximityData={proximityData}
              signalColor={getSignalColor(proximityData.signalStrength)}
              pulseSpeed={getPulseSpeed(proximityData.signalStrength)}
            />
          )}
          
          {/* Energy Bar */}
          <EnergyBar
            energy={energy}
            isExhausted={isExhausted}
          />
          
          {/* Treasure Lock Status */}
          <TreasureLockIndicator
            cluesFound={status?.progressState?.cluesFound || 0}
            cluesNeeded={3}
          />
          
          {/* Progress Tracker */}
          <ProgressTracker
            cluesFound={status?.progressState?.cluesFound || 0}
            totalClues={20}
            score={status?.score || 0}
          />
        </div>

        {/* Game Canvas - Centered and Scrollable */}
        <div className="flex-1 flex items-center justify-center p-3 bg-zinc-950 overflow-auto relative"
             style={{
               backgroundImage: 'url(/src/assets/philosophyMap.avif)',
               backgroundSize: 'cover',
               backgroundPosition: 'center',
               backgroundRepeat: 'no-repeat'
             }}>
          {/* Dark overlay for better contrast */}
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm"></div>
          
          {/* Combat Text Overlay */}
          <CombatText texts={combatTexts} />
          
          {/* Stun Overlay */}
          <StunOverlay isStunned={isStunned} stunnedUntil={stunnedUntil} />
          
          <div className="flex items-center justify-center min-w-[480px] min-h-[480px] relative z-10">
            <TournamentMap
              status={status}
              onMove={move}
              trapEffect={trapEffect}
              lastTrigger={lastTriggerType}
              proximityData={proximityData}
              signalColor={proximityData ? getSignalColor(proximityData.signalStrength) : '#ff0000'}
              isExhausted={isExhausted}
              isStunned={isStunned}
            />
          </div>
        </div>

        {/* Right Sidebar: Leaderboard & Event Log - Cyberpunk Refined */}
        <div className="w-64 bg-zinc-950/90 backdrop-blur-xl border-l border-cyan-500/30 flex flex-col flex-shrink-0 shadow-[inset_10px_0_30px_rgba(0,0,0,0.5)]">
      
      {/* Leaderboard Header Section */}
      <div className="p-5 border-b border-zinc-800">
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-xl font-black text-yellow-500 italic uppercase tracking-tighter flex items-center gap-2">
            <span className="text-yellow-400 drop-shadow-[0_0_8px_rgba(250,204,21,0.5)]">🏆</span>
            Rankings
          </h2>
          <div className="text-[10px] font-bold text-cyan-400 animate-pulse uppercase tracking-widest">Live</div>
        </div>
        <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-[0.2em]">Top Alpha Squad</p>
      </div>
      
      {/* Leaderboard Entries - High Visibility */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
          {leaderboard.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-zinc-800 text-4xl mb-2 opacity-20 uppercase font-black">Empty</div>
              <p className="text-[10px] text-zinc-600 uppercase font-black tracking-widest">Waiting for Initiates...</p>
            </div>
          ) : (
            leaderboard.map((entry, index) => {
              const isTop3 = index < 3; // Now used for conditional styling
              const rankColor = index === 0 ? 'text-yellow-400' : index === 1 ? 'text-zinc-300' : index === 2 ? 'text-orange-500' : 'text-cyan-400';
              
              const bgStyles = index === 0 ? 'bg-yellow-500/10 border-yellow-500/30' : 
                              index === 1 ? 'bg-zinc-400/10 border-zinc-400/30' : 
                              index === 2 ? 'bg-orange-700/10 border-orange-700/30' : 
                              'bg-white/5 border-white/5';

              return (
                <div
                  key={`${entry.studentName}-${index}`}
                  className={`p-3 rounded-xl border transition-all duration-300 ${bgStyles} hover:bg-white/10 relative overflow-hidden group ${
                    isTop3 ? 'shadow-[0_0_15px_rgba(0,0,0,0.5)]' : ''
                  }`}
                >
                  {/* Use isTop3 to add a subtle animated "energy" line for leaders */}
                  {isTop3 && (
                    <div className={`absolute top-0 left-0 w-1 h-full bg-current ${rankColor} opacity-50`} />
                  )}

                  <div className="flex items-center justify-between gap-3 relative z-10">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`text-xl font-black italic tabular-nums drop-shadow-sm ${rankColor}`}>
                        {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : (index + 1)}
                      </span>
                      <div className="flex flex-col min-w-0">
                        <span className="text-sm font-bold text-green uppercase truncate tracking-tight group-hover:text-cyan-400 transition-colors">
                          {entry.studentName || 'Unknown Initiate'}
                        </span>
                        <span className="text-[8px] text-orange-500 font-semibold uppercase tracking-tighter">Sector Participant</span>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <span className={`text-lg font-black italic tabular-nums ${rankColor} drop-shadow-[0_0_8px_currentColor]`}>
                        {entry.score.toLocaleString()}
                      </span>
                      <div className="text-[8px] text-zinc-600 font-black uppercase tracking-tighter">PTS</div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Event Log Section - Remained non-truncated as requested */}
        <div className="bg-black/40 border-t border-zinc-800 p-5 min-h-[180px] flex flex-col">
          <h3 className="text-[10px] font-black text-cyan-400 uppercase tracking-[0.4em] mb-4 flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-ping"></span>
            Field Intel Feed
          </h3>
          <div className="space-y-2 overflow-y-auto pr-1 custom-scrollbar flex-1">
            {events.slice(-5).reverse().map((event) => (
              <div
                key={event.id}
                className={`text-[10px] p-2 rounded-lg font-bold border flex gap-2 items-start leading-tight transition-all ${
                  event.type === 'success' ? 'bg-green-500/10 text-green-400 border-green-500/20' :
                  event.type === 'danger' ? 'bg-red-500/10 text-red-400 border-red-500/20' :
                  event.type === 'warning' ? 'bg-yellow-500/10 text-yellow-300 border-yellow-500/20' :
                  'bg-cyan-500/5 text-cyan-100 border-white/5'
                }`}
              >
                <span className="opacity-40 font-mono flex-shrink-0 text-[8px]">
                  [{new Date().toLocaleTimeString([], {minute:'2-digit', second:'2-digit'})}]
                </span>
                <span className="uppercase tracking-tight leading-none">{event.message}</span>
              </div>
            ))}
            {events.length === 0 && (
              <p className="text-[10px] text-zinc-700 font-bold italic text-center py-4 uppercase tracking-widest">No Active Data Feed</p>
            )}
          </div>
        </div>
        </div>
      </div>

      {/* Modals */}
      <AnimatePresence>
        {currentTrigger?.type === 'CLUE' && currentTrigger.node && (
          <ClueModal
            node={currentTrigger.node}
            tournamentId={tournamentId}
            onClose={clearTrigger}
            onSolved={async (points) => {
              addEvent(`✅ Clue solved! +${points} points`, 'success');
              addCombatText(`+${points} POINTS!`, status?.currentX || 0, status?.currentY || 0, '#00ff00');
              
              // Update score immediately in local state
              updateScore(points);
              
              // Refresh leaderboard without reloading page (preserves music)
              await refreshLeaderboard();
            }}
          />
        )}

        {showVictory && (
          <VictoryScreen
            score={status.score}
            tournamentId={tournamentId}
          />
        )}

        {showEndModal && (
          <TournamentEndModal
            myScore={status.score}
            tournamentId={tournamentId}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default TournamentPage;
