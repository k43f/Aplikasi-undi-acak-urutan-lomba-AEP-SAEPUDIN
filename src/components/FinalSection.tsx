import React, { useState, useRef } from 'react';
import { Trophy, Plus, Shuffle, Package, Sparkles, Award, Medal, Crown, CheckCircle2, Play, RotateCcw, Download } from 'lucide-react';
import { Peserta, JuaraFinal, FinalGroupSlot, AppSettings, SemifinalBabakGroup } from '../types';
import { sound } from '../utils/audio';
import { SpinningWheel, SpinningWheelRef } from './SpinningWheel';

interface FinalSectionProps {
  settings: AppSettings;
  juaraList: JuaraFinal[];
  onUpdateJuaraList: (list: JuaraFinal[]) => void;
  pesertaFinalList: Peserta[];
  onUpdatePesertaFinalList: (list: Peserta[]) => void;
  finalGroupSlots: FinalGroupSlot[];
  onUpdateFinalGroupSlots: (slots: FinalGroupSlot[]) => void;
  semifinalGroups: SemifinalBabakGroup[];
  isRandomizing: boolean;
  setIsRandomizing: (val: boolean) => void;
  onOpenPdf?: () => void;
}

export const FinalSection: React.FC<FinalSectionProps> = ({
  settings,
  juaraList,
  onUpdateJuaraList,
  pesertaFinalList,
  onUpdatePesertaFinalList,
  finalGroupSlots,
  onUpdateFinalGroupSlots,
  semifinalGroups,
  isRandomizing,
  setIsRandomizing,
  onOpenPdf,
}) => {
  const [wheelMode, setWheelMode] = useState<'peserta' | 'paket'>('peserta');
  const [wheelTitle, setWheelTitle] = useState<string>('RODA PUTAR PESERTA FINAL');
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const wheelRef = useRef<SpinningWheelRef | null>(null);

  // TABEL 1: JUARA LCC Handlers
  const handleJuaraChange = (
    id: string,
    field: 'asalSekolah' | 'kecamatan' | 'rayon' | 'skorTotal',
    value: string
  ) => {
    const updated = juaraList.map((j) => {
      if (j.id !== id) return j;
      if (field === 'asalSekolah') {
        const valUpper = value.toUpperCase();
        const matched = pesertaFinalList.find(
          (p) => p.asalSekolah.trim() && p.asalSekolah.trim().toUpperCase() === valUpper.trim()
        );
        return {
          ...j,
          asalSekolah: valUpper,
          kecamatan: matched ? matched.kecamatan : j.kecamatan,
          rayon: matched ? matched.rayon : j.rayon,
        };
      }
      return { ...j, [field]: value.toUpperCase() };
    });
    onUpdateJuaraList(updated);
  };

  const handleResetJuara = () => {
    sound.playClick();
    const standardRanks = [
      'JUARA 1',
      'JUARA 2',
      'JUARA 3',
      'HARAPAN 1',
      'HARAPAN 2',
      'HARAPAN 3',
    ];
    // Always restore all standard 6 ranks
    const reset = standardRanks.map((rank, idx) => ({
      id: `juara-${idx + 1}`,
      juara: rank,
      asalSekolah: '',
      kecamatan: '',
      rayon: '',
      skorTotal: '',
    }));
    onUpdateJuaraList(reset);
  };

  // TABEL 2: DAFTAR PESERTA FINAL Handlers
  const handlePesertaFinalChange = (
    id: string,
    field: 'asalSekolah' | 'kecamatan' | 'rayon',
    value: string
  ) => {
    const updated = pesertaFinalList.map((p) =>
      p.id === id ? { ...p, [field]: value.toUpperCase() } : p
    );
    onUpdatePesertaFinalList(updated);
  };

  const handleAddPesertaFinal = () => {
    sound.playClick();
    const newId = `final-${Date.now()}`;
    const nextNo = pesertaFinalList.length + 1;
    onUpdatePesertaFinalList([
      ...pesertaFinalList,
      { id: newId, no: nextNo, asalSekolah: '', kecamatan: '', rayon: '' },
    ]);
  };

  const handleRemovePesertaFinal = (id: string) => {
    sound.playClick();
    const filtered = pesertaFinalList.filter((p) => p.id !== id);
    const reIndexed = filtered.map((p, idx) => ({ ...p, no: idx + 1 }));
    onUpdatePesertaFinalList(reIndexed);
  };

  const handleResetPesertaFinal = () => {
    sound.playClick();
    const reset = pesertaFinalList.map((p) => ({
      ...p,
      asalSekolah: '',
      kecamatan: '',
      rayon: '',
    }));
    onUpdatePesertaFinalList(reset);
  };

  // TABEL 3: ACAK GROUP FINAL Handlers
  const handleFinalSlotChange = (
    id: string,
    field: 'asalSekolah' | 'paketSoal' | 'rayon',
    value: string
  ) => {
    const updated = finalGroupSlots.map((s) => {
      if (s.id !== id) return s;
      if (field === 'asalSekolah') {
        const valUpper = value.toUpperCase();
        const matched = pesertaFinalList.find(
          (p) => p.asalSekolah.trim().toUpperCase() === valUpper.trim()
        );
        return {
          ...s,
          asalSekolah: valUpper,
          kecamatan: matched ? matched.kecamatan : s.kecamatan,
          rayon: matched ? matched.rayon : s.rayon,
        };
      }
      return { ...s, [field]: value.toUpperCase() };
    });
    onUpdateFinalGroupSlots(updated);
  };

  // Fisher Yates Shuffle
  const shuffle = <T,>(arr: T[]): T[] => {
    const a: T[] = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = a[i];
      a[i] = a[j];
      a[j] = temp;
    }
    return a;
  };

  // 1. Participant Filtering & Slot Allocation State
  const validPesertaFinal = pesertaFinalList.filter((p) => p.asalSekolah.trim() !== '');

  // Assigned schools in Tabel 3
  const assignedSchools = finalGroupSlots
    .map((s) => s.asalSekolah.trim())
    .filter((s) => s.length > 0);

  // Available unassigned schools for the wheel
  const availableSchools = validPesertaFinal
    .map((p) => p.asalSekolah.trim())
    .filter((s) => !assignedSchools.includes(s));

  // Next slot waiting to receive a school (Group A, Group B, Group C...)
  const nextEmptyGroupSlot = finalGroupSlots.find(
    (s) => !s.asalSekolah || s.asalSekolah.trim() === ''
  );

  // 2. Package Allocation State
  const groupCount = finalGroupSlots.length || settings.jumlahRegu || 3;
  const allPackages = Array.from({ length: groupCount }, (_, i) => `PAKET ${i + 1}`);

  const assignedPackages = finalGroupSlots
    .map((s) => s.paketSoal?.trim() || '')
    .filter((p) => p.length > 0);

  const availablePackages = allPackages.filter((p) => !assignedPackages.includes(p));

  const nextEmptyPaketSlot = finalGroupSlots.find(
    (s) => !s.paketSoal || s.paketSoal.trim() === ''
  );

  // Wheel Items computation: returns only available/remaining items
  const getWheelItems = () => {
    if (wheelMode === 'peserta') {
      if (availableSchools.length > 0) {
        return availableSchools;
      }
      if (assignedSchools.length === 0) {
        return validPesertaFinal.length > 0
          ? validPesertaFinal.map((p) => p.asalSekolah)
          : ['SMPN 1 GARUT', 'SMPN 1 TAROGONG KIDUL', 'SMPN 1 KARANGPAWITAN'];
      }
      return []; // All assigned!
    } else {
      if (availablePackages.length > 0) {
        return availablePackages;
      }
      if (assignedPackages.length === 0) {
        return allPackages;
      }
      return []; // All packages assigned!
    }
  };

  // Target Slot Label (e.g. "REGU A", "REGU B", or "PAKET REGU A")
  const getTargetSlotLabel = () => {
    if (wheelMode === 'peserta') {
      return nextEmptyGroupSlot ? (nextEmptyGroupSlot.reguLabel || '') : '';
    } else {
      return nextEmptyPaketSlot ? `${nextEmptyPaketSlot.reguLabel || ''}` : '';
    }
  };

  // Winner Subtitle
  const getWinnerSubtitle = () => {
    if (wheelMode === 'peserta') {
      return nextEmptyGroupSlot ? `Otomatis masuk ke ${nextEmptyGroupSlot.reguLabel || 'Regu'}` : undefined;
    } else {
      return nextEmptyPaketSlot ? `Otomatis dialokasikan ke ${nextEmptyPaketSlot.reguLabel || 'Regu'}` : undefined;
    }
  };

  // Sequential Step-by-Step Spin Result Handler
  const handleWheelResult = (winner: string) => {
    if (wheelMode === 'peserta') {
      const targetSlot = nextEmptyGroupSlot;
      if (!targetSlot) return;

      const matched = validPesertaFinal.find(
        (p) => p.asalSekolah.trim().toLowerCase() === winner.trim().toLowerCase()
      );

      const updated = finalGroupSlots.map((slot) => {
        if (slot.id === targetSlot.id) {
          return {
            ...slot,
            asalSekolah: winner,
            kecamatan: matched ? matched.kecamatan : slot.kecamatan || '',
            rayon: matched ? matched.rayon : slot.rayon || '',
          };
        }
        return slot;
      });

      onUpdateFinalGroupSlots(updated);
    } else {
      const targetSlot = nextEmptyPaketSlot;
      if (!targetSlot) return;

      const updated = finalGroupSlots.map((slot) => {
        if (slot.id === targetSlot.id) {
          return {
            ...slot,
            paketSoal: winner,
          };
        }
        return slot;
      });

      onUpdateFinalGroupSlots(updated);
    }
  };

  // Reset Handlers
  const handleResetGroupSlots = () => {
    sound.playClick();
    const updated = finalGroupSlots.map((s) => ({
      ...s,
      asalSekolah: '',
      kecamatan: '',
      rayon: '',
    }));
    onUpdateFinalGroupSlots(updated);
  };

  const handleResetPaketSlots = () => {
    sound.playClick();
    const updated = finalGroupSlots.map((s) => ({
      ...s,
      paketSoal: '',
    }));
    onUpdateFinalGroupSlots(updated);
  };

  const handleResetAllUndian = () => {
    sound.playClick();
    const updated = finalGroupSlots.map((s) => ({
      ...s,
      asalSekolah: '',
      kecamatan: '',
      rayon: '',
      paketSoal: '',
    }));
    onUpdateFinalGroupSlots(updated);
  };

  // Acak / Undi Peserta button handler (starts spinning for next group)
  const handleAcakGroupFinal = () => {
    if (validPesertaFinal.length === 0) {
      alert('Silakan isi terlebih dahulu DAFTAR PESERTA FINAL (TABEL 2).');
      return;
    }

    setWheelMode('peserta');
    setWheelTitle('RODA PUTAR PESERTA FINAL');
    sound.playClick();

    // If all slots are already full, reset slots first so wheel has all schools again, then spin!
    if (!nextEmptyGroupSlot || availableSchools.length === 0) {
      const resetSlots = finalGroupSlots.map((s) => ({
        ...s,
        asalSekolah: '',
        kecamatan: '',
        rayon: '',
      }));
      onUpdateFinalGroupSlots(resetSlots);
      setTimeout(() => {
        wheelRef.current?.spin();
      }, 100);
      return;
    }

    // Spin for the next available slot!
    setTimeout(() => {
      wheelRef.current?.spin();
    }, 50);
  };

  // Acak / Undi Paket Soal Final handler (starts spinning for next package)
  const handleAcakPaketSoalFinal = () => {
    setWheelMode('paket');
    setWheelTitle('RODA PUTAR PAKET SOAL');
    sound.playClick();

    // If all packages are already assigned, reset packages first and spin!
    if (!nextEmptyPaketSlot || availablePackages.length === 0) {
      const resetSlots = finalGroupSlots.map((s) => ({
        ...s,
        paketSoal: '',
      }));
      onUpdateFinalGroupSlots(resetSlots);
      setTimeout(() => {
        wheelRef.current?.spin();
      }, 100);
      return;
    }

    // Spin for next package slot!
    setTimeout(() => {
      wheelRef.current?.spin();
    }, 50);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Banner Final */}
      <div className="bg-gradient-to-r from-slate-900 via-amber-950/60 to-slate-900 border border-amber-500/40 rounded-xl px-3.5 py-2 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm sm:text-base font-black text-white uppercase tracking-wider flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-400" />
              BABAK FINAL & JUARA LCC
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            id="btn-download-pdf-final"
            onClick={() => {
              sound.playClick();
              if (onOpenPdf) {
                onOpenPdf();
              }
            }}
            className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-blue-600 via-indigo-600 to-indigo-700 hover:from-blue-500 hover:to-indigo-600 text-white font-bold text-xs uppercase tracking-wider shadow-md shadow-indigo-600/25 transition active:scale-95 flex items-center gap-1.5"
            title="Unduh / Cetak Dokumen Berita Acara Hasil Undian & Juara Final PDF"
          >
            <Download className="w-3.5 h-3.5 text-blue-200" />
            <span>UNDUH BERITA ACARA PDF</span>
          </button>
        </div>
      </div>

      {/* SECTION 2.1: TABEL 1 (PALING ATAS) - JUARA LCC TINGKAT RAYON */}
      <div className="card-juara bg-slate-900 border-2 border-amber-500/50 rounded-2xl shadow-xl overflow-hidden ring-4 ring-amber-500/10">
        <div className="card-juara-header px-6 py-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gradient-to-r from-slate-950 via-amber-950/30 to-slate-950">
          <div>
            <div className="flex items-center gap-2">
              <span className="badge-tabel-1 px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-extrabold text-xs border border-amber-500/30 flex items-center gap-1">
                <Crown className="w-3.5 h-3.5 text-amber-400" />
                TABEL 1
              </span>
              <h3 className="title-juara font-black text-base sm:text-lg text-white uppercase tracking-wider">
                JUARA LCC TINGKAT {settings.namaRayon || 'RAYON 1'}
              </h3>
            </div>
            <p className="subtitle-juara text-xs text-slate-400 mt-0.5">
              Asal sekolah para juara, dan Kecamatan diinput secara manual langsung di kolomnya.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="btn-reset-juara"
              onClick={handleResetJuara}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800/90 hover:bg-red-950/60 hover:text-red-300 text-slate-300 border border-slate-700 hover:border-red-500/40 text-xs font-bold transition flex items-center gap-1 active:scale-95 shadow-sm"
              title="Reset data asal sekolah, kecamatan, rayon, dan skor pada Tabel Juara"
            >
              <RotateCcw className="w-3.5 h-3.5 text-red-400" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Tabel Juara */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-200">
            <thead className="tabel-juara-head text-xs uppercase bg-slate-950/90 text-amber-300 border-b border-slate-800">
              <tr>
                <th scope="col" className="px-4 py-3 w-40 font-black">
                  Peringkat / Nomor
                </th>
                <th scope="col" className="px-4 py-3 font-black">
                  Asal Sekolah
                </th>
                <th scope="col" className="px-4 py-3 font-black">
                  Kecamatan
                </th>
                <th scope="col" className="px-4 py-3 w-28 font-black text-center text-blue-400">
                  Rayon
                </th>
                <th scope="col" className="px-4 py-3 w-32 font-black text-center">
                  Skor Total
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {juaraList.map((juara, idx) => {
                const isFirst = idx === 0;
                const isSecond = idx === 1;
                const isThird = idx === 2;

                return (
                  <tr
                    key={juara.id}
                    className={`juara-row transition-colors ${
                      isFirst
                        ? 'juara-row-1 bg-amber-500/10 hover:bg-amber-500/15'
                        : isSecond
                        ? 'juara-row-2 bg-slate-800/40 hover:bg-slate-800/60'
                        : isThird
                        ? 'juara-row-3 bg-amber-900/10 hover:bg-amber-900/20'
                        : 'hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="px-4 py-2.5 font-extrabold flex items-center gap-2">
                      {isFirst && <Crown className="w-4 h-4 text-amber-400 shrink-0" />}
                      {isSecond && <Medal className="w-4 h-4 text-slate-300 shrink-0" />}
                      {isThird && <Award className="w-4 h-4 text-amber-600 shrink-0" />}
                      <input
                        type="text"
                        value={juara.juara}
                        onChange={(e) => {
                          const updated = juaraList.map((j) =>
                            j.id === juara.id ? { ...j, juara: e.target.value.toUpperCase() } : j
                          );
                          onUpdateJuaraList(updated);
                        }}
                        className={`juara-rank-input bg-transparent font-black uppercase text-xs sm:text-sm focus:outline-none focus:bg-slate-950/80 px-2 py-1 rounded w-28 ${
                          isFirst
                            ? 'text-amber-300'
                            : isSecond
                            ? 'text-slate-200'
                            : isThird
                            ? 'text-amber-500'
                            : 'text-slate-300'
                        }`}
                      />
                    </td>
                    <td className="px-4 py-2">
                      <input
                        type="text"
                        value={juara.asalSekolah}
                        onChange={(e) => handleJuaraChange(juara.id, 'asalSekolah', e.target.value)}
                        placeholder="INPUT NAMA SEKOLAH JUARA..."
                        className="juara-school-input w-full bg-slate-950/60 border border-slate-700/80 focus:border-amber-500 rounded-lg px-3 py-1.5 text-sm font-bold uppercase text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500 transition"
                      />
                    </td>
                    <td className="px-4 py-2">
                      <input
                        type="text"
                        value={juara.kecamatan}
                        onChange={(e) => handleJuaraChange(juara.id, 'kecamatan', e.target.value)}
                        placeholder="INPUT KECAMATAN..."
                        className="juara-kecamatan-input w-full bg-slate-950/60 border border-slate-700/80 focus:border-amber-500 rounded-lg px-3 py-1.5 text-sm font-medium uppercase text-slate-300 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500 transition"
                      />
                    </td>
                    <td className="px-4 py-2 text-center">
                      <input
                        type="text"
                        value={juara.rayon || ''}
                        onChange={(e) => handleJuaraChange(juara.id, 'rayon', e.target.value)}
                        placeholder="RAYON 1"
                        className="juara-rayon-input w-full bg-slate-950/60 border border-slate-700/80 focus:border-blue-500 rounded-lg px-2 py-1.5 text-xs sm:text-sm font-black uppercase text-blue-300 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-blue-500 transition text-center"
                      />
                    </td>
                    <td className="px-4 py-2 w-32">
                      <input
                        type="text"
                        value={juara.skorTotal || ''}
                        onChange={(e) => handleJuaraChange(juara.id, 'skorTotal', e.target.value)}
                        placeholder="CONTOH: 1450"
                        className="juara-skor-input w-full bg-slate-950/60 border border-slate-700/80 focus:border-amber-500 rounded-lg px-3 py-1.5 text-sm font-black uppercase text-amber-300 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500 transition text-center"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* RODA BERPUTAR (WHEEL OF NAMES) + INTERAKTIF BAGAN */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start mt-1">
        {/* Roda Putar Canvas with Flanking Action Buttons */}
        <div className="lg:col-span-6 xl:col-span-5">
          <SpinningWheel
            ref={wheelRef}
            items={getWheelItems()}
            onResult={handleWheelResult}
            title={wheelTitle}
            targetSlotLabel={getTargetSlotLabel()}
            winnerSubtitle={getWinnerSubtitle()}
            onReset={wheelMode === 'peserta' ? handleResetGroupSlots : handleResetPaketSlots}
            isSpinning={isSpinning}
            setIsSpinning={setIsSpinning}
            durationSec={settings.durasiAcak}
            leftButton={
              <button
                id="btn-putar-paket"
                onClick={handleAcakPaketSoalFinal}
                disabled={isSpinning}
                className="w-10 sm:w-11 py-3 px-1 rounded-2xl bg-gradient-to-b from-indigo-500 via-indigo-600 to-indigo-800 hover:from-indigo-400 hover:to-indigo-700 text-white font-black shadow-lg shadow-indigo-600/30 border border-indigo-400/40 flex flex-col items-center justify-center gap-2 transition active:scale-95 disabled:opacity-50 group"
                title="Putar Roda untuk Paket Soal"
              >
                <div className="p-1 rounded-lg bg-indigo-950/70 border border-indigo-400/40 text-indigo-200 group-hover:scale-110 transition">
                  <Package className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-300" />
                </div>
                
                {/* Vertical Letters: P U T A R P A K E T */}
                <div className="flex flex-col items-center leading-[1.1] font-black text-[10px] sm:text-[11px] uppercase tracking-wider text-indigo-100 font-mono select-none">
                  <span>P</span>
                  <span>U</span>
                  <span>T</span>
                  <span>A</span>
                  <span>R</span>
                  <span className="h-1"></span>
                  <span className="text-white">P</span>
                  <span className="text-white">A</span>
                  <span className="text-white">K</span>
                  <span className="text-white">E</span>
                  <span className="text-white">T</span>
                </div>

                {nextEmptyPaketSlot ? (
                  <span className="text-[8px] px-1 py-0.5 rounded bg-indigo-950/90 text-indigo-200 font-bold border border-indigo-500/40 text-center uppercase">
                    {(nextEmptyPaketSlot.reguLabel || '').replace(/^(REGU|GROUP)\s*/i, '')}
                  </span>
                ) : (
                  <span className="text-[8px] text-indigo-200 font-medium">✓</span>
                )}
              </button>
            }
            rightButton={
              <button
                id="btn-putar-group"
                onClick={handleAcakGroupFinal}
                disabled={isSpinning}
                className="w-10 sm:w-11 py-3 px-1 rounded-2xl bg-gradient-to-b from-amber-400 via-amber-500 to-orange-600 hover:from-amber-300 hover:to-orange-500 text-slate-950 font-black shadow-lg shadow-amber-500/30 border border-amber-300/50 flex flex-col items-center justify-center gap-2 transition active:scale-95 disabled:opacity-50 group"
                title="Putar Roda untuk Group Final"
              >
                <div className="p-1 rounded-lg bg-slate-950/70 border border-amber-400/40 text-amber-300 group-hover:scale-110 transition">
                  <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-amber-400 text-amber-400" />
                </div>
                
                {/* Vertical Letters: P U T A R G R O U P */}
                <div className="flex flex-col items-center leading-[1.1] font-black text-[10px] sm:text-[11px] uppercase tracking-wider text-slate-950 font-mono select-none">
                  <span>P</span>
                  <span>U</span>
                  <span>T</span>
                  <span>A</span>
                  <span>R</span>
                  <span className="h-1"></span>
                  <span className="text-slate-900 font-extrabold">G</span>
                  <span className="text-slate-900 font-extrabold">R</span>
                  <span className="text-slate-900 font-extrabold">O</span>
                  <span className="text-slate-900 font-extrabold">U</span>
                  <span className="text-slate-900 font-extrabold">P</span>
                </div>

                {nextEmptyGroupSlot ? (
                  <span className="text-[8px] px-1 py-0.5 rounded bg-slate-950/90 text-amber-300 font-bold border border-amber-500/40 text-center uppercase">
                    {(nextEmptyGroupSlot.reguLabel || '').replace(/^(REGU|GROUP)\s*/i, '')}
                  </span>
                ) : (
                  <span className="text-[8px] text-slate-950 font-bold">✓</span>
                )}
              </button>
            }
          />
        </div>

        {/* TABEL 2 & TABEL 3 SIDE BY SIDE / STACKED */}
        <div className="lg:col-span-6 xl:col-span-7 space-y-3">
          {/* SECTION 2.2: TABEL 2 - DAFTAR PESERTA FINAL */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
            <div className="px-3.5 py-1.5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 bg-slate-950/60">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 font-bold text-[10px] sm:text-xs border border-amber-500/20">
                    TABEL 2
                  </span>
                  <h3 className="font-black text-xs sm:text-sm text-white uppercase tracking-wider">
                    DAFTAR PESERTA FINAL
                  </h3>
                </div>
                <p className="text-[10px] text-slate-400">
                  Diisi secara manual langsung di kolomnya huruf kapital.
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  id="btn-reset-peserta-final"
                  onClick={handleResetPesertaFinal}
                  className="px-2 py-0.5 rounded-md bg-slate-800/90 hover:bg-red-950/60 hover:text-red-300 text-slate-300 border border-slate-700 hover:border-red-500/40 text-[11px] font-bold transition flex items-center gap-1 active:scale-95 shadow-sm"
                  title="Kosongkan semua data asal sekolah dan kecamatan pada Tabel 2"
                >
                  <RotateCcw className="w-3 h-3 text-red-400" />
                  <span>Reset</span>
                </button>
                <button
                  onClick={handleAddPesertaFinal}
                  className="px-2 py-0.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold border border-slate-700 transition flex items-center gap-1 active:scale-95 shadow-sm"
                  title="Tambah Baris Peserta Final"
                >
                  <Plus className="w-3 h-3 text-amber-400" />
                  <span>Tambah</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto max-h-64 overflow-y-auto">
              <table className="w-full text-left text-sm text-slate-200">
                <thead className="text-xs uppercase bg-slate-950/80 text-slate-400 border-b border-slate-800 sticky top-0">
                  <tr>
                    <th scope="col" className="px-3 py-2 w-12 text-center font-bold">
                      No
                    </th>
                    <th scope="col" className="px-3 py-2 font-bold">
                      Asal Sekolah
                    </th>
                    <th scope="col" className="px-3 py-2 font-bold">
                      Kecamatan
                    </th>
                    <th scope="col" className="px-3 py-2 w-28 font-bold text-center text-blue-400">
                      Rayon
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {pesertaFinalList.map((peserta, idx) => (
                    <tr key={peserta.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="px-3 py-2 text-center font-bold text-amber-400">
                        {peserta.no || idx + 1}
                      </td>
                      <td className="px-3 py-1.5">
                        <input
                          type="text"
                          value={peserta.asalSekolah}
                          onChange={(e) =>
                            handlePesertaFinalChange(peserta.id, 'asalSekolah', e.target.value)
                          }
                          placeholder="CONTOH: SMPN 1 GARUT"
                          className="w-full bg-slate-950/60 border border-slate-850 focus:border-amber-500 rounded px-2.5 py-1 text-xs font-bold uppercase text-white placeholder-slate-600 focus:outline-none transition"
                        />
                      </td>
                      <td className="px-3 py-1.5">
                        <input
                          type="text"
                          value={peserta.kecamatan}
                          onChange={(e) =>
                            handlePesertaFinalChange(peserta.id, 'kecamatan', e.target.value)
                          }
                          placeholder="CONTOH: GARUT KOTA"
                          className="w-full bg-slate-950/60 border border-slate-850 focus:border-amber-500 rounded px-2.5 py-1 text-xs font-medium uppercase text-slate-300 placeholder-slate-600 focus:outline-none transition"
                        />
                      </td>
                      <td className="px-3 py-1.5 text-center">
                        <input
                          type="text"
                          value={peserta.rayon || ''}
                          onChange={(e) =>
                            handlePesertaFinalChange(peserta.id, 'rayon', e.target.value)
                          }
                          placeholder="RAYON 1"
                          className="w-full bg-slate-950/60 border border-slate-850 focus:border-amber-500 rounded px-2 py-1 text-xs font-bold uppercase text-blue-300 placeholder-slate-600 focus:outline-none text-center transition"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* SECTION 2.3: TABEL 3 - ACAK GROUP FINAL */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
            <div className="px-3.5 py-2 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-950/60">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-bold text-xs border border-emerald-500/20">
                  TABEL 3
                </span>
                <h3 className="font-black text-sm sm:text-base text-white uppercase tracking-wider">
                  ACAK GROUP FINAL
                </h3>
              </div>

              {/* Action Buttons for Roda Putar & Reset */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    sound.playClick();
                    setWheelMode('peserta');
                    setWheelTitle('RODA PUTAR PESERTA FINAL');
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition active:scale-95 ${
                    wheelMode === 'peserta'
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md shadow-amber-500/20 font-black ring-2 ring-amber-400/40'
                      : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30'
                  }`}
                  title="Tampilkan daftar nama sekolah peserta final pada roda berputar"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>Undi Peserta</span>
                </button>
                <button
                  onClick={() => {
                    sound.playClick();
                    setWheelMode('paket');
                    setWheelTitle('RODA PUTAR PAKET SOAL');
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition active:scale-95 ${
                    wheelMode === 'paket'
                      ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/20 font-black ring-2 ring-indigo-400/40'
                      : 'bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-indigo-500/30'
                  }`}
                  title="Tampilkan daftar paket soal pada roda berputar"
                >
                  <Package className="w-3.5 h-3.5" />
                  <span>Undi Paket Soal</span>
                </button>
                <button
                  id="btn-reset-undian-final"
                  onClick={handleResetAllUndian}
                  disabled={isSpinning || isRandomizing}
                  className="px-2.5 py-1 rounded-lg bg-slate-800/90 hover:bg-red-950/60 hover:text-red-300 text-slate-300 border border-slate-700 hover:border-red-500/40 text-xs font-bold transition flex items-center gap-1 active:scale-95 disabled:opacity-50"
                  title="Reset seluruh hasil undian group dan paket soal final"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-red-400" />
                  <span>Reset</span>
                </button>
              </div>
            </div>

            {/* TABEL 3 CONTENT */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-200">
                <thead className="text-xs uppercase bg-slate-950/80 text-amber-300 border-b border-slate-800">
                  <tr>
                    <th scope="col" className="px-3 py-1.5 w-28 sm:w-32 font-bold text-center whitespace-nowrap">
                      Group
                    </th>
                    <th scope="col" className="px-3 py-1.5 font-bold">
                      Asal Sekolah
                    </th>
                    <th scope="col" className="px-3 py-1.5 w-20 sm:w-24 font-bold text-center text-blue-400 whitespace-nowrap">
                      Rayon
                    </th>
                    <th scope="col" className="px-3 py-1.5 w-28 sm:w-32 font-bold text-center text-indigo-300 whitespace-nowrap">
                      Paket Soal
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {finalGroupSlots.map((slot) => {
                    const matchedPeserta = pesertaFinalList.find(
                      (p) =>
                        p.asalSekolah.trim() &&
                        p.asalSekolah.trim().toUpperCase() === slot.asalSekolah.trim().toUpperCase()
                    );
                    const rayonVal = matchedPeserta?.rayon
                      ? matchedPeserta.rayon.replace(/^RAYON\s*/i, '').trim() || matchedPeserta.rayon
                      : slot.rayon
                      ? slot.rayon.replace(/^RAYON\s*/i, '').trim() || slot.rayon
                      : '-';

                    return (
                      <tr key={slot.id} className="hover:bg-slate-800/40 transition-colors">
                        <td className="px-3 py-1 text-center whitespace-nowrap">
                          <span className="px-2.5 py-0.5 rounded-md bg-amber-500/20 text-amber-300 font-extrabold text-xs sm:text-sm border border-amber-500/30 uppercase whitespace-nowrap inline-block tracking-wide">
                            {slot.reguLabel}
                          </span>
                        </td>
                        <td className="px-3 py-1">
                          <input
                            type="text"
                            value={slot.asalSekolah}
                            onChange={(e) =>
                              handleFinalSlotChange(slot.id, 'asalSekolah', e.target.value)
                            }
                            placeholder="[BELUM DIUNDI]"
                            className={`w-full bg-transparent text-xs sm:text-sm font-bold uppercase focus:outline-none focus:bg-slate-950/80 px-2 py-0.5 rounded transition ${
                              slot.asalSekolah ? 'text-white' : 'text-slate-500 italic'
                            }`}
                          />
                        </td>
                        <td className="px-3 py-1 text-center whitespace-nowrap">
                          <span
                            title={matchedPeserta?.rayon || slot.rayon ? `Rayon: ${matchedPeserta?.rayon || slot.rayon}` : 'Rayon'}
                            className="badge-rayon-val text-xs font-black min-w-[28px] sm:min-w-[34px] h-6 sm:h-6.5 px-2 rounded-md bg-blue-950/90 text-blue-300 border border-blue-500/50 shadow-sm inline-flex items-center justify-center text-center whitespace-nowrap"
                          >
                            {rayonVal}
                          </span>
                        </td>
                        <td className="px-3 py-1 text-center whitespace-nowrap">
                          <input
                            type="text"
                            value={slot.paketSoal}
                            onChange={(e) =>
                              handleFinalSlotChange(slot.id, 'paketSoal', e.target.value)
                            }
                            placeholder="PAKET -"
                            className="bg-slate-950 border border-slate-750 text-indigo-200 font-extrabold text-xs px-2 py-0.5 rounded text-center uppercase focus:outline-none focus:border-indigo-500 w-24 sm:w-28"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
