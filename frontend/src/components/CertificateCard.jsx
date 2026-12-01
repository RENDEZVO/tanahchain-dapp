import React, { useState } from 'react';
import StatusBadge from './StatusBadge';
import QuorumTracker from './QuorumTracker';
import CertificateModal from './CertificateModal';

export default function CertificateCard({ cert, children }) {
  const [showModal, setShowModal] = useState(false);

  return (
    <>
      <div className="bg-white border border-gray-300 rounded overflow-hidden">
        {/* Header Berkas */}
        <div className="bg-gray-50 px-4 py-3 border-b border-gray-300 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold text-[#0B1F3A]">{cert.id}</span>
            <span className="text-gray-300">|</span>
            <span className="font-mono text-xs text-gray-700">{cert.girikNumber}</span>
            <StatusBadge status={cert.status} />
            <span className="text-[11px] font-mono px-1.5 py-0.5 bg-white border border-gray-300 text-gray-800">
              {cert.rightType}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-gray-500">Tgl Ajuan: {cert.createdAt}</span>
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="text-xs font-semibold px-2.5 py-1 rounded bg-[#0B1F3A] hover:bg-[#15345E] text-white transition"
            >
              Lihat e-Sertifikat
            </button>
          </div>
        </div>

        {/* Isi Metadata Berkas */}
        <div className="p-4">
          <div className="mb-3">
            <div className="text-[11px] uppercase font-mono text-gray-500">Pemohon / Pemegang Hak</div>
            <div className="text-sm font-bold text-gray-900">{cert.applicantName}</div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 border border-gray-200 divide-y sm:divide-y-0 sm:divide-x divide-gray-200 text-xs">
            <div className="p-2.5">
              <div className="text-[11px] text-gray-500">Koordinat Spasial</div>
              <div className="font-mono text-gray-900 mt-0.5">{cert.latitude}, {cert.longitude}</div>
            </div>
            <div className="p-2.5">
              <div className="text-[11px] text-gray-500">Klasifikasi Zona & KKPRL</div>
              <div className="mt-0.5 font-semibold">
                <span className={cert.zone === 'PERAIRAN' ? 'text-red-700' : 'text-gray-900'}>
                  {cert.zone}
                </span>
                <span className="text-gray-400 mx-1.5">/</span>
                <span className="text-gray-700">KKPRL: {cert.hasKKPRL ? 'Terlampir' : 'Tidak Ada'}</span>
              </div>
            </div>
            <div className="p-2.5 truncate">
              <div className="text-[11px] text-gray-500">Fingerprint SHA-256</div>
              <div className="font-mono text-gray-800 mt-0.5 truncate" title={cert.documentHash}>
                {cert.documentHash}
              </div>
            </div>
          </div>

          {cert.revocationReason && (
            <div className="mt-3 p-2.5 bg-red-50 border border-red-300 text-xs text-red-900">
              <span className="font-bold uppercase font-mono">Amar Pencabutan MA:</span> {cert.revocationReason}
            </div>
          )}

          <QuorumTracker votes={cert.votes} />

          {children && <div className="mt-3 pt-3 border-t border-gray-200">{children}</div>}
        </div>
      </div>

      {showModal && <CertificateModal cert={cert} onClose={() => setShowModal(false)} />}
    </>
  );
}