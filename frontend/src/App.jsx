import { useCallback, useEffect, useState } from "react";
import Navbar from "./components/Navbar";
import RoleBanner from "./components/RoleBanner";
import SubmitProposalPage from "./pages/SubmitProposalPage";
import ValidatorPage from "./pages/ValidatorPage";
import { CHAIN_ID, NETWORK_NAME } from "./web3/contractConfig";
import { fetchAllProposals, fetchUserRole } from "./web3/landRegistryService";
import {
  connectWallet,
  getConnectedWallet,
  subscribeWalletEvents,
  switchToExpectedNetwork,
} from "./web3/walletService";

export default function App() {
  const [activeTab, setActiveTab] = useState("submit");
  const [wallet, setWallet] = useState(null);
  const [roleInfo, setRoleInfo] = useState({
    role: "OBSERVER",
    institution: "Pengawas / Publik",
  });
  const [proposals, setProposals] = useState([]);
  const [loadingWallet, setLoadingWallet] = useState(false);
  const [loadingProposals, setLoadingProposals] = useState(false);
  const [globalError, setGlobalError] = useState("");

  const loadBlockchainData = useCallback(async (walletData) => {
    if (!walletData?.address || !walletData.isCorrectNetwork) return;
    setLoadingProposals(true);
    setGlobalError("");
    try {
      const [roleRes, proposalRes] = await Promise.all([
        fetchUserRole(walletData.address),
        fetchAllProposals(),
      ]);
      setRoleInfo(roleRes);
      setProposals(proposalRes);
    } catch (err) {
      setGlobalError(
        `Gagal membaca Smart Contract di jaringan ${NETWORK_NAME}. Pastikan node blockchain aktif dan kontrak sudah di-deploy. (${err.message})`
      );
    } finally {
      setLoadingProposals(false);
    }
  }, []);

  // Cek koneksi wallet saat pertama kali dibuka + pasang listener ganti akun MetaMask
  useEffect(() => {
    let mounted = true;

    async function init() {
      try {
        const connected = await getConnectedWallet();
        if (mounted && connected) {
          setWallet(connected);
          await loadBlockchainData(connected);
        }
      } catch (err) {
        if (mounted) setGlobalError(err.message);
      }
    }
    init();

    const unsubscribe = subscribeWalletEvents({
      onAccountsChanged: async (newAddress) => {
        if (!newAddress) {
          setWallet(null);
          setRoleInfo({ role: "OBSERVER", institution: "Pengawas / Publik" });
          return;
        }
        const updated = await getConnectedWallet();
        setWallet(updated);
        if (updated) await loadBlockchainData(updated);
      },
      onChainChanged: async (newChainId) => {
        const updated = await getConnectedWallet();
        if (updated) {
          const synced = {
            ...updated,
            chainId: newChainId,
            isCorrectNetwork: newChainId === CHAIN_ID,
          };
          setWallet(synced);
          if (synced.isCorrectNetwork) {
            await loadBlockchainData(synced);
          }
        }
      },
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [loadBlockchainData]);

  const handleConnect = async () => {
    setLoadingWallet(true);
    setGlobalError("");
    try {
      const connected = await connectWallet();
      setWallet(connected);
      if (connected.isCorrectNetwork) {
        await loadBlockchainData(connected);
      }
    } catch (err) {
      setGlobalError(err.message);
    } finally {
      setLoadingWallet(false);
    }
  };

  const handleSwitchNetwork = async () => {
    setGlobalError("");
    try {
      await switchToExpectedNetwork();
      const updated = await getConnectedWallet();
      setWallet(updated);
      if (updated?.isCorrectNetwork) {
        await loadBlockchainData(updated);
      }
    } catch (err) {
      setGlobalError(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        wallet={wallet}
        onConnect={handleConnect}
        onSwitchNetwork={handleSwitchNetwork}
        loadingWallet={loadingWallet}
      />

      <RoleBanner wallet={wallet} roleInfo={roleInfo} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {globalError && (
          <div className="p-4 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-sm">
            {globalError}
          </div>
        )}

        {activeTab === "submit" && (
          <SubmitProposalPage
            wallet={wallet}
            roleInfo={roleInfo}
            onProposalSubmitted={() => loadBlockchainData(wallet)}
          />
        )}

        {activeTab === "validator" && (
          <ValidatorPage
            wallet={wallet}
            roleInfo={roleInfo}
            proposals={proposals}
            loadingProposals={loadingProposals}
            onRefresh={() => loadBlockchainData(wallet)}
          />
        )}

        {/* Placeholder sementara untuk 2 halaman yang dikerjakan Willson di branch feat/frontend-ui */}
        {activeTab === "audit" && (
          <div className="p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-2">
            <h2 className="text-lg font-bold text-white">
              Dashboard Audit Real-Time KPK & Ombudsman
            </h2>
            <p className="text-sm text-slate-400">
              Menunggu integrasi komponen <code className="text-emerald-400">AuditDashboardPage.jsx</code> dari branch <code className="text-sky-400">feat/frontend-ui</code>.
            </p>
          </div>
        )}

        {activeTab === "verify" && (
          <div className="p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-2">
            <h2 className="text-lg font-bold text-white">
              Modul D: Verifikasi Keaslian Sertifikat (SHA-256)
            </h2>
            <p className="text-sm text-slate-400">
              Menunggu integrasi komponen <code className="text-emerald-400">VerifyDocumentPage.jsx</code> dari branch <code className="text-sky-400">feat/frontend-ui</code>.
            </p>
          </div>
        )}
      </main>

      <footer className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
        TanahChain Consortium Ledger • Proyek Sumatif Blockchain Technology (Studi Kasus Pagar Laut Tangerang)
      </footer>
    </div>
  );
}