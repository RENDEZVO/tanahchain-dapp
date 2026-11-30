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

  const [voteNote, setVoteNote] = useState("");
  const [voting, setVoting] = useState(false);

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
        message: `Suara ${approve ? "SETUJU" : "TOLAK"} berhasil dicatat on-chain (Gas: ${res.gasUsed}).`,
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
        message: `Sertifikat #${detail.id} resmi DICABUT (REVOKED) oleh Mahkamah Agung (Gas: ${res.gasUsed}).`,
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
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-stone-500">
            Modul B & C · Validasi Konsorsium & Pencabutan Sengketa
          </span>
          <h2 className="text-2xl font-bold text-stone-900 mt-0.5">
            Panel Konsensus 7 Validator & Mahkamah Agung
          </h2>
          <p className="text-sm text-stone-600 mt-1">
            Penerbitan sah membutuhkan minimal <strong className="text-stone-900">5 dari 7</strong> suara setuju, atau otomatis ditolak bila <strong className="text-red-800">3 lembaga</strong> menolak.
          </p>
        </div>

        <button
          onClick={onRefresh}
          disabled={loadingProposals}
          className="px-3.5 py-2 rounded bg-white hover:bg-stone-50 border border-stone-300 text-xs font-semibold text-stone-800 transition"
        >
          {loadingProposals ? "Menyinkronkan..." : "Muat Ulang Data"}
        </button>
      </div>

      {/* Filter Status */}
      <div className="flex flex-wrap gap-1.5">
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
            className={`px-3 py-1.5 rounded text-xs font-semibold border transition ${
              filterStatus === f.key
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-stone-700 border-stone-300 hover:bg-stone-50"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Grid 2 Kolom: Daftar Kiri + Berkas Detail Kanan */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Daftar Berkas */}
        <div className="lg:col-span-5 bg-white border border-stone-200 rounded-lg shadow-sm divide-y divide-stone-200 overflow-hidden">
          {filteredProposals.length === 0 ? (
            <div className="p-8 text-center text-stone-500 text-sm">
              Belum ada berkas permohonan pada kategori ini.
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
                  className={`w-full text-left p-4 transition space-y-1.5 border-l-4 ${
                    active
                      ? "bg-stone-50 border-l-slate-900"
                      : "bg-white border-l-transparent hover:bg-stone-50/60"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono text-stone-500 font-semibold">
                      #{p.id} · {p.rightTypeLabel} · {p.zoneLabel}
                    </span>
                    <StatusBadge status={p.status} />
                  </div>
                  <p className="font-bold text-stone-900 text-sm">{p.girikNumber}</p>
                  <p className="text-xs text-stone-600">Pemohon: {p.applicantName}</p>
                  <div className="flex items-center gap-4 text-xs pt-1 font-medium">
                    <span className="text-emerald-800">
                      Setuju: {p.approvalCount}/5
                    </span>
                    <span className="text-red-800">
                      Tolak: {p.rejectionCount}/3
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Dossier Detail & Panel Aksi */}
        <div className="lg:col-span-7">
          {!detail ? (
            <div className="p-10 text-center bg-white border border-stone-200 rounded-lg text-stone-500 text-sm">
              Pilih berkas di sebelah kiri untuk memeriksa rincian kuorum dan memberikan suara.
            </div>
          ) : (
            <div className="bg-white border border-stone-200 rounded-lg shadow-sm divide-y divide-stone-200">
              {/* Header Berkas */}
              <div className="p-6 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="text-xs font-mono text-stone-500 font-semibold">
                    BERKAS #{detail.id} · {detail.rightTypeLabel}
                  </span>
                  <h3 className="text-xl font-bold text-stone-900 mt-0.5">
                    {detail.girikNumber}
                  </h3>
                  <p className="text-sm text-stone-700 mt-0.5">
                    Pemohon: <strong className="text-stone-900">{detail.applicantName}</strong>
                  </p>
                </div>
                <StatusBadge status={detail.status} />
              </div>

              {loadingDetail && (
                <div className="px-6 py-2 bg-amber-50 text-xs text-amber-900 font-medium">
                  Menyinkronkan data terbaru dari blockchain...
                </div>
              )}

              {/* Ringkasan Metadata */}
              <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-stone-500 uppercase font-semibold tracking-wider block mb-1">
                    Koordinat GPS
                  </span>
                  <span className="font-mono text-stone-900 text-sm">
                    {detail.latitude}, {detail.longitude}
                  </span>
                </div>
                <div>
                  <span className="text-stone-500 uppercase font-semibold tracking-wider block mb-1">
                    Zona & Izin KKPRL
                  </span>
                  <span className="font-semibold text-stone-900 text-sm">
                    {detail.zoneLabel} · KKPRL: {detail.hasKKPRL ? "Ada" : "Tidak Ada"}
                  </span>
                </div>
                <div className="sm:col-span-2 pt-2 border-t border-stone-100">
                  <span className="text-stone-500 uppercase font-semibold tracking-wider block mb-1">
                    Hash SHA-256 Dokumen On-Chain
                  </span>
                  <span className="font-mono text-stone-800 bg-stone-100 px-2.5 py-1.5 rounded border border-stone-200 block break-all">
                    {detail.documentHash}
                  </span>
                </div>
              </div>

              {/* Progres Kuorum & Tabel 7 Lembaga */}
              <div className="p-6 space-y-4">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-emerald-800">
                    Persetujuan: {detail.approvalCount} dari 5 suara kuorum
                  </span>
                  <span className="text-red-800">
                    Penolakan: {detail.rejectionCount} dari 3 batas gugur
                  </span>
                </div>

                <div className="w-full h-2 bg-stone-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-700 transition-all"
                    style={{
                      width: `${Math.min((detail.approvalCount / 5) * 100, 100)}%`,
                    }}
                  />
                </div>

                <div className="border border-stone-200 rounded overflow-hidden divide-y divide-stone-200">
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
                        className="px-3.5 py-2.5 bg-white flex items-center justify-between text-xs"
                      >
                        <div>
                          <span className="font-semibold text-stone-900">
                            {inst.name}
                          </span>
                          <span className="hidden sm:inline text-stone-500 ml-2">
                            — {inst.fullName}
                          </span>
                        </div>
                        {approvedObj ? (
                          <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold">
                            Disetujui
                          </span>
                        ) : rejectedObj ? (
                          <span className="px-2 py-0.5 rounded bg-red-50 border border-red-200 text-red-800 font-semibold">
                            Ditolak
                          </span>
                        ) : (
                          <span className="text-stone-400 font-medium">Belum Voting</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Pesan Hasil Transaksi */}
              {feedback.message && (
                <div className="px-6 py-4 bg-stone-50">
                  <div
                    className={`p-3.5 rounded border-l-4 text-xs ${
                      feedback.type === "error"
                        ? "bg-red-50 border-red-700 text-red-950"
                        : "bg-emerald-50 border-emerald-700 text-emerald-950"
                    }`}
                  >
                    <p className="font-mono break-words">{feedback.message}</p>
                    {explorerUrl && (
                      <a
                        href={explorerUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-block mt-1 font-semibold underline"
                      >
                        Lihat Transaksi di Sepolia Etherscan ↗
                      </a>
                    )}
                  </div>
                </div>
              )}

              {/* Modul B: Panel Voting (Saat PENDING) */}
              {detail.status === PROPOSAL_STATUS.PENDING && (
                <div className="p-6 bg-stone-50 space-y-3 rounded-b-lg">
                  <h4 className="text-sm font-bold text-stone-900">
                    Keputusan Validator (Modul B)
                  </h4>

                  {!isValidator && (
                    <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 px-3 py-2 rounded">
                      Wallet aktif ({roleInfo.role}) bukan anggota 7 Validator. Menekan tombol di bawah akan memicu penolakan RBAC on-chain (untuk uji keamanan).
                    </p>
                  )}

                  {myVote.hasVoted && (
                    <p className="text-xs text-sky-900 bg-sky-50 border border-sky-200 px-3 py-2 rounded">
                      Instansi Anda sudah memberikan suara (<strong>{myVote.approved ? "SETUJU" : "TOLAK"}</strong>). Percobaan voting ulang akan ditolak oleh aturan Anti Double-Vote.
                    </p>
                  )}

                  <input
                    type="text"
                    value={voteNote}
                    onChange={(e) => setVoteNote(e.target.value)}
                    placeholder="Catatan audit instansi (opsional), misal: Koordinat sesuai Peta RBI"
                    className="w-full px-3 py-2 rounded border border-stone-300 bg-white text-stone-900 text-xs focus:outline-none focus:border-slate-900"
                  />

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={voting}
                      onClick={() => handleVote(true)}
                      className="flex-1 px-4 py-2.5 rounded bg-emerald-800 hover:bg-emerald-900 disabled:opacity-50 text-white text-xs font-semibold transition"
                    >
                      {voting ? "Memproses..." : "Setujui (Approve)"}
                    </button>
                    <button
                      type="button"
                      disabled={voting}
                      onClick={() => handleVote(false)}
                      className="flex-1 px-4 py-2.5 rounded bg-red-700 hover:bg-red-800 disabled:opacity-50 text-white text-xs font-semibold transition"
                    >
                      {voting ? "Memproses..." : "Tolak (Reject)"}
                    </button>
                  </div>
                </div>
              )}

              {/* Modul C: Panel Pencabutan Khusus Mahkamah Agung (Saat ISSUED) */}
              {detail.status === PROPOSAL_STATUS.ISSUED && (
                <form
                  onSubmit={handleRevoke}
                  className="p-6 bg-indigo-50/50 space-y-3 rounded-b-lg"
                >
                  <h4 className="text-sm font-bold text-indigo-950">
                    Modul C: Pencabutan Sertifikat oleh Mahkamah Agung
                  </h4>
                  <p className="text-xs text-stone-700">
                    Hanya wallet <code className="font-mono font-semibold text-indigo-900">MA_VALIDATOR</code> yang berhak mencabut sertifikat cacat hukum. Daftar 5 penandatangan awal tetap tersimpan permanen untuk audit KPK.
                  </p>

                  {!isMA && (
                    <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 px-3 py-2 rounded">
                      Peran aktif saat ini adalah <strong>{roleInfo.role}</strong>, bukan Mahkamah Agung. Transaksi akan ditolak oleh modifier <code className="font-mono">onlyMA</code>.
                    </p>
                  )}

                  <input
                    type="text"
                    required
                    value={courtRef}
                    onChange={(e) => setCourtRef(e.target.value)}
                    placeholder="Nomor Putusan MA (contoh: PUTUSAN-MA-NO-13/PID.SUS-TPK/2026)"
                    className="w-full px-3 py-2 rounded border border-stone-300 bg-white text-stone-900 text-xs focus:outline-none focus:border-indigo-700"
                  />
                  <input
                    type="text"
                    required
                    value={revokeReason}
                    onChange={(e) => setRevokeReason(e.target.value)}
                    placeholder="Alasan pencabutan hukum..."
                    className="w-full px-3 py-2 rounded border border-stone-300 bg-white text-stone-900 text-xs focus:outline-none focus:border-indigo-700"
                  />
                  <button
                    type="submit"
                    disabled={revoking}
                    className="px-4 py-2 rounded bg-indigo-800 hover:bg-indigo-900 disabled:opacity-50 text-white text-xs font-semibold transition"
                  >
                    {revoking ? "Mencabut Sertifikat..." : "Cabut Sertifikat (Revoke MA)"}
                  </button>
                </form>
              )}

              {/* Riwayat Permanen bila REVOKED */}
              {detail.status === PROPOSAL_STATUS.REVOKED && (
                <div className="p-6 bg-indigo-50/60 space-y-2 text-xs rounded-b-lg">
                  <p className="font-bold text-indigo-950 text-sm">
                    Sertifikat Telah Dicabut Berdasarkan Putusan Mahkamah Agung
                  </p>
                  <p className="text-stone-800">
                    <strong>Nomor Putusan:</strong> {detail.revocationRef}
                  </p>
                  <p className="text-stone-800">
                    <strong>Alasan:</strong> {detail.revocationReason}
                  </p>
                  <div className="pt-3 mt-2 border-t border-indigo-200">
                    <p className="text-indigo-950 font-semibold mb-1">
                      Jejak Audit Permanen (5 Approver Awal Tidak Terhapus):
                    </p>
                    <ul className="list-disc list-inside text-stone-700 space-y-0.5 font-mono">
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