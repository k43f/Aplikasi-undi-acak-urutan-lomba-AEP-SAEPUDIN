import React, { useRef, useState } from 'react';
import { X, Printer, Download, FileText, Loader2 } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { AppSettings, Peserta, JuaraFinal, SemifinalBabakGroup, FinalGroupSlot } from '../types';
import { sound } from '../utils/audio';

interface PdfExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  pesertaList: Peserta[];
  semifinalGroups: SemifinalBabakGroup[];
  pesertaFinalList: Peserta[];
  finalGroupSlots: FinalGroupSlot[];
  juaraList: JuaraFinal[];
}

export const PdfExportModal: React.FC<PdfExportModalProps> = ({
  isOpen,
  onClose,
  settings,
  pesertaList,
  semifinalGroups,
  pesertaFinalList,
  finalGroupSlots,
  juaraList,
}) => {
  const printAreaRef = useRef<HTMLDivElement | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  if (!isOpen) return null;

  const todayStr = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  const handlePrint = () => {
    sound.playClick();
    window.print();
  };

  const handleDownloadPdf = () => {
    sound.playClick();
    setIsGenerating(true);

    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const pageWidth = doc.internal.pageSize.getWidth();
      let currentY = 12;

      // 1. JUDUL DOKUMEN (Proporsional & Elegan)
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.text('BERITA ACARA PENGUNDIAN DAN HASIL LOMBA CERDAS CERMAT (LCC)', pageWidth / 2, currentY, { align: 'center' });
      currentY += 4.5;

      doc.setFontSize(9.5);
      doc.text(`TINGKAT ${settings.namaRayon || 'RAYON 1'} TAHUN 2026`, pageWidth / 2, currentY, { align: 'center' });
      currentY += 6;

      // 2. TABEL 1: SEMIFINAL RESULTS (Proporsional & Rapi)
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.text('I. HASIL PENGUNDIAN BABAK SEMIFINAL (BABAK, REGU, PAKET SOAL)', 12, currentY);
      currentY += 2;

      // Prepare Semifinal Table Body with merged Babak rows
      const semifinalBody: any[] = [];
      semifinalGroups.forEach((b) => {
        const reguCount = b.reguList.length;
        b.reguList.forEach((r, rIdx) => {
          const rowData: any[] = [];
          if (rIdx === 0) {
            rowData.push({
              content: `BABAK ${b.babakNomor}`,
              rowSpan: reguCount,
              styles: { halign: 'center', valign: 'middle', fontStyle: 'bold', fillColor: [248, 250, 252] },
            });
          }
          const reguLetter = r.reguLabel.replace(/^REGU\s*/i, '').trim() || r.reguLabel;
          const matchedPeserta = pesertaList.find(
            (p) =>
              p.asalSekolah.trim() &&
              p.asalSekolah.trim().toUpperCase() === (r.asalSekolah || '').trim().toUpperCase()
          );
          const rayonVal = matchedPeserta?.rayon
            ? matchedPeserta.rayon.replace(/^RAYON\s*/i, '').trim() || matchedPeserta.rayon
            : r.rayon
            ? r.rayon.replace(/^RAYON\s*/i, '').trim() || r.rayon
            : '-';

          rowData.push({ content: reguLetter, styles: { halign: 'center', fontStyle: 'bold' } });
          rowData.push({ content: (r.asalSekolah || '-').toUpperCase(), styles: { fontStyle: 'bold' } });
          rowData.push({ content: (r.kecamatan || '-').toUpperCase() });
          rowData.push({ content: rayonVal, styles: { halign: 'center', fontStyle: 'bold' } });
          rowData.push({
            content: r.paketSoal || b.paketSoal || '-',
            styles: { halign: 'center', fontStyle: 'bold', fillColor: [248, 250, 252] },
          });
          semifinalBody.push(rowData);
        });
      });

      autoTable(doc, {
        startY: currentY,
        margin: { left: 12, right: 12 },
        head: [['Babak', 'Regu', 'Asal Sekolah', 'Kecamatan', 'Rayon', 'Paket Soal']],
        body: semifinalBody,
        theme: 'grid',
        headStyles: {
          fillColor: [226, 232, 240],
          textColor: [15, 23, 42],
          fontStyle: 'bold',
          halign: 'center',
          fontSize: 8,
          lineWidth: 0.15,
          lineColor: [0, 0, 0],
          cellPadding: 1.2,
        },
        bodyStyles: {
          textColor: [15, 23, 42],
          fontSize: 7.5,
          lineWidth: 0.15,
          lineColor: [0, 0, 0],
          cellPadding: 1.1,
        },
        columnStyles: {
          0: { cellWidth: 22 },
          1: { cellWidth: 15 },
          2: { cellWidth: 'auto' },
          3: { cellWidth: 34 },
          4: { cellWidth: 20 },
          5: { cellWidth: 24 },
        },
      });

      // Jarak renggang sebelum Judul Tabel II
      currentY = (doc as any).lastAutoTable.finalY + 6;

      // 3. TABEL 2: FINAL RESULTS (Proporsional & Rapi)
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.text('II. HASIL PENGUNDIAN BABAK FINAL', 12, currentY);
      currentY += 2;

      const finalBody = finalGroupSlots.map((slot) => {
        const reguLetter = slot.reguLabel.replace(/^REGU\s*/i, '').trim() || slot.reguLabel;
        const matched = pesertaFinalList?.find(
          (p) => p.asalSekolah.trim() && p.asalSekolah.trim().toUpperCase() === slot.asalSekolah.trim().toUpperCase()
        );
        const rayonVal = matched?.rayon
          ? matched.rayon.replace(/^RAYON\s*/i, '').trim() || matched.rayon
          : slot.rayon
          ? slot.rayon.replace(/^RAYON\s*/i, '').trim() || slot.rayon
          : '-';

        return [
          { content: `REGU ${reguLetter}`, styles: { halign: 'center', fontStyle: 'bold' } },
          { content: (slot.asalSekolah || '-').toUpperCase(), styles: { fontStyle: 'bold' } },
          { content: (slot.kecamatan || '-').toUpperCase() },
          { content: rayonVal, styles: { halign: 'center', fontStyle: 'bold' } },
          { content: slot.paketSoal || '-', styles: { halign: 'center', fontStyle: 'bold', fillColor: [248, 250, 252] } },
        ];
      });

      autoTable(doc, {
        startY: currentY,
        margin: { left: 12, right: 12 },
        head: [['Regu Final', 'Asal Sekolah', 'Kecamatan', 'Rayon', 'Paket Soal']],
        body: finalBody,
        theme: 'grid',
        headStyles: {
          fillColor: [226, 232, 240],
          textColor: [15, 23, 42],
          fontStyle: 'bold',
          halign: 'center',
          fontSize: 8,
          lineWidth: 0.15,
          lineColor: [0, 0, 0],
          cellPadding: 1.2,
        },
        bodyStyles: {
          textColor: [15, 23, 42],
          fontSize: 7.5,
          lineWidth: 0.15,
          lineColor: [0, 0, 0],
          cellPadding: 1.1,
        },
        columnStyles: {
          0: { cellWidth: 25 },
          1: { cellWidth: 'auto' },
          2: { cellWidth: 36 },
          3: { cellWidth: 20 },
          4: { cellWidth: 26 },
        },
      });

      // Jarak renggang sebelum Judul Tabel III
      currentY = (doc as any).lastAutoTable.finalY + 6;

      // 4. TABEL 3: JUARA LCC (Proporsional & Rapi)
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.text(`III. DAFTAR JUARA LCC TINGKAT ${settings.namaRayon || 'RAYON 1'}`, 12, currentY);
      currentY += 2;

      const juaraBody = juaraList.map((juara) => {
        const matched = pesertaFinalList?.find(
          (p) =>
            p.asalSekolah.trim() &&
            p.asalSekolah.trim().toUpperCase() === (juara.asalSekolah || '').trim().toUpperCase()
        );
        const rayonVal = juara.rayon
          ? (juara.rayon.replace(/^RAYON\s*/i, '').trim() || juara.rayon)
          : (matched?.rayon ? (matched.rayon.replace(/^RAYON\s*/i, '').trim() || matched.rayon) : '-');

        return [
          { content: juara.juara, styles: { halign: 'center', fontStyle: 'bold', fillColor: [248, 250, 252] } },
          { content: (juara.asalSekolah || '-').toUpperCase(), styles: { fontStyle: 'bold' } },
          { content: (juara.kecamatan || '-').toUpperCase() },
          { content: rayonVal, styles: { halign: 'center', fontStyle: 'bold' } },
          { content: juara.skorTotal || '-', styles: { halign: 'center', fontStyle: 'bold' } },
        ];
      });

      autoTable(doc, {
        startY: currentY,
        margin: { left: 12, right: 12 },
        head: [['Peringkat', 'Asal Sekolah', 'Kecamatan', 'Rayon', 'Skor Total']],
        body: juaraBody,
        theme: 'grid',
        headStyles: {
          fillColor: [226, 232, 240],
          textColor: [15, 23, 42],
          fontStyle: 'bold',
          halign: 'center',
          fontSize: 8,
          lineWidth: 0.15,
          lineColor: [0, 0, 0],
          cellPadding: 1.2,
        },
        bodyStyles: {
          textColor: [15, 23, 42],
          fontSize: 7.5,
          lineWidth: 0.15,
          lineColor: [0, 0, 0],
          cellPadding: 1.1,
        },
        columnStyles: {
          0: { cellWidth: 28 },
          1: { cellWidth: 'auto' },
          2: { cellWidth: 36 },
          3: { cellWidth: 20 },
          4: { cellWidth: 26 },
        },
      });

      // Jarak renggang sebelum Tanda Tangan
      currentY = (doc as any).lastAutoTable.finalY + 6.5;

      // 5. SIGNATURE BLOCK (Single Right-Aligned Column - Proporsional)
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);

      const colRightX = pageWidth - 45;

      doc.text(`Garut, ${todayStr}`, colRightX, currentY, { align: 'center' });
      doc.setFont('helvetica', 'bold');
      doc.text(`Panitia LCC ${settings.namaRayon || 'Rayon 1'}`, colRightX, currentY + 4, { align: 'center' });
      doc.text('( ............................................ )', colRightX, currentY + 18, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.text('NIP. ........................................', colRightX, currentY + 22, { align: 'center' });

      // Save PDF file
      const fileName = `BERITA_ACARA_LCC_${settings.namaRayon.replace(/\s+/g, '_')}_2026.pdf`;
      doc.save(fileName);
      sound.playFanfare();
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Gagal menyusun file PDF otomatis. Anda dapat menggunakan opsi "Cetak" untuk menyimpan sebagai PDF.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col text-slate-100 overflow-hidden my-auto">
        {/* Header Modal */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">Pratinjau & Unduh Dokumen PDF</h3>
              <p className="text-xs text-slate-400">Lembar Berita Acara Pengundian & Juara LCC Garut 2026</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition flex items-center gap-1.5"
              title="Cetak via Dialog Print Browser"
            >
              <Printer className="w-4 h-4 text-amber-400" />
              <span className="hidden sm:inline">Cetak</span>
            </button>

            <button
              onClick={handleDownloadPdf}
              disabled={isGenerating}
              className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold shadow-md transition flex items-center gap-1.5 disabled:opacity-50"
            >
              {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              <span>{isGenerating ? 'Menyusun PDF...' : 'Unduh PDF'}</span>
            </button>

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
        </div>

        {/* Preview Container */}
        <div className="p-3 sm:p-5 overflow-y-auto bg-slate-950/40 flex justify-center">
          {/* A4 White Sheet */}
          <div
            ref={printAreaRef}
            id="official-print-area"
            className="w-full max-w-[210mm] bg-white text-slate-900 p-5 sm:p-7 shadow-2xl rounded-sm text-[11px] leading-tight font-sans"
          >
            {/* JUDUL DOKUMEN (Proporsional & Elegan) */}
            <div className="text-center mb-4 mt-1">
              <h1 className="font-black text-sm uppercase underline text-black tracking-wide">
                BERITA ACARA PENGUNDIAN DAN HASIL LOMBA CERDAS CERMAT (LCC)
              </h1>
              <h2 className="font-bold text-xs uppercase text-black mt-1">
                TINGKAT {settings.namaRayon || 'RAYON 1'} TAHUN 2026
              </h2>
            </div>

            {/* SECTION 1: SEMIFINAL RESULTS */}
            <div className="mt-3.5 space-y-1.5">
              <div className="font-bold text-[11px] uppercase bg-slate-100 px-2 py-1 border-l-4 border-black text-black">
                I. HASIL PENGUNDIAN BABAK SEMIFINAL (BABAK, REGU, PAKET SOAL)
              </div>
              <table className="w-full border-collapse border border-black text-[10.5px] text-black my-1">
                <thead>
                  <tr className="bg-slate-200 text-center font-bold">
                    <th className="border border-black px-2 py-1 w-20">Babak</th>
                    <th className="border border-black px-2 py-1 w-14">Regu</th>
                    <th className="border border-black px-2 py-1 text-left">Asal Sekolah</th>
                    <th className="border border-black px-2 py-1 w-28 text-left">Kecamatan</th>
                    <th className="border border-black px-2 py-1 w-16 text-center">Rayon</th>
                    <th className="border border-black px-2 py-1 w-20 text-center">Paket Soal</th>
                  </tr>
                </thead>
                <tbody>
                  {semifinalGroups.map((b) =>
                    b.reguList.map((r, rIdx) => {
                      const matchedPeserta = pesertaList.find(
                        (p) =>
                          p.asalSekolah.trim() &&
                          p.asalSekolah.trim().toUpperCase() === (r.asalSekolah || '').trim().toUpperCase()
                      );
                      const rayonVal = matchedPeserta?.rayon
                        ? matchedPeserta.rayon.replace(/^RAYON\s*/i, '').trim() || matchedPeserta.rayon
                        : r.rayon
                        ? r.rayon.replace(/^RAYON\s*/i, '').trim() || r.rayon
                        : '-';

                      return (
                        <tr key={`pdf-b-${b.babakNomor}-r-${r.reguLabel}`}>
                          {rIdx === 0 && (
                            <td
                              rowSpan={b.reguList.length}
                              className="border border-black px-2 py-1 text-center font-bold align-middle bg-slate-50"
                            >
                              BABAK {b.babakNomor}
                            </td>
                          )}
                          <td className="border border-black px-2 py-1 text-center font-bold">
                            {r.reguLabel.replace(/^REGU\s*/i, '').trim() || r.reguLabel}
                          </td>
                          <td className="border border-black px-2 py-1 font-bold uppercase">
                            {r.asalSekolah || '-'}
                          </td>
                          <td className="border border-black px-2 py-1 uppercase">
                            {r.kecamatan || '-'}
                          </td>
                          <td className="border border-black px-2 py-1 text-center font-bold">
                            {rayonVal}
                          </td>
                          <td className="border border-black px-2 py-1 text-center font-bold bg-slate-50">
                            {r.paketSoal || b.paketSoal || '-'}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* SECTION 2: FINAL RESULTS (Jarak Renggang dari Tabel Semifinal) */}
            <div className="mt-5 space-y-1.5">
              <div className="font-bold text-[11px] uppercase bg-slate-100 px-2 py-1 border-l-4 border-black text-black">
                II. HASIL PENGUNDIAN BABAK FINAL
              </div>
              <table className="w-full border-collapse border border-black text-[10.5px] text-black my-1">
                <thead>
                  <tr className="bg-slate-200 text-center font-bold">
                    <th className="border border-black px-2 py-1 w-24">Regu Final</th>
                    <th className="border border-black px-2 py-1 text-left">Asal Sekolah</th>
                    <th className="border border-black px-2 py-1 w-28 text-left">Kecamatan</th>
                    <th className="border border-black px-2 py-1 w-16 text-center">Rayon</th>
                    <th className="border border-black px-2 py-1 w-20 text-center">Paket Soal</th>
                  </tr>
                </thead>
                <tbody>
                  {finalGroupSlots.map((slot) => {
                    const matched = pesertaFinalList?.find(
                      (p) =>
                        p.asalSekolah.trim() &&
                        p.asalSekolah.trim().toUpperCase() === slot.asalSekolah.trim().toUpperCase()
                    );
                    const rayonVal = matched?.rayon
                      ? matched.rayon.replace(/^RAYON\s*/i, '').trim() || matched.rayon
                      : slot.rayon
                      ? slot.rayon.replace(/^RAYON\s*/i, '').trim() || slot.rayon
                      : '-';

                    return (
                      <tr key={`pdf-final-${slot.id}`}>
                        <td className="border border-black px-2 py-1 text-center font-bold">
                          REGU {slot.reguLabel.replace(/^REGU\s*/i, '').trim() || slot.reguLabel}
                        </td>
                        <td className="border border-black px-2 py-1 font-bold uppercase">
                          {slot.asalSekolah || '-'}
                        </td>
                        <td className="border border-black px-2 py-1 uppercase">
                          {slot.kecamatan || '-'}
                        </td>
                        <td className="border border-black px-2 py-1 text-center font-bold">
                          {rayonVal}
                        </td>
                        <td className="border border-black px-2 py-1 text-center font-bold bg-slate-50">
                          {slot.paketSoal || '-'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* SECTION 3: JUARA LCC (Jarak Renggang dari Tabel Final) */}
            <div className="mt-5 space-y-1.5">
              <div className="font-bold text-[11px] uppercase bg-slate-100 px-2 py-1 border-l-4 border-black text-black">
                III. DAFTAR JUARA LCC TINGKAT {settings.namaRayon || 'RAYON 1'}
              </div>
              <table className="w-full border-collapse border border-black text-[10.5px] text-black my-1">
                <thead>
                  <tr className="bg-slate-200 text-center font-bold">
                    <th className="border border-black px-2 py-1 w-24">Peringkat</th>
                    <th className="border border-black px-2 py-1 text-left">Asal Sekolah</th>
                    <th className="border border-black px-2 py-1 w-28 text-left">Kecamatan</th>
                    <th className="border border-black px-2 py-1 w-16 text-center">Rayon</th>
                    <th className="border border-black px-2 py-1 w-20 text-center">Skor Total</th>
                  </tr>
                </thead>
                <tbody>
                  {juaraList.map((juara) => {
                    const matched = pesertaFinalList?.find(
                      (p) =>
                        p.asalSekolah.trim() &&
                        p.asalSekolah.trim().toUpperCase() === (juara.asalSekolah || '').trim().toUpperCase()
                    );
                    const rayonVal = juara.rayon
                      ? (juara.rayon.replace(/^RAYON\s*/i, '').trim() || juara.rayon)
                      : (matched?.rayon ? (matched.rayon.replace(/^RAYON\s*/i, '').trim() || matched.rayon) : '-');

                    return (
                      <tr key={`pdf-juara-${juara.id}`}>
                        <td className="border border-black px-2 py-1 font-black text-center bg-slate-50">
                          {juara.juara}
                        </td>
                        <td className="border border-black px-2 py-1 font-bold uppercase">
                          {juara.asalSekolah || '-'}
                        </td>
                        <td className="border border-black px-2 py-1 uppercase">
                          {juara.kecamatan || '-'}
                        </td>
                        <td className="border border-black px-2 py-1 text-center font-bold">
                          {rayonVal}
                        </td>
                        <td className="border border-black px-2 py-1 text-center font-bold">
                          {juara.skorTotal || '-'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* SIGNATURE BLOCK (Proporsional & Pas 1 Halaman) */}
            <div className="mt-5 pt-2 flex justify-end items-start text-[11px] text-black">
              <div className="text-center w-56">
                <p>Garut, {todayStr}</p>
                <p className="font-bold">Panitia LCC {settings.namaRayon || 'Rayon 1'}</p>
                <div className="h-12"></div>
                <p className="font-bold underline uppercase">( ............................................ )</p>
                <p>NIP. ........................................</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
