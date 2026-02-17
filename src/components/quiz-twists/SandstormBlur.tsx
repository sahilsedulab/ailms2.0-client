import React, { useRef, useEffect, useState } from 'react';
import { motion } from 'framer-motion';

interface SandstormBlurProps {
  children: React.ReactNode;
  onClearThreshold?: () => void;
  clearThreshold?: number;
}

/**
 * Level 1: Sandstorm Blurring
 * The question and answers are covered with dust that must be wiped away
 * Text is completely hidden and only revealed in wiped areas using canvas masking
 */
export const SandstormBlur: React.FC<SandstormBlurProps> = ({ 
  children, 
  onClearThreshold,
  clearThreshold = 0.5 
}) => {
  const dustCanvasRef = useRef<HTMLCanvasElement>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [isCleared, setIsCleared] = useState(false);
  const [wipeCount, setWipeCount] = useState(0); // Track number of wipes
  const isDrawingRef = useRef(false);
  const animationFrameRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    const dustCanvas = dustCanvasRef.current;
    const maskCanvas = maskCanvasRef.current;
    const container = containerRef.current;
    const content = contentRef.current;
    if (!dustCanvas || !maskCanvas || !container || !content) return;

    const dustCtx = dustCanvas.getContext('2d', { willReadFrequently: true });
    const maskCtx = maskCanvas.getContext('2d');
    if (!dustCtx || !maskCtx) return;

    // Set canvas sizes to match container
    const resizeCanvas = () => {
      const rect = container.getBoundingClientRect();
      dustCanvas.width = rect.width;
      dustCanvas.height = rect.height;
      maskCanvas.width = rect.width;
      maskCanvas.height = rect.height;
      
      // Draw sandstorm effect on dust canvas
      const gradient = dustCtx.createLinearGradient(0, 0, dustCanvas.width, dustCanvas.height);
      gradient.addColorStop(0, 'rgba(194, 178, 128, 0.98)');
      gradient.addColorStop(0.5, 'rgba(218, 165, 32, 0.95)');
      gradient.addColorStop(1, 'rgba(184, 134, 11, 0.98)');
      
      dustCtx.fillStyle = gradient;
      dustCtx.fillRect(0, 0, dustCanvas.width, dustCanvas.height);
      
      // Add dust particles texture
      for (let i = 0; i < 2000; i++) {
        const x = Math.random() * dustCanvas.width;
        const y = Math.random() * dustCanvas.height;
        const size = Math.random() * 3;
        dustCtx.fillStyle = `rgba(255, 255, 255, ${Math.random() * 0.4})`;
        dustCtx.fillRect(x, y, size, size);
      }

      // Initialize mask canvas as fully opaque (black = hidden)
      maskCtx.fillStyle = 'black';
      maskCtx.fillRect(0, 0, maskCanvas.width, maskCanvas.height);
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Update mask canvas to match dust canvas (for text reveal)
    const updateMask = () => {
      // Copy dust canvas alpha channel to mask canvas
      // White areas = revealed, black areas = hidden
      const imageData = dustCtx.getImageData(0, 0, dustCanvas.width, dustCanvas.height);
      const maskData = maskCtx.createImageData(maskCanvas.width, maskCanvas.height);
      
      for (let i = 0; i < imageData.data.length; i += 4) {
        const alpha = imageData.data[i + 3];
        // Invert: where dust is transparent (wiped), mask is white (revealed)
        const maskValue = 255 - alpha;
        maskData.data[i] = maskValue;     // R
        maskData.data[i + 1] = maskValue; // G
        maskData.data[i + 2] = maskValue; // B
        maskData.data[i + 3] = 255;       // A (fully opaque)
      }
      
      maskCtx.putImageData(maskData, 0, 0);
      
      // Apply mask to content using CSS
      const maskDataUrl = maskCanvas.toDataURL();
      content.style.maskImage = `url(${maskDataUrl})`;
      content.style.webkitMaskImage = `url(${maskDataUrl})`;
    };

    // Scratch/wipe effect with larger brush
    const scratch = (x: number, y: number) => {
      const rect = dustCanvas.getBoundingClientRect();
      const canvasX = x - rect.left;
      const canvasY = y - rect.top;
      
      dustCtx.globalCompositeOperation = 'destination-out';
      dustCtx.beginPath();
      dustCtx.arc(canvasX, canvasY, 40, 0, Math.PI * 2); // Larger brush (40px)
      dustCtx.fill();
      
      // Update mask immediately for smooth reveal
      updateMask();
    };

    // Mouse events - count wipes and auto-clear after 5
    const handleMouseDown = (e: MouseEvent) => {
      isDrawingRef.current = true;
      scratch(e.clientX, e.clientY);
    };

    const handleMouseUp = () => {
      if (isDrawingRef.current) {
        // Increment wipe count when user finishes a wipe stroke
        const newWipeCount = wipeCount + 1;
        setWipeCount(newWipeCount);
        
        // Auto-clear after 5 wipes
        if (newWipeCount >= 5) {
          setIsCleared(true);
          onClearThreshold?.();
        }
      }
      isDrawingRef.current = false;
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (isDrawingRef.current) {
        scratch(e.clientX, e.clientY);
      }
    };

    // Touch events
    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches[0]) {
        isDrawingRef.current = true;
        scratch(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const handleTouchEnd = () => {
      if (isDrawingRef.current) {
        // Increment wipe count when user finishes a wipe stroke
        const newWipeCount = wipeCount + 1;
        setWipeCount(newWipeCount);
        
        // Auto-clear after 5 wipes
        if (newWipeCount >= 5) {
          setIsCleared(true);
          onClearThreshold?.();
        }
      }
      isDrawingRef.current = false;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (isDrawingRef.current && e.touches[0]) {
        e.preventDefault();
        scratch(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    // Add listeners to container since canvas has pointer-events-none
    container.addEventListener('mousedown', handleMouseDown);
    container.addEventListener('mouseup', handleMouseUp);
    container.addEventListener('mousemove', handleMouseMove);
    container.addEventListener('touchstart', handleTouchStart);
    container.addEventListener('touchend', handleTouchEnd);
    container.addEventListener('touchmove', handleTouchMove, { passive: false });

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      container.removeEventListener('mousedown', handleMouseDown);
      container.removeEventListener('mouseup', handleMouseUp);
      container.removeEventListener('mousemove', handleMouseMove);
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchend', handleTouchEnd);
      container.removeEventListener('touchmove', handleTouchMove);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [clearThreshold, isCleared, onClearThreshold, wipeCount]);

  return (
    <div ref={containerRef} className="relative w-full h-full">
      {/* Content layer - with mask applied, keyboard navigable */}
      <div 
        ref={contentRef}
        className="relative z-0 pointer-events-auto"
        style={{
          maskSize: 'cover',
          WebkitMaskSize: 'cover',
          maskRepeat: 'no-repeat',
          WebkitMaskRepeat: 'no-repeat'
        }}
      >
        {children}
      </div>
      
      {/* Dust overlay canvas - visible sandstorm on top */}
      {!isCleared && (
        <motion.canvas
          ref={dustCanvasRef}
          className="absolute inset-0 z-10 cursor-grab active:cursor-grabbing pointer-events-none"
          style={{ touchAction: 'none' }}
          initial={{ opacity: 1 }}
          animate={{ opacity: isCleared ? 0 : 1 }}
          transition={{ duration: 0.5 }}
        />
      )}
      
      {/* Hidden mask canvas - used to create the mask image */}
      <canvas
        ref={maskCanvasRef}
        className="hidden"
      />
      
      {/* Progress indicator */}
      {!isCleared && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="absolute top-4 left-1/2 transform -translate-x-1/2 z-30 bg-black/70 backdrop-blur-sm px-4 py-2 rounded-full pointer-events-none"
        >
          <div className="flex items-center gap-2">
            <span className="text-yellow-400 text-sm font-bold">
              🌪️ Wipe the sandstorm!
            </span>
            <div className="flex gap-1">
              {[...Array(5)].map((_, i) => (
                <div
                  key={i}
                  className={`w-3 h-3 rounded-full transition-all ${
                    i < wipeCount
                      ? 'bg-yellow-400 scale-110'
                      : 'bg-zinc-600 scale-100'
                  }`}
                />
              ))}
            </div>
            <span className="text-white text-xs font-mono">
              {wipeCount}/5
            </span>
          </div>
        </motion.div>
      )}
      
      {/* Keyboard hint - keep at bottom but make it smaller and less intrusive */}
      {!isCleared && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.7 }}
          exit={{ opacity: 0 }}
          className="absolute bottom-2 right-2 z-30 bg-black/50 backdrop-blur-sm px-2 py-1 rounded pointer-events-none"
        >
          <span className="text-zinc-400 text-xs">
            ⌨️ ↑↓ + Enter
          </span>
        </motion.div>
      )}
    </div>
  );
};
