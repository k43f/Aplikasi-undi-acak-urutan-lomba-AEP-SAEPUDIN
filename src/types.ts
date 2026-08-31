export interface AppSettings {
  namaRayon: string;
  jumlahPeserta: number;
  jumlahBabak: number;
  jumlahRegu: number;
  jumlahPaketSoal: number;
  durasiAcak: number; // in seconds: 5, 10, 15, 20
  judulLomba: string;
  soundEnabled: boolean;
  theme?: 'standard' | 'navy' | 'gold' | 'emerald' | 'light';
}

export interface Peserta {
  id: string;
  no: number;
  asalSekolah: string;
  kecamatan: string;
  rayon?: string;
  juaraRayon?: string;
}

export interface JuaraFinal {
  id: string;
  juara: string; // "JUARA 1", "JUARA 2", "JUARA 3", "HARAPAN 1"
  asalSekolah: string;
  kecamatan: string;
  rayon?: string;
  skorTotal?: string;
}

export interface SemifinalBabakGroup {
  babakNomor: number;
  paketSoal: string;
  reguList: {
    reguLabel: string; // "REGU A", "REGU B", "REGU C", etc.
    pesertaId?: string;
    asalSekolah: string;
    kecamatan: string;
    paketSoal?: string;
    rayon?: string;
  }[];
}

export interface FinalGroupSlot {
  id: string;
  reguLabel: string; // "REGU A", "REGU B", "REGU C", etc.
  asalSekolah: string;
  kecamatan: string;
  rayon?: string;
  paketSoal: string;
}

export type ActiveTab = 'semifinal' | 'final' | 'all';
