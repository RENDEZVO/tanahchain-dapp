import React from 'react';
import { OBSERVERS } from '../data/institutions';
import { getExplorerTxUrl } from '../web3/walletService';
import InteractiveLandMap from '../components/InteractiveLandMap';

export default function DashboardAuditPage({ certificates, eventLogs }) {
  const stats = {
    total: certificates.length + eventLogs.filter((l) => l.event === 'GeospatialGuardRejected').length,
    issued: certificates.filter((c) => c.status === 'ISSUED').length,
    rejected:
      certificates.filter((c) => c.status === 'REJECTED').length +
      eventLogs.filter((l) => l.event === 'GeospatialGuardRejected').length,
    revoked: certificates.filter((c) => c.status === 'REVOKED').length,
  };

  return (
    <div className="space-y-5">
      {/* Rekapitulasi Statistik */}
      <div className="bg-white border border-gray-300 rounded overflow-hidden">
        <div className="bg-gray-50 px-4 py-2.5 border-b border-gray-300 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#0B1F3A]">
            Ikhtisar Status Registrasi & Pencegahan Pelanggaran Spasial
          </h2>
          <span className="text-[11px] font-mono text-gray-500">
            Pengawas: {OBSERVERS.map((o) => o.name).join(' • ')}
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-gray-300">
          <div className="p-4">
            <div className="text-[11px] font-mono uppercase text-gray-500">Total Permohonan Masuk</div>
            <div className="text-2xl font-bold text-gray-900 mt-1 font-mono">{stats.total}</div>
          </div>
          <div className="p-4">
            <div className="text-[11px] font-mono uppercase text-emerald-800">Sertifikat Terbit (ISSUED)</div>
            <div className="text-2xl font-bold text-emerald-800 mt-1 font-mono">{stats.issued}</div>
          </div>
          <div className="p-4">
            <div className="text-[11px] font-mono uppercase text-red-800">Ditolak Guard / Konsensus</div>
            <div className="text-2xl font-bold text-red-800 mt-1 font-mono">{stats.rejected}</div>
          </div>
          <div className="p-4">
            <div className="text-[11px] font-mono uppercase text-gray-700">Dicabut Putusan MA (REVOKED)</div>
            <div className="text-2xl font-bold text-gray-800 mt-1 font-mono">{stats.revoked}</div>
          </div>
        </div>
      </div>

      {/* Peta Satelit Real-Time Bidang Tanah */}
      <InteractiveLandMap
        certificates={certificates}
        eventLogs={eventLogs}
        selectable={false}
        height="360px"
      />

      {/* Tabel Jejak Audit Permanen */}
      <div className="bg-white border border-gray-300 rounded overflow-hidden">
        <div className="bg-gray-50 px-4 py-3 border-b border-gray-300 flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#0B1F3A]">
              Catatan Peristiwa Blockchain (Immutable Audit Trail)
            </h3>
            <p className="text-[11px] text-gray-600 mt-0.5">
              Seluruh riwayat pengajuan, penolakan koordinat laut, persetujuan validator, dan pencabutan tercatat permanen dari event on-chain.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-gray-100 text-gray-700 border-b border-gray-300 font-mono text-[11px] uppercase">
                <th className="py-2.5 px-4 border-r border-gray-200">Timestamp</th>
                <th className="py-2.5 px-4 border-r border-gray-200">Jenis Event</th>
                <th className="py-2.5 px-4 border-r border-gray-200">Instansi / Aktor</th>
                <th className="py-2.5 px-4 border-r border-gray-200">Keterangan Audit</th>
                <th className="py-2.5 px-4">Tx Hash</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {eventLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-gray-500">
                    Belum ada transaksi tercatat pada Smart Contract ini. Ajukan permohonan pertama pada menu Permohonan Sertifikat.
                  </td>
                </tr>
              ) : (
                eventLogs.map((log) => {
                  const explorerUrl =
                    log.txHash && log.txHash.startsWith('0x') ? getExplorerTxUrl(log.txHash) : null;
                  return (
                    <tr key={log.id} className="hover:bg-gray-50">
                      <td className="py-2.5 px-4 font-mono text-gray-600 whitespace-nowrap border-r border-gray-100">
                        {log.timestamp}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap border-r border-gray-100">
                        <span
                          className={`px-2 py-0.5 rounded-sm font-mono text-[11px] border ${
                            log.event.includes('Rejected') || log.event.includes('Revoked')
                              ? 'bg-red-50 text-red-900 border-red-300'
                              : 'bg-blue-50 text-blue-900 border-blue-300'
                          }`}
                        >
                          {log.event}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 font-semibold text-gray-900 border-r border-gray-100">
                        {log.actor}
                      </td>
                      <td className="py-2.5 px-4 text-gray-700 border-r border-gray-100">{log.detail}</td>
                      <td className="py-2.5 px-4 font-mono">
                        {explorerUrl ? (
                          <a
                            href={explorerUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-blue-700 hover:underline"
                          >
                            {log.txHash.slice(0, 12)}...
                          </a>
                        ) : (
                          <span className="text-gray-600">
                            {log.txHash ? `${log.txHash.slice(0, 14)}...` : '-'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}