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

    // Generate hash unik berbasis data preset + timestamp singkat agar tidak kena duplikasi saat demo berulang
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
    setSelectedFileName("(Dihasilkan dari metadata form)");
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
      setErrorMsg("Jaringan MetaMask belum sesuai. Klik tombol Pindah Jaringan di atas.");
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

  return (
    <div className="space-y-6">
      {/* Header & Quick Presets */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">
            Modul A: Pengajuan Sertifikat Tanah Baru
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Diajukan oleh Kantor Pertanahan / Pemdes (SUBMITTER). Hash dokumen dihitung lokal di browser (SHA-256) tanpa server backend.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => applyPreset("validDarat")}
            className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-medium transition"
          >
            Isi Preset: Tanah Darat Valid
          </button>
          <button
            type="button"
            onClick={() => applyPreset("pagarLautIlegal")}
            className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-medium transition"
          >
            Isi Preset: Pagar Laut (Tanpa KKPRL)
          </button>
        </div>
      </div>

      {/* RBAC Warning (tetap boleh diklik untuk demo pengujian RBAC revert) */}
      {wallet?.address && !isSubmitter && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-sm">
          <strong>Peringatan RBAC:</strong> Wallet aktif saat ini berperan sebagai{" "}
          <span className="font-mono font-semibold">{roleInfo.role}</span> ({roleInfo.institution}), bukan{" "}
          <span className="font-mono font-semibold">SUBMITTER</span>. Anda tetap bisa mencoba mengirim form ini untuk mendemonstrasikan penolakan otomatis Smart Contract (<code className="text-amber-300">onlySubmitter</code>).
        </div>
      )}

      {/* Main Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5 shadow-lg"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Nomor Girik / Alas Hak *
            </label>
            <input
              type="text"
              required
              value={form.girikNumber}
              onChange={(e) => setForm({ ...form, girikNumber: e.target.value })}
              placeholder="Contoh: GIRIK-C-104/KHD/2026"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Nama Pemohon *
            </label>
            <input
              type="text"
              required
              value={form.applicantName}
              onChange={(e) => setForm({ ...form, applicantName: e.target.value })}
              placeholder="Contoh: Ahmad Fauzi / PT ..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Jenis Hak Sertifikat
            </label>
            <select
              value={form.rightType}
              onChange={(e) => setForm({ ...form, rightType: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm focus:outline-none focus:border-emerald-500"
            >
              <option value={RIGHT_TYPES.SHM}>SHM (Sertifikat Hak Milik)</option>
              <option value={RIGHT_TYPES.SHGB}>SHGB (Sertifikat Hak Guna Bangunan)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Klasifikasi Zona Geospasial
            </label>
            <select
              value={form.zone}
              onChange={(e) => setForm({ ...form, zone: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm focus:outline-none focus:border-emerald-500"
            >
              <option value={ZONE_TYPES.DARAT}>DARAT (Daratan Resmi)</option>
              <option value={ZONE_TYPES.PERAIRAN}>PERAIRAN / LAUT (Wajib KKPRL KKP)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Latitude (Koordinat GPS) *
            </label>
            <input
              type="text"
              required
              value={form.latitude}
              onChange={(e) => setForm({ ...form, latitude: e.target.value })}
              placeholder="Contoh: -6.085412"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm font-mono focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Longitude (Koordinat GPS) *
            </label>
            <input
              type="text"
              required
              value={form.longitude}
              onChange={(e) => setForm({ ...form, longitude: e.target.value })}
              placeholder="Contoh: 106.642311"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm font-mono focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        {/* Geospatial Guard KKPRL Toggle */}
        <div
          className={`p-4 rounded-xl border transition ${
            form.zone === ZONE_TYPES.PERAIRAN
              ? form.hasKKPRL
                ? "bg-emerald-500/10 border-emerald-500/30"
                : "bg-rose-500/10 border-rose-500/40"
              : "bg-slate-950/70 border-slate-800"
          }`}
        >
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={form.hasKKPRL}
              onChange={(e) => setForm({ ...form, hasKKPRL: e.target.checked })}
              className="mt-1 w-4 h-4 rounded accent-emerald-500"
            />
            <div className="text-sm">
              <span className="font-semibold text-white block">
                Memiliki Izin KKPRL Resmi dari KKP (Kesesuaian Kegiatan Pemanfaatan Ruang Laut)
              </span>
              <span className="text-xs text-slate-400">
                {form.zone === ZONE_TYPES.PERAIRAN && !form.hasKKPRL
                  ? "Perhatian: Zona PERAIRAN tanpa KKPRL akan langsung ditolak (revert) oleh Geospatial Guard di Smart Contract (Mitigasi Pagar Laut Tangerang)."
                  : "Wajib dicentang hanya jika bidang berada di zona perairan dan memiliki izin resmi KKP."}
              </span>
            </div>
          </label>
        </div>

        {/* Document SHA-256 Hashing */}
        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
              Sidik Jari Dokumen Fisik (SHA-256 On-Chain) *
            </label>
            <button
              type="button"
              onClick={handleGenerateTextHash}
              className="text-xs text-emerald-400 hover:text-emerald-300 underline"
            >
              Atau buat hash otomatis dari data form
            </button>
          </div>

          <input
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.txt"
            onChange={handleFileChange}
            className="block w-full text-xs text-slate-300 file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-800 file:text-emerald-300 hover:file:bg-slate-700 cursor-pointer"
          />

          {hashing && (
            <p className="text-xs text-amber-300">Menghitung SHA-256 di browser...</p>
          )}
          {selectedFileName && (
            <p className="text-xs text-slate-400">
              Sumber file: <span className="text-slate-200">{selectedFileName}</span>
            </p>
          )}

          <input
            type="text"
            required
            value={form.documentHash}
            onChange={(e) => setForm({ ...form, documentHash: e.target.value })}
            placeholder="64 karakter hex SHA-256 akan muncul otomatis di sini..."
            className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-emerald-300 text-xs font-mono focus:outline-none focus:border-emerald-500"
          />
        </div>

        {/* Error & Success Alerts */}
        {errorMsg && (
          <div className="p-4 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-sm">
            <p className="font-semibold text-rose-300 mb-1">Transaksi Ditolak / Gagal:</p>
            <p className="font-mono text-xs break-words">{errorMsg}</p>
          </div>
        )}

        {txResult && (
          <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-sm space-y-1">
            <p className="font-semibold text-emerald-300">
              Permohonan Berhasil Dicatat On-Chain (Status: PENDING — Menunggu Kuorum 5/7 Validator)
            </p>
            <p className="text-xs font-mono break-all">Tx Hash: {txResult.txHash}</p>
            <p className="text-xs text-emerald-300/90">
              Block #{txResult.blockNumber} • Gas Used: {txResult.gasUsed}
            </p>
            {explorerUrl && (
              <a
                href={explorerUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-block mt-1 text-xs underline text-emerald-300 hover:text-white"
              >
                Lihat di Sepolia Etherscan ↗
              </a>
            )}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-sm font-semibold transition shadow-md"
          >
            {submitting
              ? "Menunggu Konfirmasi MetaMask..."
              : "Ajukan Permohonan ke Blockchain"}
          </button>
        </div>
      </form>
    </div>
  );
}