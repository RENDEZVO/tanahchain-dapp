import { CONTRACT_ADDRESS } from "../web3/contractConfig";
import { shortenAddress } from "../web3/walletService";

const ROLE_STYLES = {
  SUBMITTER: "bg-sky-100 text-sky-900 border-sky-300",
  VALIDATOR: "bg-emerald-100 text-emerald-900 border-emerald-300",
  MA_VALIDATOR: "bg-indigo-100 text-indigo-900 border-indigo-300",
  ADMIN: "bg-amber-100 text-amber-900 border-amber-300",
  OBSERVER: "bg-stone-200 text-stone-800 border-stone-300",
};

export default function RoleBanner({ wallet, roleInfo }) {
  return (
    <div className="bg-stone-100 border-b border-stone-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-stone-500 font-medium">Akses Wallet:</span>
          {wallet?.address ? (
            <>
              <span
                className={`px-2 py-0.5 rounded border font-semibold ${
                  ROLE_STYLES[roleInfo.role] || ROLE_STYLES.OBSERVER
                }`}
              >
                {roleInfo.role}
              </span>
              <span className="text-stone-800 font-semibold">
                {roleInfo.institution}
              </span>
            </>
          ) : (
            <span className="text-stone-700">
              Mode Baca Saja — hubungkan MetaMask untuk bertransaksi sesuai peran RBAC.
            </span>
          )}
        </div>

        <div className="text-stone-500 font-mono">
          Kontrak:{" "}
          <span className="text-stone-800 font-semibold">
            {shortenAddress(CONTRACT_ADDRESS)}
          </span>
        </div>
      </div>
    </div>
  );
}