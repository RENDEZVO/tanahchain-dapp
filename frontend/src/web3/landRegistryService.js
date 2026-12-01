import { ethers } from "ethers";
import { CONTRACT_ABI, CONTRACT_ADDRESS } from "./contractConfig";
import { getBrowserProvider } from "./walletService";

export const RIGHT_TYPES = {
  SHM: 0,
  SHGB: 1,
};

export const RIGHT_TYPE_LABELS = ["SHM", "SHGB"];

export const ZONE_TYPES = {
  DARAT: 0,
  PERAIRAN: 1,
};

export const ZONE_TYPE_LABELS = ["DARAT", "PERAIRAN"];

export const PROPOSAL_STATUS = {
  PENDING: 0,
  ISSUED: 1,
  REJECTED: 2,
  REVOKED: 3,
};

export const PROPOSAL_STATUS_LABELS = ["PENDING", "ISSUED", "REJECTED", "REVOKED"];

async function getReadContract() {
  const provider = getBrowserProvider();
  return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
}

async function getWriteContract() {
  const provider = getBrowserProvider();
  const signer = await provider.getSigner();
  return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
}

/**
 * Mengubah struct Proposal dari Solidity menjadi objek JS yang bersih untuk React.
 */
function formatProposal(raw) {
  const rightTypeIndex = Number(raw.rightType);
  const zoneIndex = Number(raw.zone);
  const statusIndex = Number(raw.status);

  return {
    id: Number(raw.id),
    girikNumber: raw.girikNumber,
    applicantName: raw.applicantName,
    rightType: rightTypeIndex,
    rightTypeLabel: RIGHT_TYPE_LABELS[rightTypeIndex] || "UNKNOWN",
    latitude: raw.latitude,
    longitude: raw.longitude,
    zone: zoneIndex,
    zoneLabel: ZONE_TYPE_LABELS[zoneIndex] || "UNKNOWN",
    hasKKPRL: Boolean(raw.hasKKPRL),
    documentHash: raw.documentHash,
    submittedBy: raw.submittedBy,
    submittedAt: Number(raw.submittedAt),
    issuedAt: Number(raw.issuedAt),
    revokedAt: Number(raw.revokedAt),
    approvalCount: Number(raw.approvalCount),
    rejectionCount: Number(raw.rejectionCount),
    status: statusIndex,
    statusLabel: PROPOSAL_STATUS_LABELS[statusIndex] || "UNKNOWN",
    revocationRef: raw.revocationRef,
    revocationReason: raw.revocationReason,
  };
}

/**
 * Mengekstrak pesan error Solidity (revert reason) agar mudah dibaca user di UI.
 */
export function parseWeb3Error(error) {
  if (!error) return "Terjadi kesalahan yang tidak diketahui.";
  if (error.code === "ACTION_REJECTED" || error.code === 4001) {
    return "Transaksi dibatalkan oleh pengguna di MetaMask.";
  }
  if (error.reason) return error.reason;
  if (error.shortMessage) {
    return error.shortMessage.replace(/^execution reverted:\s*/i, "");
  }
  if (error.info?.error?.message) {
    return error.info.error.message;
  }
  return error.message || "Gagal mengeksekusi transaksi blockchain.";
}

// ============================================================================
// FUNGSI READ-ONLY (GRATIS GAS)
// ============================================================================

export async function fetchUserRole(address) {
  const contract = await getReadContract();
  const [role, institution] = await contract.getRoleOf(address);
  return { role, institution };
}

export async function fetchAllValidators() {
  const contract = await getReadContract();
  const [addresses, institutions] = await contract.getAllValidators();
  return addresses.map((addr, idx) => ({
    index: idx,
    address: addr,
    institution: institutions[idx],
  }));
}

export async function fetchAllProposals() {
  const contract = await getReadContract();
  const list = await contract.getAllProposals();
  return list.map(formatProposal).reverse(); // Terbaru di atas
}

export async function fetchProposalDetail(proposalId) {
  const contract = await getReadContract();
  const [raw, approvers, rejectors] = await Promise.all([
    contract.getProposal(proposalId),
    contract.getProposalApprovers(proposalId),
    contract.getProposalRejectors(proposalId),
  ]);

  const approverDetails = await Promise.all(
    approvers.map(async (addr) => ({
      address: addr,
      institution: await contract.validatorInstitution(addr),
    }))
  );

  const rejectorDetails = await Promise.all(
    rejectors.map(async (addr) => ({
      address: addr,
      institution: await contract.validatorInstitution(addr),
    }))
  );

  return {
    ...formatProposal(raw),
    approvers: approverDetails,
    rejectors: rejectorDetails,
  };
}

export async function checkHasVoted(proposalId, validatorAddress) {
  const contract = await getReadContract();
  const voted = await contract.hasVoted(proposalId, validatorAddress);
  if (!voted) return { hasVoted: false, approved: null };
  const decision = await contract.voteDecision(proposalId, validatorAddress);
  return { hasVoted: true, approved: Boolean(decision) };
}

export async function fetchAuditSummary() {
  const contract = await getReadContract();
  const [total, pending, issued, rejected, revoked] = await contract.getAuditSummary();
  return {
    total: Number(total),
    pending: Number(pending),
    issued: Number(issued),
    rejected: Number(rejected),
    revoked: Number(revoked),
  };
}

export async function verifyDocumentOnChain(proposalId, documentHash) {
  const contract = await getReadContract();
  const [isHashMatch, status, girikNumber, applicantName] = await contract.verifyDocument(
    proposalId,
    documentHash
  );
  const statusIndex = Number(status);
  return {
    isHashMatch: Boolean(isHashMatch),
    status: statusIndex,
    statusLabel: PROPOSAL_STATUS_LABELS[statusIndex] || "UNKNOWN",
    girikNumber,
    applicantName,
  };
}

