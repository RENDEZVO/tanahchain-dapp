import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { VALIDATORS } from '../data/institutions';

export default function CertificateModal({ cert, onClose }) {
  if (!cert) return null;

  const isRevoked = cert.status === 'REVOKED';
  const isIssued = cert.status === 'ISSUED';
  const votes = cert.votes || {};
  const approveCount = Object.values(votes).filter((v) => v === 'APPROVE').length;

  const qrPayload = JSON.stringify({
    certId: cert.id,
    girik: cert.girikNumber,
    status: cert.status,
    sha256: cert.documentHash,
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 overflow-y-auto">
      <div className="relative bg-white w-full max-w-3xl rounded border-2 border-[#0B1F3A] shadow-2xl overflow-hidden my-6">
        {/* Stempel Dinamis Putusan MA jika REVOKED */}
        {isRevoked && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-20">
            <div className="border-4 border-red-700/85 text-red-700/85 px-6 py-3 rounded -rotate-12 text-center bg-white/75">
              <div className="text-xl md:text-2xl font-black tracking-widest uppercase">
                DICABUT BERDASARKAN PUTUSAN MA
              </div>
              {cert.revocationReason && (
                <div className="text-xs font-bold mt-1 max-w-md">{cert.revocationReason}</div>
              )}
            </div>
          </div>
        )}

        {/* Header Dokumen Resmi */}
        <div className="bg-[#0B1F3A] text-white px-6 py-4 flex items-center justify-between border-b-4 border-amber-500">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-widest text-amber-400">
              Konsorsium Agraria &amp; Tata Ruang Nasional • Ledger TanahChain
            </p>
            <h2 className="text-base sm:text-lg font-bold tracking-wide mt-0.5">
              KUTIPAN SERTIFIKAT ELEKTRONIK PERTANAHAN (e-SERTIFIKAT)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-200 hover:text-white text-xs font-mono px-3 py-1.5 rounded border border-gray-500 print:hidden"
          >
            TUTUP ✕
          </button>
        </div>

        {/* Isi Sertifikat */}
        <div className="p-6 space-y-5 text-sm text-gray-800 relative z-10">
          <div className="flex flex-col md:flex-row justify-between gap-4 pb-4 border-b border-gray-200">
            <div className="space-y-1.5">
              <div className="inline-block px-2.5 py-0.5 rounded-sm text-xs font-mono font-bold bg-gray-100 border border-gray-300 text-[#0B1F3A]">
                NOMOR REGISTRASI: {cert.id}
              </div>
              <div className="text-base font-bold text-gray-900 pt-1">
                {cert.rightType} — {cert.girikNumber}
              </div>
              <div>
                <span className="text-gray-500">Pemegang Hak:</span>{' '}
                <span className="font-semibold text-gray-900">{cert.applicantName}</span>
              </div>
              <div>
                <span className="text-gray-500">Koordinat Spasial:</span>{' '}
                <span className="font-mono text-xs">
                  {cert.latitude}, {cert.longitude}
                </span>{' '}
                <span className="ml-1 px-2 py-0.5 text-[11px] font-mono font-semibold rounded-sm bg-gray-100 border border-gray-300">
                  ZONA {cert.zone}
                </span>
              </div>
              <div>
                <span className="text-gray-500">Status Hukum:</span>{' '}
                <span
                  className={`font-mono font-bold ${
                    isIssued
                      ? 'text-emerald-700'
                      : isRevoked
                      ? 'text-red-700'
                      : 'text-amber-700'
                  }`}
                >
                  {cert.status}
                </span>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center p-3 border border-gray-300 rounded bg-gray-50 shrink-0">
              <QRCodeSVG value={qrPayload} size={96} level="M" />
              <span className="text-[10px] text-gray-500 mt-1.5 font-mono">
                Verifikasi On-Chain
              </span>
            </div>
          </div>

          {/* Sidik Jari Dokumen SHA-256 */}
          <div className="bg-gray-50 border border-gray-300 rounded p-3">
            <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-gray-500 mb-1">
              Sidik Jari Warkah / Girik (SHA-256 On-Chain)
            </div>
            <div className="font-mono text-xs break-all text-gray-800">
              {cert.documentHash}
            </div>
          </div>

          {isRevoked && cert.revocationReason && (
            <div className="bg-red-50 border border-red-300 rounded p-3 text-xs text-red-950">
              <div className="font-bold font-mono uppercase">Amar Pencabutan Mahkamah Agung:</div>
              <p className="mt-1">{cert.revocationReason}</p>
            </div>
          )}

          {/* Pengesahan 7 Lembaga Konsorsium */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-gray-700 mb-2">
              Pengesahan Konsorsium Validator ({approveCount}/7 Lembaga — Kuorum Min. 5)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {VALIDATORS.map((v) => {
                const statusVote = votes[v.id];
                const isApprove = statusVote === 'APPROVE';
                const isReject = statusVote === 'REJECT';
                return (
                  <div
                    key={v.id}
                    className={`flex items-center justify-between px-3 py-1.5 rounded-sm border ${
                      isApprove
                        ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                        : isReject
                        ? 'bg-red-50 border-red-300 text-red-950'
                        : 'bg-gray-50 border-gray-200 text-gray-500'
                    }`}
                  >
                    <span className="truncate pr-2 font-medium">{v.name}</span>
                    <span className="font-mono font-bold shrink-0">
                      {isApprove ? '✓ SETUJU' : isReject ? '✕ TOLAK' : '• MENUNGGU'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Cetak */}
        <div className="bg-gray-100 px-6 py-3 border-t border-gray-300 flex items-center justify-between print:hidden">
          <span className="text-[11px] text-gray-600">
            Dokumen ini diterbitkan langsung dari status ledger Smart Contract LandRegistry.
          </span>
          <button
            type="button"
            onClick={() => window.print()}
            className="bg-[#0B1F3A] hover:bg-[#15345E] text-white text-xs font-semibold px-4 py-2 rounded transition"
          >
            Cetak / Simpan PDF
          </button>
        </div>
      </div>
    </div>
  );
}