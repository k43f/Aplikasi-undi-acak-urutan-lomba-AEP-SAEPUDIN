import React from 'react';
import { X, AlertTriangle, RotateCcw, Trash2, Sparkles } from 'lucide-react';
import { sound } from '../utils/audio';

interface ResetConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onResetResultsOnly: () => void;
  onResetToDefault: () => void;
  onClearAll: () => void;
}

export const ResetConfirmModal: React.FC<ResetConfirmModalProps> = ({
  isOpen,
  onClose,
  onResetResultsOnly,
  onResetToDefault,
  onClearAll,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col text-slate-100">
        {/* Header Modal */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-red-950/30">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-red-500/20 text-red-400 border border-red-500/30">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">Reset & Bersihkan Data</h3>
              <p className="text-xs text-slate-400">Pilih opsi pemulihan atau pembersihan data</p>
            </div>
          </div>
          <button
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Options */}
        <div className="p-6 space-y-3">
          <button
            onClick={() => {
              sound.playSlotLock();
              onResetResultsOnly();
              onClose();
            }}
            className="w-full text-left p-3.5 rounded-xl bg-slate-800/80 hover:bg-slate-750 border border-slate-700 hover:border-amber-500/50 transition flex items-start gap-3 group"
          >
            <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 mt-0.5">
              <RotateCcw className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-bold text-white group-hover:text-amber-300">
                Reset Hasil Pengacakan Saja
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Mengosongkan hasil acak babak, regu, dan paket soal, namun tetap mempertahankan daftar nama sekolah peserta.
              </p>
            </div>
          </button>

          <button
            onClick={() => {
              sound.playSlotLock();
              onResetToDefault();
              onClose();
            }}
            className="w-full text-left p-3.5 rounded-xl bg-slate-800/80 hover:bg-slate-750 border border-slate-700 hover:border-emerald-500/50 transition flex items-start gap-3 group"
          >
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 mt-0.5">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-bold text-white group-hover:text-emerald-300">
                Pulihkan Data Contoh Rayon 1 Garut
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Mengembalikan semua data ke pengaturan awal (9 sekolah SMP Rayon 1 Garut dan 3 finalis).
              </p>
            </div>
          </button>

          <button
            onClick={() => {
              sound.playSlotLock();
              onClearAll();
              onClose();
            }}
            className="w-full text-left p-3.5 rounded-xl bg-red-950/30 hover:bg-red-900/40 border border-red-800/50 transition flex items-start gap-3 group"
          >
            <div className="p-2 rounded-lg bg-red-500/10 text-red-400 border border-red-500/20 mt-0.5">
              <Trash2 className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-bold text-red-200 group-hover:text-red-100">
                Kosongkan Semua Nama & Hasil
              </div>
              <p className="text-xs text-red-300/70 mt-0.5">
                Mengosongkan semua kolom peserta, hasil acak, dan tabel juara untuk input baru dari nol.
              </p>
            </div>
          </button>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-950/60 border-t border-slate-800 flex justify-end">
          <button
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="px-4 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 text-xs font-semibold transition"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
