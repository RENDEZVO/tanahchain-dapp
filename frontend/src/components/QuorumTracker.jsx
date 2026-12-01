import React from 'react';
import { VALIDATORS } from '../data/institutions';

export default function QuorumTracker({ votes = {} }) {
  const approveCount = Object.values(votes).filter((v) => v === 'APPROVE').length;
  const rejectCount = Object.values(votes).filter((v) => v === 'REJECT').length;
  const progressPct = Math.min((approveCount / 5) * 100, 100);

  return (
    <div className="bg-gray-50 border border-gray-300 rounded p-3 mt-3">
      <div className="flex items-center justify-between text-xs mb-2">
        <span className="font-semibold text-gray-800 uppercase tracking-wide text-[11px]">
          Status Verifikasi Konsorsium (Syarat Kuorum: 5 dari 7 Instansi)
        </span>
        <span className="font-mono font-semibold text-[#0B1F3A]">
          {approveCount}/5 Setuju {rejectCount > 0 ? `| ${rejectCount} Tolak` : ''}
        </span>
      </div>

      {/* Bar tipis tegas */}
      <div className="w-full bg-gray-200 h-1.5 mb-3 overflow-hidden">
        <div
          className="bg-[#0B1F3A] h-1.5 transition-all duration-500 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Matriks 7 Lembaga */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5">
        {VALIDATORS.map((v) => {
          const vote = votes[v.id];
          let rowStyle = 'bg-white border-gray-300 text-gray-600';
          let label = 'MENUNGGU';
          if (vote === 'APPROVE') {
            rowStyle = 'bg-emerald-50 border-emerald-500 text-emerald-900';
            label = 'SETUJU';
          } else if (vote === 'REJECT') {
            rowStyle = 'bg-red-50 border-red-400 text-red-900';
            label = 'TOLAK';
          }

          return (
            <div key={v.id} className={`border rounded-sm px-2 py-1.5 ${rowStyle}`}>
              <div className="text-[11px] font-bold truncate">{v.code}</div>
              <div className="text-[10px] font-mono mt-0.5">{label}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}