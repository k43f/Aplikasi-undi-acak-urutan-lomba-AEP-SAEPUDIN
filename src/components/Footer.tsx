import React from 'react';
import { Award, Sparkles, Heart } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-slate-950 border-t border-slate-800 text-slate-400 py-8 px-4 sm:px-6 mt-16 text-center">
      <div className="max-w-4xl mx-auto space-y-2">
        <div className="flex items-center justify-center gap-2">
          <div className="h-px w-8 bg-amber-500/40"></div>
          <p className="text-xs sm:text-sm font-black uppercase tracking-widest text-amber-400">
            APLIKASI ACAK URUTAN LOMBA
          </p>
          <div className="h-px w-8 bg-amber-500/40"></div>
        </div>

        <p className="text-sm sm:text-base font-bold text-slate-200 uppercase tracking-wide">
          PANITIA LCC - MKPS DINAS PENDIDIKAN KABUPATEN GARUT
        </p>

        <p className="text-xs font-semibold text-slate-400 tracking-wider">
          TAHUN 2026
        </p>

        <div className="pt-4 border-t border-slate-850 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-400 gap-2">
          <span>Random v1 &bull; Dikembangkan oleh <strong>Aep Saepudin, M.Pd</strong></span>
          <span>Musyawarah Kerja Pengawas Sekolah (MKPS) Kab. Garut</span>
        </div>
      </div>
    </footer>
  );
};
