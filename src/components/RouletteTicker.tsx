import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { Sparkles, FastForward, CheckCircle2, ArrowRightLeft, Radio, Play, RotateCcw, Package } from 'lucide-react';
import { sound } from '../utils/audio';

interface RouletteTickerProps {
  isActive: boolean;
  targetSlotLabel?: string;
  itemsPool: string[]; // List of all semifinal schools or package names
  finalItem?: string;
  totalDurationSec?: number;
  currentStep?: number;
  totalSteps?: number;
  tickerMode?: 'peserta' | 'paket';
  onStepComplete?: () => void;
  onSkipAll?: () => void;
  onReset?: () => void;
  onStart?: () => void;
}

export const RouletteTicker: React.FC<RouletteTickerProps> = ({
  isActive,
  targetSlotLabel = 'SEMIFINAL LCC',
  itemsPool,
  finalItem = '',
  totalDurationSec = 5,
  currentStep = 1,
  totalSteps = 1,
  tickerMode = 'peserta',
  onStepComplete,
  onSkipAll,
  onReset,
  onStart,
}) => {
  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [progressPercent, setProgressPercent] = useState<number>(0);
  const [activeItemName, setActiveItemName] = useState<string>('');

  const containerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const lastTickTimeRef = useRef<number>(0);
  const lastCenterIdxRef = useRef<number>(-1);
  const ambientOffsetRef = useRef<number>(0);
  const lastAmbientTimeRef = useRef<number>(0);

  // Check if itemsPool has actual non-empty items
  const validItems = itemsPool && itemsPool.filter((item) => item && item.trim() !== '');
  const hasValidItems = Boolean(validItems && validItems.length > 0);

  // When reset/empty, do NOT show hardcoded dummy data; show clear empty indicator
  const cleanPool = hasValidItems
    ? validItems!
    : (tickerMode === 'paket'
        ? ['1', '2', '3']
        : ['[KLIK "ACAK BABAK + REGU" UNTUK MEMUAT PESERTA]']);

  const isPaketMode = tickerMode === 'paket';
  const effectiveHasItems = hasValidItems || isPaketMode;

  const REPEAT_COUNT = effectiveHasItems ? Math.max(10, Math.ceil(30 / cleanPool.length)) : 6;
  const ribbonItems: string[] = [];
  for (let r = 0; r < REPEAT_COUNT; r++) {
    ribbonItems.push(...cleanPool);
  }

  // Card dimensions: compact for numbers, wider for school names
  const ITEM_WIDTH = isPaketMode ? 140 : 210;
  const ITEM_GAP = 8;
  const STEP_UNIT = ITEM_WIDTH + ITEM_GAP;
  const SET_WIDTH = cleanPool.length * STEP_UNIT;

  // Find target index in the middle repetition for active randomizing
  const middleRepStart = Math.floor(REPEAT_COUNT / 2) * cleanPool.length;
  let targetLocalIdx = cleanPool.findIndex(
    (item) => item.trim().toUpperCase() === finalItem.trim().toUpperCase()
  );
  if (targetLocalIdx === -1) targetLocalIdx = 0;
  const targetRibbonIdx = middleRepStart + targetLocalIdx;

  // Step duration for active randomization
  const stepDurationMs = Math.max(1200, (totalDurationSec * 1000) / Math.max(1, totalSteps));

  useEffect(() => {
    // 1. ACTIVE RANDOMIZATION MODE
    if (isActive) {
      setIsLocked(false);
      setActiveItemName(finalItem);
      startTimeRef.current = performance.now();
      lastTickTimeRef.current = performance.now();
      lastCenterIdxRef.current = -1;

      const containerWidth = containerRef.current?.offsetWidth || 800;
      const centerViewportOffset = containerWidth / 2 - ITEM_WIDTH / 2;
      const finalTargetOffset = -(targetRibbonIdx * STEP_UNIT) + centerViewportOffset;

      // Amplitude for sweeping back and forth
      const sweepAmplitude = Math.min(STEP_UNIT * (cleanPool.length * 1.5), 800);

      const animateActive = (time: number) => {
        const elapsed = time - startTimeRef.current;
        const progress = Math.min(1, elapsed / stepDurationMs);
        setProgressPercent(progress * 100);

        let currentOffset = finalTargetOffset;

        if (progress < 0.78) {
          // Phase 1: High speed horizontal sweep back and forth (bolak-balik kanan-kiri)
          const decayFactor = 1 - progress / 0.78;
          const frequency = 0.008; // oscillation frequency
          const oscillation = Math.sin(elapsed * frequency) * sweepAmplitude * decayFactor;
          const randomJitter = Math.sin(elapsed * 0.02) * (12 * decayFactor);
          currentOffset = finalTargetOffset + oscillation + randomJitter;

          // Sound ticker on passing items
          if (time - lastTickTimeRef.current > 75) {
            sound.playRouletteTick(1 + decayFactor * 0.4);
            lastTickTimeRef.current = time;
          }
        } else {
          // Phase 2: Smooth easing into exact center target
          const easeProgress = (progress - 0.78) / 0.22;
          const ease = 1 - Math.pow(1 - easeProgress, 3);
          const startDecelOffset = finalTargetOffset + (sweepAmplitude * 0.2 * (1 - ease));
          currentOffset = startDecelOffset + (finalTargetOffset - startDecelOffset) * ease;

          if (time - lastTickTimeRef.current > 160 && easeProgress < 0.9) {
            sound.playRouletteTick(0.9);
            lastTickTimeRef.current = time;
          }
        }

        if (trackRef.current) {
          trackRef.current.style.transform = `translate3d(${currentOffset}px, 0, 0)`;
        }

        // Calculate which item is currently closest to center
        const currentRelativeCenter = -currentOffset + centerViewportOffset;
        const estimatedIdx = Math.round(currentRelativeCenter / STEP_UNIT);
        if (estimatedIdx >= 0 && estimatedIdx < ribbonItems.length && estimatedIdx !== lastCenterIdxRef.current) {
          lastCenterIdxRef.current = estimatedIdx;
          setActiveItemName(ribbonItems[estimatedIdx] || finalItem);
        }

        if (progress < 1) {
          animRef.current = requestAnimationFrame(animateActive);
        } else {
          // Lock at exact position
          if (trackRef.current) {
            trackRef.current.style.transform = `translate3d(${finalTargetOffset}px, 0, 0)`;
          }
          setActiveItemName(finalItem);
          setIsLocked(true);
          sound.playSlotLock();

          // Check if last step -> celebration fanfare
          if (currentStep === totalSteps) {
            sound.playFanfare();
            try {
              confetti({
                particleCount: 90,
                spread: 80,
                origin: { y: 0.55 },
                colors: ['#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'],
              });
            } catch {}
          }

          if (onStepComplete) {
            const timer = setTimeout(() => {
              onStepComplete();
            }, 280);
            return () => clearTimeout(timer);
          }
        }
      };

      animRef.current = requestAnimationFrame(animateActive);

      return () => {
        if (animRef.current) cancelAnimationFrame(animRef.current);
      };
    } else {
      // 2. AMBIENT CONTINUOUS RUNNING TEXT MODE (Tampil terus menerus dari awal)
      setIsLocked(false);
      setProgressPercent(100);
      lastAmbientTimeRef.current = performance.now();

      const speedPxPerSec = effectiveHasItems ? 75 : 45; // Kecepatan gerak running text konstan & halus

      const animateAmbient = (time: number) => {
        const delta = (time - lastAmbientTimeRef.current) / 1000;
        lastAmbientTimeRef.current = time;

        if (delta > 0 && delta < 0.2) {
          ambientOffsetRef.current -= speedPxPerSec * delta;
          // Seamless infinite wrap around
          if (SET_WIDTH > 0 && Math.abs(ambientOffsetRef.current) >= SET_WIDTH) {
            ambientOffsetRef.current += SET_WIDTH;
          }
        }

        if (trackRef.current) {
          trackRef.current.style.transform = `translate3d(${ambientOffsetRef.current}px, 0, 0)`;
        }

        animRef.current = requestAnimationFrame(animateAmbient);
      };

      animRef.current = requestAnimationFrame(animateAmbient);

      return () => {
        if (animRef.current) cancelAnimationFrame(animRef.current);
      };
    }
  }, [isActive, targetSlotLabel, finalItem, currentStep, totalSteps, cleanPool.length, effectiveHasItems, isPaketMode]);

  return (
    <div className="card-ticker-container my-2 bg-[#0f172a] border border-blue-500/50 rounded-xl p-2.5 sm:p-3 shadow-lg relative overflow-hidden ring-1 ring-blue-500/20">
      {/* Header Info Banner */}
      <div className="flex items-center justify-between gap-2 mb-1.5 leading-tight">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            {isActive ? (
              <>
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-blue-500"></span>
              </>
            ) : effectiveHasItems ? (
              <>
                <span className="animate-pulse absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </>
            ) : (
              <>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-slate-500"></span>
              </>
            )}
          </span>

          <span className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-blue-400 flex items-center gap-1.5 font-mono">
            {isPaketMode ? (
              <Package className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
            ) : (
              <ArrowRightLeft className="w-3.5 h-3.5 text-blue-400 animate-pulse" />
            )}
            {isPaketMode ? 'ANIMASI RUNNING TEXT - MODE PAKET SOAL' : 'ANIMASI RUNNING TEXT PENGACAKAN'}
          </span>

          {isActive ? (
            <span className="text-[10px] sm:text-[11px] font-mono text-blue-200 bg-blue-500/20 px-2 py-0.5 rounded-md border border-blue-500/40">
              Target: <strong className="text-white uppercase font-black">{targetSlotLabel}</strong>
            </span>
          ) : effectiveHasItems ? (
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] sm:text-[11px] font-mono text-emerald-300 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/30 font-bold">
                {isPaketMode ? 'STATUS: SIAP DIUNDI (PAKET)' : 'STATUS: SIAP DIUNDI'}
              </span>
              {onStart && (
                <button
                  id="btn-start-pengundian"
                  onClick={() => {
                    sound.playClick();
                    onStart();
                  }}
                  className="px-2.5 py-0.5 rounded-md bg-gradient-to-r from-emerald-500 via-green-500 to-emerald-600 hover:from-emerald-400 hover:to-green-500 text-slate-950 font-black text-[11px] sm:text-xs uppercase tracking-wider transition shadow-md shadow-emerald-500/30 active:scale-95 flex items-center gap-1 border border-emerald-400/60 ring-1 ring-emerald-400/30 animate-pulse"
                  title="Mulai proses pengundian / pengacakan dengan running text"
                >
                  <Play className="w-3 h-3 fill-current text-slate-950" />
                  <span>START</span>
                </button>
              )}
            </div>
          ) : (
            <span className="text-[10px] sm:text-[11px] font-mono text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/30 font-bold">
              STATUS: DATA BELUM DIMUAT
            </span>
          )}
        </div>

        {/* Action Controls on the Right Side */}
        <div className="flex items-center gap-2">
          {/* Tombol Reset Animasi Running Text di sebelah kanan (Hanya mereset kotak animasi) */}
          {onReset && (
            <button
              id="btn-reset-running-text"
              onClick={() => {
                sound.playClick();
                onReset();
              }}
              disabled={isActive}
              className="text-[10px] sm:text-xs text-slate-300 hover:text-red-300 bg-slate-800/90 hover:bg-red-950/60 px-2.5 py-0.5 rounded-lg border border-slate-700 hover:border-red-500/40 flex items-center gap-1 transition active:scale-95 shadow-sm font-bold disabled:opacity-50"
              title="Kosongkan data di kotak animasi running text (tanpa menghapus isi Tabel 1)"
            >
              <RotateCcw className="w-3 h-3 text-red-400" />
              <span>Reset Ticker</span>
            </button>
          )}

          {isActive ? (
            <>
              <span className="text-[10px] sm:text-xs font-mono text-slate-200 font-bold bg-[#1e293b] px-2 py-0.5 rounded border border-slate-700">
                {currentStep}/{totalSteps}
              </span>
              {onSkipAll && (
                <button
                  id="btn-skip-running-text"
                  onClick={() => {
                    sound.playClick();
                    onSkipAll();
                  }}
                  className="text-[10px] sm:text-xs text-slate-200 hover:text-white bg-indigo-900/80 hover:bg-indigo-700 px-2.5 py-0.5 rounded border border-indigo-500/50 flex items-center gap-1 transition active:scale-95 shadow-sm font-bold"
                  title="Langsung selesaikan semua slot pengacakan"
                >
                  <FastForward className="w-3 h-3 text-indigo-300" />
                  <span>Percepat</span>
                </button>
              )}
            </>
          ) : (
            <span className="text-[10px] sm:text-[11px] font-mono text-slate-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
              {effectiveHasItems ? `${cleanPool.length} Opsi di Ticker` : '0 Opsi'}
            </span>
          )}
        </div>
      </div>

      {/* HORIZONTAL RUNNING TEXT VIEWPORT (1 SINGLE COMPACT ROW) */}
      <div
        ref={containerRef}
        className="ticker-viewport relative w-full h-[42px] bg-[#0b1120] border border-slate-700 rounded-lg overflow-hidden flex items-center shadow-inner select-none"
      >
        {/* Left & Right Gradient Fade Masks */}
        <div className="ticker-fade-mask-left absolute left-0 top-0 bottom-0 w-12 sm:w-16 bg-gradient-to-r from-[#0b1120] via-[#0b1120]/80 to-transparent pointer-events-none z-10"></div>
        <div className="ticker-fade-mask-right absolute right-0 top-0 bottom-0 w-12 sm:w-16 bg-gradient-to-l from-[#0b1120] via-[#0b1120]/80 to-transparent pointer-events-none z-10"></div>

        {/* Center Target Box / Reticle with Laser Guides - 100% Transparent Frame */}
        <div
          style={{ width: `${ITEM_WIDTH + 6}px` }}
          className="ticker-reticle absolute left-1/2 -translate-x-1/2 inset-y-0.5 border-2 border-blue-400 rounded-md pointer-events-none z-20 shadow-[0_0_12px_rgba(59,130,246,0.35)] flex flex-col justify-between items-center py-0.5 transition-all bg-transparent"
        >
          <span className="text-[8px] text-blue-400 font-black leading-none select-none">▼</span>
          <span className="text-[8px] text-blue-400 font-black leading-none select-none">▲</span>
        </div>

        {/* The Continuous Running Ribbon moving horizontally */}
        <div
          ref={trackRef}
          className="flex items-center gap-2 whitespace-nowrap will-change-transform"
          style={{ transform: 'translate3d(0, 0, 0)' }}
        >
          {ribbonItems.map((item, idx) => {
            const isTargetCandidate = isActive && idx === targetRibbonIdx;
            return (
              <div
                key={`ribbon-${idx}-${item}`}
                style={{ width: `${ITEM_WIDTH}px` }}
                className={`ticker-item-card h-8 shrink-0 rounded-lg border flex items-center justify-center px-2.5 text-center transition-all ${
                  isLocked && isTargetCandidate
                    ? 'is-target bg-blue-600 border-blue-300 text-white font-black shadow-md shadow-blue-500/50 scale-105'
                    : !effectiveHasItems
                    ? 'bg-slate-900/40 border-slate-800/80 border-dashed text-slate-500 italic'
                    : isPaketMode
                    ? 'ticker-card-paket bg-indigo-950/90 border-indigo-500/60 text-indigo-100 font-black'
                    : 'bg-[#1e293b]/90 border-slate-700 text-slate-200 font-bold hover:border-slate-600'
                }`}
              >
                <span className="truncate text-[12px] uppercase tracking-tight font-mono font-black flex items-center justify-center gap-1.5">
                  {isPaketMode ? (
                    <>
                      <span className="ticker-paket-label text-[10px] text-indigo-300 font-bold">PAKET</span>
                      <span className="ticker-paket-num text-sm text-amber-300 font-black">{item}</span>
                    </>
                  ) : (
                    item
                  )}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Status Bar & Confirmation Message */}
      <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] sm:text-[11px] leading-none">
        <div className="ticker-status-text text-slate-400 font-mono truncate">
          {isActive ? (
            isLocked ? (
              <span className="inline-flex items-center gap-1 text-emerald-400 font-bold">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                TERPILIH: <span className="text-white font-black">{isPaketMode ? `PAKET ${finalItem}` : finalItem}</span> &rarr; {targetSlotLabel}
              </span>
            ) : (
              <span>Memindai: <strong className="text-blue-300 uppercase">{isPaketMode ? `PAKET ${activeItemName}` : activeItemName || '...'}</strong></span>
            )
          ) : isPaketMode ? (
            <span className="text-indigo-300 font-medium">
              Mode Acak Paket Soal aktif (Opsi: {cleanPool.map((c) => `Paket ${c}`).join(', ')}). Klik tombol <strong className="text-emerald-400 uppercase font-black">"START"</strong> untuk memulai pengundian paket soal ke Tabel 2.
            </span>
          ) : effectiveHasItems ? (
            <span className="text-slate-300 font-medium">
              Menampilkan {cleanPool.length} nama sekolah di pita animasi. Klik tombol <strong className="text-emerald-400 uppercase font-black">"START"</strong> untuk memulai pengundian ke Tabel 2.
            </span>
          ) : (
            <span className="text-amber-400 font-medium">
              Nama sekolah belum dimuat. Isi Tabel 1 lalu klik <strong className="text-amber-300 uppercase font-bold">"Acak Babak + Regu"</strong> untuk memindahkannya ke running text.
            </span>
          )}
        </div>

        <div className="ticker-options-count text-[10px] font-mono text-slate-400 shrink-0">
          {effectiveHasItems ? `${cleanPool.length} Opsi` : '0 Opsi'}
        </div>
      </div>

      {/* Progress Bar (Hanya aktif saat sedang mengacak) */}
      {isActive && (
        <div className="mt-1.5 w-full bg-slate-800 rounded-full h-1 overflow-hidden border border-slate-700">
          <div
            className="bg-gradient-to-r from-blue-500 via-indigo-400 to-blue-400 h-full transition-all duration-75"
            style={{ width: `${progressPercent}%` }}
          ></div>
        </div>
      )}
    </div>
  );
};
