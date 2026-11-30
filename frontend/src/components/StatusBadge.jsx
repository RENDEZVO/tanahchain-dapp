const STATUS_STYLES = {
  0: {
    label: "PENDING (Menunggu Kuorum 5/7)",
    className: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  },
  1: {
    label: "ISSUED (Sah Terbit)",
    className: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  },
  2: {
    label: "REJECTED (Ditolak Konsensus)",
    className: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  },
  3: {
    label: "REVOKED (Dicabut Putusan MA)",
    className: "bg-purple-500/15 text-purple-300 border-purple-500/30",
  },
};

export default function StatusBadge({ status }) {
  const config = STATUS_STYLES[Number(status)] || {
    label: "UNKNOWN",
    className: "bg-slate-700 text-slate-300 border-slate-600",
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${config.className}`}
    >
      {config.label}
    </span>
  );
}