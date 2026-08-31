import React, { useRef, useEffect, useState, forwardRef, useImperativeHandle } from 'react';
import confetti from 'canvas-confetti';
import { Play, Sparkles, Trophy, Package, Shuffle, Award, CheckCircle } from 'lucide-react';
import { sound } from '../utils/audio';

export interface SpinningWheelRef {
  spin: (forcedTargetWinner?: string, onDoneCallback?: (winner: string) => void) => void;
}

interface SpinningWheelProps {
  items: string[];
  onResult: (winner: string) => void;
  title?: string;
  targetSlotLabel?: string;
  winnerSubtitle?: string;
  isSpinning: boolean;
  setIsSpinning: (spinning: boolean) => void;
  durationSec?: number;
  onReset?: () => void;
  leftButton?: React.ReactNode;
  rightButton?: React.ReactNode;
}

const COLORS = [
  '#f59e0b', '#3b82f6', '#10b981', '#ec4899', '#8b5cf6',
  '#06b6d4', '#f97316', '#14b8a6', '#ef4444', '#6366f1',
  '#84cc16', '#d946ef', '#0ea5e9', '#eab308', '#22c55e'
];

export const SpinningWheel = forwardRef<SpinningWheelRef, SpinningWheelProps>(({
  items,
  onResult,
  title = 'RODA PUTAR PENGUNDIAN',
  targetSlotLabel,
  winnerSubtitle,
  isSpinning,
  setIsSpinning,
  durationSec = 5,
  onReset,
  leftButton,
  rightButton,
}, ref) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const currentAngleRef = useRef<number>(0);
  const animFrameRef = useRef<number | null>(null);
  const [winnerModal, setWinnerModal] = useState<{ name: string; subtitle?: string } | null>(null);
  const lastSliceRef = useRef<number>(-1);
  const lastTickTimeRef = useRef<number>(0);

  const validItems = items.filter(it => it && it.trim().length > 0);
  const displayItems = validItems.length > 0 ? validItems : ['PESERTA 1', 'PESERTA 2', 'PESERTA 3'];

  // Draw the wheel onto canvas
  const drawWheel = (angle: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(centerX, centerY) - 20;

    ctx.clearRect(0, 0, width, height);

    const sliceCount = displayItems.length;
    const sliceAngle = (2 * Math.PI) / sliceCount;

    // Outer glow ring
    ctx.save();
    ctx.shadowBlur = 18;
    ctx.shadowColor = '#f59e0b';
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius + 8, 0, 2 * Math.PI);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.restore();

    // Draw Slices
    for (let i = 0; i < sliceCount; i++) {
      const startAngle = angle + i * sliceAngle;
      const endAngle = startAngle + sliceAngle;

      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, startAngle, endAngle);
      ctx.closePath();

      ctx.fillStyle = COLORS[i % COLORS.length];
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Text on slices
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(startAngle + sliceAngle / 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffffff';
      const fontSize = sliceCount <= 4 ? 14 : sliceCount <= 8 ? 12 : 11;
      ctx.font = `bold ${fontSize}px system-ui, sans-serif`;
      ctx.shadowColor = 'rgba(0,0,0,0.8)';
      ctx.shadowBlur = 4;

      const text = displayItems[i];
      const maxTextLength = sliceCount <= 4 ? 22 : 18;
      const truncated = text.length > maxTextLength ? text.substring(0, maxTextLength) + '...' : text;
      ctx.fillText(truncated, radius - 24, 5);
      ctx.restore();
    }

    // Outer border with dots (lights)
    const dotCount = sliceCount * 2;
    for (let d = 0; d < dotCount; d++) {
      const dotAngle = angle + (d * (2 * Math.PI)) / dotCount;
      const dotX = centerX + (radius + 4) * Math.cos(dotAngle);
      const dotY = centerY + (radius + 4) * Math.sin(dotAngle);

      ctx.beginPath();
      ctx.arc(dotX, dotY, 3, 0, 2 * Math.PI);
      ctx.fillStyle = d % 2 === 0 ? '#ffffff' : '#fef08a';
      ctx.fill();
    }

    // Center Hub Pin
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, 32, 0, 2 * Math.PI);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(centerX, centerY, 24, 0, 2 * Math.PI);
    ctx.fillStyle = '#1e293b';
    ctx.fill();

    // Center Star / Symbol
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★', centerX, centerY);
    ctx.restore();

    // Pointer at Top (pointing down towards wheel)
    ctx.save();
    ctx.shadowBlur = 8;
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.beginPath();
    ctx.moveTo(centerX - 16, 8);
    ctx.lineTo(centerX + 16, 8);
    ctx.lineTo(centerX, 38);
    ctx.closePath();
    ctx.fillStyle = '#ef4444';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  };

  useEffect(() => {
    drawWheel(currentAngleRef.current);
  }, [items]);

  const spin = (forcedTargetWinner?: string, onDoneCallback?: (winner: string) => void) => {
    if (isSpinning || displayItems.length === 0) return;

    sound.playClick();
    setIsSpinning(true);
    setWinnerModal(null);

    const sliceCount = displayItems.length;
    const sliceAngle = (2 * Math.PI) / sliceCount;

    let targetIndex = Math.floor(Math.random() * sliceCount);
    if (forcedTargetWinner) {
      const idx = displayItems.findIndex(
        (it) => it.trim().toLowerCase() === forcedTargetWinner.trim().toLowerCase()
      );
      if (idx !== -1) {
        targetIndex = idx;
      }
    }

    const winnerName = displayItems[targetIndex];

    // Pointer is at TOP (angle = 3*PI/2 relative to standard 0-angle)
    // Randomize landing position inside slice (between 25% and 75% of slice width) to avoid predictable landing spots
    const sliceRandomOffset = (0.25 + Math.random() * 0.5) * sliceAngle;
    const targetOffset = (3 * Math.PI / 2) - (targetIndex * sliceAngle + sliceRandomOffset);

    // Fast and exciting spins: 18 to 28 complete rotations
    const minSpins = 18 + Math.floor(Math.random() * 10);
    
    // Normalize current angle to calculate exact smooth delta
    const currentAngle = currentAngleRef.current;
    let normCurrent = currentAngle % (2 * Math.PI);
    if (normCurrent < 0) normCurrent += 2 * Math.PI;

    let targetNorm = targetOffset % (2 * Math.PI);
    if (targetNorm < 0) targetNorm += 2 * Math.PI;

    let deltaAngle = (targetNorm - normCurrent) % (2 * Math.PI);
    if (deltaAngle < 0) deltaAngle += 2 * Math.PI;

    const totalAngleChange = minSpins * 2 * Math.PI + deltaAngle;
    const finalAngle = currentAngle + totalAngleChange;

    const startTime = performance.now();
    // Fast, crisp animation duration (approx 2.8 - 3.4 seconds)
    const effectiveDurationSec = durationSec && durationSec > 0 ? Math.min(Math.max(durationSec, 2.5), 4.0) : 3.0;
    const durationMs = effectiveDurationSec * 1000;
    const initialAngle = currentAngle;

    // Quartic Ease-Out for explosive high-velocity start followed by dramatic, suspenseful deceleration
    const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4);

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const easedProgress = easeOutQuart(progress);

      const animAngle = initialAngle + (finalAngle - initialAngle) * easedProgress;
      currentAngleRef.current = animAngle;
      drawWheel(animAngle);

      // Sound effect when pointer passes a slice (with throttle to prevent audio distortion at ultra-high speed)
      const normalizedAngle = (3 * Math.PI / 2 - animAngle) % (2 * Math.PI);
      const positiveAngle = normalizedAngle < 0 ? normalizedAngle + 2 * Math.PI : normalizedAngle;
      const currentSlice = Math.floor(positiveAngle / sliceAngle) % sliceCount;
      
      if (currentSlice !== lastSliceRef.current) {
        if (now - lastTickTimeRef.current > 35) {
          sound.playTick();
          lastTickTimeRef.current = now;
        }
        lastSliceRef.current = currentSlice;
      }

      if (progress < 1) {
        animFrameRef.current = requestAnimationFrame(animate);
      } else {
        setIsSpinning(false);
        sound.playFanfare();
        setWinnerModal({
          name: winnerName,
          subtitle: winnerSubtitle || (targetSlotLabel ? `Dialokasikan ke ${targetSlotLabel}` : undefined)
        });
        onResult(winnerName);
        if (onDoneCallback) {
          onDoneCallback(winnerName);
        }

        try {
          confetti({
            particleCount: 100,
            spread: 80,
            origin: { y: 0.6 },
            colors: ['#f59e0b', '#10b981', '#3b82f6', '#ec4899', '#8b5cf6'],
          });
        } catch {
          // ignore
        }
      }
    };

    animFrameRef.current = requestAnimationFrame(animate);
  };

  useImperativeHandle(ref, () => ({
    spin,
  }));

  const hasNoItemsLeft = items.length === 0;

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 sm:p-4 shadow-xl flex flex-col items-center relative overflow-hidden">
      {/* Title & Target Status */}
      <div className="flex flex-col items-center gap-1.5 mb-1.5 text-center">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <h3 className="wheel-title font-black text-sm sm:text-base md:text-lg text-white uppercase tracking-wider font-mono">
            {title}
          </h3>
        </div>
        {targetSlotLabel && (
          <div className="wheel-target-badge inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-xs font-bold text-amber-300">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
            <span>Target Undian: <strong className="wheel-target-label uppercase font-black">{targetSlotLabel}</strong></span>
          </div>
        )}
      </div>

      {/* Main Wheel Row with Left Button, Canvas, and Right Button */}
      <div className="flex flex-row items-center justify-between sm:justify-center gap-1.5 sm:gap-2.5 w-full my-1">
        {/* Left Side Component (e.g. Putar Paket) */}
        {leftButton ? (
          <div className="flex-shrink-0 flex items-center justify-center">
            {leftButton}
          </div>
        ) : null}

        {/* Wheel Canvas Container (Enlarged) */}
        <div className="relative flex-1 max-w-[340px] sm:max-w-[380px] md:max-w-[400px] aspect-square flex items-center justify-center mx-auto">
          <canvas
            ref={canvasRef}
            width={400}
            height={400}
            className="w-full h-full max-w-[340px] sm:max-w-[380px] md:max-w-[400px] max-h-[340px] sm:max-h-[380px] md:max-h-[400px] drop-shadow-2xl"
          />
        </div>

        {/* Right Side Component (e.g. Putar Group) */}
        {rightButton ? (
          <div className="flex-shrink-0 flex items-center justify-center">
            {rightButton}
          </div>
        ) : null}
      </div>

      {/* Info Remaining Items */}
      <div className="wheel-items-info text-xs font-mono text-slate-400 mt-1 flex items-center gap-2">
        <span>{items.length} Opsi di Roda</span>
      </div>

      {/* Reset Button (when all items drawn) or extra control */}
      {hasNoItemsLeft && onReset && (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
          <button
            onClick={() => {
              sound.playClick();
              onReset();
              setWinnerModal(null);
            }}
            className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-400 border border-amber-500/40 font-bold text-xs uppercase tracking-wider transition active:scale-95 flex items-center gap-1.5"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Reset & Undi Ulang</span>
          </button>
        </div>
      )}

      {/* Winner Popup Banner */}
      {winnerModal && (
        <div className="card-wheel-result mt-3 w-full bg-gradient-to-r from-amber-500/20 via-yellow-500/20 to-amber-500/20 border-2 border-amber-500/60 rounded-xl p-3.5 text-center animate-in zoom-in-95 duration-200 shadow-lg">
          <div className="wheel-result-header text-xs font-black text-amber-300 uppercase tracking-widest flex items-center justify-center gap-1.5 mb-1">
            <Trophy className="w-4 h-4 text-amber-400" />
            HASIL PUTARAN RODA
          </div>
          <div className="wheel-winner-name text-lg sm:text-xl md:text-2xl font-black text-white uppercase tracking-wide">
            {winnerModal.name}
          </div>
          {winnerModal.subtitle && (
            <div className="wheel-winner-subtitle text-xs sm:text-sm text-emerald-300 font-bold mt-1 flex items-center justify-center gap-1.5">
              <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>{winnerModal.subtitle}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
});

SpinningWheel.displayName = 'SpinningWheel';
