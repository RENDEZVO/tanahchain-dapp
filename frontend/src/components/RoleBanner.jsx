import React from 'react';

export default function RoleBanner({ currentAccount }) {
  const accentBorder = {
    SUBMITTER: 'border-l-blue-700',
    VALIDATOR: 'border-l-emerald-700',
    MA_ROLE: 'border-l-amber-600',
    OBSERVER: 'border-l-gray-700',
  };

  return (
    <div
      className={`bg-white border border-gray-300 border-l-4 ${
        accentBorder[currentAccount.role] || 'border-l-[#0B1F3A]'
      } rounded px-4 py-2.5 mb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2`}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        <span className="font-mono uppercase text-gray-500">Otoritas Aktif:</span>
        <span className="font-semibold text-gray-900">{currentAccount.institution}</span>
        <span className="px-1.5 py-0.5 bg-gray-100 border border-gray-300 font-mono text-[11px] text-gray-800">
          {currentAccount.role}
        </span>
      </div>
      <div className="text-xs font-mono text-gray-600">
        Address: <span className="text-gray-900">{currentAccount.address.slice(0, 10)}...{currentAccount.address.slice(-6)}</span>
      </div>
    </div>
  );
}