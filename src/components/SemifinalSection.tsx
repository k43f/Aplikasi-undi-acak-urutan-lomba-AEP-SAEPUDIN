import React, { useState } from 'react';
import { Plus, Shuffle, Package, Sparkles, AlertCircle, RefreshCw, CheckCircle2, Trophy, RotateCcw, Download, FileText } from 'lucide-react';
import { Peserta, SemifinalBabakGroup, AppSettings } from '../types';
import { sound } from '../utils/audio';
import { RouletteTicker } from './RouletteTicker';

interface SemifinalSectionProps {
  settings: AppSettings;
  pesertaList: Peserta[];
  onUpdatePesertaList: (list: Peserta[]) => void;
  semifinalGroups: SemifinalBabakGroup[];
  onUpdateSemifinalGroups: (groups: SemifinalBabakGroup[]) => void;
  isRandomizing: boolean;
  setIsRandomizing: (val: boolean) => void;
  onOpenPdf?: () => void;
}

export const SemifinalSection: React.FC<SemifinalSectionProps> = ({
  settings,
  pesertaList,
  onUpdatePesertaList,
  semifinalGroups,
  onUpdateSemifinalGroups,
  isRandomizing,
  setIsRandomizing,
  onOpenPdf,
}) => {
  // Active babak index being targeted for drawing (0 = Babak 1, 1 = Babak 2, etc.)
  const [selectedBabakIndex, setSelectedBabakIndex] = useState<number>(0);

  // Animation state for roulette reel
  const [tickerActive, setTickerActive] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [loadedTickerSchools, setLoadedTickerSchools] = useState<string[]>([]);
  const [activeTickerMode, setActiveTickerMode] = useState<'peserta' | 'paket'>('peserta');
  const [animationQueue, setAnimationQueue] = useState<{
    babakIndex: number;
    reguIndex: number;
    targetSlotLabel: string;
    finalSchool: string;
    finalKecamatan: string;
    finalRayon?: string;
    isPackage?: boolean;
    finalPackage?: string;
    packagePool?: string[];
  }[]>([]);

  // Helper: Get assigned school names in other babaks (to avoid double schools)
  const getAssignedSchoolsInOtherBabak = (currentBabakIdx: number): Set<string> => {
    const assigned = new Set<string>();
    semifinalGroups.forEach((group, idx) => {
      if (idx !== currentBabakIdx) {
        group.reguList.forEach((regu) => {
          if (regu.asalSekolah && regu.asalSekolah.trim()) {
            assigned.add(regu.asalSekolah.trim().toUpperCase());
          }
        });
      }
    });
    return assigned;
  };

  // Helper: Get available eligible participants from Tabel 1 for the target babak
  const getAvailablePesertaForBabak = (babakIdx: number): Peserta[] => {
    const assignedOther = getAssignedSchoolsInOtherBabak(babakIdx);
    return pesertaList.filter(
      (p) => p.asalSekolah && p.asalSekolah.trim() !== '' && !assignedOther.has(p.asalSekolah.trim().toUpperCase())
    );
  };

  // Fisher-Yates Shuffle algorithm
  const shuffleArray = <T,>(array: T[]): T[] => {
    const arr: T[] = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = arr[i];
      arr[i] = arr[j];
      arr[j] = temp;
    }
    return arr;
  };

  // Algoritma pemilihan peserta untuk 1 babak dengan prioritas rayon berbeda (tanpa bentrok rayon)
  const pickPesertaForSingleBabak = (
    availableList: Peserta[],
    jumlahRegu: number
  ): Peserta[] => {
    const valid = availableList.filter((p) => p.asalSekolah && p.asalSekolah.trim() !== '');
    if (valid.length === 0) return [];
    if (valid.length <= jumlahRegu) {
      return shuffleArray(valid);
    }

    const normalizeRayon = (r?: string) => {
      if (!r) return '';
      return r.trim().toUpperCase().replace(/\s+/g, ' ');
    };

    // Coba temukan kombinasi peserta dengan rayon yang berbeda sebanyak jumlahRegu
    const MAX_ATTEMPTS = 300;
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      const shuffled = shuffleArray([...valid]);
      const chosen: Peserta[] = [];
      const usedRayons = new Set<string>();

      for (const p of shuffled) {
        const r = normalizeRayon(p.rayon);
        if (!r || !usedRayons.has(r)) {
          chosen.push(p);
          if (r) usedRayons.add(r);
          if (chosen.length === jumlahRegu) break;
        }
      }

      if (chosen.length === jumlahRegu) {
        return shuffleArray(chosen);
      }
    }

    // Fallback jika tidak cukup rayon unik: ambil teratas hasil shuffle
    return shuffleArray(valid).slice(0, jumlahRegu);
  };

  // Peserta Table Operations
  const handlePesertaChange = (
    id: string,
    field: 'asalSekolah' | 'kecamatan' | 'rayon' | 'juaraRayon',
    value: string
  ) => {
    const updated = pesertaList.map((p) =>
      p.id === id ? { ...p, [field]: value.toUpperCase() } : p
    );
    onUpdatePesertaList(updated);
  };

  const handleAddPeserta = () => {
    sound.playClick();
    const newId = `semi-${Date.now()}`;
    const nextNo = pesertaList.length + 1;
    const newPeserta: Peserta = {
      id: newId,
      no: nextNo,
      asalSekolah: '',
      kecamatan: '',
      rayon: '',
      juaraRayon: '',
    };
    onUpdatePesertaList([...pesertaList, newPeserta]);
  };

  const handleRemovePeserta = (id: string) => {
    sound.playClick();
    const filtered = pesertaList.filter((p) => p.id !== id);
    const reIndexed = filtered.map((p, idx) => ({ ...p, no: idx + 1 }));
    onUpdatePesertaList(reIndexed);
  };

  const handleResetPeserta = () => {
    sound.playClick();
    const reset = pesertaList.map((p) => ({
      ...p,
      asalSekolah: '',
      kecamatan: '',
      rayon: '',
      juaraRayon: '',
    }));
    onUpdatePesertaList(reset);
    setLoadedTickerSchools([]);
  };

  // Hanya mengosongkan data di kotak animasi running text (tanpa menghapus data di Tabel 1 & Tabel 2)
  const handleResetTickerOnly = () => {
    sound.playClick();
    setLoadedTickerSchools([]);
    setActiveTickerMode('peserta');
    setTickerActive(false);
    setAnimationQueue([]);
  };

  // Helper untuk menentukan babak aktif berikutnya yang belum selesai
  const getNextIncompleteBabakIndex = (): number => {
    for (let i = 0; i < semifinalGroups.length; i++) {
      const group = semifinalGroups[i];
      const hasEmptySchool = group.reguList.some((r) => !r.asalSekolah || !r.asalSekolah.trim());
      const hasEmptyPaket = group.reguList.some((r) => !r.paketSoal || !r.paketSoal.trim());
      if (hasEmptySchool || hasEmptyPaket) {
        return i;
      }
    }
    return Math.max(0, semifinalGroups.length - 1);
  };

  // 1. Memuat / mengaktifkan Mode Acak Babak + Regu untuk Babak yang Dituju
  const handleMuatPesertaKeRunningText = (targetBabakIdx?: number) => {
    sound.playClick();

    // Jika target babak tidak ditentukan, cari babak yang belum selesai atau gunakan selectedBabakIndex
    let targetIdx = targetBabakIdx !== undefined ? targetBabakIdx : selectedBabakIndex;

    // Jika babak saat ini sudah lengkap terisi peserta dan paket soalnya, arahkan ke babak selanjutnya
    const currentGroup = semifinalGroups[targetIdx];
    const currentComplete = currentGroup &&
      currentGroup.reguList.every((r) => r.asalSekolah && r.asalSekolah.trim() && r.paketSoal && r.paketSoal.trim());

    if (currentComplete && targetBabakIdx === undefined) {
      targetIdx = getNextIncompleteBabakIndex();
    }

    setSelectedBabakIndex(targetIdx);
    setActiveTickerMode('peserta');

    // Ambil peserta yang belum terdaftar di babak-babak lain (menghindari double)
    const available = getAvailablePesertaForBabak(targetIdx);
    const validSchools = available.map((p) => p.asalSekolah.trim()).filter(Boolean);

    if (validSchools.length === 0) {
      const allValid = pesertaList.filter((p) => p.asalSekolah && p.asalSekolah.trim());
      if (allValid.length === 0) {
        alert('Silakan isi minimal nama sekolah pada TABEL 1 (Daftar Peserta Semifinal).');
      } else {
        alert(`Semua peserta dari Tabel 1 sudah terundi di babak lain. Silakan periksa atau reset hasil babak jika ingin mengundi ulang.`);
      }
      return;
    }

    setLoadedTickerSchools(validSchools);
  };

  // 2. Mengaktifkan mode acak paket soal untuk Babak yang Dituju
  const handleTampilkanModePaketSoal = (targetBabakIdx?: number) => {
    sound.playClick();
    if (targetBabakIdx !== undefined) {
      setSelectedBabakIndex(targetBabakIdx);
    }
    setActiveTickerMode('paket');
  };

  // 3. Start Pengacakan per Babak (Peserta atau Paket Soal)
  const handleStartPengacakan = () => {
    const babakIdx = selectedBabakIndex;
    const currentGroup = semifinalGroups[babakIdx];
    const reguCount = currentGroup?.reguList.length || settings.jumlahRegu || 3;

    if (activeTickerMode === 'paket') {
      // --- MODE ACAK PAKET SOAL (HANYA UNTUK BABAK INI) ---
      sound.playClick();
      setIsRandomizing(true);

      const babakPackagePool: string[] = [];
      for (let p = 1; p <= reguCount; p++) {
        babakPackagePool.push(`${p}`);
      }

      const shuffledBabakPackages = shuffleArray(babakPackagePool);

      const queue: {
        babakIndex: number;
        reguIndex: number;
        targetSlotLabel: string;
        finalSchool: string;
        finalKecamatan: string;
        isPackage?: boolean;
        finalPackage?: string;
        packagePool?: string[];
      }[] = [];

      for (let r = 0; r < reguCount; r++) {
        const rawLabel = currentGroup?.reguList[r]?.reguLabel || String.fromCharCode(65 + r);
        const letterOnly = rawLabel.replace(/^REGU\s*/i, '').trim() || String.fromCharCode(65 + r);
        queue.push({
          babakIndex: babakIdx,
          reguIndex: r,
          targetSlotLabel: `BABAK ${babakIdx + 1} - REGU ${letterOnly}`,
          finalSchool: '',
          finalKecamatan: '',
          isPackage: true,
          finalPackage: shuffledBabakPackages[r],
          packagePool: babakPackagePool,
        });
      }

      // Kosongkan paket soal babak ini sebelum diisi via animasi
      const updatedGroups = [...semifinalGroups];
      if (updatedGroups[babakIdx]) {
        updatedGroups[babakIdx].paketSoal = '';
        updatedGroups[babakIdx].reguList = updatedGroups[babakIdx].reguList.map((regu) => ({
          ...regu,
          paketSoal: '',
        }));
        onUpdateSemifinalGroups(updatedGroups);
      }

      setAnimationQueue(queue);
      setCurrentStepIndex(0);
      setTickerActive(true);
    } else {
      // --- MODE ACAK BABAK + REGU (HANYA UNTUK BABAK INI) ---
      const available = getAvailablePesertaForBabak(babakIdx);

      if (available.length === 0) {
        alert(`Tidak ada peserta yang tersisa untuk BABAK ${babakIdx + 1}. Pastikan data peserta di Tabel 1 sudah lengkap.`);
        return;
      }

      // Pilih peserta untuk babak ini dengan kriteria rayon berbeda
      const chosenPeserta = pickPesertaForSingleBabak(available, reguCount);

      if (chosenPeserta.length === 0) {
        alert('Silakan isi nama sekolah pada TABEL 1 terlebih dahulu.');
        return;
      }

      // Update loaded ticker schools jika belum terisi
      setLoadedTickerSchools(available.map((p) => p.asalSekolah.trim()));

      sound.playClick();
      setIsRandomizing(true);

      const queue: {
        babakIndex: number;
        reguIndex: number;
        targetSlotLabel: string;
        finalSchool: string;
        finalKecamatan: string;
        finalRayon: string;
      }[] = [];

      for (let r = 0; r < reguCount; r++) {
        const participant = chosenPeserta[r] || null;
        if (participant && participant.asalSekolah) {
          const letter = String.fromCharCode(65 + r);
          queue.push({
            babakIndex: babakIdx,
            reguIndex: r,
            targetSlotLabel: `BABAK ${babakIdx + 1} - REGU ${letter}`,
            finalSchool: participant.asalSekolah,
            finalKecamatan: participant.kecamatan || '',
            finalRayon: participant.rayon || '',
          });
        }
      }

      // Kosongkan slot babak ini sebelum diisi bertahap melalui animasi
      const updatedGroups = [...semifinalGroups];
      if (updatedGroups[babakIdx]) {
        updatedGroups[babakIdx].reguList = updatedGroups[babakIdx].reguList.map((regu) => ({
          ...regu,
          asalSekolah: '',
          kecamatan: '',
          rayon: '',
        }));
        onUpdateSemifinalGroups(updatedGroups);
      }

      setAnimationQueue(queue);
      setCurrentStepIndex(0);
      setTickerActive(true);
    }
  };

  // Handle single step completion in roulette
  const handleRouletteStepComplete = () => {
    if (currentStepIndex < animationQueue.length) {
      const step = animationQueue[currentStepIndex];

      // Update state for this slot
      const updatedGroups = [...semifinalGroups];
      if (updatedGroups[step.babakIndex] && updatedGroups[step.babakIndex].reguList[step.reguIndex]) {
        if (step.isPackage && step.finalPackage) {
          const cleanPkg = step.finalPackage.replace(/^PAKET\s*/i, '').trim();
          updatedGroups[step.babakIndex].reguList[step.reguIndex].paketSoal = cleanPkg;
          const reguCount = updatedGroups[step.babakIndex].reguList.length;
          updatedGroups[step.babakIndex].paketSoal = `1 - ${reguCount}`;
        } else {
          updatedGroups[step.babakIndex].reguList[step.reguIndex].asalSekolah = step.finalSchool;
          updatedGroups[step.babakIndex].reguList[step.reguIndex].kecamatan = step.finalKecamatan;
          updatedGroups[step.babakIndex].reguList[step.reguIndex].rayon = step.finalRayon || '';
        }
      }
      onUpdateSemifinalGroups(updatedGroups);

      if (currentStepIndex + 1 < animationQueue.length) {
        setCurrentStepIndex((prev) => prev + 1);
      } else {
        // Selesai pengundian untuk babak ini! Berhenti!
        setTickerActive(false);
        setIsRandomizing(false);

        // Jika selesai undian paket untuk babak ini, siapkan babak berikutnya secara otomatis jika ada
        if (step.isPackage) {
          if (step.babakIndex + 1 < semifinalGroups.length) {
            const nextIdx = step.babakIndex + 1;
            setSelectedBabakIndex(nextIdx);
            // Muat peserta yang tersedia untuk babak selanjutnya
            const nextAvailable = getAvailablePesertaForBabak(nextIdx);
            setLoadedTickerSchools(nextAvailable.map((p) => p.asalSekolah.trim()).filter(Boolean));
            setActiveTickerMode('peserta');
          }
        }
      }
    }
  };

  // Instant skip button (Percepat untuk babak yang sedang diundi)
  const handleSkipAll = () => {
    sound.playFanfare();
    const updatedGroups = [...semifinalGroups];
    let isPkgStep = false;
    let targetBIdx = selectedBabakIndex;

    animationQueue.forEach((step) => {
      targetBIdx = step.babakIndex;
      if (updatedGroups[step.babakIndex] && updatedGroups[step.babakIndex].reguList[step.reguIndex]) {
        if (step.isPackage && step.finalPackage) {
          isPkgStep = true;
          const cleanPkg = step.finalPackage.replace(/^PAKET\s*/i, '').trim();
          updatedGroups[step.babakIndex].reguList[step.reguIndex].paketSoal = cleanPkg;
          const reguCount = updatedGroups[step.babakIndex].reguList.length;
          updatedGroups[step.babakIndex].paketSoal = `1 - ${reguCount}`;
        } else {
          updatedGroups[step.babakIndex].reguList[step.reguIndex].asalSekolah = step.finalSchool;
          updatedGroups[step.babakIndex].reguList[step.reguIndex].kecamatan = step.finalKecamatan;
          updatedGroups[step.babakIndex].reguList[step.reguIndex].rayon = step.finalRayon || '';
        }
      }
    });

    onUpdateSemifinalGroups(updatedGroups);
    setTickerActive(false);
    setIsRandomizing(false);

    if (isPkgStep && targetBIdx + 1 < semifinalGroups.length) {
      const nextIdx = targetBIdx + 1;
      setSelectedBabakIndex(nextIdx);
      const nextAvailable = getAvailablePesertaForBabak(nextIdx);
      setLoadedTickerSchools(nextAvailable.map((p) => p.asalSekolah.trim()).filter(Boolean));
      setActiveTickerMode('peserta');
    }
  };

  // Direct edit of Semifinal Group Slot
  const handleGroupSlotEdit = (
    babakIdx: number,
    reguIdx: number,
    field: 'asalSekolah' | 'paketSoal',
    value: string
  ) => {
    const updated = [...semifinalGroups];
    if (updated[babakIdx] && updated[babakIdx].reguList[reguIdx]) {
      if (field === 'asalSekolah') {
        updated[babakIdx].reguList[reguIdx].asalSekolah = value.toUpperCase();
        const matched = pesertaList.find(
          (p) => p.asalSekolah.trim().toUpperCase() === value.trim().toUpperCase()
        );
        if (matched) {
          updated[babakIdx].reguList[reguIdx].kecamatan = matched.kecamatan;
          updated[babakIdx].reguList[reguIdx].rayon = matched.rayon || '';
        }
      } else {
        updated[babakIdx].reguList[reguIdx].paketSoal = value.toUpperCase();
        updated[babakIdx].paketSoal = value.toUpperCase();
      }
      onUpdateSemifinalGroups(updated);
    }
  };

  const handleBabakPaketEdit = (babakIdx: number, value: string) => {
    const updated = [...semifinalGroups];
    if (updated[babakIdx]) {
      updated[babakIdx].paketSoal = value.toUpperCase();
      updated[babakIdx].reguList.forEach((r) => {
        r.paketSoal = value.toUpperCase();
      });
      onUpdateSemifinalGroups(updated);
    }
  };

  // Reset undian untuk satu babak tertentu
  const handleResetBabakSingle = (bIdx: number) => {
    sound.playClick();
    const updated = [...semifinalGroups];
    if (updated[bIdx]) {
      updated[bIdx].paketSoal = '';
      updated[bIdx].reguList = updated[bIdx].reguList.map((r) => ({
        ...r,
        asalSekolah: '',
        kecamatan: '',
        paketSoal: '',
        rayon: '',
      }));
      onUpdateSemifinalGroups(updated);
    }
    setSelectedBabakIndex(bIdx);
    handleMuatPesertaKeRunningText(bIdx);
  };

  // Reset semua hasil pengacakan
  const handleResetUndianSemifinal = () => {
    sound.playClick();
    const cleanGroups = semifinalGroups.map((group) => ({
      ...group,
      paketSoal: '',
      reguList: group.reguList.map((regu) => ({
        ...regu,
        asalSekolah: '',
        kecamatan: '',
        paketSoal: '',
        rayon: '',
      })),
    }));
    onUpdateSemifinalGroups(cleanGroups);
    setSelectedBabakIndex(0);
    setTickerActive(false);
    setIsRandomizing(false);
    handleMuatPesertaKeRunningText(0);
  };

  const currentQueueItem = animationQueue[currentStepIndex];

  // Hitung jumlah peserta yang belum terundi untuk babak yang sedang aktif
  const currentAvailablePeserta = getAvailablePesertaForBabak(selectedBabakIndex);
  const currentAvailableCount = currentAvailablePeserta.length;
  const currentTargetReguCount = semifinalGroups[selectedBabakIndex]?.reguList.length || settings.jumlahRegu || 3;

  return (
    <div className="space-y-2.5 animate-in fade-in duration-300">
      {/* Banner Semifinal */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-indigo-800/40 rounded-xl px-3.5 py-2 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm sm:text-base font-black text-white uppercase tracking-wider">
              SEMIFINAL LCC {settings.namaRayon}
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            id="btn-download-pdf-semifinal"
            onClick={() => {
              sound.playClick();
              if (onOpenPdf) {
                onOpenPdf();
              }
            }}
            className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-blue-600 via-indigo-600 to-indigo-700 hover:from-blue-500 hover:to-indigo-600 text-white font-bold text-xs uppercase tracking-wider shadow-md shadow-indigo-600/25 transition active:scale-95 flex items-center gap-1.5"
            title="Unduh / Cetak Berita Acara Hasil Undian Semifinal PDF"
          >
            <Download className="w-3.5 h-3.5 text-blue-200" />
            <span>UNDUH BERITA ACARA PDF</span>
          </button>
        </div>
      </div>

      {/* SECTION 3.1: TABEL 1 (DAFTAR PESERTA) & RINGKASAN STRUKTUR (BERDAMPINGAN & DINAMIS SESUAI TINGGI TABEL) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        {/* Kolom Kiri: TABEL 1 - DAFTAR PESERTA SEMIFINAL (Lebih Luas, 7 kolom) */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-xl shadow-md overflow-hidden flex flex-col h-full">
          <div className="px-3.5 py-2 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-950/70">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-400 font-bold text-[10px] border border-amber-500/20">
                  TABEL 1
                </span>
                <h3 className="font-bold text-xs sm:text-sm text-white uppercase tracking-wider">
                  DAFTAR PESERTA SEMIFINAL
                </h3>
              </div>
              <p className="text-[10px] text-slate-400">
                Diisi manual huruf kapital ({pesertaList.length} peserta terdaftar).
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                id="btn-reset-peserta-semifinal"
                onClick={handleResetPeserta}
                disabled={isRandomizing}
                className="px-2.5 py-1 rounded-lg bg-slate-800/90 hover:bg-red-950/60 hover:text-red-300 text-slate-300 border border-slate-700 hover:border-red-500/40 text-xs font-bold transition flex items-center gap-1 disabled:opacity-50"
                title="Hapus semua data asal sekolah dan kecamatan pada tabel peserta semifinal"
              >
                <RotateCcw className="w-3 h-3 text-red-400" />
                <span>Reset</span>
              </button>
              <button
                id="btn-add-peserta-semifinal"
                onClick={handleAddPeserta}
                disabled={isRandomizing}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition flex items-center gap-1 disabled:opacity-50"
              >
                <Plus className="w-3 h-3 text-amber-400" />
                <span>Tambah</span>
              </button>
            </div>
          </div>

          {/* Tabel Data Peserta 5 Kolom: No, Asal Sekolah, Kecamatan, Rayon, Juara Tk. Rayon */}
          <div className="overflow-x-auto flex-1">
            <table className="w-full min-w-[620px] text-left text-xs text-slate-200">
              <thead className="text-[10px] uppercase bg-slate-950/90 text-slate-400 border-b border-slate-800">
                <tr>
                  <th scope="col" className="px-2 py-1.5 w-10 text-center font-bold">
                    No
                  </th>
                  <th scope="col" className="px-2.5 py-1.5 font-bold w-[36%]">
                    Asal Sekolah
                  </th>
                  <th scope="col" className="px-2 py-1.5 font-bold w-[24%]">
                    Kecamatan
                  </th>
                  <th scope="col" className="px-2 py-1.5 font-bold w-[20%]">
                    Rayon
                  </th>
                  <th scope="col" className="px-2 py-1.5 font-bold w-[20%]">
                    Juara Tk. Rayon
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {pesertaList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-3 py-4 text-center text-slate-500 text-xs">
                      Belum ada data peserta semifinal. Klik tombol <strong>Tambah</strong> untuk mulai mengisi.
                    </td>
                  </tr>
                ) : (
                  pesertaList.map((peserta, idx) => (
                    <tr key={peserta.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="px-2 py-1 text-center font-mono font-bold text-amber-400 text-xs">
                        {peserta.no || idx + 1}
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="text"
                          value={peserta.asalSekolah}
                          onChange={(e) => handlePesertaChange(peserta.id, 'asalSekolah', e.target.value)}
                          placeholder="SMPN 1 GARUT"
                          className="w-full bg-slate-950/60 border border-slate-800 focus:border-amber-500 rounded px-2.5 py-1 text-xs sm:text-sm font-bold uppercase text-white placeholder-slate-600 focus:outline-none transition tracking-wide"
                        />
                      </td>
                      <td className="px-1.5 py-1.5">
                        <input
                          type="text"
                          value={peserta.kecamatan}
                          onChange={(e) => handlePesertaChange(peserta.id, 'kecamatan', e.target.value)}
                          placeholder="GARUT KOTA"
                          className="w-full bg-slate-950/60 border border-slate-800 focus:border-amber-500 rounded px-2 py-1 text-xs font-semibold uppercase text-slate-300 placeholder-slate-600 focus:outline-none transition"
                        />
                      </td>
                      <td className="px-1.5 py-1.5">
                        <input
                          type="text"
                          value={peserta.rayon || ''}
                          onChange={(e) => handlePesertaChange(peserta.id, 'rayon', e.target.value)}
                          placeholder="RAYON 1"
                          className="w-full bg-slate-950/60 border border-slate-800 focus:border-blue-500 rounded px-2 py-1 text-xs font-semibold uppercase text-blue-300 placeholder-slate-600 focus:outline-none transition"
                        />
                      </td>
                      <td className="px-1.5 py-1.5">
                        <input
                          type="text"
                          value={peserta.juaraRayon || ''}
                          onChange={(e) => handlePesertaChange(peserta.id, 'juaraRayon', e.target.value)}
                          placeholder="JUARA 1"
                          className="w-full bg-slate-950/60 border border-slate-800 focus:border-amber-500 rounded px-2 py-1 text-xs font-bold uppercase text-amber-300 placeholder-slate-600 focus:outline-none transition"
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Kolom Kanan: RINGKASAN FORMAT STRUKTUR SEMIFINAL TEPAT DI SAMPING KANAN (5 kolom, h-full dinamis) */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-xl shadow-md overflow-hidden flex flex-col h-full">
          <div className="px-3.5 py-2 border-b border-slate-800 flex items-center justify-between bg-slate-950/70">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
              <h3 className="font-bold text-xs sm:text-sm text-amber-400 uppercase tracking-wider">
                RINGKASAN STRUKTUR SEMIFINAL
              </h3>
            </div>
            <span className="text-[10px] font-mono text-slate-400 bg-slate-800 px-2 py-0.5 rounded">
              {semifinalGroups.length} Babak
            </span>
          </div>

          <div className="p-3 flex-1 flex flex-col justify-around gap-2.5 font-mono">
            {semifinalGroups.map((b) => (
              <div key={`summary-box-${b.babakNomor}`} className="card-ringkasan-box bg-slate-950/80 border border-slate-800/80 rounded-lg p-2.5 text-xs flex-1 flex flex-col justify-center">
                <div className="flex items-center justify-between border-b border-slate-800 pb-1.5 mb-2">
                  <span className="ringkasan-babak-title font-bold text-white uppercase text-xs sm:text-sm flex items-center gap-1.5">
                    <span className="badge-babak-number px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[11px] flex items-center justify-center font-black border border-amber-500/30">
                      BABAK {b.babakNomor}
                    </span>
                  </span>
                  <span className="ringkasan-paket-badge text-[10px] sm:text-xs font-bold text-amber-400 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20">
                    {b.paketSoal ? `PAKET: ${b.paketSoal.replace(/^PAKET\s*/i, '').trim()}` : 'PAKET: -'}
                  </span>
                </div>
                <div className="space-y-1.5 pl-0.5">
                  {b.reguList.map((r) => {
                    const displayRegu = r.reguLabel.toUpperCase().startsWith('REGU')
                      ? r.reguLabel.toUpperCase()
                      : `REGU ${r.reguLabel.toUpperCase()}`;
                    const matchedPeserta = pesertaList.find(
                      (p) =>
                        p.asalSekolah.trim() &&
                        p.asalSekolah.trim().toUpperCase() === r.asalSekolah.trim().toUpperCase()
                    );
                    const rayonVal = matchedPeserta?.rayon
                      ? matchedPeserta.rayon.replace(/^RAYON\s*/i, '').trim() || matchedPeserta.rayon
                      : r.rayon
                      ? r.rayon.replace(/^RAYON\s*/i, '').trim() || r.rayon
                      : '-';

                    return (
                      <div key={`sum-regu-${b.babakNomor}-${r.reguLabel}`} className="flex items-center justify-between gap-1.5 text-slate-300">
                        <div className="flex items-center gap-1.5 flex-1 min-w-0">
                          <span className="ringkasan-regu-label font-black text-amber-300 w-16 sm:w-20 shrink-0 text-xs sm:text-sm">
                            {displayRegu}:
                          </span>
                          <span className={`ringkasan-school-name truncate flex-1 text-xs sm:text-sm tracking-wide ${r.asalSekolah ? 'text-white font-bold' : 'text-slate-500 italic'}`}>
                            {r.asalSekolah || '(Belum Ada)'}
                          </span>
                        </div>
                        {/* Rayon (R) Indicator */}
                        <span
                          title={`Rayon: ${matchedPeserta?.rayon || r.rayon || '-'}`}
                          className="badge-rayon-val text-[10px] sm:text-[11px] font-bold text-blue-300 bg-blue-950/80 border border-blue-800/80 w-6 h-6 rounded shrink-0 flex items-center justify-center text-center"
                        >
                          {rayonVal}
                        </span>
                        {/* Paket Indicator */}
                        <span
                          title="Paket Soal"
                          className="ringkasan-paket-indicator text-[10px] sm:text-[11px] font-bold text-slate-400 bg-slate-900 border border-slate-800 min-w-[20px] h-6 px-1 rounded shrink-0 flex items-center justify-center text-center"
                        >
                          {r.paketSoal ? r.paketSoal.replace(/^PAKET\s*/i, '').trim() : (b.paketSoal ? b.paketSoal.replace(/^PAKET\s*/i, '').trim() : '-')}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* SECTION 3.2: TABEL 2 - ACAK BABAK + REGU + PAKET SOAL (HASIL PENGACAKAN) */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl shadow-md overflow-hidden">
        {/* Header Tabel 2 */}
        <div className="px-3.5 py-2 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-slate-950/80">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-black text-[10px] border border-emerald-500/20">
                TABEL 2
              </span>
              <h3 className="font-black text-xs sm:text-sm text-white uppercase tracking-wider">
                ACAK BABAK + REGU + PAKET SOAL
              </h3>
            </div>
            <p className="text-[10px] text-slate-400 mt-0.5">
              Pengundian bertahap per babak ({semifinalGroups.length} Babak × {settings.jumlahRegu} Regu). Target aktif: <strong className="text-amber-300 uppercase font-black">BABAK {selectedBabakIndex + 1}</strong> ({activeTickerMode === 'paket' ? 'Paket Soal' : 'Peserta / Regu'}).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              id="btn-muat-peserta-ke-running-text"
              onClick={() => handleMuatPesertaKeRunningText()}
              disabled={isRandomizing}
              className={`px-3 py-1.5 rounded-lg font-black text-xs uppercase tracking-wider transition shadow-md flex items-center gap-1.5 active:scale-95 ${
                activeTickerMode === 'peserta' && !tickerActive
                  ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 ring-2 ring-amber-400/50 shadow-amber-500/20'
                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
              } disabled:opacity-50`}
              title="Aktifkan mode undian peserta untuk babak yang dipilih & muat nama sekolah yang belum terundi"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Acak Babak + Regu</span>
            </button>
            <button
              id="btn-mode-acak-paket-soal"
              onClick={() => handleTampilkanModePaketSoal()}
              disabled={isRandomizing}
              className={`px-3 py-1.5 rounded-lg font-black text-xs uppercase tracking-wider transition shadow-md flex items-center gap-1.5 active:scale-95 ${
                activeTickerMode === 'paket' && !tickerActive
                  ? 'bg-indigo-500 hover:bg-indigo-400 text-white ring-2 ring-indigo-400/50 shadow-indigo-500/20'
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white'
              } disabled:opacity-50`}
              title="Aktifkan mode undian paket soal (1, 2, 3, dst.) untuk babak yang dipilih"
            >
              <Package className="w-3.5 h-3.5" />
              <span>Acak Paket Soal</span>
            </button>
            <button
              onClick={handleResetUndianSemifinal}
              disabled={isRandomizing}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-red-950/70 text-slate-300 hover:text-red-300 border border-slate-700 hover:border-red-500/40 font-bold text-xs uppercase tracking-wider transition shadow-sm flex items-center gap-1 disabled:opacity-50"
              title="Reset seluruh hasil pengacakan semua babak, regu, dan paket soal"
            >
              <RotateCcw className="w-3 h-3 text-red-400" />
              <span>Reset Semua</span>
            </button>
          </div>
        </div>

        {/* Babak Selection Tabs Bar */}
        <div className="px-3.5 py-2 bg-slate-950/60 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-mono text-slate-400 uppercase font-bold mr-1">
              Pilih Babak:
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {semifinalGroups.map((bg, idx) => {
                const isSelected = selectedBabakIndex === idx;
                const isSchoolsFilled = bg.reguList.every((r) => r.asalSekolah && r.asalSekolah.trim());
                const isPaketFilled = bg.reguList.every((r) => r.paketSoal && r.paketSoal.trim());
                const isAllComplete = isSchoolsFilled && isPaketFilled;

                return (
                  <button
                    key={`tab-babak-${idx}`}
                    onClick={() => {
                      if (!isRandomizing) {
                        sound.playClick();
                        setSelectedBabakIndex(idx);
                        if (activeTickerMode === 'peserta') {
                          handleMuatPesertaKeRunningText(idx);
                        }
                      }
                    }}
                    disabled={isRandomizing}
                    className={`px-3 py-1 rounded-lg text-xs font-black uppercase tracking-wider transition flex items-center gap-1.5 border ${
                      isSelected
                        ? 'bg-blue-600 text-white border-blue-400 shadow-md shadow-blue-500/30 ring-1 ring-blue-400'
                        : isAllComplete
                        ? 'bg-slate-800/90 text-emerald-300 border-emerald-500/40 hover:bg-slate-800'
                        : 'bg-slate-900 text-slate-400 border-slate-800 hover:bg-slate-850 hover:text-slate-200'
                    } disabled:opacity-50`}
                  >
                    <span>BABAK {bg.babakNomor}</span>
                    {isAllComplete ? (
                      <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-1 py-0.2 rounded font-mono font-bold">
                        ✓ LENGKAP
                      </span>
                    ) : isSchoolsFilled ? (
                      <span className="text-[10px] bg-amber-500/20 text-amber-300 px-1 py-0.2 rounded font-mono font-bold">
                        REGU: ✓
                      </span>
                    ) : (
                      <span className="text-[10px] bg-slate-800 text-slate-400 px-1 py-0.2 rounded font-mono">
                        KOSONG
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="text-[11px] font-mono text-slate-400 flex items-center gap-2">
            <span>
              Sisa Peserta Tersedia: <strong className="text-amber-300 font-bold">{currentAvailableCount}</strong> Sekolah
            </span>
          </div>
        </div>

        {/* LAYOUT: BABAK 1 & 2 (ATAS) -> KOTAK ANIMASI RUNNING TEXT (TENGAH) -> BABAK 3 & 4 (BAWAH) */}
        <div className="p-3 sm:p-3.5 space-y-3">
          {/* BARIS 1: BABAK 1 dan BABAK 2 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-3.5">
            {semifinalGroups.slice(0, 2).map((babak, bIdx) => {
              const isTargetActive = selectedBabakIndex === bIdx;
              const matchedPesertaList = pesertaList;

              return (
                <div
                  key={`babak-${babak.babakNomor}`}
                  className={`card-babak bg-slate-950 border-2 rounded-xl overflow-hidden shadow-md flex flex-col transition-all ${
                    isTargetActive
                      ? 'border-amber-400/80 ring-2 ring-amber-400/30 shadow-amber-500/10'
                      : 'border-slate-800/90'
                  }`}
                >
                  {/* Header Babak: BABAK 1 / BABAK 2 */}
                  <div className={`card-babak-header px-3 py-2 border-b flex items-center justify-between ${
                    isTargetActive
                      ? 'bg-gradient-to-r from-amber-950/60 via-slate-900 to-amber-950/60 border-amber-500/40'
                      : 'bg-gradient-to-r from-slate-900 via-slate-850 to-slate-900 border-slate-800'
                  }`}>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => {
                          if (!isRandomizing) {
                            sound.playClick();
                            setSelectedBabakIndex(bIdx);
                            handleMuatPesertaKeRunningText(bIdx);
                          }
                        }}
                        className={`badge-babak-title px-2.5 py-1 rounded-md font-black text-xs sm:text-sm flex items-center justify-center border shadow-xs uppercase tracking-wider transition ${
                          isTargetActive
                            ? 'bg-amber-400 text-slate-950 border-amber-300 font-black'
                            : 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
                        }`}
                        title="Klik untuk memilih babak ini sebagai target undian aktif"
                      >
                        BABAK {babak.babakNomor}
                      </button>

                      {isTargetActive && (
                        <span className="text-[9px] font-black uppercase text-amber-400 bg-amber-500/20 px-1.5 py-0.5 rounded border border-amber-500/30 animate-pulse">
                          TARGET
                        </span>
                      )}
                    </div>

                    {/* Paket Soal Header Tag & Quick Babak Reset */}
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] sm:text-xs font-bold text-slate-300 uppercase">Paket:</span>
                      <input
                        type="text"
                        value={babak.paketSoal ? babak.paketSoal.replace(/^PAKET\s*/i, '').trim() : ''}
                        onChange={(e) => handleBabakPaketEdit(bIdx, e.target.value)}
                        placeholder="1 - 3"
                        className="bg-slate-900 border border-slate-700 text-amber-300 text-xs sm:text-sm font-black px-1.5 py-0.5 rounded text-center uppercase focus:outline-none focus:border-amber-400 w-16 shadow-inner"
                      />
                      <button
                        onClick={() => handleResetBabakSingle(bIdx)}
                        disabled={isRandomizing}
                        className="text-slate-400 hover:text-red-400 p-1 rounded hover:bg-slate-800 transition disabled:opacity-50"
                        title={`Kosongkan hasil undian BABAK ${babak.babakNomor}`}
                      >
                        <RotateCcw className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* Sub-header Kolom: REGU | ASAL SEKOLAH | RAYON | PAKET */}
                  <div className="px-2.5 py-1 bg-slate-900/80 border-b border-slate-800/80 flex items-center justify-between text-[10px] font-black text-slate-400 uppercase tracking-wider">
                    <span className="w-7 sm:w-8 text-center">Regu</span>
                    <span className="flex-1 px-2">Asal Sekolah</span>
                    <span className="w-12 sm:w-14 text-center text-blue-400" title="Rayon">Rayon</span>
                    <span className="w-10 sm:w-12 text-center text-indigo-300" title="Paket Soal">Paket</span>
                  </div>

                  {/* Regu Items in Table Proposional & Rapat */}
                  <div className="p-1.5 sm:p-2 space-y-1 sm:space-y-1.5 flex-1 flex flex-col justify-center">
                    {babak.reguList.map((regu, rIdx) => {
                      const letterOnly = regu.reguLabel.replace(/^REGU\s*/i, '').trim() || String.fromCharCode(65 + rIdx);
                      const matchedPeserta = matchedPesertaList.find(
                        (p) =>
                          p.asalSekolah.trim() &&
                          p.asalSekolah.trim().toUpperCase() === regu.asalSekolah.trim().toUpperCase()
                      );
                      const rayonVal = matchedPeserta?.rayon
                        ? matchedPeserta.rayon.replace(/^RAYON\s*/i, '').trim() || matchedPeserta.rayon
                        : regu.rayon
                        ? regu.rayon.replace(/^RAYON\s*/i, '').trim() || regu.rayon
                        : '-';

                      return (
                        <div
                          key={`b-${bIdx}-r-${rIdx}`}
                          className={`px-1.5 py-0.5 sm:px-2 sm:py-0.5 rounded-md border flex items-center justify-between gap-1 sm:gap-1.5 transition ${
                            regu.asalSekolah
                              ? 'bg-slate-900/90 border-slate-700/90 shadow-sm ring-1 ring-white/5'
                              : 'bg-slate-900/30 border-slate-800/70 border-dashed'
                          }`}
                        >
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="badge-regu-label w-6 h-6 sm:w-6.5 sm:h-6.5 text-xs font-black rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/40 uppercase flex items-center justify-center shadow-xs">
                              {letterOnly}
                            </span>
                            <span className="text-slate-500 font-bold text-xs">:</span>
                          </div>

                          <div className="flex-1 min-w-0">
                            <input
                              type="text"
                              value={regu.asalSekolah}
                              onChange={(e) => handleGroupSlotEdit(bIdx, rIdx, 'asalSekolah', e.target.value)}
                              placeholder="[Belum Terundi]"
                              className={`w-full bg-transparent text-xs sm:text-sm font-bold uppercase focus:outline-none focus:bg-slate-950 px-1.5 py-0.5 rounded transition tracking-wide ${
                                regu.asalSekolah ? 'text-white' : 'text-slate-500 italic text-xs'
                              }`}
                            />
                          </div>

                          <div className="shrink-0 text-center flex items-center justify-center">
                            <span
                              title={matchedPeserta?.rayon ? `Rayon: ${matchedPeserta.rayon}` : 'Rayon'}
                              className="badge-rayon-val text-xs font-black min-w-[26px] sm:min-w-[30px] h-6 sm:h-6.5 px-1.5 rounded-md bg-blue-950/90 text-blue-300 border border-blue-500/50 shadow-sm flex items-center justify-center text-center whitespace-nowrap"
                            >
                              {rayonVal}
                            </span>
                          </div>

                          <div className="shrink-0 text-center flex items-center justify-center">
                            <span
                              title="Paket Soal"
                              className="badge-paket-indicator text-xs font-black min-w-[24px] sm:min-w-[28px] h-6 sm:h-6.5 px-1.5 rounded-md bg-indigo-950 text-indigo-200 border border-indigo-500/50 shadow-sm uppercase flex items-center justify-center text-center whitespace-nowrap"
                            >
                              {regu.paketSoal ? regu.paketSoal.replace(/^PAKET\s*/i, '').trim() : (babak.paketSoal ? babak.paketSoal.replace(/^PAKET\s*/i, '').trim() : '-')}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* KOTAK ANIMASI RUNNING TEXT (TERLETAK DI TENGAH-TENGAH: DI BAWAH BABAK 1 & 2, DI ATAS BABAK 3 & 4) */}
          <div className="my-1">
            <RouletteTicker
              isActive={tickerActive && !!currentQueueItem}
              targetSlotLabel={
                currentQueueItem?.targetSlotLabel ||
                `BABAK ${selectedBabakIndex + 1} (${activeTickerMode === 'paket' ? 'PAKET SOAL' : 'PESERTA / REGU'})`
              }
              tickerMode={currentQueueItem?.isPackage ? 'paket' : activeTickerMode}
              itemsPool={
                currentQueueItem?.isPackage
                  ? (currentQueueItem.packagePool && currentQueueItem.packagePool.length > 0
                      ? currentQueueItem.packagePool
                      : Array.from({ length: currentTargetReguCount }, (_, i) => `${i + 1}`))
                  : (activeTickerMode === 'paket'
                      ? Array.from({ length: currentTargetReguCount }, (_, i) => `${i + 1}`)
                      : (loadedTickerSchools.length > 0
                          ? loadedTickerSchools
                          : currentAvailablePeserta.map((p) => p.asalSekolah.trim()).filter(Boolean)))
              }
              finalItem={
                currentQueueItem
                  ? (currentQueueItem.isPackage
                      ? (currentQueueItem.finalPackage?.replace(/^PAKET\s*/i, '').trim() || '1')
                      : currentQueueItem.finalSchool)
                  : ''
              }
              totalDurationSec={settings.durasiAcak}
              currentStep={currentStepIndex + 1}
              totalSteps={animationQueue.length || 1}
              onStepComplete={handleRouletteStepComplete}
              onSkipAll={handleSkipAll}
              onReset={handleResetTickerOnly}
              onStart={handleStartPengacakan}
            />
          </div>

          {/* BARIS 2: BABAK 3 dan BABAK 4 (DAN BABAK LAINNYA JIKA ADA) */}
          {semifinalGroups.length > 2 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-3.5">
              {semifinalGroups.slice(2).map((babak, offsetIdx) => {
                const bIdx = offsetIdx + 2;
                const isTargetActive = selectedBabakIndex === bIdx;
                const matchedPesertaList = pesertaList;

                return (
                  <div
                    key={`babak-${babak.babakNomor}`}
                    className={`card-babak bg-slate-950 border-2 rounded-xl overflow-hidden shadow-md flex flex-col transition-all ${
                      isTargetActive
                        ? 'border-amber-400/80 ring-2 ring-amber-400/30 shadow-amber-500/10'
                        : 'border-slate-800/90'
                    }`}
                  >
                    {/* Header Babak: BABAK 3 / BABAK 4 */}
                    <div className={`card-babak-header px-3 py-2 border-b flex items-center justify-between ${
                      isTargetActive
                        ? 'bg-gradient-to-r from-amber-950/60 via-slate-900 to-amber-950/60 border-amber-500/40'
                        : 'bg-gradient-to-r from-slate-900 via-slate-850 to-slate-900 border-slate-800'
                    }`}>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => {
                            if (!isRandomizing) {
                              sound.playClick();
                              setSelectedBabakIndex(bIdx);
                              handleMuatPesertaKeRunningText(bIdx);
                            }
                          }}
                          className={`badge-babak-title px-2.5 py-1 rounded-md font-black text-xs sm:text-sm flex items-center justify-center border shadow-xs uppercase tracking-wider transition ${
                            isTargetActive
                              ? 'bg-amber-400 text-slate-950 border-amber-300 font-black'
                              : 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
                          }`}
                          title="Klik untuk memilih babak ini sebagai target undian aktif"
                        >
                          BABAK {babak.babakNomor}
                        </button>

                        {isTargetActive && (
                          <span className="text-[9px] font-black uppercase text-amber-400 bg-amber-500/20 px-1.5 py-0.5 rounded border border-amber-500/30 animate-pulse">
                            TARGET
                          </span>
                        )}
                      </div>

                      {/* Paket Soal Header Tag & Quick Babak Reset */}
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] sm:text-xs font-bold text-slate-300 uppercase">Paket:</span>
                        <input
                          type="text"
                          value={babak.paketSoal ? babak.paketSoal.replace(/^PAKET\s*/i, '').trim() : ''}
                          onChange={(e) => handleBabakPaketEdit(bIdx, e.target.value)}
                          placeholder="1 - 3"
                          className="bg-slate-900 border border-slate-700 text-amber-300 text-xs sm:text-sm font-black px-1.5 py-0.5 rounded text-center uppercase focus:outline-none focus:border-amber-400 w-16 shadow-inner"
                        />
                        <button
                          onClick={() => handleResetBabakSingle(bIdx)}
                          disabled={isRandomizing}
                          className="text-slate-400 hover:text-red-400 p-1 rounded hover:bg-slate-800 transition disabled:opacity-50"
                          title={`Kosongkan hasil undian BABAK ${babak.babakNomor}`}
                        >
                          <RotateCcw className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    {/* Sub-header Kolom: REGU | ASAL SEKOLAH | RAYON | PAKET */}
                    <div className="px-2.5 py-1 bg-slate-900/80 border-b border-slate-800/80 flex items-center justify-between text-[10px] font-black text-slate-400 uppercase tracking-wider">
                      <span className="w-7 sm:w-8 text-center">Regu</span>
                      <span className="flex-1 px-2">Asal Sekolah</span>
                      <span className="w-12 sm:w-14 text-center text-blue-400" title="Rayon">Rayon</span>
                      <span className="w-10 sm:w-12 text-center text-indigo-300" title="Paket Soal">Paket</span>
                    </div>

                    {/* Regu Items in Table Proposional & Rapat */}
                    <div className="p-1.5 sm:p-2 space-y-1 sm:space-y-1.5 flex-1 flex flex-col justify-center">
                      {babak.reguList.map((regu, rIdx) => {
                        const letterOnly = regu.reguLabel.replace(/^REGU\s*/i, '').trim() || String.fromCharCode(65 + rIdx);
                        const matchedPeserta = matchedPesertaList.find(
                          (p) =>
                            p.asalSekolah.trim() &&
                            p.asalSekolah.trim().toUpperCase() === regu.asalSekolah.trim().toUpperCase()
                        );
                        const rayonVal = matchedPeserta?.rayon
                          ? matchedPeserta.rayon.replace(/^RAYON\s*/i, '').trim() || matchedPeserta.rayon
                          : regu.rayon
                          ? regu.rayon.replace(/^RAYON\s*/i, '').trim() || regu.rayon
                          : '-';

                        return (
                          <div
                            key={`b-${bIdx}-r-${rIdx}`}
                            className={`px-1.5 py-0.5 sm:px-2 sm:py-0.5 rounded-md border flex items-center justify-between gap-1 sm:gap-1.5 transition ${
                              regu.asalSekolah
                                ? 'bg-slate-900/90 border-slate-700/90 shadow-sm ring-1 ring-white/5'
                                : 'bg-slate-900/30 border-slate-800/70 border-dashed'
                            }`}
                          >
                            <div className="flex items-center gap-1 shrink-0">
                              <span className="badge-regu-label w-6 h-6 sm:w-6.5 sm:h-6.5 text-xs font-black rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/40 uppercase flex items-center justify-center shadow-xs">
                                {letterOnly}
                              </span>
                              <span className="text-slate-500 font-bold text-xs">:</span>
                            </div>

                            <div className="flex-1 min-w-0">
                              <input
                                type="text"
                                value={regu.asalSekolah}
                                onChange={(e) => handleGroupSlotEdit(bIdx, rIdx, 'asalSekolah', e.target.value)}
                                placeholder="[Belum Terundi]"
                                className={`w-full bg-transparent text-xs sm:text-sm font-bold uppercase focus:outline-none focus:bg-slate-950 px-1.5 py-0.5 rounded transition tracking-wide ${
                                  regu.asalSekolah ? 'text-white' : 'text-slate-500 italic text-xs'
                                }`}
                              />
                            </div>

                            <div className="shrink-0 text-center flex items-center justify-center">
                              <span
                                title={matchedPeserta?.rayon ? `Rayon: ${matchedPeserta.rayon}` : 'Rayon'}
                                className="badge-rayon-val text-xs font-black min-w-[26px] sm:min-w-[30px] h-6 sm:h-6.5 px-1.5 rounded-md bg-blue-950/90 text-blue-300 border border-blue-500/50 shadow-sm flex items-center justify-center text-center whitespace-nowrap"
                              >
                                {rayonVal}
                              </span>
                            </div>

                            <div className="shrink-0 text-center flex items-center justify-center">
                              <span
                                title="Paket Soal"
                                className="badge-paket-indicator text-xs font-black min-w-[24px] sm:min-w-[28px] h-6 sm:h-6.5 px-1.5 rounded-md bg-indigo-950 text-indigo-200 border border-indigo-500/50 shadow-sm uppercase flex items-center justify-center text-center whitespace-nowrap"
                              >
                                {regu.paketSoal ? regu.paketSoal.replace(/^PAKET\s*/i, '').trim() : (babak.paketSoal ? babak.paketSoal.replace(/^PAKET\s*/i, '').trim() : '-')}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
