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
        `Gagal membaca Smart Contract di jaringan ${NETWORK_NAME}. Pastikan node aktif dan kontrak telah di-deploy. (${err.message})`
      );
    } finally {
      setLoadingProposals(false);
    }
  }, []);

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
    <div className="min-h-screen bg-stone-100 text-stone-900 flex flex-col antialiased">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        wallet={wallet}
        onConnect={handleConnect}
        onSwitchNetwork={handleSwitchNetwork}
        loadingWallet={loadingWallet}
      />

      <RoleBanner wallet={wallet} roleInfo={roleInfo} />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        {globalError && (
          <div className="p-4 rounded bg-red-50 border-l-4 border-red-700 text-red-950 text-sm">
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

        {activeTab === "audit" && (
          <div className="p-10 rounded-lg bg-white border border-stone-200 text-center space-y-2">
            <h2 className="text-lg font-bold text-stone-900">
              Dashboard Audit Real-Time KPK & Ombudsman
            </h2>
            <p className="text-sm text-stone-600">
              Menunggu integrasi halaman <code className="font-mono text-xs bg-stone-100 px-1.5 py-0.5 rounded border border-stone-200">AuditDashboardPage.jsx</code> dari branch <code className="font-mono text-xs text-slate-800">feat/frontend-ui</code>.
            </p>
          </div>
        )}

        {activeTab === "verify" && (
          <div className="p-10 rounded-lg bg-white border border-stone-200 text-center space-y-2">
            <h2 className="text-lg font-bold text-stone-900">
              Modul D: Verifikasi Keaslian Dokumen (SHA-256)
            </h2>
            <p className="text-sm text-stone-600">
              Menunggu integrasi halaman <code className="font-mono text-xs bg-stone-100 px-1.5 py-0.5 rounded border border-stone-200">VerifyDocumentPage.jsx</code> dari branch <code className="font-mono text-xs text-slate-800">feat/frontend-ui</code>.
            </p>
          </div>
        )}
      </main>

      <footer className="bg-white border-t border-stone-200 py-4 text-center text-xs text-stone-500">
        TanahChain · Consortium Land Ledger (Studi Kasus Pagar Laut Tangerang)
      </footer>
    </div>
  );
}