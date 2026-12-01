import React, { useState } from 'react';
import CertificateCard from '../components/CertificateCard';

export default function ValidatorPanelPage({
  certificates,
  currentAccount,
  onVote,
  onRevoke,
  txPending,
}) {
  const [filter, setFilter] = useState('ALL');
  const [revokeReasons, setRevokeReasons] = useState({});

  const filtered = certificates.filter((c) => {
    if (filter === 'ALL') return true;
    return c.status === filter;
  });

  const isValidator = currentAccount.role === 'VALIDATOR' || currentAccount.role === 'MA_ROLE';
  const isMA = currentAccount.role === 'MA_ROLE';

  return (
    <div className="space-y-4">
      <div className="bg-white border border-gray-300 rounded px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wide text-[#0B1F3A]">
            Meja Verifikasi & Pemungutan Suara 7 Instansi Validator
          </h2>
          <p className="text-xs text-gray-600 mt-0.5">
            Penerbitan sertifikat memerlukan persetujuan minimal 5 dari 7 instansi anggota konsorsium (otomatis REJECTED bila 3 menolak).
          </p>
        </div>

        <div className="flex flex-wrap shrink-0 border border-gray-300 rounded overflow-hidden">
          {['ALL', 'PENDING', 'ISSUED', 'REJECTED', 'REVOKED'].map((st) => (
            <button
              key={st}
              onClick={() => setFilter(st)}
              className={`px-3 py-1.5 text-xs font-mono border-r last:border-r-0 border-gray-300 ${
                filter === st
                  ? 'bg-[#0B1F3A] text-white font-semibold'
                  : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-gray-300 rounded p-8 text-center text-xs text-gray-500">
          Belum ada berkas permohonan pada kategori <span className="font-mono font-semibold">{filter}</span>.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((cert) => {
            const alreadyVoted = currentAccount.validatorId && cert.votes[currentAccount.validatorId];

            return (
              <CertificateCard key={cert.id} cert={cert}>
                {cert.status === 'PENDING' && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-xs text-gray-700">
                      {!isValidator &&
                        'Akses Read-Only. Ganti akun di MetaMask ke salah satu dari 7 Validator untuk melakukan verifikasi.'}
                      {isValidator && alreadyVoted && (
                        <span className="font-semibold text-emerald-800">
                          Instansi Anda telah mencatat suara ({alreadyVoted}) untuk berkas ini.
                        </span>
                      )}
                      {isValidator &&
                        !alreadyVoted &&
                        'Periksa kesesuaian data yuridis, koordinat spasial, dan hash warkah sebelum memutus:'}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        disabled={txPending}
                        onClick={() => onVote(cert.id, 'APPROVE')}
                        className="px-3.5 py-1.5 rounded bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold transition"
                      >
                        {txPending ? 'Memproses...' : 'Setujui (Approve)'}
                      </button>
                      <button
                        disabled={txPending}
                        onClick={() => onVote(cert.id, 'REJECT')}
                        className="px-3.5 py-1.5 rounded bg-red-700 hover:bg-red-800 disabled:opacity-50 text-white text-xs font-semibold transition"
                      >
                        {txPending ? 'Memproses...' : 'Tolak (Reject)'}
                      </button>
                    </div>
                  </div>
                )}

                {cert.status === 'ISSUED' && (
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
                    <div className="text-xs text-gray-600">
                      Sertifikat telah terbit. Pencabutan hak hanya dapat dieksekusi oleh{' '}
                      <strong>Mahkamah Agung (MA_ROLE)</strong> berdasarkan putusan berkekuatan hukum tetap.
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        placeholder="Nomor Putusan (cth: Putusan MA No. 45/TUN/2026)"
                        value={revokeReasons[cert.id] || ''}
                        onChange={(e) =>
                          setRevokeReasons({ ...revokeReasons, [cert.id]: e.target.value })
                        }
                        className="border border-gray-300 rounded px-2.5 py-1.5 text-xs w-64 font-mono"
                      />
                      <button
                        disabled={txPending}
                        onClick={() =>
                          onRevoke(
                            cert.id,
                            revokeReasons[cert.id] || 'Putusan Sengketa MA No. 45/TUN/2026'
                          )
                        }
                        className="px-3 py-1.5 rounded bg-red-800 hover:bg-red-900 disabled:opacity-50 text-white text-xs font-semibold whitespace-nowrap"
                      >
                        {txPending
                          ? 'Memproses...'
                          : isMA
                          ? 'Eksekusi Pencabutan (Revoke)'
                          : 'Uji Revoke (Non-MA)'}
                      </button>
                    </div>
                  </div>
                )}
              </CertificateCard>
            );
          })}
        </div>
      )}
    </div>
  );
}