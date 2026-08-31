import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { SemifinalSection } from './components/SemifinalSection';
import { FinalSection } from './components/FinalSection';
import { Footer } from './components/Footer';
import { SettingsModal } from './components/SettingsModal';
import { ResetConfirmModal } from './components/ResetConfirmModal';
import { PdfExportModal } from './components/PdfExportModal';
import {
  AppSettings,
  Peserta,
  JuaraFinal,
  SemifinalBabakGroup,
  FinalGroupSlot,
  ActiveTab,
} from './types';
import {
  DEFAULT_SETTINGS,
  INITIAL_PESERTA_SEMIFINAL,
  INITIAL_JUARA_FINAL,
  INITIAL_PESERTA_FINAL,
  generateEmptySemifinalGroups,
  generateEmptyFinalGroups,
} from './utils/initialData';
import { sound } from './utils/audio';

export default function App() {
  // Settings State
  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const saved = localStorage.getItem('lcc_settings_v1');
      if (saved) return JSON.parse(saved);
    } catch {}
    return DEFAULT_SETTINGS;
  });

  // Peserta Semifinal (Tabel 1 Semifinal)
  const [pesertaList, setPesertaList] = useState<Peserta[]>(() => {
    try {
      const saved = localStorage.getItem('lcc_peserta_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((p: any, idx: number) => ({
            id: p.id || `semi-${idx + 1}`,
            no: p.no || idx + 1,
            asalSekolah: p.asalSekolah || '',
            kecamatan: p.kecamatan || '',
            rayon: p.rayon !== undefined ? p.rayon : '',
            juaraRayon: p.juaraRayon !== undefined ? p.juaraRayon : '',
          }));
        }
      }
    } catch {}
    return INITIAL_PESERTA_SEMIFINAL;
  });

  // Semifinal Groups (Tabel 2 Semifinal)
  const [semifinalGroups, setSemifinalGroups] = useState<SemifinalBabakGroup[]>(() => {
    try {
      const saved = localStorage.getItem('lcc_semifinal_groups_v1');
      if (saved) return JSON.parse(saved);
    } catch {}
    return generateEmptySemifinalGroups(DEFAULT_SETTINGS.jumlahBabak, DEFAULT_SETTINGS.jumlahRegu);
  });

  // Juara Final (Tabel 1 Final) - Dipatenkan tepat 6 peringkat
  const [juaraList, setJuaraList] = useState<JuaraFinal[]>(() => {
    const standardRanks = ['JUARA 1', 'JUARA 2', 'JUARA 3', 'HARAPAN 1', 'HARAPAN 2', 'HARAPAN 3'];
    try {
      const saved = localStorage.getItem('lcc_juara_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return standardRanks.map((rank, idx) => {
            const found = parsed.find(
              (p: any) => p && (p.juara === rank || p.id === `juara-${idx + 1}`)
            );
            return {
              id: `juara-${idx + 1}`,
              juara: rank,
              asalSekolah: found?.asalSekolah || '',
              kecamatan: found?.kecamatan || '',
              rayon: found?.rayon !== undefined ? found.rayon : '',
              skorTotal: found?.skorTotal || '',
            };
          });
        }
      }
    } catch {}
    return INITIAL_JUARA_FINAL;
  });

  // Peserta Final (Tabel 2 Final)
  const [pesertaFinalList, setPesertaFinalList] = useState<Peserta[]>(() => {
    try {
      const saved = localStorage.getItem('lcc_peserta_final_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((p: any, idx: number) => ({
            id: p.id || `final-${idx + 1}`,
            no: p.no || idx + 1,
            asalSekolah: p.asalSekolah || '',
            kecamatan: p.kecamatan || '',
            rayon: p.rayon !== undefined ? p.rayon : '',
          }));
        }
      }
    } catch {}
    return INITIAL_PESERTA_FINAL;
  });

  // Final Group Slots (Tabel 3 Final)
  const [finalGroupSlots, setFinalGroupSlots] = useState<FinalGroupSlot[]>(() => {
    try {
      const saved = localStorage.getItem('lcc_final_slots_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((s: any, idx: number) => ({
            id: s.id || `final-slot-${idx}`,
            reguLabel: s.reguLabel || `REGU ${String.fromCharCode(65 + idx)}`,
            asalSekolah: s.asalSekolah || '',
            kecamatan: s.kecamatan || '',
            rayon: s.rayon !== undefined ? s.rayon : '',
            paketSoal: s.paketSoal || '',
          }));
        }
      }
    } catch {}
    return generateEmptyFinalGroups(DEFAULT_SETTINGS.jumlahRegu);
  });

  // UI States
  const [activeTab, setActiveTab] = useState<ActiveTab>('semifinal');
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isResetOpen, setIsResetOpen] = useState<boolean>(false);
  const [isPdfOpen, setIsPdfOpen] = useState<boolean>(false);
  const [isRandomizing, setIsRandomizing] = useState<boolean>(false);

  // Sync sound settings
  useEffect(() => {
    sound.setMuted(!settings.soundEnabled);
  }, [settings.soundEnabled]);

  // Persist State to LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem('lcc_settings_v1', JSON.stringify(settings));
    } catch {}
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem('lcc_peserta_v1', JSON.stringify(pesertaList));
    } catch {}
  }, [pesertaList]);

  useEffect(() => {
    try {
      localStorage.setItem('lcc_semifinal_groups_v1', JSON.stringify(semifinalGroups));
    } catch {}
  }, [semifinalGroups]);

  useEffect(() => {
    try {
      localStorage.setItem('lcc_juara_v1', JSON.stringify(juaraList));
    } catch {}
  }, [juaraList]);

  useEffect(() => {
    try {
      localStorage.setItem('lcc_peserta_final_v1', JSON.stringify(pesertaFinalList));
    } catch {}
  }, [pesertaFinalList]);

  useEffect(() => {
    try {
      localStorage.setItem('lcc_final_slots_v1', JSON.stringify(finalGroupSlots));
    } catch {}
  }, [finalGroupSlots]);

  // Settings Save Handler
  const handleSaveSettings = (newSettings: AppSettings) => {
    setSettings(newSettings);

    // If jumlahPeserta changed, adjust peserta list rows
    if (newSettings.jumlahPeserta !== pesertaList.length) {
      if (newSettings.jumlahPeserta > pesertaList.length) {
        const additional: Peserta[] = Array.from(
          { length: newSettings.jumlahPeserta - pesertaList.length },
          (_, i) => ({
            id: `semi-${Date.now()}-${pesertaList.length + i + 1}`,
            no: pesertaList.length + i + 1,
            asalSekolah: '',
            kecamatan: '',
            rayon: '',
            juaraRayon: '',
          })
        );
        setPesertaList([...pesertaList, ...additional]);
      }
    }

    // If babak or regu count changed, adjust semifinal group slots while keeping existing data
    if (
      newSettings.jumlahBabak !== settings.jumlahBabak ||
      newSettings.jumlahRegu !== settings.jumlahRegu
    ) {
      const freshGroups = generateEmptySemifinalGroups(
        newSettings.jumlahBabak,
        newSettings.jumlahRegu
      );
      // Migrate existing filled slots where possible
      freshGroups.forEach((newBabak, bIdx) => {
        const oldBabak = semifinalGroups[bIdx];
        if (oldBabak) {
          newBabak.paketSoal = oldBabak.paketSoal;
          newBabak.reguList.forEach((newRegu, rIdx) => {
            const oldRegu = oldBabak.reguList[rIdx];
            if (oldRegu) {
              newRegu.asalSekolah = oldRegu.asalSekolah;
              newRegu.kecamatan = oldRegu.kecamatan;
              newRegu.paketSoal = oldRegu.paketSoal;
            }
          });
        }
      });
      setSemifinalGroups(freshGroups);

      // Adjust Final Group Slots
      const freshFinalSlots = generateEmptyFinalGroups(newSettings.jumlahRegu);
      freshFinalSlots.forEach((slot, idx) => {
        if (finalGroupSlots[idx]) {
          slot.asalSekolah = finalGroupSlots[idx].asalSekolah;
          slot.kecamatan = finalGroupSlots[idx].kecamatan;
          slot.paketSoal = finalGroupSlots[idx].paketSoal;
        }
      });
      setFinalGroupSlots(freshFinalSlots);
    }
  };

  // Reset Handlers
  const handleResetResultsOnly = () => {
    // Clear results from Semifinal
    const cleanSemifinal = generateEmptySemifinalGroups(settings.jumlahBabak, settings.jumlahRegu);
    setSemifinalGroups(cleanSemifinal);

    // Clear results from Final Table 3
    const cleanFinalSlots = generateEmptyFinalGroups(settings.jumlahRegu);
    setFinalGroupSlots(cleanFinalSlots);

    // Clear Juara
    setJuaraList(INITIAL_JUARA_FINAL.map((j) => ({ ...j, asalSekolah: '', kecamatan: '', skorTotal: '' })));
  };

  const handleResetToDefault = () => {
    setSettings(DEFAULT_SETTINGS);
    setPesertaList(INITIAL_PESERTA_SEMIFINAL);
    setSemifinalGroups(generateEmptySemifinalGroups(DEFAULT_SETTINGS.jumlahBabak, DEFAULT_SETTINGS.jumlahRegu));
    setPesertaFinalList(INITIAL_PESERTA_FINAL);
    setFinalGroupSlots(generateEmptyFinalGroups(DEFAULT_SETTINGS.jumlahRegu));
    setJuaraList(INITIAL_JUARA_FINAL);
  };

  const handleClearAll = () => {
    setPesertaList([
      { id: 'semi-1', no: 1, asalSekolah: '', kecamatan: '', rayon: '', juaraRayon: '' },
      { id: 'semi-2', no: 2, asalSekolah: '', kecamatan: '', rayon: '', juaraRayon: '' },
      { id: 'semi-3', no: 3, asalSekolah: '', kecamatan: '', rayon: '', juaraRayon: '' },
    ]);
    setSemifinalGroups(generateEmptySemifinalGroups(settings.jumlahBabak, settings.jumlahRegu));
    setPesertaFinalList([
      { id: 'final-1', no: 1, asalSekolah: '', kecamatan: '' },
      { id: 'final-2', no: 2, asalSekolah: '', kecamatan: '' },
      { id: 'final-3', no: 3, asalSekolah: '', kecamatan: '' },
    ]);
    setFinalGroupSlots(generateEmptyFinalGroups(settings.jumlahRegu));
    setJuaraList(INITIAL_JUARA_FINAL.map((j) => ({ ...j, asalSekolah: '', kecamatan: '', skorTotal: '' })));
  };

  const getThemeClass = () => {
    switch (settings.theme) {
      case 'light':
        return 'theme-light bg-slate-100 text-slate-900 selection:bg-blue-600 selection:text-white';
      case 'navy':
        return 'theme-navy bg-[#050d1a] text-slate-100 selection:bg-cyan-400 selection:text-slate-950';
      case 'gold':
        return 'theme-gold bg-[#0e0a03] text-amber-50 selection:bg-yellow-400 selection:text-slate-950';
      case 'emerald':
        return 'theme-emerald bg-[#03130d] text-emerald-50 selection:bg-emerald-400 selection:text-slate-950';
      case 'standard':
      default:
        return 'theme-standard bg-slate-950 text-slate-100 selection:bg-amber-500 selection:text-slate-950';
    }
  };

  const handleToggleTheme = () => {
    setSettings((s) => ({
      ...s,
      theme: s.theme === 'light' ? 'standard' : 'light',
    }));
  };

  return (
    <div className={`min-h-screen ${getThemeClass()} flex flex-col font-sans transition-colors duration-300`}>
      {/* 1. HEADER (HAEDAR) */}
      <Header
        settings={settings}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenReset={() => setIsResetOpen(true)}
        onOpenPdf={() => setIsPdfOpen(true)}
        onUpdateDuration={(dur) => setSettings((s) => ({ ...s, durasiAcak: dur }))}
        onToggleSound={() =>
          setSettings((s) => ({ ...s, soundEnabled: !s.soundEnabled }))
        }
        onToggleTheme={handleToggleTheme}
        isRandomizing={isRandomizing}
      />

      {/* Main Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-12">
        {/* SEMIFINAL TAB VIEW */}
        {(activeTab === 'semifinal' || activeTab === 'all') && (
          <section id="section-semifinal">
            <SemifinalSection
              settings={settings}
              pesertaList={pesertaList}
              onUpdatePesertaList={setPesertaList}
              semifinalGroups={semifinalGroups}
              onUpdateSemifinalGroups={setSemifinalGroups}
              isRandomizing={isRandomizing}
              setIsRandomizing={setIsRandomizing}
              onOpenPdf={() => setIsPdfOpen(true)}
            />
          </section>
        )}

        {/* Divider if showing All */}
        {activeTab === 'all' && (
          <div className="relative py-4">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t-2 border-slate-800 border-dashed"></div>
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-slate-950 px-4 text-slate-500 font-bold tracking-widest">
                BATAS BAGIAN
              </span>
            </div>
          </div>
        )}

        {/* FINAL TAB VIEW */}
        {(activeTab === 'final' || activeTab === 'all') && (
          <section id="section-final">
            <FinalSection
              settings={settings}
              juaraList={juaraList}
              onUpdateJuaraList={setJuaraList}
              pesertaFinalList={pesertaFinalList}
              onUpdatePesertaFinalList={setPesertaFinalList}
              finalGroupSlots={finalGroupSlots}
              onUpdateFinalGroupSlots={setFinalGroupSlots}
              semifinalGroups={semifinalGroups}
              isRandomizing={isRandomizing}
              setIsRandomizing={setIsRandomizing}
              onOpenPdf={() => setIsPdfOpen(true)}
            />
          </section>
        )}
      </main>

      {/* 4. FOOTER */}
      <Footer />

      {/* MODALS */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onSave={handleSaveSettings}
      />

      <ResetConfirmModal
        isOpen={isResetOpen}
        onClose={() => setIsResetOpen(false)}
        onResetResultsOnly={handleResetResultsOnly}
        onResetToDefault={handleResetToDefault}
        onClearAll={handleClearAll}
      />

      <PdfExportModal
        isOpen={isPdfOpen}
        onClose={() => setIsPdfOpen(false)}
        settings={settings}
        pesertaList={pesertaList}
        semifinalGroups={semifinalGroups}
        pesertaFinalList={pesertaFinalList}
        finalGroupSlots={finalGroupSlots}
        juaraList={juaraList}
      />
    </div>
  );
}
