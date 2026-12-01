import React, { useState } from 'react';
import Navbar from './components/Navbar';
import RoleBanner from './components/RoleBanner';
import TxNotification from './components/TxNotification';
import DashboardAuditPage from './pages/DashboardAuditPage';
import SubmitProposalPage from './pages/SubmitProposalPage';
import ValidatorPanelPage from './pages/ValidatorPanelPage';
import VerifyDocumentPage from './pages/VerifyDocumentPage';
import { DEMO_ACCOUNTS, VALIDATORS } from './data/institutions';
import { INITIAL_CERTIFICATES, INITIAL_EVENT_LOGS } from './data/mockCases';

function generateMockTxHash() {
  const chars = '0123456789abcdef';
  let hash = '0x';
  for (let i = 0; i < 64; i++) hash += chars[Math.floor(Math.random() * chars.length)];
  return hash;
}

export default function App() {
  const [activeTab, setActiveTab] = useState('audit');
  const [currentAccount, setCurrentAccount] = useState(DEMO_ACCOUNTS[0]);
  const [certificates, setCertificates] = useState(INITIAL_CERTIFICATES);
  const [eventLogs, setEventLogs] = useState(INITIAL_EVENT_LOGS);
  const [notification, setNotification] = useState(null);

  const nowStr = () => new Date().toISOString().replace('T', ' ').slice(0, 19);

  const handleSelectDemoAccount = (address) => {
    const found = DEMO_ACCOUNTS.find((a) => a.address === address);
    if (found) setCurrentAccount(found);
  };

  const handleConnectMetaMask = async () => {
    if (!window.ethereum) {
      setNotification({
        type: 'error',
        title: 'MetaMask Tidak Terdeteksi',
        message: 'Pasang ekstensi MetaMask di browser atau gunakan dropdown Simulasi Akun Lembaga.',
      });
      return;
    }
    try {
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      setNotification({
        type: 'success',
        title: 'Wallet MetaMask Terhubung',
        message: `Alamat aktif: ${accounts[0]}`,
      });
    } catch (err) {
      setNotification({
        type: 'error',
        title: 'Koneksi Dibatalkan',
        message: err.message,
      });
    }
  };

  const handleSubmitProposal = (formData) => {
    if (currentAccount.role !== 'SUBMITTER') {
      setNotification({
        type: 'error',
        title: 'Transaction Reverted (RBAC Violation)',
        message: 'Akses ditolak: Hanya role SUBMITTER (Kantah/Pemdes) yang dapat mengajukan permohonan.',
      });
      return;
    }

    const txHash = generateMockTxHash();

    if (formData.zone === 'PERAIRAN' && !formData.hasKKPRL) {
      setEventLogs((prev) => [
        {
          id: `LOG-${Date.now()}`,
          timestamp: nowStr(),
          event: 'GeospatialGuardRejected',
          actor: currentAccount.institution,
          certId: formData.girikNumber,
          detail: `DITOLAK OTOMATIS: Koordinat (${formData.latitude}, ${formData.longitude}) berada di zona PERAIRAN tanpa izin KKPRL.`,
          txHash,
        },
        ...prev,
      ]);

      setNotification({
        type: 'error',
        title: 'Auto-Reject: Geospatial Guard Triggered',
        message: 'Geospatial Guard: Koordinat perairan wajib memiliki izin KKPRL. Percobaan penerbitan dicatat ke log audit.',
        txHash,
      });
      return;
    }

    const duplicate = certificates.some(
      (c) => c.girikNumber === formData.girikNumber || c.documentHash === formData.documentHash
    );
    if (duplicate) {
      setNotification({
        type: 'error',
        title: 'Transaction Reverted (Duplicate Entry)',
        message: 'Nomor Girik atau Hash SHA-256 dokumen sudah pernah terdaftar di Smart Contract.',
      });
      return;
    }

    const newId = `CERT-2026-00${certificates.length + 1}`;
    const newCert = {
      id: newId,
      ...formData,
      status: 'PENDING',
      submittedBy: currentAccount.address,
      createdAt: nowStr(),
      txHash,
      votes: {},
      revocationReason: null,
    };

    setCertificates((prev) => [newCert, ...prev]);
    setEventLogs((prev) => [
      {
        id: `LOG-${Date.now()}`,
        timestamp: nowStr(),
        event: 'ProposalSubmitted',
        actor: currentAccount.institution,
        certId: newId,
        detail: `Pengajuan ${formData.girikNumber} (${formData.zone}) berhasil masuk antrean kuorum 5/7.`,
        txHash,
      },
      ...prev,
    ]);

    setNotification({
      type: 'success',
      title: 'Pengajuan Berhasil Dicatat On-Chain',
      message: `ID ${newId} berstatus PENDING dan siap diverifikasi oleh 7 lembaga validator.`,
      txHash,
    });
    setActiveTab('validator');
  };

  const handleVote = (certId, decision) => {
    if (currentAccount.role !== 'VALIDATOR' && currentAccount.role !== 'MA_ROLE') {
      setNotification({
        type: 'error',
        title: 'Transaction Reverted (RBAC Violation)',
        message: 'Hanya alamat wallet yang terdaftar sebagai 7 Validator yang berhak melakukan voting.',
      });
      return;
    }

    const validatorId = currentAccount.validatorId;
    const target = certificates.find((c) => c.id === certId);
    if (!target || target.status !== 'PENDING') return;

    if (target.votes[validatorId]) {
      setNotification({
        type: 'error',
        title: 'Transaction Reverted (Anti Double-Vote)',
        message: 'Instansi Anda sudah memberikan suara pada permohonan ini.',
      });
      return;
    }

    const updatedVotes = { ...target.votes, [validatorId]: decision };
    const approveCount = Object.values(updatedVotes).filter((v) => v === 'APPROVE').length;
    const rejectCount = Object.values(updatedVotes).filter((v) => v === 'REJECT').length;

    let newStatus = 'PENDING';
    if (approveCount >= 5) newStatus = 'ISSUED';
    else if (rejectCount >= 3) newStatus = 'REJECTED';

    const txHash = generateMockTxHash();
    const validatorObj = VALIDATORS.find((v) => v.id === validatorId);

    setCertificates((prev) =>
      prev.map((c) => (c.id === certId ? { ...c, votes: updatedVotes, status: newStatus } : c))
    );

    const newLogs = [
      {
        id: `LOG-${Date.now()}`,
        timestamp: nowStr(),
        event: 'ValidatorVoted',
        actor: validatorObj?.name || currentAccount.institution,
        certId,
        detail: `Memberikan suara ${decision} pada ${certId} (Total Setuju: ${approveCount}/5).`,
        txHash,
      },
    ];

    if (newStatus === 'ISSUED') {
      newLogs.unshift({
        id: `LOG-${Date.now() + 1}`,
        timestamp: nowStr(),
        event: 'CertificateIssued',
        actor: 'Konsorsium 5/7 Validator',
        certId,
        detail: `Kuorum 5/7 tercapai! Sertifikat ${certId} resmi berstatus ISSUED.`,
        txHash,
      });
    }

    setEventLogs((prev) => [...newLogs, ...prev]);
    setNotification({
      type: 'success',
      title: newStatus === 'ISSUED' ? 'Kuorum Tercapai — Sertifikat ISSUED!' : 'Suara Validator Tercatat',
      message: `${validatorObj?.code} mencatat ${decision}. Progress persetujuan: ${approveCount}/5.`,
      txHash,
    });
  };

  const handleRevoke = (certId, reason) => {
    if (currentAccount.role !== 'MA_ROLE') {
      setNotification({
        type: 'error',
        title: 'Transaction Reverted (MA_ROLE Required)',
        message: 'Hanya Mahkamah Agung (MA) yang dapat mencabut sertifikat terbit.',
      });
      return;
    }

    const txHash = generateMockTxHash();
    setCertificates((prev) =>
      prev.map((c) => (c.id === certId ? { ...c, status: 'REVOKED', revocationReason: reason } : c))
    );

    setEventLogs((prev) => [
      {
        id: `LOG-${Date.now()}`,
        timestamp: nowStr(),
        event: 'CertificateRevoked',
        actor: 'Mahkamah Agung (MA)',
        certId,
        detail: `Sertifikat ${certId} dicabut berdasarkan ${reason}. Riwayat 5 validator awal tetap tersimpan permanen.`,
        txHash,
      },
      ...prev,
    ]);

    setNotification({
      type: 'success',
      title: 'Sertifikat Dicabut (REVOKED)',
      message: `${certId} diubah menjadi REVOKED sesuai putusan MA, jejak audit validator awal tetap utuh.`,
      txHash,
    });
  };

  return (
    <div className="min-h-screen bg-[#F3F4F6] text-gray-900">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currentAccount={currentAccount}
        onSelectDemoAccount={handleSelectDemoAccount}
        onConnectMetaMask={handleConnectMetaMask}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
        <RoleBanner currentAccount={currentAccount} />

        {activeTab === 'audit' && <DashboardAuditPage certificates={certificates} eventLogs={eventLogs} />}
        {activeTab === 'submit' && (
          <SubmitProposalPage currentAccount={currentAccount} onSubmitProposal={handleSubmitProposal} />
        )}
        {activeTab === 'validator' && (
          <ValidatorPanelPage
            certificates={certificates}
            currentAccount={currentAccount}
            onVote={handleVote}
            onRevoke={handleRevoke}
          />
        )}
        {activeTab === 'verify' && <VerifyDocumentPage certificates={certificates} />}
      </main>

      <TxNotification notification={notification} onClose={() => setNotification(null)} />
    </div>
  );
}