import React, { useCallback, useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import RoleBanner from './components/RoleBanner';
import TxNotification from './components/TxNotification';
import DashboardAuditPage from './pages/DashboardAuditPage';
import SubmitProposalPage from './pages/SubmitProposalPage';
import ValidatorPanelPage from './pages/ValidatorPanelPage';
import VerifyDocumentPage from './pages/VerifyDocumentPage';
import { VALIDATORS } from './data/institutions';
import { CHAIN_ID, CONTRACT_ADDRESS, NETWORK_NAME } from './web3/contractConfig';
import {
  RIGHT_TYPES,
  ZONE_TYPES,
  fetchAllProposals,
  fetchAuditEvents,
  fetchProposalDetail,
  fetchUserRole,
  revokeLandCertificate,
  submitLandProposal,
  voteLandProposal,
} from './web3/landRegistryService';
import {
  connectWallet,
  getConnectedWallet,
  subscribeWalletEvents,
  switchToExpectedNetwork,
} from './web3/walletService';

function formatUnixTime(unixSeconds) {
  if (!unixSeconds) return '-';
  return new Date(Number(unixSeconds) * 1000).toISOString().replace('T', ' ').slice(0, 19);
}

function formatCertId(proposalId) {
  return `CERT-2026-${String(proposalId).padStart(3, '0')}`;
}

function matchValidatorId(institutionName) {
  if (!institutionName) return null;
  const lower = institutionName.toLowerCase();
  const found = VALIDATORS.find((v) => {
    const code = String(v.code || '').toLowerCase();
    const id = String(v.id || '').toLowerCase();
    const name = String(v.name || '').toLowerCase();
    const hay = `${id} ${code} ${name}`;

    if (lower.includes('atr') || lower.includes('bpn')) return hay.includes('atr') || hay.includes('bpn');
    if (lower.includes('kkp')) return hay.includes('kkp') || hay.includes('kelautan');
    if (lower.includes('big')) return hay.includes('big') || hay.includes('geospasial');
    if (lower.includes('kemendagri') || lower.includes('pemda')) return hay.includes('kemendagri') || hay.includes('pemda');
    if (lower.includes('mahkamah')) return hay.includes('mahkamah') || code === 'ma' || id === 'ma';
    if (lower.includes('ippat')) return hay.includes('ippat') || hay.includes('ppat');
    if (lower.includes('kejaksaan')) return hay.includes('kejaksaan') || hay.includes('kejagung');
    return false;
  });
  return found ? found.id : null;
}

const EVENT_NAME_MAP = {
  SUBMITTED: 'ProposalSubmitted',
  VOTE_APPROVE: 'ValidatorVoted',
  VOTE_REJECT: 'ValidatorVoted',
  ISSUED: 'CertificateIssued',
  REJECTED: 'ProposalRejected',
  REVOKED: 'CertificateRevoked',
};

const DEFAULT_ACCOUNT = {
  address: '0x0000000000000000000000000000000000000000',
  role: 'OBSERVER',
  institution: 'Belum Terhubung MetaMask (Read-Only)',
  label: 'Belum Terhubung',
  validatorId: null,
};

export default function App() {
  const [activeTab, setActiveTab] = useState('audit');
  const [wallet, setWallet] = useState(null);
  const [currentAccount, setCurrentAccount] = useState(DEFAULT_ACCOUNT);
  const [certificates, setCertificates] = useState([]);
  const [onChainLogs, setOnChainLogs] = useState([]);
  const [guardRevertLogs, setGuardRevertLogs] = useState([]);
  const [loadingData, setLoadingData] = useState(false);
  const [txPending, setTxPending] = useState(false);
  const [notification, setNotification] = useState(null);

  const eventLogs = [...guardRevertLogs, ...onChainLogs];

  const loadBlockchainData = useCallback(async (walletData) => {
    if (!walletData?.address || !walletData.isCorrectNetwork) return;
    setLoadingData(true);
    try {
      const [roleRes, rawProposals, rawEvents] = await Promise.all([
        fetchUserRole(walletData.address),
        fetchAllProposals(),
        fetchAuditEvents(),
      ]);

      const mappedRole = roleRes.role === 'MA_VALIDATOR' ? 'MA_ROLE' : roleRes.role;
      const validatorId =
        mappedRole === 'VALIDATOR' || mappedRole === 'MA_ROLE'
          ? matchValidatorId(roleRes.institution)
          : null;

      setCurrentAccount({
        address: walletData.address,
        role: mappedRole,
        institution: roleRes.institution,
        label: `${roleRes.institution} (${mappedRole})`,
        validatorId,
      });

      // Ambil detail approvers & rejectors tiap proposal untuk mengisi QuorumTracker
      const detailedProposals = await Promise.all(
        rawProposals.map((p) => fetchProposalDetail(p.id))
      );

      // Peta txHash dari event ProposalSubmitted per proposalId
      const submitTxById = {};
      rawEvents.forEach((ev) => {
        if (ev.type === 'SUBMITTED' && !submitTxById[ev.proposalId]) {
          submitTxById[ev.proposalId] = ev.txHash;
        }
      });

      const formattedCerts = detailedProposals.map((p) => {
        const votes = {};
        p.approvers.forEach((a) => {
          const vid = matchValidatorId(a.institution);
          if (vid) votes[vid] = 'APPROVE';
        });
        p.rejectors.forEach((r) => {
          const vid = matchValidatorId(r.institution);
          if (vid) votes[vid] = 'REJECT';
        });

        return {
          id: formatCertId(p.id),
          proposalId: p.id,
          girikNumber: p.girikNumber,
          applicantName: p.applicantName,
          rightType: p.rightTypeLabel,
          latitude: p.latitude,
          longitude: p.longitude,
          zone: p.zoneLabel,
          hasKKPRL: p.hasKKPRL,
          documentHash: p.documentHash,
          fileName: 'Warkah On-Chain',
          status: p.statusLabel,
          submittedBy: p.submittedBy,
          createdAt: formatUnixTime(p.submittedAt),
          txHash: submitTxById[p.id] || CONTRACT_ADDRESS,
          votes,
          revocationReason: p.revocationRef
            ? `${p.revocationRef}${p.revocationReason ? ` — ${p.revocationReason}` : ''}`
            : null,
        };
      });

      const formattedLogs = rawEvents.map((ev, idx) => ({
        id: `ONCHAIN-${ev.blockNumber}-${ev.txHash.slice(0, 10)}-${idx}`,
        timestamp: formatUnixTime(ev.timestamp),
        event: EVENT_NAME_MAP[ev.type] || ev.type,
        actor: ev.institution,
        certId: formatCertId(ev.proposalId),
        detail: `[${formatCertId(ev.proposalId)}] ${ev.detail}`,
        txHash: ev.txHash,
      }));

      setCertificates(formattedCerts);
      setOnChainLogs(formattedLogs);
    } catch (err) {
      setNotification({
        type: 'error',
        title: `Gagal Membaca Smart Contract (${NETWORK_NAME})`,
        message: `Pastikan node aktif & kontrak sudah di-deploy di ${CONTRACT_ADDRESS}. Detail: ${err.message}`,
      });
    } finally {
      setLoadingData(false);
    }
  }, []);

  // Auto-detect wallet & pasang listener switch akun/jaringan MetaMask
  useEffect(() => {
    let mounted = true;
    async function init() {
      try {
        const connected = await getConnectedWallet();
        if (mounted && connected) {
          setWallet(connected);
          if (connected.isCorrectNetwork) {
            await loadBlockchainData(connected);
          }
        }
      } catch (err) {
        if (mounted) {
          setNotification({
            type: 'error',
            title: 'Inisialisasi Wallet Gagal',
            message: err.message,
          });
        }
      }
    }
    init();

    const unsubscribe = subscribeWalletEvents({
      onAccountsChanged: async (newAddr) => {
        if (!newAddr) {
          setWallet(null);
          setCurrentAccount(DEFAULT_ACCOUNT);
          return;
        }
        const updated = await getConnectedWallet();
        setWallet(updated);
        if (updated?.isCorrectNetwork) await loadBlockchainData(updated);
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
          if (synced.isCorrectNetwork) await loadBlockchainData(synced);
        }
      },
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [loadBlockchainData]);

  const handleConnectMetaMask = async () => {
    try {
      const connected = await connectWallet();
      setWallet(connected);
      if (connected.isCorrectNetwork) {
        await loadBlockchainData(connected);
        setNotification({
          type: 'success',
          title: 'Wallet MetaMask Terhubung',
          message: `Alamat aktif: ${connected.address}`,
        });
      } else {
        setNotification({
          type: 'error',
          title: 'Jaringan MetaMask Tidak Sesuai',
          message: `Klik tombol "Pindah ke ${NETWORK_NAME}" di pojok kanan atas untuk menyinkronkan jaringan.`,
        });
      }
    } catch (err) {
      setNotification({
        type: 'error',
        title: 'Koneksi MetaMask Gagal',
        message: err.message,
      });
    }
  };

  const handleSwitchNetwork = async () => {
    try {
      await switchToExpectedNetwork();
      const updated = await getConnectedWallet();
      setWallet(updated);
      if (updated?.isCorrectNetwork) {
        await loadBlockchainData(updated);
      }
    } catch (err) {
      setNotification({
        type: 'error',
        title: 'Gagal Berpindah Jaringan',
        message: err.message,
      });
    }
  };

  const ensureWalletReady = () => {
    if (!wallet?.address) {
      setNotification({
        type: 'error',
        title: 'Wallet Belum Terhubung',
        message: 'Klik "Hubungkan MetaMask" di kanan atas terlebih dahulu.',
      });
      return false;
    }
    if (!wallet.isCorrectNetwork) {
      setNotification({
        type: 'error',
        title: 'Jaringan Belum Sesuai',
        message: `Pindahkan MetaMask ke jaringan ${NETWORK_NAME} (Chain ID: ${CHAIN_ID}).`,
      });
      return false;
    }
    return true;
  };

  const handleSubmitProposal = async (formData) => {
    if (!ensureWalletReady()) return;
    setTxPending(true);
    try {
      const res = await submitLandProposal({
        girikNumber: formData.girikNumber,
        applicantName: formData.applicantName,
        rightType: formData.rightType === 'SHGB' ? RIGHT_TYPES.SHGB : RIGHT_TYPES.SHM,
        latitude: formData.latitude,
        longitude: formData.longitude,
        zone: formData.zone === 'PERAIRAN' ? ZONE_TYPES.PERAIRAN : ZONE_TYPES.DARAT,
        hasKKPRL: Boolean(formData.hasKKPRL),
        documentHash: formData.documentHash,
      });

      await loadBlockchainData(wallet);
      setNotification({
        type: 'success',
        title: 'Pengajuan Berhasil Dicatat On-Chain',
        message: `Nomor Girik ${formData.girikNumber} berstatus PENDING (Gas: ${res.gasUsed}). Siap divalidasi kuorum 5/7.`,
        txHash: res.txHash,
      });
      setActiveTab('validator');
    } catch (err) {
      const msg = err.message || 'Transaksi ditolak Smart Contract.';
      // Catat percobaan Pagar Laut yang direvert oleh Geospatial Guard ke Dashboard Audit
      if (msg.toLowerCase().includes('geospatial guard')) {
        setGuardRevertLogs((prev) => [
          {
            id: `GUARD-${Date.now()}`,
            timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
            event: 'GeospatialGuardRejected',
            actor: currentAccount.institution,
            certId: formData.girikNumber,
            detail: `REVERT ON-CHAIN: Koordinat (${formData.latitude}, ${formData.longitude}) zona PERAIRAN tanpa KKPRL ditolak Smart Contract.`,
            txHash: 'REVERTED_BY_SMART_CONTRACT',
          },
          ...prev,
        ]);
      }

      setNotification({
        type: 'error',
        title: 'Transaction Reverted (Smart Contract)',
        message: msg,
      });
    } finally {
      setTxPending(false);
    }
  };

  const handleVote = async (certId, decision) => {
    if (!ensureWalletReady()) return;
    const target = certificates.find((c) => c.id === certId);
    if (!target) return;

    setTxPending(true);
    try {
      const approve = decision === 'APPROVE';
      const note = approve
        ? `Disetujui oleh ${currentAccount.institution}`
        : `Ditolak oleh ${currentAccount.institution}`;
      const res = await voteLandProposal(target.proposalId, approve, note);

      await loadBlockchainData(wallet);
      setNotification({
        type: 'success',
        title: `Suara ${decision} Tercatat On-Chain`,
        message: `${currentAccount.institution} mencatat ${decision} untuk ${certId} (Gas: ${res.gasUsed}).`,
        txHash: res.txHash,
      });
    } catch (err) {
      setNotification({
        type: 'error',
        title: 'Transaction Reverted (Smart Contract)',
        message: err.message,
      });
    } finally {
      setTxPending(false);
    }
  };

  const handleRevoke = async (certId, courtRefInput) => {
    if (!ensureWalletReady()) return;
    const target = certificates.find((c) => c.id === certId);
    if (!target) return;

    const courtDecisionNumber =
      (courtRefInput || '').trim() || 'Putusan Sengketa MA No. 45/TUN/2026';
    const reason =
      'Dicabut berdasarkan putusan pengadilan berkekuatan hukum tetap (Audit KPK/Ombudsman tetap aktif).';

    setTxPending(true);
    try {
      const res = await revokeLandCertificate(
        target.proposalId,
        courtDecisionNumber,
        reason
      );
      await loadBlockchainData(wallet);
      setNotification({
        type: 'success',
        title: 'Sertifikat Dicabut (REVOKED)',
        message: `${certId} resmi dicabut berdasarkan ${courtDecisionNumber} (Gas: ${res.gasUsed}). Jejak 5 validator awal tetap utuh.`,
        txHash: res.txHash,
      });
    } catch (err) {
      setNotification({
        type: 'error',
        title: 'Transaction Reverted (onlyMA)',
        message: err.message,
      });
    } finally {
      setTxPending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F3F4F6] text-gray-900">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        wallet={wallet}
        loadingData={loadingData}
        onConnectMetaMask={handleConnectMetaMask}
        onSwitchNetwork={handleSwitchNetwork}
        onRefresh={() => loadBlockchainData(wallet)}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
        <RoleBanner currentAccount={currentAccount} />

        {!wallet?.address && (
          <div className="mb-4 p-3.5 bg-blue-50 border border-blue-300 rounded text-xs text-blue-950 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span>
              <strong>Koneksi Blockchain Diperlukan:</strong> Hubungkan MetaMask ke jaringan{' '}
              <span className="font-mono font-semibold">{NETWORK_NAME}</span> (Chain ID:{' '}
              <span className="font-mono">{CHAIN_ID}</span>) untuk memuat data sertifikat dan bertransaksi.
            </span>
            <button
              onClick={handleConnectMetaMask}
              className="px-3 py-1.5 rounded bg-[#0B1F3A] text-white font-semibold shrink-0 hover:bg-[#15345E]"
            >
              Hubungkan Sekarang
            </button>
          </div>
        )}

        {activeTab === 'audit' && (
          <DashboardAuditPage certificates={certificates} eventLogs={eventLogs} />
        )}
        {activeTab === 'submit' && (
          <SubmitProposalPage
            currentAccount={currentAccount}
            onSubmitProposal={handleSubmitProposal}
            submitting={txPending}
            certificates={certificates}
          />
        )}
        {activeTab === 'validator' && (
          <ValidatorPanelPage
            certificates={certificates}
            currentAccount={currentAccount}
            onVote={handleVote}
            onRevoke={handleRevoke}
            txPending={txPending}
          />
        )}
        {activeTab === 'verify' && (
          <VerifyDocumentPage certificates={certificates} isConnected={Boolean(wallet?.isCorrectNetwork)} />
        )}
      </main>

      <TxNotification notification={notification} onClose={() => setNotification(null)} />
    </div>
  );
}