/**
 * Mengambil seluruh jejak Event on-chain untuk Dashboard Audit KPK & Ombudsman.
 * Dibatasi maksimal 9.000 blok terakhir agar sesuai dengan limit eth_getLogs Sepolia (10.000 blok).
 */
export async function fetchAuditEvents() {
  const provider = getBrowserProvider();
  const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);

  const latestBlock = await provider.getBlockNumber();
  const fromBlock = Math.max(0, latestBlock - 9000);

  const [submitted, votes, issued, rejected, revoked] = await Promise.all([
    contract.queryFilter(contract.filters.ProposalSubmitted(), fromBlock, latestBlock),
    contract.queryFilter(contract.filters.VoteCast(), fromBlock, latestBlock),
    contract.queryFilter(contract.filters.CertificateIssued(), fromBlock, latestBlock),
    contract.queryFilter(contract.filters.ProposalRejected(), fromBlock, latestBlock),
    contract.queryFilter(contract.filters.CertificateRevoked(), fromBlock, latestBlock),
  ]);

  const events = [
    ...submitted.map((ev) => ({
      type: "SUBMITTED",
      proposalId: Number(ev.args.proposalId),
      actor: ev.args.submittedBy,
      institution: "Kantor Pertanahan / Pemdes",
      detail: `Pengajuan ${ev.args.girikNumber} (${ev.args.applicantName})`,
      timestamp: Number(ev.args.timestamp),
      txHash: ev.transactionHash,
      blockNumber: ev.blockNumber,
    })),
    ...votes.map((ev) => ({
      type: ev.args.approved ? "VOTE_APPROVE" : "VOTE_REJECT",
      proposalId: Number(ev.args.proposalId),
      actor: ev.args.validator,
      institution: ev.args.institution,
      detail: `${ev.args.approved ? "Menyetujui" : "Menolak"} (${Number(ev.args.currentApprovals)}/5 Setuju, ${Number(ev.args.currentRejections)} Tolak)${ev.args.note ? ` — "${ev.args.note}"` : ""}`,
      timestamp: Number(ev.args.timestamp),
      txHash: ev.transactionHash,
      blockNumber: ev.blockNumber,
    })),
    ...issued.map((ev) => ({
      type: "ISSUED",
      proposalId: Number(ev.args.proposalId),
      actor: null,
      institution: "Konsorsium (Kuorum 5/7)",
      detail: `Sertifikat ${ev.args.girikNumber} resmi DITERBITKAN`,
      timestamp: Number(ev.args.timestamp),
      txHash: ev.transactionHash,
      blockNumber: ev.blockNumber,
    })),
    ...rejected.map((ev) => ({
      type: "REJECTED",
      proposalId: Number(ev.args.proposalId),
      actor: null,
      institution: "Konsorsium (Penolakan >= 3)",
      detail: `Permohonan ${ev.args.girikNumber} DITOLAK konsensus`,
      timestamp: Number(ev.args.timestamp),
      txHash: ev.transactionHash,
      blockNumber: ev.blockNumber,
    })),
    ...revoked.map((ev) => ({
      type: "REVOKED",
      proposalId: Number(ev.args.proposalId),
      actor: ev.args.revokedByMA,
      institution: "Mahkamah Agung",
      detail: `DICABUT (${ev.args.courtDecisionNumber}): ${ev.args.reason}`,
      timestamp: Number(ev.args.timestamp),
      txHash: ev.transactionHash,
      blockNumber: ev.blockNumber,
    })),
  ];

  // Urutkan dari kejadian terbaru
  return events.sort((a, b) => b.blockNumber - a.blockNumber || b.timestamp - a.timestamp);
}

// ============================================================================
// FUNGSI WRITE (MEMICU POPUP TRANSAKSI METAMASK & GAS FEE)
// ============================================================================

export async function submitLandProposal({
  girikNumber,
  applicantName,
  rightType,
  latitude,
  longitude,
  zone,
  hasKKPRL,
  documentHash,
}) {
  try {
    const contract = await getWriteContract();
    const tx = await contract.submitProposal(
      girikNumber.trim(),
      applicantName.trim(),
      Number(rightType),
      String(latitude).trim(),
      String(longitude).trim(),
      Number(zone),
      Boolean(hasKKPRL),
      documentHash.trim()
    );
    const receipt = await tx.wait();
    return {
      txHash: receipt.hash,
      gasUsed: receipt.gasUsed.toString(),
      blockNumber: receipt.blockNumber,
    };
  } catch (error) {
    throw new Error(parseWeb3Error(error));
  }
}

export async function voteLandProposal(proposalId, approve, note = "") {
  try {
    const contract = await getWriteContract();
    const tx = await contract.voteProposal(Number(proposalId), Boolean(approve), note.trim());
    const receipt = await tx.wait();
    return {
      txHash: receipt.hash,
      gasUsed: receipt.gasUsed.toString(),
      blockNumber: receipt.blockNumber,
    };
  } catch (error) {
    throw new Error(parseWeb3Error(error));
  }
}

export async function revokeLandCertificate(proposalId, courtDecisionNumber, reason) {
  try {
    const contract = await getWriteContract();
    const tx = await contract.revokeCertificate(
      Number(proposalId),
      courtDecisionNumber.trim(),
      reason.trim()
    );
    const receipt = await tx.wait();
    return {
      txHash: receipt.hash,
      gasUsed: receipt.gasUsed.toString(),
      blockNumber: receipt.blockNumber,
    };
  } catch (error) {
    throw new Error(parseWeb3Error(error));
  }
}