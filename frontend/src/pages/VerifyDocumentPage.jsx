import React, { useEffect, useState } from 'react';
import CertificateCard from '../components/CertificateCard';
import { hashFileSHA256 } from '../web3/hashHelper';
import { verifyDocumentOnChain } from '../web3/landRegistryService';

const normalizeHash = (val) => String(val || '').trim().toLowerCase().replace(/^0x/, '');

export default function VerifyDocumentPage({ certificates, isConnected }) {
  const [query, setQuery] = useState('');
  const [uploadedHash, setUploadedHash] = useState('');
  const [onChainCheck, setOnChainCheck] = useState(null);

  const handleFileVerify = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const hex = await hashFileSHA256(file);
    const fullHex = `0x${hex}`;
    setUploadedHash(fullHex);
    setQuery(fullHex);
  };

  const trimmed = query.trim();
  const normalizedQuery = normalizeHash(trimmed);

  const matched = certificates.find(
    (c) =>
      trimmed !== '' &&
      (c.id.toLowerCase() === trimmed.toLowerCase() ||
        c.girikNumber.toLowerCase() === trimmed.toLowerCase() ||
        normalizeHash(c.documentHash) === normalizedQuery)
  );

  // Verifikasi silang langsung ke fungsi view verifyDocument() pada Smart Contract
  useEffect(() => {
    let active = true;
    async function runOnChainCheck() {
      if (!isConnected || !matched) {
        setOnChainCheck(null);
        return;
      }
      try {
        const hashToVerify = uploadedHash || matched.documentHash;
        const res = await verifyDocumentOnChain(matched.proposalId, hashToVerify);
        if (active) setOnChainCheck(res);
      } catch {
        if (active) setOnChainCheck(null);
      }
    }
    runOnChainCheck();
    return () => {
      active = false;
    };
  }, [isConnected, matched, uploadedHash]);

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <div className="bg-white border border-gray-300 rounded overflow-hidden">
        <div className="bg-gray-50 px-5 py-3.5 border-b border-gray-300">
          <h2 className="text-sm font-bold uppercase tracking-wide text-[#0B1F3A]">
            Layanan Pengecekan Keaslian Sertifikat & Warkah Digital
          </h2>
          <p className="text-xs text-gray-600 mt-0.5">
            Verifikasi silang ID Sertifikat, Nomor Girik, atau pencocokan digest SHA-256 berkas fisik langsung dengan catatan Smart Contract.
          </p>
        </div>

        <div className="p-5 space-y-3">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Parameter Pencarian (ID Sertifikat / Nomor Girik / Hash SHA-256)
            </label>
            <input
              type="text"
              placeholder="Contoh: CERT-2026-001 atau nomor girik atau 0x9f86d0..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setUploadedHash('');
              }}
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

      {trimmed !== '' && (
        <div>
          {matched ? (
            <div className="space-y-3">
              <div className="p-3 bg-emerald-50 border border-emerald-400 text-xs text-emerald-950 font-medium space-y-1">
                <div>
                  <strong>HASIL VERIFIKASI VALID:</strong> Dokumen ditemukan pada Smart Contract TanahChain.
                </div>
                {onChainCheck && (
                  <div className="font-mono text-[11px] text-emerald-900">
                    On-Chain verifyDocument(): {onChainCheck.isHashMatch ? 'HASH COCOK (MATCH)' : 'HASH TIDAK COCOK'} · Status: {onChainCheck.statusLabel}
                  </div>
                )}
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