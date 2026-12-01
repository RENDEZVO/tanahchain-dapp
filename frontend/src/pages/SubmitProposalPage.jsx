import React, { useMemo, useState } from 'react';
import { PRESET_CASES } from '../data/mockCases';
import { hashFileSHA256 } from '../web3/hashHelper';
import InteractiveLandMap from '../components/InteractiveLandMap';

export default function SubmitProposalPage({
  currentAccount,
  onSubmitProposal,
  submitting,
  certificates = [],
}) {
  const [form, setForm] = useState(PRESET_CASES.daratValid);
  const [isHashing, setIsHashing] = useState(false);

  // Cek tumpang tindih koordinat dengan bidang terdaftar (< 0.0005 derajat)
  const overlappingCert = useMemo(() => {
    const lat = parseFloat(form.latitude);
    const lng = parseFloat(form.longitude);
    if (Number.isNaN(lat) || Number.isNaN(lng)) return null;

    return (certificates || []).find((cert) => {
      const cLat = parseFloat(cert.latitude);
      const cLng = parseFloat(cert.longitude);
      if (Number.isNaN(cLat) || Number.isNaN(cLng)) return false;
      const isActiveStatus = ['PENDING', 'ISSUED', 'REVOKED'].includes(cert.status);
      return (
        isActiveStatus &&
        Math.abs(cLat - lat) < 0.0005 &&
        Math.abs(cLng - lng) < 0.0005
      );
    });
  }, [form.latitude, form.longitude, certificates]);

  const applyPreset = (key) => {
    setForm({ ...PRESET_CASES[key] });
  };

  const handleSelectMapLocation = ({ latitude, longitude, zone }) => {
    setForm((prev) => ({
      ...prev,
      latitude,
      longitude,
      zone,
      hasKKPRL: zone === 'DARAT' ? false : prev.hasKKPRL,
    }));
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsHashing(true);
    try {
      const hex = await hashFileSHA256(file);
      setForm((prev) => ({
        ...prev,
        documentHash: `0x${hex}`,
        fileName: file.name,
      }));
    } finally {
      setIsHashing(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (overlappingCert) return;
    onSubmitProposal(form);
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white border border-gray-300 rounded overflow-hidden">
        {/* Header Formulir */}
        <div className="bg-gray-50 px-5 py-3.5 border-b border-gray-300 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wide text-[#0B1F3A]">
              Formulir Registrasi Permohonan Hak Atas Tanah
            </h2>
            <p className="text-xs text-gray-600 mt-0.5">
              Pencatatan warkah girik dan koordinat bidang ke Smart Contract LandRegistry
            </p>
          </div>

          {/* Toolbar Preset Data Uji */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-mono text-gray-500">Data Uji:</span>
            <button
              type="button"
              onClick={() => applyPreset('daratValid')}
              className="text-xs px-2.5 py-1 rounded bg-white border border-gray-300 hover:bg-gray-100 text-gray-800 flex items-center gap-1.5"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-600" />
              Skenario Darat Valid
            </button>
            <button
              type="button"
              onClick={() => applyPreset('kohodFraud')}
              className="text-xs px-2.5 py-1 rounded bg-white border border-gray-300 hover:bg-gray-100 text-gray-800 flex items-center gap-1.5"
            >
              <span className="w-2 h-2 rounded-full bg-red-600" />
              Kasus Pagar Laut Kohod
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          {currentAccount.role !== 'SUBMITTER' && (
            <div className="p-3 bg-amber-50 border border-amber-400 text-xs text-amber-950">
              <strong>Peringatan Otoritas:</strong> Akun aktif Anda berstatus{' '}
              <span className="font-mono">{currentAccount.role}</span>. Transaksi akan ditolak Smart Contract (<span className="font-mono">onlySubmitter</span>) kecuali menggunakan wallet <span className="font-mono">SUBMITTER</span>.
            </div>
          )}

          {/* Bagian I */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-gray-700 border-b border-gray-200 pb-1.5 mb-3">
              I. Data Yuridis & Identitas Pemohon
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Nomor Girik / Alas Hak *</label>
                <input
                  type="text"
                  required
                  value={form.girikNumber}
                  onChange={(e) => setForm({ ...form, girikNumber: e.target.value })}
                  className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm font-mono focus:outline-none focus:border-[#0B1F3A]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Jenis Hak Dimohon *</label>
                <select
                  value={form.rightType}
                  onChange={(e) => setForm({ ...form, rightType: e.target.value })}
                  className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm bg-white focus:outline-none focus:border-[#0B1F3A]"
                >
                  <option value="SHM">SHM — Sertifikat Hak Milik</option>
                  <option value="SHGB">SHGB — Sertifikat Hak Guna Bangunan</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Nama Pemohon / Badan Hukum *</label>
                <input
                  type="text"
                  required
                  value={form.applicantName}
                  onChange={(e) => setForm({ ...form, applicantName: e.target.value })}
                  className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm focus:outline-none focus:border-[#0B1F3A]"
                />
              </div>
            </div>
          </div>

          {/* Bagian II + Peta Satelit Interaktif */}
          <div className="space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-gray-700 border-b border-gray-200 pb-1.5">
              II. Data Geospasial & Validasi Tata Ruang
            </div>

            <InteractiveLandMap
              certificates={certificates}
              selectable={true}
              selectedCoords={{ latitude: form.latitude, longitude: form.longitude }}
              onSelectLocation={handleSelectMapLocation}
              height="310px"
            />

            {overlappingCert && (
              <div className="p-3 bg-red-50 border border-red-400 text-xs text-red-950 font-medium">
                <strong>BIDANG TANAH SUDAH TERDAFTAR / DALAM SENGKETA — Tidak dapat mengajukan sertifikat di blok yang sama</strong>{' '}
                (Tumpang tindih dengan <span className="font-mono font-bold">{overlappingCert.id}</span> · Status:{' '}
                <span className="font-mono">{overlappingCert.status}</span>).
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Koordinat Latitude *</label>
                <input
                  type="text"
                  required
                  value={form.latitude}
                  onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                  className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm font-mono focus:outline-none focus:border-[#0B1F3A]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Koordinat Longitude *</label>
                <input
                  type="text"
                  required
                  value={form.longitude}
                  onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                  className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm font-mono focus:outline-none focus:border-[#0B1F3A]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Klasifikasi Zona Wilayah *</label>
                <select
                  value={form.zone}
                  onChange={(e) => setForm({ ...form, zone: e.target.value })}
                  className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm bg-white font-medium focus:outline-none focus:border-[#0B1F3A]"
                >
                  <option value="DARAT">DARAT (Wilayah Daratan)</option>
                  <option value="PERAIRAN">PERAIRAN (Wilayah Laut / Pesisir)</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2.5 bg-gray-50 px-3 py-2.5 rounded border border-gray-300">
              <input
                id="kkprlCheck"
                type="checkbox"
                checked={form.hasKKPRL}
                onChange={(e) => setForm({ ...form, hasKKPRL: e.target.checked })}
                className="w-4 h-4 text-[#0B1F3A] border-gray-400 rounded"
              />
              <label htmlFor="kkprlCheck" className="text-xs text-gray-800">
                Terlampir Persetujuan Kesesuaian Kegiatan Pemanfaatan Ruang Laut (<strong>KKPRL</strong>) dari Kementerian Kelautan dan Perikanan
              </label>
            </div>
          </div>

          {/* Bagian III */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-gray-700 border-b border-gray-200 pb-1.5 mb-3">
              III. Sidik Jari Dokumen Warkah (Client-Side SHA-256)
            </div>
            <div className="bg-gray-50 border border-gray-300 rounded p-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-xs text-gray-700">
                  Pilih berkas PDF/gambar girik (hash dihitung lokal di browser demi privasi dokumen):
                </span>
                <input type="file" onChange={handleFileUpload} className="text-xs text-gray-700" />
              </div>
              <div className="mt-2.5 pt-2 border-t border-gray-200 text-xs font-mono text-gray-700 break-all">
                {isHashing ? 'Menghitung digest SHA-256...' : `Berkas: ${form.fileName} | Hash: ${form.documentHash}`}
              </div>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={submitting || isHashing || Boolean(overlappingCert)}
              className="bg-[#0B1F3A] hover:bg-[#15345E] disabled:opacity-50 text-white font-semibold px-6 py-2 rounded text-xs uppercase tracking-wider transition"
            >
              {submitting ? 'Menunggu Konfirmasi MetaMask...' : 'Ajukan ke Ledger Konsorsium'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}