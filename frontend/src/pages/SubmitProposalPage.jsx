import { useState } from "react";
import { DEMO_PRESETS } from "../data/consortiumData";
import { hashFileSHA256, hashTextSHA256 } from "../web3/hashHelper";
import {
  RIGHT_TYPES,
  ZONE_TYPES,
  submitLandProposal,
} from "../web3/landRegistryService";
import { getExplorerTxUrl } from "../web3/walletService";

export default function SubmitProposalPage({
  wallet,
  roleInfo,
  onProposalSubmitted,
}) {
  const [form, setForm] = useState({
    girikNumber: "",
    applicantName: "",
    rightType: RIGHT_TYPES.SHM,
    latitude: "",
    longitude: "",
    zone: ZONE_TYPES.DARAT,
    hasKKPRL: false,
    documentHash: "",
  });

  const [selectedFileName, setSelectedFileName] = useState("");
  const [hashing, setHashing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [txResult, setTxResult] = useState(null);

  const isSubmitter = roleInfo?.role === "SUBMITTER";

  const applyPreset = async (presetKey) => {
    const preset = DEMO_PRESETS[presetKey];
    if (!preset) return;
    setErrorMsg("");
    setTxResult(null);
    setSelectedFileName("");

    const autoHash = await hashTextSHA256(
      `${preset.girikNumber}|${preset.applicantName}|${Date.now()}`
    );

    setForm({
      girikNumber: preset.girikNumber,
      applicantName: preset.applicantName,
      rightType: preset.rightType,
      latitude: preset.latitude,
      longitude: preset.longitude,
      zone: preset.zone,
      hasKKPRL: preset.hasKKPRL,
      documentHash: autoHash,
    });
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setHashing(true);
    setErrorMsg("");
    try {
      const hash = await hashFileSHA256(file);
      setSelectedFileName(file.name);
      setForm((prev) => ({ ...prev, documentHash: hash }));
    } catch (err) {
      setErrorMsg(err.message || "Gagal menghitung hash SHA-256 dokumen.");
    } finally {
      setHashing(false);
    }
  };

  const handleGenerateTextHash = async () => {
    if (!form.girikNumber || !form.applicantName) {
      setErrorMsg("Isi Nomor Girik dan Nama Pemohon dulu untuk membuat hash otomatis.");
      return;
    }
    setErrorMsg("");
    const hash = await hashTextSHA256(
      `${form.girikNumber}|${form.applicantName}|${form.latitude}|${form.longitude}|${Date.now()}`
    );
    setSelectedFileName("(Dihasilkan dari metadata berkas)");
    setForm((prev) => ({ ...prev, documentHash: hash }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setTxResult(null);

    if (!wallet?.address) {
      setErrorMsg("Hubungkan MetaMask terlebih dahulu.");
      return;
    }
    if (!wallet.isCorrectNetwork) {
      setErrorMsg("Jaringan MetaMask belum sesuai. Klik tombol pindah jaringan di pojok kanan atas.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitLandProposal(form);
      setTxResult(result);
      if (onProposalSubmitted) await onProposalSubmitted();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const explorerUrl = txResult ? getExplorerTxUrl(txResult.txHash) : null;
  const isBlockedPerairan = form.zone === ZONE_TYPES.PERAIRAN && !form.hasKKPRL;

  return (
    <div className="space-y-6">
      {/* Header Halaman + Preset Demo */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-200 pb-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-stone-500">
            Modul A · Pendaftaran Alas Hak
          </span>
          <h2 className="text-2xl font-bold text-stone-900 mt-0.5">
            Pengajuan Sertifikat Tanah Baru
          </h2>
          <p className="text-sm text-stone-600 mt-1">
            Khusus Kantor Pertanahan / Pemdes (<code className="font-mono text-xs bg-stone-200 px-1.5 py-0.5 rounded text-stone-800">SUBMITTER</code>). Hash SHA-256 dihitung langsung di browser tanpa server perantara.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => applyPreset("validDarat")}
            className="px-3 py-1.5 rounded bg-white hover:bg-stone-50 border border-stone-300 text-stone-800 text-xs font-semibold transition"
          >
            Contoh: Tanah Darat Valid
          </button>
          <button
            type="button"
            onClick={() => applyPreset("pagarLautIlegal")}
            className="px-3 py-1.5 rounded bg-red-50 hover:bg-red-100 border border-red-300 text-red-900 text-xs font-semibold transition"
          >
            Contoh: Kasus Pagar Laut (Tanpa KKPRL)
          </button>
        </div>
      </div>

      {/* Peringatan RBAC */}
      {wallet?.address && !isSubmitter && (
        <div className="p-4 rounded-md bg-amber-50 border-l-4 border-amber-600 text-amber-950 text-sm">
          <p className="font-semibold">Peran Aktif Bukan Submitter</p>
          <p className="text-xs text-amber-900 mt-0.5">
            Wallet Anda saat ini terdeteksi sebagai <strong>{roleInfo.role}</strong> ({roleInfo.institution}). Anda tetap boleh menekan tombol kirim untuk menguji penolakan otomatis Smart Contract (<code className="font-mono">onlySubmitter</code>).
          </p>
        </div>
      )}

      {/* Formulir Berkas */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-stone-200 rounded-lg shadow-sm divide-y divide-stone-200"
      >
        {/* Bagian 1: Identitas Bidang */}
        <div className="p-6 space-y-4">
          <h3 className="text-sm font-bold text-stone-900 uppercase tracking-wide">
            1. Data Administrasi & Pemohon
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Nomor Girik / Leter C <span className="text-red-700">*</span>
              </label>
              <input
                type="text"
                required
                value={form.girikNumber}
                onChange={(e) => setForm({ ...form, girikNumber: e.target.value })}
                placeholder="GIRIK-C-104/KHD/2026"
                className="w-full px-3 py-2 rounded border border-stone-300 bg-white text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/20 focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Nama Pemohon / Badan Hukum <span className="text-red-700">*</span>
              </label>
              <input
                type="text"
                required
                value={form.applicantName}
                onChange={(e) => setForm({ ...form, applicantName: e.target.value })}
                placeholder="Nama lengkap pemohon"
                className="w-full px-3 py-2 rounded border border-stone-300 bg-white text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/20 focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Jenis Hak yang Diajukan
              </label>
              <select
                value={form.rightType}
                onChange={(e) => setForm({ ...form, rightType: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded border border-stone-300 bg-white text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/20 focus:border-slate-900"
              >
                <option value={RIGHT_TYPES.SHM}>SHM — Sertifikat Hak Milik</option>
                <option value={RIGHT_TYPES.SHGB}>SHGB — Sertifikat Hak Guna Bangunan</option>
              </select>
            </div>
          </div>
        </div>

        {/* Bagian 2: Geospasial */}
        <div className="p-6 space-y-4">
          <h3 className="text-sm font-bold text-stone-900 uppercase tracking-wide">
            2. Koordinat Geospasial & Validasi Ruang Laut
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Klasifikasi Zona
              </label>
              <select
                value={form.zone}
                onChange={(e) => setForm({ ...form, zone: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded border border-stone-300 bg-white text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/20 focus:border-slate-900"
              >
                <option value={ZONE_TYPES.DARAT}>DARAT (Wilayah Daratan)</option>
                <option value={ZONE_TYPES.PERAIRAN}>PERAIRAN / LAUT (Wajib KKPRL)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Latitude <span className="text-red-700">*</span>
              </label>
              <input
                type="text"
                required
                value={form.latitude}
                onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                placeholder="-6.085412"
                className="w-full px-3 py-2 rounded border border-stone-300 bg-white text-stone-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-slate-900/20 focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Longitude <span className="text-red-700">*</span>
              </label>
              <input
                type="text"
                required
                value={form.longitude}
                onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                placeholder="106.642311"
                className="w-full px-3 py-2 rounded border border-stone-300 bg-white text-stone-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-slate-900/20 focus:border-slate-900"
              />
            </div>
          </div>

          <div
            className={`p-4 rounded border ${
              isBlockedPerairan
                ? "bg-red-50 border-red-300"
                : "bg-stone-50 border-stone-200"
            }`}
          >
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={form.hasKKPRL}
                onChange={(e) => setForm({ ...form, hasKKPRL: e.target.checked })}
                className="mt-0.5 w-4 h-4 accent-slate-900"
              />
              <div className="text-sm">
                <span className="font-semibold text-stone-900 block">
                  Memiliki Izin KKPRL Resmi dari KKP
                </span>
                <span
                  className={`text-xs ${
                    isBlockedPerairan ? "text-red-800 font-medium" : "text-stone-600"
                  }`}
                >
                  {isBlockedPerairan
                    ? "Peringatan Geospatial Guard: Pengajuan zona PERAIRAN tanpa KKPRL akan langsung ditolak (revert) oleh Smart Contract untuk mencegah penerbitan sertifikat di atas laut."
                    : "Kesesuaian Kegiatan Pemanfaatan Ruang Laut wajib dilampirkan bila koordinat berada di zona perairan."}
                </span>
              </div>
            </label>
          </div>
        </div>

        {/* Bagian 3: Sidik Jari Dokumen */}
        <div className="p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-stone-900 uppercase tracking-wide">
              3. Integritas Dokumen (Hash SHA-256)
            </h3>
            <button
              type="button"
              onClick={handleGenerateTextHash}
              className="text-xs font-semibold text-slate-800 underline hover:text-slate-600"
            >
              Buat hash otomatis dari metadata form
            </button>
          </div>

          <input
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.txt"
            onChange={handleFileChange}
            className="block w-full text-xs text-stone-700 file:mr-3 file:py-2 file:px-3.5 file:rounded file:border file:border-stone-300 file:text-xs file:font-semibold file:bg-stone-100 file:text-stone-900 hover:file:bg-stone-200 cursor-pointer"
          />

          {hashing && (
            <p className="text-xs text-amber-800 font-medium">
              Menghitung hash SHA-256 secara lokal...
            </p>
          )}
          {selectedFileName && (
            <p className="text-xs text-stone-600">
              Sumber dokumen: <strong className="text-stone-900">{selectedFileName}</strong>
            </p>
          )}

          <input
            type="text"
            required
            value={form.documentHash}
            onChange={(e) => setForm({ ...form, documentHash: e.target.value })}
            placeholder="64 karakter hex SHA-256 akan terisi di sini..."
            className="w-full px-3 py-2 rounded border border-stone-300 bg-stone-50 text-stone-900 text-xs font-mono focus:outline-none focus:border-slate-900"
          />
        </div>

        {/* Footer Form & Feedback */}
        <div className="p-6 bg-stone-50 rounded-b-lg space-y-4">
          {errorMsg && (
            <div className="p-4 rounded bg-red-50 border-l-4 border-red-700 text-red-950 text-sm">
              <p className="font-bold text-red-900">Transaksi Ditolak / Gagal</p>
              <p className="font-mono text-xs mt-1 break-words">{errorMsg}</p>
            </div>
          )}

          {txResult && (
            <div className="p-4 rounded bg-emerald-50 border-l-4 border-emerald-700 text-emerald-950 text-sm space-y-1">
              <p className="font-bold text-emerald-900">
                Permohonan Tercatat On-Chain (Status: PENDING · Menunggu 5/7 Validator)
              </p>
              <p className="text-xs font-mono break-all">Tx Hash: {txResult.txHash}</p>
              <p className="text-xs text-emerald-800">
                Block #{txResult.blockNumber} · Gas Used: {txResult.gasUsed}
              </p>
              {explorerUrl && (
                <a
                  href={explorerUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block mt-1 text-xs font-semibold underline text-emerald-900"
                >
                  Lihat Bukti di Sepolia Etherscan ↗
                </a>
              )}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-sm font-semibold transition"
            >
              {submitting
                ? "Menunggu Konfirmasi MetaMask..."
                : "Daftarkan Permohonan ke Ledger"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}