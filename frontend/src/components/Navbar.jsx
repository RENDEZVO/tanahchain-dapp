import { NETWORK_NAME } from "../web3/contractConfig";
import { shortenAddress } from "../web3/walletService";

const NAV_ITEMS = [
  { id: "audit", label: "Dashboard Audit & KPK" },
  { id: "submit", label: "Pengajuan Sertifikat" },
  { id: "validator", label: "Panel 7 Validator & MA" },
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
    <header className="sticky top-0 z-30 bg-slate-900/95 backdrop-blur border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 py-3.5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-600 flex items-center justify-center font-bold text-white shadow">
              TC
            </div>
            <div>
              <h1 className="text-base font-bold text-white tracking-tight">
                TanahChain <span className="text-emerald-400">Ledger</span>
              </h1>
              <p className="text-[11px] text-slate-400">
                Konsorsium Pertanahan 7 Lembaga • PBFT 5-of-7 Quorum
              </p>
            </div>
          </div>

          <nav className="flex flex-wrap items-center gap-1.5">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition ${
                    active
                      ? "bg-emerald-600 text-white shadow-sm"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {wallet?.address ? (
              <>
                {!wallet.isCorrectNetwork ? (
                  <button
                    onClick={onSwitchNetwork}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition"
                  >
                    Pindah ke {NETWORK_NAME}
                  </button>
                ) : (
                  <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs text-emerald-400">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    {NETWORK_NAME}
                  </span>
                )}
                <div className="px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs font-mono text-slate-200">
                  {shortenAddress(wallet.address)}
                </div>
              </>
            ) : (
              <button
                onClick={onConnect}
                disabled={loadingWallet}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold transition shadow"
              >
                {loadingWallet ? "Menghubungkan..." : "Connect MetaMask"}
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}