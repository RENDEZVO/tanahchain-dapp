import React, { useState } from 'react';
import CertificateCard from '../components/CertificateCard';

export default function VerifyDocumentPage({ certificates }) {
  const [query, setQuery] = useState('');
  const [uploadedHash, setUploadedHash] = useState('');

  const handleFileVerify = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const buffer = await file.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
    const hex = '0x' + Array.from(new Uint8Array(hashBuffer)).map((b) => b.toString(16).padStart(2, '0')).join('');
    setUploadedHash(hex);
    setQuery(hex);
  };

  const matched = certificates.find(
    (c) =>
      query.trim() !== '' &&
      (c.id.toLowerCase() === query.trim().toLowerCase() ||
        c.girikNumber.toLowerCase() === query.trim().toLowerCase() ||
        c.documentHash.toLowerCase() === query.trim().toLowerCase())
  );

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <div className="bg-white border border-gray-300 rounded overflow-hidden">
        <div className="bg-gray-50 px-5 py-3.5 border-b border-gray-300">
          <h2 className="text-sm font-bold uppercase tracking-wide text-[#0B1F3A]">
            Layanan Pengecekan Keaslian Sertifikat & Warkah Digital
          </h2>
          <p className="text-xs text-gray-600 mt-0.5">
            Verifikasi silang ID Sertifikat, Nomor Girik, atau pencocokan digest SHA-256 berkas fisik dengan catatan on-chain.
          </p>
        </div>

        <div className="p-5 space-y-3">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Parameter Pencarian (ID Sertifikat / Nomor Girik / Hash SHA-256)
            </label>
            <input
              type="text"
              placeholder="Contoh: CERT-2026-002 atau GIRIK-C.0514/2026 atau 0x9f86d0..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full border border-gray-300 rounded px-3.5 py-2 text-sm font-mono focus:outline-none focus:border-[#0B1F3A]"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-gray-50 p-3 rounded border border-gray-300">
            <span className="text-xs text-gray-700">Verifikasi melalui berkas dokumen (PDF / Scan Girik):</span>
            <input type="file" onChange={handleFileVerify} className="text-xs text-gray-700" />
          </div>

          {uploadedHash && (
            <div className="text-xs font-mono text-gray-700 break-all bg-gray-50 p-2 border border-gray-200">
              Digest SHA-256 Berkas: {uploadedHash}
            </div>
          )}
        </div>
      </div>

      {query.trim() !== '' && (
        <div>
          {matched ? (
            <div className="space-y-3">
              <div className="p-3 bg-emerald-50 border border-emerald-400 text-xs text-emerald-950 font-medium">
                <strong>HASIL VERIFIKASI VALID:</strong> Dokumen ditemukan pada ledger TanahChain. Rincian status hukum dan daftar instansi validator tercantum di bawah ini.
              </div>
              <CertificateCard cert={matched} />
            </div>
          ) : (
            <div className="p-3.5 bg-red-50 border border-red-400 text-xs text-red-950 font-medium">
              <strong>DATA TIDAK DITEMUKAN:</strong> Nomor registrasi atau hash dokumen tidak tercatat pada Smart Contract TanahChain.
            </div>
          )}
        </div>
      )}
    </div>
  );
}