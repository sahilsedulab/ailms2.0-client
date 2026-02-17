import React, { useRef, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { TournamentStatus, ProximityData } from '@/api/tournamentApi';

interface TournamentMapProps {
  status: TournamentStatus;
  onMove: (x: number, y: number) => void;
  trapEffect?: 'VOID_DARKNESS' | 'CHAOS_STORM' | 'MIRAGE' | null;
  lastTrigger?: 'TREASURE' | 'CLUE' | 'TRAP' | null;
  proximityData?: ProximityData | null;
  signalColor?: string;
  isExhausted?: boolean;
  isStunned?: boolean; // Add isStunned prop
}

const MAP_SIZE = 500;
const VIEWPORT_SIZE = 480;

export const TournamentMap: React.FC<TournamentMapProps> = ({ 
  status, 
  onMove, 
  trapEffect,
  lastTrigger,
  proximityData,
  signalColor = '#ff0000',
  isExhausted = false,
  isStunned: isStunnedProp = false // Receive isStunned from parent
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [shake, setShake] = useState(false);
  const [hoverPos, setHoverPos] = useState<{ x: number; y: number } | null>(null);
  const [avatarGlow, setAvatarGlow] = useState(false);
  const [glitchEffect, setGlitchEffect] = useState(false);
  
  // Log trap effect changes
  useEffect(() => {
    if (trapEffect) {
      console.log('🎨 TournamentMap received trapEffect:', trapEffect);
    }
  }, [trapEffect]);
  
  // Use the isStunned prop from parent (which has the timer logic)
  const canMove = !isStunnedProp && !isExhausted;
  
  // Log canMove state changes
  useEffect(() => {
    console.log(`🚦 TournamentMap canMove: ${canMove} (isStunned=${isStunnedProp}, isExhausted=${isExhausted})`);
  }, [canMove, isStunnedProp, isExhausted]);

  // Handle mouse move to show hover position
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = MAP_SIZE / rect.width;
    const scaleY = MAP_SIZE / rect.height;

    const x = Math.round((e.clientX - rect.left) * scaleX);
    const y = Math.round((e.clientY - rect.top) * scaleY);

    setHoverPos({ x, y });
  };

  const handleMouseLeave = () => {
    setHoverPos(null);
  };

  // Handle click to move
  const handleMapClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canMove) return;
    
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = MAP_SIZE / rect.width;
    const scaleY = MAP_SIZE / rect.height;

    const x = Math.round((e.clientX - rect.left) * scaleX);
    const y = Math.round((e.clientY - rect.top) * scaleY);

    const clampedX = Math.max(0, Math.min(MAP_SIZE, x));
    const clampedY = Math.max(0, Math.min(MAP_SIZE, y));

    onMove(clampedX, clampedY);
  };

  // Draw the map
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: false }); // Performance: Disable alpha for opaque backgrounds
    if (!ctx) return;

    let animationFrameId: number;

    const render = () => {
      // 1. CLEAR AND OPTIMIZE
      ctx.fillStyle = '#0a0a0c'; // Matches your background
      ctx.fillRect(0, 0, MAP_SIZE, MAP_SIZE);

      // 2. DRAW CYBER GRID (Single Path Optimization)
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.08)';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      for (let i = 0; i <= MAP_SIZE; i += 25) {
        ctx.moveTo(i, 0); ctx.lineTo(i, MAP_SIZE);
        ctx.moveTo(0, i); ctx.lineTo(MAP_SIZE, i);
      }
      ctx.stroke();

      // Secondary Grid
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.15)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i <= MAP_SIZE; i += 100) {
        ctx.moveTo(i, 0); ctx.lineTo(i, MAP_SIZE);
        ctx.moveTo(0, i); ctx.lineTo(MAP_SIZE, i);
      }
      ctx.stroke();

      const { currentX, currentY } = status;
      const signalStrength = proximityData?.signalStrength || 0;

      // 3. ENHANCED AVATAR RENDERING
      // Layer 1: Smooth Shadow/Glow Base
      ctx.shadowBlur = 0; // Reset shadow for grid performance
      const auraGradient = ctx.createRadialGradient(currentX, currentY, 5, currentX, currentY, 20);
      auraGradient.addColorStop(0, signalColor.replace('rgb', 'rgba').replace(')', ', 0.3)'));
      auraGradient.addColorStop(1, 'rgba(0,0,0,0)');
      
      ctx.fillStyle = auraGradient;
      ctx.beginPath();
      ctx.arc(currentX, currentY, 20, 0, Math.PI * 2);
      ctx.fill();

      // Layer 2: Signal Proximity Ring (Animated Pulse)
      const ringOpacity = avatarGlow ? 0.6 : 0.2;
      const pulseExpansion = avatarGlow ? 3 : 0;
      const ringSize = 14 + (signalStrength / 7) + pulseExpansion;
      
      ctx.strokeStyle = signalColor.replace('rgb', 'rgba').replace(')', `, ${ringOpacity})`);
      ctx.setLineDash([4, 2]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(currentX, currentY, ringSize, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Layer 3: High-Fidelity Avatar Body
      const bodyGradient = ctx.createRadialGradient(
        currentX - 3, currentY - 3, 0, 
        currentX, currentY, 12
      );
      bodyGradient.addColorStop(0, '#ffffff'); // Shine point
      bodyGradient.addColorStop(0.4, '#22d3ee');
      bodyGradient.addColorStop(1, '#0891b2');

      ctx.fillStyle = bodyGradient;
      ctx.beginPath();
      ctx.arc(currentX, currentY, 11, 0, Math.PI * 2);
      ctx.fill();
      
      // Glossy Overlay
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(currentX, currentY, 11, 0, Math.PI * 2);
      ctx.stroke();

      // Layer 4: Facial Features (Expression adjusts to signal)
      ctx.fillStyle = signalStrength > 80 ? '#ffffff' : '#000000';
      const eyeSize = 1.8;
      ctx.beginPath();
      ctx.arc(currentX - 4, currentY - 2, eyeSize, 0, Math.PI * 2); // Left Eye
      ctx.arc(currentX + 4, currentY - 2, eyeSize, 0, Math.PI * 2); // Right Eye
      ctx.fill();

      // Smile (becomes wider with proximity)
      ctx.strokeStyle = signalStrength > 80 ? '#ffffff' : '#000000';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      const smileWidth = 0.3 + (signalStrength / 500);
      ctx.arc(currentX, currentY + 1, 4.5, smileWidth, Math.PI - smileWidth);
      ctx.stroke();

      // Layer 5: Coordinate Display Above Avatar
      const coordText = `[${currentX.toString().padStart(3, '0')}, ${currentY.toString().padStart(3, '0')}]`;
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      
      // Background for coordinates
      const textMetrics = ctx.measureText(coordText);
      const textWidth = textMetrics.width;
      const textHeight = 14;
      const padding = 4;
      const bgX = currentX - (textWidth / 2) - padding;
      const bgY = currentY - 30 - textHeight - padding;
      
      // Draw background with border
      ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.6)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(bgX, bgY, textWidth + (padding * 2), textHeight + (padding * 2), 4);
      ctx.fill();
      ctx.stroke();
      
      // Draw coordinate text
      ctx.fillStyle = '#22d3ee';
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 4;
      ctx.fillText(coordText, currentX, currentY - 30);
      ctx.shadowBlur = 0;

      // Layer 6: Directional Arrows Around Avatar (N, S, E, W)
      const arrowDistance = 40; // Distance from avatar center
      const arrowSize = 10;
      const labelDistance = 15; // Distance for labels from arrow
      
      // North Arrow (Top)
      ctx.save();
      ctx.translate(currentX, currentY - arrowDistance);
      ctx.fillStyle = '#a855f7'; // Purple
      ctx.shadowColor = '#a855f7';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(0, -arrowSize);
      ctx.lineTo(-arrowSize/2, 0);
      ctx.lineTo(arrowSize/2, 0);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      
      // N label - positioned above arrow
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = '#a855f7';
      ctx.shadowColor = '#a855f7';
      ctx.shadowBlur = 4;
      ctx.fillText('N', 0, -arrowSize - 3);
      ctx.shadowBlur = 0;
      ctx.restore();
      
      // South Arrow (Bottom)
      ctx.save();
      ctx.translate(currentX, currentY + arrowDistance);
      ctx.fillStyle = '#60a5fa'; // Blue
      ctx.shadowColor = '#60a5fa';
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.moveTo(0, arrowSize);
      ctx.lineTo(-arrowSize/2, 0);
      ctx.lineTo(arrowSize/2, 0);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      
      // S label - positioned below arrow
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#60a5fa';
      ctx.shadowColor = '#60a5fa';
      ctx.shadowBlur = 4;
      ctx.fillText('S', 0, arrowSize + 3);
      ctx.shadowBlur = 0;
      ctx.restore();
      
      // East Arrow (Right)
      ctx.save();
      ctx.translate(currentX + arrowDistance, currentY);
      ctx.fillStyle = '#60a5fa'; // Blue
      ctx.shadowColor = '#60a5fa';
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.moveTo(arrowSize, 0);
      ctx.lineTo(0, -arrowSize/2);
      ctx.lineTo(0, arrowSize/2);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      
      // E label - positioned right of arrow
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#60a5fa';
      ctx.shadowColor = '#60a5fa';
      ctx.shadowBlur = 4;
      ctx.fillText('E', arrowSize + 3, 0);
      ctx.shadowBlur = 0;
      ctx.restore();
      
      // West Arrow (Left)
      ctx.save();
      ctx.translate(currentX - arrowDistance, currentY);
      ctx.fillStyle = '#60a5fa'; // Blue
      ctx.shadowColor = '#60a5fa';
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.moveTo(-arrowSize, 0);
      ctx.lineTo(0, -arrowSize/2);
      ctx.lineTo(0, arrowSize/2);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      
      // W label - positioned left of arrow
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#60a5fa';
      ctx.shadowColor = '#60a5fa';
      ctx.shadowBlur = 4;
      ctx.fillText('W', -arrowSize - 3, 0);
      ctx.shadowBlur = 0;
      ctx.restore();

      // 4. TRAP GLITCH (Optimized Erratic Pulse)
      if (glitchEffect) {
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.8)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 2; i++) {
          const offset = Math.random() * 8 - 4;
          ctx.beginPath();
          ctx.arc(currentX + offset, currentY + offset, 25 + Math.random() * 10, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // 5. HOVER RETICLE (Clean Crosshair)
      if (hoverPos && canMove) {
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.6)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(hoverPos.x, hoverPos.y, 10, 0, Math.PI * 2);
        ctx.moveTo(hoverPos.x - 15, hoverPos.y); ctx.lineTo(hoverPos.x + 15, hoverPos.y);
        ctx.moveTo(hoverPos.x, hoverPos.y - 15); ctx.lineTo(hoverPos.x, hoverPos.y + 15);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render(); // Initial call

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [status, hoverPos, avatarGlow, glitchEffect, proximityData, signalColor, canMove]);

  // Effects & Animations Logic
  useEffect(() => {
    if (trapEffect === 'CHAOS_STORM') {
      const interval = setInterval(() => {
        setShake(true);
        setTimeout(() => setShake(false), 150);
      }, 800);
      return () => clearInterval(interval);
    }
  }, [trapEffect]);

  useEffect(() => {
    const signalStrength = proximityData?.signalStrength || 0;
    const pulseSpeed = Math.max(200, 1000 - (signalStrength * 8));
    const interval = setInterval(() => {
      setAvatarGlow((prev) => !prev);
    }, pulseSpeed);
    return () => clearInterval(interval);
  }, [proximityData?.signalStrength]);

  useEffect(() => {
    if (lastTrigger === 'TRAP') {
      setGlitchEffect(true);
      setTimeout(() => setGlitchEffect(false), 600);
    }
  }, [lastTrigger]);

  return (
    <div className="relative w-full h-full flex items-center justify-center p-4">
      {/* Visual Effect Overlays */}
      <AnimatePresence>
        {trapEffect === 'VOID_DARKNESS' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 pointer-events-none z-20"
            style={{
              background: `radial-gradient(circle 130px at ${(status.currentX / MAP_SIZE) * 100}% ${(status.currentY / MAP_SIZE) * 100}%, transparent 20%, rgba(0, 0, 0, 0.96) 100%)`,
            }}
          />
        )}

        {trapEffect === 'CHAOS_STORM' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: [0.2, 0.5, 0.2] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, repeat: Infinity }}
            className="absolute inset-0 pointer-events-none z-20 bg-red-600/10 backdrop-blur-[1px]"
          />
        )}

        {trapEffect === 'MIRAGE' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 pointer-events-none z-20 overflow-hidden"
          >
            <div className="absolute inset-0 bg-orange-500/10 mix-blend-overlay" />
            <div className="absolute inset-0 backdrop-blur-[2px] animate-pulse" style={{ filter: 'hue-rotate(30deg)' }} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Map UI - Performance Optimized Architecture */}
      <motion.div
        ref={containerRef}
        animate={shake ? { x: [-2, 2, -2, 2, 0], y: [-1, 1, -1, 1, 0] } : {}}
        transition={{ duration: 0.1, repeat: shake ? Infinity : 0 }}
        className="relative group p-1 rounded-[2.5rem] bg-gradient-to-br from-cyan-500/20 to-transparent shadow-[0_0_100px_rgba(0,0,0,0.8)]"
        style={{ width: VIEWPORT_SIZE, height: VIEWPORT_SIZE }}
      >
        {/* Layer 1: Hardware-Accelerated Static Grid (CSS instead of Canvas) */}
        <div className="absolute inset-4 rounded-[2rem] overflow-hidden pointer-events-none z-0 opacity-20"
            style={{ 
              backgroundImage: `linear-gradient(to right, #22d3ee 1px, transparent 1px), linear-gradient(to bottom, #22d3ee 1px, transparent 1px)`,
              backgroundSize: '25px 25px' 
            }} />

        {/* Layer 2: Main Operational Canvas */}
        <canvas
          ref={canvasRef}
          width={MAP_SIZE}
          height={MAP_SIZE}
          onClick={handleMapClick}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          className={`relative z-10 w-full h-full rounded-[2rem] transition-all duration-700 bg-zinc-950/80 backdrop-blur-sm border border-white/5 ${
            !canMove ? 'cursor-not-allowed grayscale contrast-125' : 'cursor-none'
          }`}
          style={{
            imageRendering: 'auto', // Smoother avatar edges
            willChange: 'transform' // Forces GPU layer allocation
          }}
        />

        {/* Layer 3: Tactical Telemetry HUD - Removed (Now in sidebar) */}

        {/* Layer 4: Critical Action Banners */}
        <AnimatePresence mode="wait">
          {trapEffect && (
            <motion.div
              key="trap-alert"
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              className="absolute bottom-12 left-1/2 -translate-x-1/2 z-40"
            >
              <div className="bg-red-950/90 border border-red-500/50 px-8 py-3 rounded-full backdrop-blur-2xl shadow-[0_0_40px_rgba(239,68,68,0.2)] flex items-center gap-4">
                <span className="animate-ping w-2.5 h-2.5 bg-red-500 rounded-full" />
                <span className="text-red-200 text-xs font-black uppercase tracking-[0.3em] italic">
                  {trapEffect.replace('_', ' ')} Detected
                </span>
              </div>
            </motion.div>
          )}
          
          {isExhausted && !trapEffect && (
            <motion.div
              key="exhaustion-alert"
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              className="absolute bottom-12 left-1/2 -translate-x-1/2 z-40"
            >
              <div className="bg-orange-950/90 border border-orange-500/50 px-8 py-3 rounded-full backdrop-blur-2xl shadow-[0_0_40px_rgba(249,115,22,0.2)] flex items-center gap-4">
                <span className="animate-pulse w-2.5 h-2.5 bg-orange-500 rounded-full" />
                <span className="text-orange-200 text-xs font-black uppercase tracking-[0.3em] italic">
                  Power Surge: System Recovery Active
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Layer 5: CRT Screen Texture (Fixed Overlay) */}
        <div className="absolute inset-4 rounded-[2rem] pointer-events-none z-30 opacity-[0.03] bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.2)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[size:100%_2px,3px_100%]" />
      </motion.div>

      {/* Footer Instructions */}
      <div className="absolute bottom-4 left-8 pointer-events-none opacity-40">
        <p className="text-[10px] font-bold text-cyan-500 uppercase tracking-widest">
          Tactical Navigation System // Input Required
        </p>
      </div>
    </div>
  );
};