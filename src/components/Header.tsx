import React, { useState } from 'react';
import { Settings, FileDown, RotateCcw, Volume2, VolumeX, Maximize2, Minimize2, Sparkles, Trophy, Shuffle, Layers, Sun, Moon } from 'lucide-react';
import { AppSettings, ActiveTab } from '../types';
import { sound } from '../utils/audio';

interface HeaderProps {
  settings: AppSettings;
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  onOpenSettings: () => void;
  onOpenReset: () => void;
  onOpenPdf: () => void;
  onUpdateDuration: (duration: number) => void;
  onToggleSound: () => void;
  onToggleTheme?: () => void;
  isRandomizing: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  settings,
  activeTab,
  onTabChange,
  onOpenSettings,
  onOpenReset,
  onOpenPdf,
  onUpdateDuration,
  onToggleSound,
  onToggleTheme,
  isRandomizing,
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);

  const toggleFullscreen = () => {
    sound.playClick();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
        setIsFullscreen(false);
      }
    }
  };

  return (
    <header className="bg-slate-900 border-b border-slate-800 text-white shadow-xl sticky top-0 z-30">
      {/* Top Bar with Branding & Center Titles */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-col md:flex-row items-center justify-between gap-2.5">
        {/* Pojok Kiri Atas: Nama Aplikasi & Creator */}
        <div className="flex items-center gap-2.5 w-full md:w-auto justify-between md:justify-start">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-amber-500 via-orange-500 to-yellow-400 flex items-center justify-center shadow-md shadow-amber-500/20 ring-1 ring-white/20">
              <Sparkles className="w-4 h-4 text-slate-950 font-bold" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-base tracking-tight text-orange-500">
                  Random v2
                </span>
                <span className="text-[9px] uppercase font-semibold px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  LCC Garut
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-medium leading-tight">
                created by <span className="text-blue-500 font-bold">Aep Saepudin, M.Pd</span>
              </p>
            </div>
          </div>

          {/* Mobile Sound & Fullscreen */}
          <div className="flex md:hidden items-center gap-1">
            <button
              onClick={() => {
                sound.playClick();
                onToggleSound();
              }}
              title={settings.soundEnabled ? 'Matikan Suara' : 'Nyalakan Suara'}
              className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white border border-slate-700"
            >
              {settings.soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-emerald-400" /> : <VolumeX className="w-3.5 h-3.5 text-slate-400" />}
            </button>
            <button
              onClick={toggleFullscreen}
              title="Layar Penuh"
              className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white border border-slate-700"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Bagian Tengah: Judul Lomba & Tingkat Rayon */}
        <div className="text-center flex-1 max-w-xl">
          <h1 className="header-title text-base sm:text-lg md:text-xl font-black uppercase tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-400 drop-shadow-sm leading-tight">
            {settings.judulLomba || 'LOMBA CERDAS CERMAT'}
          </h1>
          <div className="inline-flex items-center gap-1.5 mt-0.5">
            <span className="h-px w-5 sm:w-8 bg-gradient-to-r from-transparent to-amber-400/60"></span>
            <h2 className="header-subtitle text-[11px] sm:text-xs md:text-sm font-bold uppercase tracking-widest text-slate-200">
              TINGKAT {settings.namaRayon || 'RAYON 1'}
            </h2>
            <span className="h-px w-5 sm:w-8 bg-gradient-to-l from-transparent to-amber-400/60"></span>
          </div>
        </div>

        {/* Pojok Kanan Atas: Tombol-tombol Aksi */}
        <div className="flex flex-wrap items-center justify-center md:justify-end gap-1.5 w-full md:w-auto">
          {/* Dropdown Durasi Acak */}
          <div className="flex items-center bg-slate-800/90 border border-slate-700/80 rounded-lg px-2 py-1 shadow-inner">
            <span className="text-[11px] text-slate-400 font-medium mr-1.5 hidden sm:inline">Durasi:</span>
            <select
              id="select-durasi-acak"
              value={settings.durasiAcak}
              disabled={isRandomizing}
              onChange={(e) => {
                sound.playClick();
                onUpdateDuration(Number(e.target.value));
              }}
              className="bg-transparent text-[11px] font-bold text-amber-300 focus:outline-none cursor-pointer disabled:opacity-50"
            >
              <option value={5} className="bg-slate-800 text-white">5s (Cepat)</option>
              <option value={10} className="bg-slate-800 text-white">10s (Sedang)</option>
              <option value={15} className="bg-slate-800 text-white">15s (Seru)</option>
              <option value={20} className="bg-slate-800 text-white">20s (Dramatis)</option>
            </select>
          </div>

          {/* Tombol Setting */}
          <button
            id="btn-setting-header"
            onClick={() => {
              sound.playClick();
              onOpenSettings();
            }}
            disabled={isRandomizing}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-[11px] font-semibold border border-slate-700 transition shadow-sm active:scale-95 disabled:opacity-50"
            title="Pengaturan Parameter LCC"
          >
            <Settings className="w-3 h-3 text-amber-400" />
            <span>Setting</span>
          </button>

          {/* Tombol Reset Data */}
          <button
            id="btn-reset-data-header"
            onClick={() => {
              sound.playClick();
              onOpenReset();
            }}
            disabled={isRandomizing}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-red-950/60 hover:bg-red-900/80 text-red-300 hover:text-red-100 text-[11px] font-semibold border border-red-800/60 transition active:scale-95 disabled:opacity-50"
            title="Reset Data & Hasil Acak"
          >
            <RotateCcw className="w-3 h-3" />
            <span className="hidden lg:inline">Reset</span>
          </button>

          {/* Quick Theme Toggle (Light / Dark) */}
          {onToggleTheme && (
            <button
              id="btn-toggle-theme-header"
              onClick={() => {
                sound.playClick();
                onToggleTheme();
              }}
              title={settings.theme === 'light' ? 'Beralih ke Standar Gelap (Dark Mode)' : 'Beralih ke Standar Terang / Putih (Light Mode)'}
              className="flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition active:scale-95 text-[11px] font-semibold"
            >
              {settings.theme === 'light' ? (
                <>
                  <Moon className="w-3 h-3 text-indigo-400" />
                  <span className="hidden xl:inline">Gelap</span>
                </>
              ) : (
                <>
                  <Sun className="w-3 h-3 text-amber-400" />
                  <span className="hidden xl:inline">Terang</span>
                </>
              )}
            </button>
          )}

          {/* Sound Toggle (Desktop) */}
          <button
            onClick={() => {
              sound.playClick();
              onToggleSound();
            }}
            title={settings.soundEnabled ? 'Suara Aktif (Klik untuk Mematikan)' : 'Suara Mati (Klik untuk Menyalakan)'}
            className="hidden md:flex items-center p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition"
          >
            {settings.soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-slate-500" />
            )}
          </button>

          {/* Fullscreen (Desktop) */}
          <button
            onClick={toggleFullscreen}
            title="Tampilkan Layar Penuh (Cocok untuk Proyektor)"
            className="hidden md:flex items-center p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Navigation Sub-bar / Stage Tabs */}
      <div className="bg-slate-950/80 border-t border-slate-800/80 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between overflow-x-auto py-1">
          <div className="flex items-center gap-1.5">
            <button
              id="tab-semifinal"
              onClick={() => {
                sound.playClick();
                onTabChange('semifinal');
              }}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                activeTab === 'semifinal'
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/30'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
              }`}
            >
              <Shuffle className="w-3 h-3" />
              <span>SEMIFINAL (BABAK + REGU)</span>
            </button>

            <button
              id="tab-final"
              onClick={() => {
                sound.playClick();
                onTabChange('final');
              }}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                activeTab === 'final'
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/30'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
              }`}
            >
              <Trophy className="w-3 h-3" />
              <span>FINAL & JUARA</span>
            </button>

            <button
              id="tab-all"
              onClick={() => {
                sound.playClick();
                onTabChange('all');
              }}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                activeTab === 'all'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/80'
              }`}
            >
              <Layers className="w-3 h-3" />
              <span>SEMUA BAGIAN</span>
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-2.5 text-[10px] text-slate-400 font-medium">
            <span className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              Sistem Pengundian Siap
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};
