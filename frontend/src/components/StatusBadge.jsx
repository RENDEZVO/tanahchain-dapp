const STATUS_STYLES = {
  0: {
    label: "PENDING · Menunggu Kuorum",
    dot: "bg-amber-600",
    className: "bg-amber-50 text-amber-900 border-amber-300",
  },
  1: {
    label: "ISSUED · Sah Terbit",
    dot: "bg-emerald-700",
    className: "bg-emerald-50 text-emerald-900 border-emerald-300",
  },
  2: {
    label: "REJECTED · Ditolak",
    dot: "bg-red-700",
    className: "bg-red-50 text-red-900 border-red-300",
  },
  3: {
    label: "REVOKED · Dicabut MA",
    dot: "bg-indigo-700",
    className: "bg-indigo-50 text-indigo-900 border-indigo-300",
  },
};

export default function StatusBadge({ status }) {
  const config = STATUS_STYLES[Number(status)] || {
    label: "UNKNOWN",
    dot: "bg-stone-500",
    className: "bg-stone-100 text-stone-700 border-stone-300",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-semibold tracking-wide border ${config.className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
}