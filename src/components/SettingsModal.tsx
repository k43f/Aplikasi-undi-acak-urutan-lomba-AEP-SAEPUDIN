import React, { useState, useEffect } from 'react';
import { X, Check, Sliders, Info, School, Layers, Users, BookOpen, MapPin, Palette } from 'lucide-react';
import { AppSettings } from '../types';
import { sound } from '../utils/audio';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onSave: (newSettings: AppSettings) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSave,
}) => {
  const [formData, setFormData] = useState<AppSettings>(settings);

  useEffect(() => {
    setFormData(settings);
  }, [settings, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sound.playSlotLock();
    onSave(formData);
    onClose();
  };

  const handlePreset = (rayon: string, peserta: number, babak: number, regu: number, paket: number) => {
    sound.playClick();
    setFormData((prev) => ({
      ...prev,
      namaRayon: rayon,
      jumlahPeserta: peserta,
      jumlahBabak: babak,
      jumlahRegu: regu,
      jumlahPaketSoal: paket,
    }));
  };

  return (
    <div
      className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          sound.playClick();
          onClose();
        }
      }}
    >
      <div className="bg-[#1e293b] border border-slate-700 rounded-xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col text-slate-100 animate-in zoom-in-95 duration-200">
        {/* Header Modal */}
        <div className="px-5 py-3.5 border-b border-slate-700/80 flex items-center justify-between bg-[#0f172a]/90">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-blue-500/20 text-blue-400 border border-blue-500/30">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base text-white">Pengaturan Parameter LCC</h3>
              <p className="text-[11px] text-slate-400">Konfigurasi Rayon, Jumlah Sekolah, Babak, Regu & Paket Soal</p>
            </div>
          </div>
          <button
            id="btn-close-settings-modal"
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Presets */}
        <div className="px-5 py-2.5 bg-[#0f172a]/50 border-b border-slate-700/80 flex flex-wrap items-center gap-2">
          <span className="text-[10px] text-slate-400 uppercase font-mono font-bold">Preset:</span>
          <button
            type="button"
            onClick={() => handlePreset('RAYON 1', 9, 3, 3, 5)}
            className="px-2.5 py-1 rounded bg-[#1e293b] hover:bg-slate-700 text-xs text-blue-300 font-medium border border-slate-700 transition"
          >
            Rayon 1 (9 Sekolah)
          </button>
          <button
            type="button"
            onClick={() => handlePreset('RAYON 2', 12, 4, 3, 6)}
            className="px-2.5 py-1 rounded bg-[#1e293b] hover:bg-slate-700 text-xs text-blue-300 font-medium border border-slate-700 transition"
          >
            Rayon 2 (12 Sekolah)
          </button>
          <button
            type="button"
            onClick={() => handlePreset('KABUPATEN', 16, 4, 4, 8)}
            className="px-2.5 py-1 rounded bg-[#1e293b] hover:bg-slate-700 text-xs text-blue-300 font-medium border border-slate-700 transition"
          >
            Kabupaten (16 Sekolah)
          </button>
        </div>

        {/* Form Inputs */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto max-h-[72vh]">
          {/* 1. Nama Rayon */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-200 uppercase tracking-wider mb-1.5">
              <MapPin className="w-3.5 h-3.5 text-blue-400" />
              Nama Rayon
            </label>
            <input
              id="input-setting-nama-rayon"
              type="text"
              required
              value={formData.namaRayon}
              onChange={(e) => setFormData({ ...formData, namaRayon: e.target.value.toUpperCase() })}
              placeholder="Contoh: RAYON 1 / RAYON 2"
              className="w-full bg-[#0f172a] border border-slate-700 focus:border-blue-500 rounded-lg px-3.5 py-2 text-sm text-white font-mono font-semibold focus:outline-none transition"
            />
            <p className="text-[10px] text-slate-400 mt-1">Tercantum pada Header, Judul Lomba, Tabel Juara & Dokumen PDF.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* 2. Jumlah Sekolah */}
            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-200 uppercase tracking-wider mb-1.5">
                <School className="w-3.5 h-3.5 text-blue-400" />
                Jumlah Sekolah
              </label>
              <input
                id="input-setting-jumlah-peserta"
                type="number"
                min={1}
                max={100}
                required
                value={formData.jumlahPeserta}
                onChange={(e) => setFormData({ ...formData, jumlahPeserta: Math.max(1, parseInt(e.target.value) || 1) })}
                className="w-full bg-[#0f172a] border border-slate-700 focus:border-blue-500 rounded-lg px-3.5 py-2 text-sm text-white font-mono font-semibold focus:outline-none transition"
              />
              <p className="text-[10px] text-slate-400 mt-1">Jumlah total sekolah peserta LCC.</p>
            </div>

            {/* 3. Jumlah Babak */}
            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-200 uppercase tracking-wider mb-1.5">
                <Layers className="w-3.5 h-3.5 text-blue-400" />
                Jumlah Babak
              </label>
              <input
                id="input-setting-jumlah-babak"
                type="number"
                min={1}
                max={20}
                required
                value={formData.jumlahBabak}
                onChange={(e) => setFormData({ ...formData, jumlahBabak: Math.max(1, parseInt(e.target.value) || 1) })}
                className="w-full bg-[#0f172a] border border-slate-700 focus:border-blue-500 rounded-lg px-3.5 py-2 text-sm text-white font-mono font-semibold focus:outline-none transition"
              />
              <p className="text-[10px] text-slate-400 mt-1">Contoh: Babak 1, Babak 2, Babak 3...</p>
            </div>

            {/* 4. Jumlah Regu */}
            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-200 uppercase tracking-wider mb-1.5">
                <Users className="w-3.5 h-3.5 text-blue-400" />
                Jumlah Regu
              </label>
              <input
                id="input-setting-jumlah-regu"
                type="number"
                min={1}
                max={10}
                required
                value={formData.jumlahRegu}
                onChange={(e) => setFormData({ ...formData, jumlahRegu: Math.max(1, parseInt(e.target.value) || 1) })}
                className="w-full bg-[#0f172a] border border-slate-700 focus:border-blue-500 rounded-lg px-3.5 py-2 text-sm text-white font-mono font-semibold focus:outline-none transition"
              />
              <p className="text-[10px] text-slate-400 mt-1">Jumlah regu per babak (A, B, C...)</p>
            </div>

            {/* 5. Jumlah Paket Soal */}
            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-200 uppercase tracking-wider mb-1.5">
                <BookOpen className="w-3.5 h-3.5 text-blue-400" />
                Jumlah Paket Soal
              </label>
              <input
                id="input-setting-jumlah-paket-soal"
                type="number"
                min={1}
                max={50}
                required
                value={formData.jumlahPaketSoal}
                onChange={(e) => setFormData({ ...formData, jumlahPaketSoal: Math.max(1, parseInt(e.target.value) || 1) })}
                className="w-full bg-[#0f172a] border border-slate-700 focus:border-blue-500 rounded-lg px-3.5 py-2 text-sm text-white font-mono font-semibold focus:outline-none transition"
              />
              <p className="text-[10px] text-slate-400 mt-1">Paket Soal 1 s.d. {formData.jumlahPaketSoal}</p>
            </div>
          </div>

          {/* 6. Pilihan Tema Tampilan (Theme) */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-200 uppercase tracking-wider mb-2">
              <Palette className="w-3.5 h-3.5 text-blue-400" />
              Tema Tampilan Aplikasi (Theme)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {/* Standar Gelap (Dark Mode) */}
              <button
                type="button"
                id="btn-theme-standard"
                onClick={() => {
                  sound.playClick();
                  setFormData({ ...formData, theme: 'standard' });
                }}
                className={`p-2.5 rounded-lg border text-left flex flex-col gap-1 transition ${
                  (formData.theme || 'standard') === 'standard'
                    ? 'bg-slate-900 border-amber-400 ring-2 ring-amber-400/40 text-white shadow-md'
                    : 'bg-slate-900/60 border-slate-700 hover:border-slate-500 text-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-300">Standar Gelap</span>
                  {(formData.theme || 'standard') === 'standard' && (
                    <Check className="w-3.5 h-3.5 text-amber-400" />
                  )}
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-3.5 h-3.5 rounded-full bg-slate-950 border border-slate-700 shrink-0"></span>
                  <span className="w-3.5 h-3.5 rounded-full bg-amber-500 shrink-0"></span>
                  <span className="text-[10px] text-slate-400 truncate">Latar Gelap & Emas</span>
                </div>
              </button>

              {/* Standar Terang (Light Mode - Background Putih & Huruf Gelap) */}
              <button
                type="button"
                id="btn-theme-light"
                onClick={() => {
                  sound.playClick();
                  setFormData({ ...formData, theme: 'light' });
                }}
                className={`p-2.5 rounded-lg border text-left flex flex-col gap-1 transition ${
                  formData.theme === 'light'
                    ? 'bg-slate-100 border-blue-600 ring-2 ring-blue-500/40 text-slate-900 shadow-md'
                    : 'bg-slate-900/60 border-slate-700 hover:border-slate-500 text-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-bold ${formData.theme === 'light' ? 'text-blue-700' : 'text-blue-400'}`}>Standar Terang</span>
                  {formData.theme === 'light' && (
                    <Check className="w-3.5 h-3.5 text-blue-600" />
                  )}
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-3.5 h-3.5 rounded-full bg-white border border-slate-400 shrink-0 shadow-inner"></span>
                  <span className="w-3.5 h-3.5 rounded-full bg-blue-600 shrink-0"></span>
                  <span className={`text-[10px] ${formData.theme === 'light' ? 'text-slate-600' : 'text-slate-400'} truncate`}>Latar Putih & Teks Gelap</span>
                </div>
              </button>

              {/* Royal Navy */}
              <button
                type="button"
                id="btn-theme-navy"
                onClick={() => {
                  sound.playClick();
                  setFormData({ ...formData, theme: 'navy' });
                }}
                className={`p-2.5 rounded-lg border text-left flex flex-col gap-1 transition ${
                  formData.theme === 'navy'
                    ? 'bg-[#0b1b3b] border-cyan-400 ring-2 ring-cyan-400/40 text-white shadow-md'
                    : 'bg-slate-900/60 border-slate-700 hover:border-slate-500 text-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-cyan-300">Royal Navy</span>
                  {formData.theme === 'navy' && (
                    <Check className="w-3.5 h-3.5 text-cyan-400" />
                  )}
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-3.5 h-3.5 rounded-full bg-[#050b1a] border border-blue-900 shrink-0"></span>
                  <span className="w-3.5 h-3.5 rounded-full bg-cyan-400 shrink-0"></span>
                  <span className="text-[10px] text-slate-400 truncate">Biru Panggung</span>
                </div>
              </button>

              {/* Gold Champion */}
              <button
                type="button"
                id="btn-theme-gold"
                onClick={() => {
                  sound.playClick();
                  setFormData({ ...formData, theme: 'gold' });
                }}
                className={`p-2.5 rounded-lg border text-left flex flex-col gap-1 transition ${
                  formData.theme === 'gold'
                    ? 'bg-[#261d0a] border-yellow-400 ring-2 ring-yellow-400/40 text-white shadow-md'
                    : 'bg-slate-900/60 border-slate-700 hover:border-slate-500 text-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-yellow-300">Gold Champion</span>
                  {formData.theme === 'gold' && (
                    <Check className="w-3.5 h-3.5 text-yellow-400" />
                  )}
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-3.5 h-3.5 rounded-full bg-[#120d04] border border-amber-900 shrink-0"></span>
                  <span className="w-3.5 h-3.5 rounded-full bg-yellow-400 shrink-0"></span>
                  <span className="text-[10px] text-slate-400 truncate">Emas Juara</span>
                </div>
              </button>

              {/* Emerald Green */}
              <button
                type="button"
                id="btn-theme-emerald"
                onClick={() => {
                  sound.playClick();
                  setFormData({ ...formData, theme: 'emerald' });
                }}
                className={`p-2.5 rounded-lg border text-left flex flex-col gap-1 transition ${
                  formData.theme === 'emerald'
                    ? 'bg-[#0a271c] border-emerald-400 ring-2 ring-emerald-400/40 text-white shadow-md'
                    : 'bg-slate-900/60 border-slate-700 hover:border-slate-500 text-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-300">Emerald Green</span>
                  {formData.theme === 'emerald' && (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  )}
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-3.5 h-3.5 rounded-full bg-[#03140e] border border-emerald-900 shrink-0"></span>
                  <span className="w-3.5 h-3.5 rounded-full bg-emerald-400 shrink-0"></span>
                  <span className="text-[10px] text-slate-400 truncate">Hijau Edukasi</span>
                </div>
              </button>
            </div>
            <p className="text-[10px] text-slate-400 mt-1.5">
              Tema Standar LCC direkomendasikan untuk visibilitas optimal proyektor layar lebar.
            </p>
          </div>

          {/* Info Ringkasan Kapasitas */}
          <div className="bg-blue-950/40 border border-blue-800/50 rounded-lg p-3 flex items-start gap-2.5 text-blue-200 text-xs">
            <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-white">Ringkasan Konfigurasi LCC:</p>
              <p className="text-slate-300 mt-0.5">
                Kapasitas Semifinal: <strong>{formData.jumlahBabak} Babak &times; {formData.jumlahRegu} Regu = {formData.jumlahBabak * formData.jumlahRegu} Kursi</strong> untuk <strong>{formData.jumlahPeserta} Sekolah</strong> dengan ketersediaan <strong>{formData.jumlahPaketSoal} Paket Soal</strong>.
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-700/80">
            <button
              id="btn-batal-setting"
              type="button"
              onClick={() => {
                sound.playClick();
                onClose();
              }}
              className="px-4 py-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 text-xs font-semibold transition"
            >
              Batal
            </button>
            <button
              id="btn-simpan-setting"
              type="submit"
              className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 border border-blue-400 text-white text-xs font-bold shadow-lg shadow-blue-600/30 transition flex items-center gap-1.5 active:scale-95"
            >
              <Check className="w-4 h-4" />
              <span>Simpan & Terapkan</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
