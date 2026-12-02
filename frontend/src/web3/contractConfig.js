// AUTO-GENERATED oleh scripts/deploy.js — jangan ubah ABI secara manual
export const CONTRACT_ADDRESS = "0x511bAF08Aa15Bc3a4129eF5DEdce23549D0d94CE";
export const NETWORK_NAME = "sepolia";
export const CHAIN_ID = 11155111;

export const ROLE_ADDRESSES = {
  admin: "0xB2654410aC74130f2ed6696CB33d745EBB21b98d",
  submitter: "0xa1D57c0F44Fb5C271B95983b89c1564960FC26A0",
  observer: "",
  validators: [
    { name: "ATR/BPN", address: "0x37758BAeA2e0224226B8E66aA36a6Ca72126fc0b" },
    { name: "KKP", address: "0x4bCe5E157e0C54a0310feDAe03089E164983AF36" },
    { name: "BIG", address: "0x31F134103c9365Fa583DB50FE8b38eD542f80e92" },
    { name: "Kemendagri & Pemda", address: "0xF11bF40c62fBa64F488183b81aB9a7C1361D127e" },
    { name: "Mahkamah Agung", address: "0x80ab71f397Ab12f1aEaEa235030cF1AA28F9aa1C" },
    { name: "IPPAT", address: "0xc0d1cD384bbf0AAfDDdf750E124EEaE81dF4d103" },
    { name: "Kejaksaan Agung", address: "0x1Ea18bBaDFcde92FE1be0054400cc8BBd6d711f9" },
  ],
};

