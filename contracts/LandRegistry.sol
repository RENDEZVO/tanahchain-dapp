// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title TanahChain - LandRegistry
 * @notice Consortium Ledger Smart Contract untuk penerbitan, konsensus 5-dari-7 validator,
 *         validasi geospasial anti-sertifikat laut, dan audit permanen sertifikat tanah.
 * @dev Studi Kasus: Pagar Laut Tangerang (UTS & UAS Blockchain Technology - Pradita University)
 */
contract LandRegistry {
    // =========================================================================
    // 1. ENUM & KONSTANTA KONSENSUS (PBFT QUORUM 5 DARI 7)
    // =========================================================================

    enum RightType {
        SHM,
        SHGB
    }

    enum ZoneType {
        DARAT,
        PERAIRAN
    }

    enum ProposalStatus {
        PENDING,
        ISSUED,
        REJECTED,
        REVOKED
    }

    uint8 public constant TOTAL_VALIDATORS = 7;
    uint8 public constant QUORUM_APPROVAL = 5;   // 2f + 1 (f = 2) -> sah terbit
    uint8 public constant QUORUM_REJECTION = 3;  // Jika 3 menolak, mustahil capai 5 suara

    // =========================================================================
    // 2. STRUKTUR DATA & STATE VARIABLES
    // =========================================================================

    struct Proposal {
        uint256 id;
        string girikNumber;
        string applicantName;
        RightType rightType;
        string latitude;
        string longitude;
        ZoneType zone;
        bool hasKKPRL;
        string documentHash;        // SHA-256 hash dokumen (dihitung off-chain di browser)
        address submittedBy;
        uint256 submittedAt;
        uint256 issuedAt;
        uint256 revokedAt;
        uint8 approvalCount;
        uint8 rejectionCount;
        ProposalStatus status;
        string revocationRef;       // Nomor putusan MA jika dicabut
        string revocationReason;    // Alasan pencabutan oleh MA
    }

    address public admin;
    address public submitter;       // Kantor Pertanahan (Kantah) / Pemdes
    address public maValidator;     // Validator khusus Mahkamah Agung (indeks ke-4)

    address[7] public validatorList;
    mapping(address => bool) public isValidator;
    mapping(address => string) public validatorInstitution;

    uint256 public proposalCount;
    mapping(uint256 => Proposal) private proposals;

    // Anti-duplikasi girik & hash dokumen (cegah sertifikat ganda)
    mapping(bytes32 => bool) public usedGirikNumbers;
    mapping(bytes32 => bool) public usedDocumentHashes;

    // Tracking voting per permohonan (anti double-vote & audit trail)
    mapping(uint256 => mapping(address => bool)) public hasVoted;
    mapping(uint256 => mapping(address => bool)) public voteDecision; // true = approve, false = reject
    mapping(uint256 => address[]) private proposalApprovers;
    mapping(uint256 => address[]) private proposalRejectors;

    // =========================================================================
    // 3. EVENTS (SUMBER DATA REAL-TIME AUDIT KPK & OMBUDSMAN)
    // =========================================================================

    event ProposalSubmitted(
        uint256 indexed proposalId,
        string girikNumber,
        string applicantName,
        RightType rightType,
        ZoneType zone,
        address indexed submittedBy,
        uint256 timestamp
    );

    event VoteCast(
        uint256 indexed proposalId,
        address indexed validator,
        string institution,
        bool approved,
        string note,
        uint8 currentApprovals,
        uint8 currentRejections,
        uint256 timestamp
    );

    event CertificateIssued(
        uint256 indexed proposalId,
        string girikNumber,
        uint256 timestamp
    );

    event ProposalRejected(
        uint256 indexed proposalId,
        string girikNumber,
        uint256 timestamp
    );

    event CertificateRevoked(
        uint256 indexed proposalId,
        string girikNumber,
        address indexed revokedByMA,
        string courtDecisionNumber,
        string reason,
        uint256 timestamp
    );

    // =========================================================================
    // 4. MODIFIERS (ROLE-BASED ACCESS CONTROL / RBAC)
    // =========================================================================

    modifier onlySubmitter() {
        require(
            msg.sender == submitter,
            "RBAC: Hanya Kantor Pertanahan/Pemdes (Submitter) yang dapat mengajukan permohonan"
        );
        _;
    }

    modifier onlyValidator() {
        require(
            isValidator[msg.sender],
            "RBAC: Hanya 7 lembaga Validator resmi yang berhak melakukan voting"
        );
        _;
    }

    modifier onlyMA() {
        require(
            msg.sender == maValidator,
            "RBAC: Hanya Mahkamah Agung (MA) yang berhak mencabut sertifikat"
        );
        _;
    }

    modifier proposalExists(uint256 _proposalId) {
        require(
            _proposalId > 0 && _proposalId <= proposalCount,
            "Data: ID permohonan tidak ditemukan"
        );
        _;
    }

    // =========================================================================
    // 5. CONSTRUCTOR (INISIALISASI 1 SUBMITTER + 7 VALIDATOR UNIK)
    // =========================================================================

    /**
     * @param _submitter Alamat wallet pengaju (Kantor Pertanahan / Pemdes)
     * @param _validators Array berisi tepat 7 alamat wallet validator dengan urutan:
     *        [0] ATR/BPN
     *        [1] KKP (Kementerian Kelautan dan Perikanan)
     *        [2] BIG (Badan Informasi Geospasial)
     *        [3] Kemendagri & Pemda
     *        [4] Mahkamah Agung (MA) -> otomatis mendapat MA_ROLE untuk revoke
     *        [5] IPPAT
     *        [6] Kejaksaan Agung
     */
    constructor(address _submitter, address[7] memory _validators) {
        require(_submitter != address(0), "Setup: Alamat submitter tidak valid");

        admin = msg.sender;
        submitter = _submitter;

        string[7] memory names;
        names[0] = "ATR/BPN";
        names[1] = "KKP";
        names[2] = "BIG";
        names[3] = "Kemendagri & Pemda";
        names[4] = "Mahkamah Agung";
        names[5] = "IPPAT";
        names[6] = "Kejaksaan Agung";

        for (uint8 i = 0; i < TOTAL_VALIDATORS; i++) {
            address v = _validators[i];
            require(v != address(0), "Setup: Alamat validator tidak boleh kosong");
            require(v != _submitter, "Setup: Submitter tidak boleh merangkap sebagai Validator");
            require(!isValidator[v], "Setup: Alamat 7 validator harus unik (1 lembaga = 1 suara)");

            validatorList[i] = v;
            isValidator[v] = true;
            validatorInstitution[v] = names[i];
        }

        // Indeks ke-4 ditetapkan sebagai Mahkamah Agung (pemegang wewenang pencabutan sengketa)
        maValidator = _validators[4];
    }

    // =========================================================================
    // 6. FUNGSI UTAMA BISNIS & KEAMANAN (WRITE / ON-CHAIN TRANSACTIONS)
    // =========================================================================

    /**
     * @notice Modul A: Mengajukan permohonan sertifikat tanah baru.
     * @dev Menerapkan Input Validation, Anti-Duplikasi, dan Geospatial Guard (Anti-Pagar Laut).
     */
    function submitProposal(
        string calldata _girikNumber,
        string calldata _applicantName,
        RightType _rightType,
        string calldata _latitude,
        string calldata _longitude,
        ZoneType _zone,
        bool _hasKKPRL,
        string calldata _documentHash
    ) external onlySubmitter returns (uint256) {
        // 1. Validasi Input Dasar
        require(bytes(_girikNumber).length > 0, "Validasi: Nomor girik wajib diisi");
        require(bytes(_applicantName).length > 0, "Validasi: Nama pemohon wajib diisi");
        require(bytes(_latitude).length > 0 && bytes(_longitude).length > 0, "Validasi: Koordinat wajib diisi");
        require(bytes(_documentHash).length > 0, "Validasi: Hash SHA-256 dokumen wajib diisi");

        // 2. Geospatial Guard (Mitigasi Kasus Pagar Laut Tangerang)
        if (_zone == ZoneType.PERAIRAN) {
            require(
                _hasKKPRL,
                "Geospatial Guard: Koordinat perairan wajib memiliki izin KKPRL dari KKP"
            );
        }

        // 3. Anti-Duplikasi (Mencegah Sertifikat Ganda / Reuse Girik Palsu)
        bytes32 girikKey = keccak256(bytes(_girikNumber));
        bytes32 docKey = keccak256(bytes(_documentHash));
        require(!usedGirikNumbers[girikKey], "Duplikasi: Nomor girik sudah terdaftar sebelumnya");
        require(!usedDocumentHashes[docKey], "Duplikasi: Hash dokumen sudah digunakan sebelumnya");

        usedGirikNumbers[girikKey] = true;
        usedDocumentHashes[docKey] = true;

        proposalCount++;
        uint256 newId = proposalCount;

        Proposal storage p = proposals[newId];
        p.id = newId;
        p.girikNumber = _girikNumber;
        p.applicantName = _applicantName;
        p.rightType = _rightType;
        p.latitude = _latitude;
        p.longitude = _longitude;
        p.zone = _zone;
        p.hasKKPRL = _hasKKPRL;
        p.documentHash = _documentHash;
        p.submittedBy = msg.sender;
        p.submittedAt = block.timestamp;
        p.status = ProposalStatus.PENDING;

        emit ProposalSubmitted(
            newId,
            _girikNumber,
            _applicantName,
            _rightType,
            _zone,
            msg.sender,
            block.timestamp
        );

        return newId;
    }

    /**
     * @notice Modul B: Voting persetujuan atau penolakan oleh salah satu dari 7 Validator.
     * @dev Menerapkan Anti Double-Vote & Finalitas Otomatis (5 Approve = ISSUED, 3 Reject = REJECTED).
     */
    function voteProposal(
        uint256 _proposalId,
        bool _approve,
        string calldata _note
    ) external onlyValidator proposalExists(_proposalId) {
        Proposal storage p = proposals[_proposalId];

        require(
            p.status == ProposalStatus.PENDING,
            "Status: Permohonan sudah final dan tidak bisa divoting lagi"
        );
        require(
            !hasVoted[_proposalId][msg.sender],
            "Keamanan: Validator ini sudah memberikan suara (Anti Double-Vote)"
        );

        hasVoted[_proposalId][msg.sender] = true;
        voteDecision[_proposalId][msg.sender] = _approve;

        if (_approve) {
            p.approvalCount++;
            proposalApprovers[_proposalId].push(msg.sender);
        } else {
            p.rejectionCount++;
            proposalRejectors[_proposalId].push(msg.sender);
        }

        emit VoteCast(
            _proposalId,
            msg.sender,
            validatorInstitution[msg.sender],
            _approve,
            _note,
            p.approvalCount,
            p.rejectionCount,
            block.timestamp
        );

        // Finalitas Kuorum 5 dari 7 (2f + 1)
        if (p.approvalCount >= QUORUM_APPROVAL) {
            p.status = ProposalStatus.ISSUED;
            p.issuedAt = block.timestamp;
            emit CertificateIssued(_proposalId, p.girikNumber, block.timestamp);
        } else if (p.rejectionCount >= QUORUM_REJECTION) {
            // Jika 3 validator menolak, maksimal suara setuju tinggal 4 (< 5), otomatis ditolak
            p.status = ProposalStatus.REJECTED;
            emit ProposalRejected(_proposalId, p.girikNumber, block.timestamp);
        }
    }

    /**
     * @notice Modul C: Pencabutan sertifikat bermasalah berdasarkan putusan Mahkamah Agung.
     * @dev Append-only: Status berubah jadi REVOKED, tetapi riwayat approver awal tetap utuh untuk audit.
     */
    function revokeCertificate(
        uint256 _proposalId,
        string calldata _courtDecisionNumber,
        string calldata _reason
    ) external onlyMA proposalExists(_proposalId) {
        Proposal storage p = proposals[_proposalId];

        require(
            p.status == ProposalStatus.ISSUED,
            "Status: Hanya sertifikat berstatus ISSUED yang dapat dicabut"
        );
        require(bytes(_courtDecisionNumber).length > 0, "Validasi: Nomor putusan pengadilan wajib diisi");
        require(bytes(_reason).length > 0, "Validasi: Alasan pencabutan wajib diisi");

        p.status = ProposalStatus.REVOKED;
        p.revokedAt = block.timestamp;
        p.revocationRef = _courtDecisionNumber;
        p.revocationReason = _reason;

        emit CertificateRevoked(
            _proposalId,
            p.girikNumber,
            msg.sender,
            _courtDecisionNumber,
            _reason,
            block.timestamp
        );
    }

    // =========================================================================
    // 7. FUNGSI READ-ONLY / AUDIT / VERIFIKASI (GRATIS GAS - UNTUK UI & PENGAWAS)
    // =========================================================================

    function getProposal(uint256 _proposalId)
        external
        view
        proposalExists(_proposalId)
        returns (Proposal memory)
    {
        return proposals[_proposalId];
    }

    function getAllProposals() external view returns (Proposal[] memory) {
        Proposal[] memory list = new Proposal[](proposalCount);
        for (uint256 i = 1; i <= proposalCount; i++) {
            list[i - 1] = proposals[i];
        }
        return list;
    }

    function getProposalApprovers(uint256 _proposalId)
        external
        view
        proposalExists(_proposalId)
        returns (address[] memory)
    {
        return proposalApprovers[_proposalId];
    }

    function getProposalRejectors(uint256 _proposalId)
        external
        view
        proposalExists(_proposalId)
        returns (address[] memory)
    {
        return proposalRejectors[_proposalId];
    }

    function getAllValidators()
        external
        view
        returns (address[7] memory addresses, string[7] memory institutions)
    {
        for (uint8 i = 0; i < TOTAL_VALIDATORS; i++) {
            addresses[i] = validatorList[i];
            institutions[i] = validatorInstitution[validatorList[i]];
        }
        return (addresses, institutions);
    }

    /**
     * @notice Identifikasi peran wallet aktif di MetaMask (dipakai Navbar & RoleBanner).
     */
    function getRoleOf(address _account)
        external
        view
        returns (string memory role, string memory institution)
    {
        if (_account == maValidator) {
            return ("MA_VALIDATOR", validatorInstitution[_account]);
        }
        if (isValidator[_account]) {
            return ("VALIDATOR", validatorInstitution[_account]);
        }
        if (_account == submitter) {
            return ("SUBMITTER", "Kantor Pertanahan / Pemdes");
        }
        if (_account == admin) {
            return ("ADMIN", "Konsorsium Admin");
        }
        return ("OBSERVER", "Pengawas (KPK / Ombudsman / Perbankan / Publik)");
    }

    /**
     * @notice Modul D: Verifikasi kecocokan hash SHA-256 dokumen fisik terhadap catatan on-chain.
     */
    function verifyDocument(uint256 _proposalId, string calldata _documentHash)
        external
        view
        proposalExists(_proposalId)
        returns (
            bool isHashMatch,
            ProposalStatus status,
            string memory girikNumber,
            string memory applicantName
        )
    {
        Proposal storage p = proposals[_proposalId];
        bool matched = keccak256(bytes(p.documentHash)) == keccak256(bytes(_documentHash));
        return (matched, p.status, p.girikNumber, p.applicantName);
    }

    /**
     * @notice Ringkasan statistik real-time untuk Dashboard Audit KPK & Ombudsman.
     */
    function getAuditSummary()
        external
        view
        returns (
            uint256 total,
            uint256 pending,
            uint256 issued,
            uint256 rejected,
            uint256 revoked
        )
    {
        total = proposalCount;
        for (uint256 i = 1; i <= proposalCount; i++) {
            ProposalStatus s = proposals[i].status;
            if (s == ProposalStatus.PENDING) pending++;
            else if (s == ProposalStatus.ISSUED) issued++;
            else if (s == ProposalStatus.REJECTED) rejected++;
            else if (s == ProposalStatus.REVOKED) revoked++;
        }
        return (total, pending, issued, rejected, revoked);
    }
}