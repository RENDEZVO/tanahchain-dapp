import { useEffect, useState } from "react";
import StatusBadge from "../components/StatusBadge";
import { CONSORTIUM_INSTITUTIONS } from "../data/consortiumData";
import {
  PROPOSAL_STATUS,
  checkHasVoted,
  fetchProposalDetail,
  revokeLandCertificate,
  voteLandProposal,
} from "../web3/landRegistryService";
import { getExplorerTxUrl, shortenAddress } from "../web3/walletService";

export default function ValidatorPage({
  wallet,
  roleInfo,
  proposals,
  loadingProposals,
  onRefresh,
}) {
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [myVote, setMyVote] = useState({ hasVoted: false, approved: null });
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Form Voting (Modul B)
  const [voteNote, setVoteNote] = useState("");
  const [voting, setVoting] = useState(false);

  // Form Revoke MA (Modul C)
  const [courtRef, setCourtRef] = useState("");
  const [revokeReason, setRevokeReason] = useState("");
  const [revoking, setRevoking] = useState(false);

  const [feedback, setFeedback] = useState({ type: "", message: "", txHash: "" });

  const isValidator =
    roleInfo?.role === "VALIDATOR" || roleInfo?.role === "MA_VALIDATOR";
  const isMA = roleInfo?.role === "MA_VALIDATOR";

  const filteredProposals = proposals.filter((p) => {
    if (filterStatus === "ALL") return true;
    return p.status === Number(filterStatus);
  });

  // Pilih proposal pertama secara otomatis bila belum ada yang dipilih
  useEffect(() => {
    if (!selectedId && proposals.length > 0) {
      setSelectedId(proposals[0].id);
    }
  }, [proposals, selectedId]);

  const loadDetail = async (id) => {
    if (!id || !wallet?.isCorrectNetwork) return;
    setLoadingDetail(true);
    try {
      const data = await fetchProposalDetail(id);
      setDetail(data);
      if (wallet?.address) {
        const voteState = await checkHasVoted(id, wallet.address);
        setMyVote(voteState);
      } else {
        setMyVote({ hasVoted: false, approved: null });
      }
    } catch (err) {
      setFeedback({ type: "error", message: err.message, txHash: "" });
    } finally {
      setLoadingDetail(false);
    }
  };

  useEffect(() => {
    if (selectedId) {
      loadDetail(selectedId);
    }
  }, [selectedId, wallet?.address, wallet?.isCorrectNetwork, proposals]);

  const handleVote = async (approve) => {
    if (!detail) return;
    setFeedback({ type: "", message: "", txHash: "" });
    setVoting(true);
    try {
      const res = await voteLandProposal(
        detail.id,
        approve,
        voteNote || (approve ? "Data dan koordinat valid" : "Data ditolak")
      );
      setVoteNote("");
      setFeedback({
        type: "success",
        message: `Suara ${approve ? "APPROVE" : "REJECT"} berhasil dicatat on-chain (Gas: ${res.gasUsed}).`,
        txHash: res.txHash,
      });
      await onRefresh();
      await loadDetail(detail.id);
    } catch (err) {
      setFeedback({ type: "error", message: err.message, txHash: "" });
    } finally {
      setVoting(false);
    }
  };

  const handleRevoke = async (e) => {
    e.preventDefault();
    if (!detail) return;
    setFeedback({ type: "", message: "", txHash: "" });
    setRevoking(true);
    try {
      const res = await revokeLandCertificate(detail.id, courtRef, revokeReason);
      setCourtRef("");
      setRevokeReason("");
      setFeedback({
        type: "success",
        message: `Sertifikat #${detail.id} resmi DICABUT (REVOKED) oleh Mahkamah Agung (Gas: ${res.gasUsed}). Jejak 5 approver tetap tersimpan untuk audit KPK/Ombudsman.`,
        txHash: res.txHash,
      });
      await onRefresh();
      await loadDetail(detail.id);
    } catch (err) {
      setFeedback({ type: "error", message: err.message, txHash: "" });
    } finally {
      setRevoking(false);
    }
  };

  const explorerUrl = feedback.txHash ? getExplorerTxUrl(feedback.txHash) : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">
            Modul B & C: Panel Konsensus 7 Validator & Otoritas Mahkamah Agung
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Kuorum PBFT membutuhkan minimal <strong className="text-emerald-400">5 dari 7</strong> persetujuan untuk menerbitkan sertifikat (<code className="text-slate-300">ISSUED</code>), atau <strong className="text-rose-400">3 penolakan</strong> untuk menolak otomatis (<code className="text-slate-300">REJECTED</code>).
          </p>
        </div>

        <button
          onClick={onRefresh}
          disabled={loadingProposals}
          className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition"
        >
          {loadingProposals ? "Memuat..." : "Refresh On-Chain"}
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: "ALL", label: `Semua (${proposals.length})` },
          { key: String(PROPOSAL_STATUS.PENDING), label: "PENDING" },
          { key: String(PROPOSAL_STATUS.ISSUED), label: "ISSUED" },
          { key: String(PROPOSAL_STATUS.REJECTED), label: "REJECTED" },
          { key: String(PROPOSAL_STATUS.REVOKED), label: "REVOKED" },
        ].map((f) => (
          <button
            key={f.key}
            onClick={() => setFilterStatus(f.key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
              filterStatus === f.key
                ? "bg-emerald-600 text-white border-emerald-500"
                : "bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Split View: List Kiri + Detail & Aksi Kanan */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Daftar Permohonan */}
        <div className="lg:col-span-5 space-y-3">
          {filteredProposals.length === 0 ? (
            <div className="p-8 text-center bg-slate-900 border border-slate-800 rounded-2xl text-slate-400 text-sm">
              Belum ada permohonan sertifikat pada kategori ini.
            </div>
          ) : (
            filteredProposals.map((p) => {
              const active = selectedId === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => {
                    setSelectedId(p.id);
                    setFeedback({ type: "", message: "", txHash: "" });
                  }}
                  className={`w-full text-left p-4 rounded-xl border transition space-y-2 ${
                    active
                      ? "bg-slate-800/90 border-emerald-500 shadow"
                      : "bg-slate-900 border-slate-800 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono text-slate-400">
                      ID #{p.id} • {p.rightTypeLabel} • {p.zoneLabel}
                    </span>
                    <StatusBadge status={p.status} />
                  </div>
                  <p className="font-semibold text-white text-sm">{p.girikNumber}</p>
                  <p className="text-xs text-slate-400">Pemohon: {p.applicantName}</p>
                  <div className="flex items-center gap-4 text-xs pt-1">
                    <span className="text-emerald-400 font-semibold">
                      Setuju: {p.approvalCount}/5
                    </span>
                    <span className="text-rose-400 font-semibold">
                      Tolak: {p.rejectionCount}/3
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Panel Detail, Voting & Revocation */}
        <div className="lg:col-span-7">
          {!detail ? (
            <div className="p-10 text-center bg-slate-900 border border-slate-800 rounded-2xl text-slate-400 text-sm">
              Pilih salah satu permohonan di sebelah kiri untuk melihat detail kuorum dan melakukan validasi.
            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
              {loadingDetail && (
                <p className="text-xs text-amber-300">Menyinkronkan data dari blockchain...</p>
              )}

              {/* Ringkasan Proposal */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <span className="text-xs font-mono text-slate-400">
                    Permohonan #{detail.id} • {detail.rightTypeLabel}
                  </span>
                  <h3 className="text-lg font-bold text-white mt-0.5">
                    {detail.girikNumber}
                  </h3>
                  <p className="text-sm text-slate-300">Pemohon: {detail.applicantName}</p>
                </div>
                <StatusBadge status={detail.status} />
              </div>

              {/* Metadata Geospasial & Dokumen */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-slate-400 block">Koordinat GPS</span>
                  <span className="font-mono text-slate-200">
                    {detail.latitude}, {detail.longitude}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-slate-400 block">Zona & Izin KKPRL</span>
                  <span className="font-semibold text-slate-200">
                    {detail.zoneLabel} • KKPRL: {detail.hasKKPRL ? "Ada" : "Tidak Ada"}
                  </span>
                </div>
                <div className="sm:col-span-2 p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-slate-400 block mb-1">SHA-256 Hash Dokumen On-Chain</span>
                  <span className="font-mono text-emerald-300 break-all">
                    {detail.documentHash}
                  </span>
                </div>
              </div>

              {/* Progress Kuorum 5 dari 7 */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-emerald-400 font-semibold">
                    Persetujuan: {detail.approvalCount} / 5 (Kuorum Sah)
                  </span>
                  <span className="text-rose-400 font-semibold">
                    Penolakan: {detail.rejectionCount} / 3 (Batas Gugur)
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden flex">
                  <div
                    className="bg-emerald-500 transition-all"
                    style={{ width: `${Math.min((detail.approvalCount / 5) * 100, 100)}%` }}
                  />
                </div>

                {/* Daftar 7 Lembaga & Status Suara */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                  {CONSORTIUM_INSTITUTIONS.map((inst) => {
                    const approvedObj = detail.approvers.find(
                      (a) => a.institution === inst.name
                    );
                    const rejectedObj = detail.rejectors.find(
                      (r) => r.institution === inst.name
                    );
                    return (
                      <div
                        key={inst.name}
                        className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between text-xs"
                      >
                        <span className="text-slate-200 font-medium">{inst.name}</span>
                        {approvedObj ? (
                          <span className="text-emerald-400 font-semibold">✓ Setuju</span>
                        ) : rejectedObj ? (
                          <span className="text-rose-400 font-semibold">✕ Tolak</span>
                        ) : (
                          <span className="text-slate-500">Menunggu</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Feedback Transaksi */}
              {feedback.message && (
                <div
                  className={`p-3.5 rounded-xl border text-xs ${
                    feedback.type === "error"
                      ? "bg-rose-500/15 border-rose-500/40 text-rose-200"
                      : "bg-emerald-500/15 border-emerald-500/40 text-emerald-200"
                  }`}
                >
                  <p className="font-mono break-words">{feedback.message}</p>
                  {explorerUrl && (
                    <a
                      href={explorerUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block mt-1 underline text-emerald-300"
                    >
                      Lihat Transaksi di Sepolia Etherscan ↗
                    </a>
                  )}
                </div>
              )}

              {/* PANEL AKSI MODUL B: VOTING VALIDATOR (Hanya saat PENDING) */}
              {detail.status === PROPOSAL_STATUS.PENDING && (
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                  <h4 className="text-sm font-bold text-white">
                    Berikan Suara Konsensus (Modul B)
                  </h4>

                  {!isValidator && (
                    <p className="text-xs text-amber-300">
                      Wallet aktif ({roleInfo.role}) bukan anggota 7 Validator. Mengklik tombol di bawah akan memicu penolakan RBAC di Smart Contract (berguna untuk demo keamanan).
                    </p>
                  )}

                  {myVote.hasVoted && (
                    <p className="text-xs text-sky-300">
                      Anda sudah memberikan suara ({myVote.approved ? "SETUJU" : "TOLAK"}) pada permohonan ini. Mencoba klik lagi akan ditolak oleh mekanisme Anti Double-Vote.
                    </p>
                  )}

                  <input
                    type="text"
                    value={voteNote}
                    onChange={(e) => setVoteNote(e.target.value)}
                    placeholder="Catatan audit instansi (opsional), misal: Koordinat sesuai peta RBI"
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-emerald-500"
                  />

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={voting}
                      onClick={() => handleVote(true)}
                      className="flex-1 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold transition"
                    >
                      {voting ? "Memproses..." : "Approve (Setujui)"}
                    </button>
                    <button
                      type="button"
                      disabled={voting}
                      onClick={() => handleVote(false)}
                      className="flex-1 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-semibold transition"
                    >
                      {voting ? "Memproses..." : "Reject (Tolak)"}
                    </button>
                  </div>
                </div>
              )}

              {/* PANEL AKSI MODUL C: PENCABUTAN KHUSUS MAHKAMAH AGUNG (Saat ISSUED) */}
              {detail.status === PROPOSAL_STATUS.ISSUED && (
                <form
                  onSubmit={handleRevoke}
                  className="p-4 rounded-xl bg-purple-950/30 border border-purple-500/30 space-y-3"
                >
                  <h4 className="text-sm font-bold text-purple-300">
                    Modul C: Pencabutan Sertifikat oleh Mahkamah Agung (Revocation)
                  </h4>
                  <p className="text-xs text-slate-300">
                    Hanya wallet <span className="font-mono text-purple-300">MA_VALIDATOR</span> (Mahkamah Agung) yang dapat mencabut sertifikat yang terbukti cacat hukum. Riwayat 5 penandatangan awal akan tetap permanen untuk audit KPK.
                  </p>

                  {!isMA && (
                    <p className="text-xs text-amber-300">
                      Peran aktif Anda saat ini bukan Mahkamah Agung ({roleInfo.role}). Eksekusi akan ditolak oleh modifier <code className="text-amber-200">onlyMA</code>.
                    </p>
                  )}

                  <input
                    type="text"
                    required
                    value={courtRef}
                    onChange={(e) => setCourtRef(e.target.value)}
                    placeholder="Nomor Putusan MA (misal: PUTUSAN-MA-NO-13/PID.SUS-TPK/2026)"
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-purple-500/30 text-white text-xs focus:outline-none focus:border-purple-400"
                  />
                  <input
                    type="text"
                    required
                    value={revokeReason}
                    onChange={(e) => setRevokeReason(e.target.value)}
                    placeholder="Alasan pencabutan hukum..."
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-purple-500/30 text-white text-xs focus:outline-none focus:border-purple-400"
                  />
                  <button
                    type="submit"
                    disabled={revoking}
                    className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-xs font-semibold transition"
                  >
                    {revoking ? "Mencabut Sertifikat..." : "Cabut Sertifikat (Revoke via MA)"}
                  </button>
                </form>
              )}

              {/* INFORMASI REVOKED + JEJAK PERMANEN APPROVERS */}
              {detail.status === PROPOSAL_STATUS.REVOKED && (
                <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/40 space-y-2 text-xs">
                  <p className="font-bold text-purple-300 text-sm">
                    Sertifikat Ini Telah Dicabut oleh Mahkamah Agung
                  </p>
                  <p className="text-slate-200">
                    <strong>Nomor Putusan:</strong> {detail.revocationRef}
                  </p>
                  <p className="text-slate-200">
                    <strong>Alasan:</strong> {detail.revocationReason}
                  </p>
                  <div className="pt-2 border-t border-purple-500/20">
                    <p className="text-purple-200 font-semibold mb-1">
                      Jejak Audit Permanen (Approver Awal Tetap Tercatat untuk KPK & Ombudsman):
                    </p>
                    <ul className="list-disc list-inside text-slate-300 space-y-0.5 font-mono">
                      {detail.approvers.map((a) => (
                        <li key={a.address}>
                          {a.institution} ({shortenAddress(a.address)})
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}