export const CONTRACT_ABI = [
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "_submitter",
        "type": "address"
      },
      {
        "internalType": "address[7]",
        "name": "_validators",
        "type": "address[7]"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "constructor"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "uint256",
        "name": "proposalId",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "string",
        "name": "girikNumber",
        "type": "string"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "timestamp",
        "type": "uint256"
      }
    ],
    "name": "CertificateIssued",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "uint256",
        "name": "proposalId",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "string",
        "name": "girikNumber",
        "type": "string"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "revokedByMA",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "string",
        "name": "courtDecisionNumber",
        "type": "string"
      },
      {
        "indexed": false,
        "internalType": "string",
        "name": "reason",
        "type": "string"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "timestamp",
        "type": "uint256"
      }
    ],
    "name": "CertificateRevoked",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "uint256",
        "name": "proposalId",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "string",
        "name": "girikNumber",
        "type": "string"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "timestamp",
        "type": "uint256"
      }
    ],
    "name": "ProposalRejected",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "uint256",
        "name": "proposalId",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "string",
        "name": "girikNumber",
        "type": "string"
      },
      {
        "indexed": false,
        "internalType": "string",
        "name": "applicantName",
        "type": "string"
      },
      {
        "indexed": false,
        "internalType": "enum LandRegistry.RightType",
        "name": "rightType",
        "type": "uint8"
      },
      {
        "indexed": false,
        "internalType": "enum LandRegistry.ZoneType",
        "name": "zone",
        "type": "uint8"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "submittedBy",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "timestamp",
        "type": "uint256"
      }
    ],
    "name": "ProposalSubmitted",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "uint256",
        "name": "proposalId",
        "type": "uint256"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "validator",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "string",
        "name": "institution",
        "type": "string"
      },
      {
        "indexed": false,
        "internalType": "bool",
        "name": "approved",
        "type": "bool"
      },
      {
        "indexed": false,
        "internalType": "string",
        "name": "note",
        "type": "string"
      },
      {
        "indexed": false,
        "internalType": "uint8",
        "name": "currentApprovals",
        "type": "uint8"
      },
      {
        "indexed": false,
        "internalType": "uint8",
        "name": "currentRejections",
        "type": "uint8"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "timestamp",
        "type": "uint256"
      }
    ],
    "name": "VoteCast",
    "type": "event"
  },
  {
    "inputs": [],
    "name": "QUORUM_APPROVAL",
    "outputs": [
      {
        "internalType": "uint8",
        "name": "",
        "type": "uint8"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "QUORUM_REJECTION",
    "outputs": [
      {
        "internalType": "uint8",
        "name": "",
        "type": "uint8"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "TOTAL_VALIDATORS",
    "outputs": [
      {
        "internalType": "uint8",
        "name": "",
        "type": "uint8"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "admin",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getAllProposals",
    "outputs": [
      {
        "components": [
          {
            "internalType": "uint256",
            "name": "id",
            "type": "uint256"
          },
          {
            "internalType": "string",
            "name": "girikNumber",
            "type": "string"
          },
          {
            "internalType": "string",
            "name": "applicantName",
            "type": "string"
          },
          {
            "internalType": "enum LandRegistry.RightType",
            "name": "rightType",
            "type": "uint8"
          },
          {
            "internalType": "string",
            "name": "latitude",
            "type": "string"
          },
          {
            "internalType": "string",
            "name": "longitude",
            "type": "string"
          },
          {
            "internalType": "enum LandRegistry.ZoneType",
            "name": "zone",
            "type": "uint8"
          },
          {
            "internalType": "bool",
            "name": "hasKKPRL",
            "type": "bool"
          },
          {
            "internalType": "string",
            "name": "documentHash",
            "type": "string"
          },
          {
            "internalType": "address",
            "name": "submittedBy",
            "type": "address"
          },
          {
            "internalType": "uint256",
            "name": "submittedAt",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "issuedAt",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "revokedAt",
            "type": "uint256"
          },
          {
            "internalType": "uint8",
            "name": "approvalCount",
            "type": "uint8"
          },
          {
            "internalType": "uint8",
            "name": "rejectionCount",
            "type": "uint8"
          },
          {
            "internalType": "enum LandRegistry.ProposalStatus",
            "name": "status",
            "type": "uint8"
          },
          {
            "internalType": "string",
            "name": "revocationRef",
            "type": "string"
          },
          {
            "internalType": "string",
            "name": "revocationReason",
            "type": "string"
          }
        ],
        "internalType": "struct LandRegistry.Proposal[]",
        "name": "",
        "type": "tuple[]"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getAllValidators",
    "outputs": [
      {
        "internalType": "address[7]",
        "name": "addresses",
        "type": "address[7]"
      },
      {
        "internalType": "string[7]",
        "name": "institutions",
        "type": "string[7]"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getAuditSummary",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "total",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "pending",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "issued",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "rejected",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "revoked",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_proposalId",
        "type": "uint256"
      }
    ],
    "name": "getProposal",
    "outputs": [
      {
        "components": [
          {
            "internalType": "uint256",
            "name": "id",
            "type": "uint256"
          },
          {
            "internalType": "string",
            "name": "girikNumber",
            "type": "string"
          },
          {
            "internalType": "string",
            "name": "applicantName",
            "type": "string"
          },
          {
            "internalType": "enum LandRegistry.RightType",
            "name": "rightType",
            "type": "uint8"
          },
          {
            "internalType": "string",
            "name": "latitude",
            "type": "string"
          },
          {
            "internalType": "string",
            "name": "longitude",
            "type": "string"
          },
          {
            "internalType": "enum LandRegistry.ZoneType",
            "name": "zone",
            "type": "uint8"
          },
          {
            "internalType": "bool",
            "name": "hasKKPRL",
            "type": "bool"
          },
          {
            "internalType": "string",
            "name": "documentHash",
            "type": "string"
          },
          {
            "internalType": "address",
            "name": "submittedBy",
            "type": "address"
          },
          {
            "internalType": "uint256",
            "name": "submittedAt",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "issuedAt",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "revokedAt",
            "type": "uint256"
          },
          {
            "internalType": "uint8",
            "name": "approvalCount",
            "type": "uint8"
          },
          {
            "internalType": "uint8",
            "name": "rejectionCount",
            "type": "uint8"
          },
          {
            "internalType": "enum LandRegistry.ProposalStatus",
            "name": "status",
            "type": "uint8"
          },
          {
            "internalType": "string",
            "name": "revocationRef",
            "type": "string"
          },
          {
            "internalType": "string",
            "name": "revocationReason",
            "type": "string"
          }
        ],
        "internalType": "struct LandRegistry.Proposal",
        "name": "",
        "type": "tuple"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_proposalId",
        "type": "uint256"
      }
    ],
    "name": "getProposalApprovers",
    "outputs": [
      {
        "internalType": "address[]",
        "name": "",
        "type": "address[]"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_proposalId",
        "type": "uint256"
      }
    ],
    "name": "getProposalRejectors",
    "outputs": [
      {
        "internalType": "address[]",
        "name": "",
        "type": "address[]"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "_account",
        "type": "address"
      }
    ],
    "name": "getRoleOf",
    "outputs": [
      {
        "internalType": "string",
        "name": "role",
        "type": "string"
      },
      {
        "internalType": "string",
        "name": "institution",
        "type": "string"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      },
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "name": "hasVoted",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "name": "isValidator",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "maValidator",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "proposalCount",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_proposalId",
        "type": "uint256"
      },
      {
        "internalType": "string",
        "name": "_courtDecisionNumber",
        "type": "string"
      },
      {
        "internalType": "string",
        "name": "_reason",
        "type": "string"
      }
    ],
    "name": "revokeCertificate",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "string",
        "name": "_girikNumber",
        "type": "string"
      },
      {
        "internalType": "string",
        "name": "_applicantName",
        "type": "string"
      },
      {
        "internalType": "enum LandRegistry.RightType",
        "name": "_rightType",
        "type": "uint8"
      },
      {
        "internalType": "string",
        "name": "_latitude",
        "type": "string"
      },
      {
        "internalType": "string",
        "name": "_longitude",
        "type": "string"
      },
      {
        "internalType": "enum LandRegistry.ZoneType",
        "name": "_zone",
        "type": "uint8"
      },
      {
        "internalType": "bool",
        "name": "_hasKKPRL",
        "type": "bool"
      },
      {
        "internalType": "string",
        "name": "_documentHash",
        "type": "string"
      }
    ],
    "name": "submitProposal",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "submitter",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "bytes32",
        "name": "",
        "type": "bytes32"
      }
    ],
    "name": "usedDocumentHashes",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "bytes32",
        "name": "",
        "type": "bytes32"
      }
    ],
    "name": "usedGirikNumbers",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "name": "validatorInstitution",
    "outputs": [
      {
        "internalType": "string",
        "name": "",
        "type": "string"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "name": "validatorList",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_proposalId",
        "type": "uint256"
      },
      {
        "internalType": "string",
        "name": "_documentHash",
        "type": "string"
      }
    ],
    "name": "verifyDocument",
    "outputs": [
      {
        "internalType": "bool",
        "name": "isHashMatch",
        "type": "bool"
      },
      {
        "internalType": "enum LandRegistry.ProposalStatus",
        "name": "status",
        "type": "uint8"
      },
      {
        "internalType": "string",
        "name": "girikNumber",
        "type": "string"
      },
      {
        "internalType": "string",
        "name": "applicantName",
        "type": "string"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      },
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "name": "voteDecision",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "_proposalId",
        "type": "uint256"
      },
      {
        "internalType": "bool",
        "name": "_approve",
        "type": "bool"
      },
      {
        "internalType": "string",
        "name": "_note",
        "type": "string"
      }
    ],
    "name": "voteProposal",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  }
];
