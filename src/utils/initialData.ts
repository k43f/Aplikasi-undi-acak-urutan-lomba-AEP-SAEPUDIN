import { AppSettings, Peserta, JuaraFinal, SemifinalBabakGroup, FinalGroupSlot } from '../types';

export const DEFAULT_SETTINGS: AppSettings = {
  namaRayon: 'RAYON 1',
  jumlahPeserta: 9,
  jumlahBabak: 3,
  jumlahRegu: 3,
  jumlahPaketSoal: 5,
  durasiAcak: 10,
  judulLomba: 'LOMBA CERDAS CERMAT',
  soundEnabled: true,
  theme: 'standard',
};

export const INITIAL_PESERTA_SEMIFINAL: Peserta[] = [
  { id: 'semi-1', no: 1, asalSekolah: 'SMPN 1 GARUT', kecamatan: 'GARUT KOTA', rayon: 'RAYON 1', juaraRayon: 'JUARA 1' },
  { id: 'semi-2', no: 2, asalSekolah: 'SMPN 2 GARUT', kecamatan: 'GARUT KOTA', rayon: 'RAYON 1', juaraRayon: 'JUARA 2' },
  { id: 'semi-3', no: 3, asalSekolah: 'SMPN 1 TAROGONG KIDUL', kecamatan: 'TAROGONG KIDUL', rayon: 'RAYON 1', juaraRayon: 'JUARA 3' },
  { id: 'semi-4', no: 4, asalSekolah: 'SMPN 2 TAROGONG KIDUL', kecamatan: 'TAROGONG KIDUL', rayon: 'RAYON 2', juaraRayon: 'JUARA 1' },
  { id: 'semi-5', no: 5, asalSekolah: 'SMPN 1 TAROGONG KALER', kecamatan: 'TAROGONG KALER', rayon: 'RAYON 2', juaraRayon: 'JUARA 2' },
  { id: 'semi-6', no: 6, asalSekolah: 'SMPN 1 KARANGPAWITAN', kecamatan: 'KARANGPAWITAN', rayon: 'RAYON 2', juaraRayon: 'JUARA 3' },
  { id: 'semi-7', no: 7, asalSekolah: 'SMPN 1 CILAWU', kecamatan: 'CILAWU', rayon: 'RAYON 3', juaraRayon: 'JUARA 1' },
  { id: 'semi-8', no: 8, asalSekolah: 'SMPN 1 BANYURESMI', kecamatan: 'BANYURESMI', rayon: 'RAYON 3', juaraRayon: 'JUARA 2' },
  { id: 'semi-9', no: 9, asalSekolah: 'SMPN 1 SAMARANG', kecamatan: 'SAMARANG', rayon: 'RAYON 3', juaraRayon: 'JUARA 3' },
];

export const INITIAL_JUARA_FINAL: JuaraFinal[] = [
  { id: 'juara-1', juara: 'JUARA 1', asalSekolah: '', kecamatan: '', rayon: '', skorTotal: '' },
  { id: 'juara-2', juara: 'JUARA 2', asalSekolah: '', kecamatan: '', rayon: '', skorTotal: '' },
  { id: 'juara-3', juara: 'JUARA 3', asalSekolah: '', kecamatan: '', rayon: '', skorTotal: '' },
  { id: 'juara-4', juara: 'HARAPAN 1', asalSekolah: '', kecamatan: '', rayon: '', skorTotal: '' },
  { id: 'juara-5', juara: 'HARAPAN 2', asalSekolah: '', kecamatan: '', rayon: '', skorTotal: '' },
  { id: 'juara-6', juara: 'HARAPAN 3', asalSekolah: '', kecamatan: '', rayon: '', skorTotal: '' },
];

export const INITIAL_PESERTA_FINAL: Peserta[] = [
  { id: 'final-1', no: 1, asalSekolah: 'SMPN 1 GARUT', kecamatan: 'GARUT KOTA', rayon: 'RAYON 1' },
  { id: 'final-2', no: 2, asalSekolah: 'SMPN 1 TAROGONG KIDUL', kecamatan: 'TAROGONG KIDUL', rayon: 'RAYON 2' },
  { id: 'final-3', no: 3, asalSekolah: 'SMPN 1 KARANGPAWITAN', kecamatan: 'KARANGPAWITAN', rayon: 'RAYON 3' },
];

export const generateEmptySemifinalGroups = (babakCount: number, reguCount: number): SemifinalBabakGroup[] => {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const groups: SemifinalBabakGroup[] = [];

  for (let b = 1; b <= babakCount; b++) {
    const reguList = [];
    for (let r = 0; r < reguCount; r++) {
      const reguLabel = `REGU ${letters[r] || (r + 1)}`;
      reguList.push({
        reguLabel,
        asalSekolah: '',
        kecamatan: '',
        paketSoal: '',
      });
    }
    groups.push({
      babakNomor: b,
      paketSoal: '',
      reguList,
    });
  }

  return groups;
};

export const generateEmptyFinalGroups = (reguCount: number): FinalGroupSlot[] => {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const slots: FinalGroupSlot[] = [];

  for (let r = 0; r < reguCount; r++) {
    const reguLabel = `REGU ${letters[r] || (r + 1)}`;
    slots.push({
      id: `final-slot-${r}`,
      reguLabel,
      asalSekolah: '',
      kecamatan: '',
      rayon: '',
      paketSoal: '',
    });
  }

  return slots;
};
