import React from 'react';

const STATUS_STYLES = {
  PENDING: 'bg-amber-50 text-amber-900 border-amber-400',
  ISSUED: 'bg-emerald-50 text-emerald-900 border-emerald-500',
  REJECTED: 'bg-red-50 text-red-900 border-red-400',
  REVOKED: 'bg-slate-200 text-slate-900 border-slate-500',
};

export default function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || 'bg-gray-100 text-gray-800 border-gray-400';
  return (
    <span className={`inline-block px-2 py-0.5 rounded-sm text-[11px] font-mono font-semibold tracking-wide border ${style}`}>
      {status}
    </span>
  );
}