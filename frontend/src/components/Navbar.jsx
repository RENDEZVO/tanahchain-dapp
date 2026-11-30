import { NETWORK_NAME } from "../web3/contractConfig";
import { shortenAddress } from "../web3/walletService";

const NAV_ITEMS = [
  { id: "audit", label: "Audit & KPK" },
  { id: "submit", label: "Pengajuan Sertifikat" },
  { id: "validator", label: "Konsensus 7 Validator" },
  { id: "verify", label: "Verifikasi Dokumen" },
];

export default function Navbar({
  activeTab,
  setActiveTab,
  wallet,
  onConnect,
  onSwitchNetwork,
  loadingWallet,
}) {
  return (
    <header className="sticky top-0 z-30 bg-white border-b border-stone-200">
      {/* Garis aksen resmi di paling atas */}
      <div className="h-1 bg-slate-900 w-full" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4 py-3.5">
          {/* Identitas Sistem */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded bg-slate-900 text-white flex items-center justify-center font-bold text-sm tracking-wider">
              TC
            </div>
            <div>
              <h1 className="text-base font-bold text-stone-900 leading-tight tracking-tight">
                TanahChain
              </h1>
              <p className="text-[11px] text-stone-500 font-medium">
                Registri Pertanahan Konsorsium · Kuorum 5/7
              </p>
            </div>
          </div>

          {/* Koneksi Wallet */}
          <div className="flex items-center gap-2">
            {wallet?.address ? (
              <>
                {!wallet.isCorrectNetwork ? (
                  <button
                    onClick={onSwitchNetwork}
                    className="px-3 py-1.5 rounded bg-red-700 hover:bg-red-800 text-white text-xs font-semibold transition"
                  >
                    Pindah ke {NETWORK_NAME}
                  </button>
                ) : (
                  <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-stone-100 border border-stone-200 text-xs font-medium text-stone-700">
                    <span className="w-2 h-2 rounded-full bg-emerald-600" />
                    {NETWORK_NAME}
                  </span>
                )}
                <div className="px-3 py-1.5 rounded bg-slate-900 text-white text-xs font-mono">
                  {shortenAddress(wallet.address)}
                </div>
              </>
            ) : (
              <button
                onClick={onConnect}
                disabled={loadingWallet}
                className="px-4 py-2 rounded bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold transition"
              >
                {loadingWallet ? "Menghubungkan..." : "Hubungkan MetaMask"}
              </button>
            )}
          </div>
        </div>

        {/* Tab Navigasi dengan garis bawah tegas */}
        <nav className="flex items-center gap-1 -mb-px overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition ${
                  active
                    ? "border-slate-900 text-slate-900 font-semibold"
                    : "border-transparent text-stone-500 hover:text-stone-900 hover:border-stone-300"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}