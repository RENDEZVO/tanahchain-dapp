import { CONTRACT_ADDRESS } from "../web3/contractConfig";
import { shortenAddress } from "../web3/walletService";

const ROLE_BADGE_STYLES = {
  SUBMITTER: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  VALIDATOR: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  MA_VALIDATOR: "bg-purple-500/15 text-purple-300 border-purple-500/30",
  ADMIN: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  OBSERVER: "bg-slate-700/60 text-slate-300 border-slate-600",
};

export default function RoleBanner({ wallet, roleInfo }) {
  return (
    <div className="bg-slate-900/70 border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-slate-400">Peran Aktif:</span>
          {wallet?.address ? (
            <>
              <span
                className={`px-2 py-0.5 rounded border font-semibold ${
                  ROLE_BADGE_STYLES[roleInfo.role] || ROLE_BADGE_STYLES.OBSERVER
                }`}
              >
                {roleInfo.role}
              </span>
              <span className="text-slate-200 font-medium">
                {roleInfo.institution}
              </span>
            </>
          ) : (
            <span className="text-amber-300">
              Mode Read-Only (Hubungkan MetaMask untuk bertransaksi sesuai peran RBAC)
            </span>
          )}
        </div>

        <div className="text-slate-400 font-mono">
          Contract: <span className="text-slate-300">{shortenAddress(CONTRACT_ADDRESS)}</span>
        </div>
      </div>
    </div>
  );
}