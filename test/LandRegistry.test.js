const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("TanahChain - LandRegistry Smart Contract", function () {
  let registry;
  let admin, submitter, atrBpn, kkp, big, kemendagri, ma, ippat, kejagung, observer;
  let validatorSigners;
  let validatorAddresses;

  // Enum mapping sesuai LandRegistry.sol
  const RightType = { SHM: 0, SHGB: 1 };
  const ZoneType = { DARAT: 0, PERAIRAN: 1 };
  const ProposalStatus = { PENDING: 0, ISSUED: 1, REJECTED: 2, REVOKED: 3 };

  beforeEach(async function () {
    [
      admin,
      submitter,
      atrBpn,
      kkp,
      big,
      kemendagri,
      ma,
      ippat,
      kejagung,
      observer,
    ] = await ethers.getSigners();

    validatorSigners = [atrBpn, kkp, big, kemendagri, ma, ippat, kejagung];
    validatorAddresses = validatorSigners.map((v) => v.address);

    const LandRegistry = await ethers.getContractFactory("LandRegistry");
    registry = await LandRegistry.deploy(submitter.address, validatorAddresses);
    await registry.waitForDeployment();
  });

  // ===========================================================================
  // 0. VERIFIKASI SETUP & RBAC
  // ===========================================================================
  describe("Setup Konsorsium & Role-Based Access Control (RBAC)", function () {
    it("Harus mendaftarkan 1 Submitter dan 7 Validator instansi dengan benar", async function () {
      const [addresses, institutions] = await registry.getAllValidators();
      expect(addresses.length).to.equal(7);
      expect(institutions[0]).to.equal("ATR/BPN");
      expect(institutions[1]).to.equal("KKP");
      expect(institutions[2]).to.equal("BIG");
      expect(institutions[4]).to.equal("Mahkamah Agung");

      const [roleSubmitter] = await registry.getRoleOf(submitter.address);
      const [roleMA] = await registry.getRoleOf(ma.address);
      const [roleObserver] = await registry.getRoleOf(observer.address);

      expect(roleSubmitter).to.equal("SUBMITTER");
      expect(roleMA).to.equal("MA_VALIDATOR");
      expect(roleObserver).to.equal("OBSERVER");
    });

    it("Harus menolak deploy jika Submitter merangkap sebagai Validator", async function () {
      const LandRegistry = await ethers.getContractFactory("LandRegistry");
      const invalidValidators = [...validatorAddresses];
      invalidValidators[0] = submitter.address;

      await expect(
        LandRegistry.deploy(submitter.address, invalidValidators)
      ).to.be.revertedWith("Setup: Submitter tidak boleh merangkap sebagai Validator");
    });
  });

  // ===========================================================================
  // SKENARIO 1: ALUR NORMAL (TANAH DARAT VALID -> KUORUM 5 DARI 7 -> ISSUED)
  // ===========================================================================
  describe("Skenario 1: Alur Normal & Kuorum 5 dari 7 Validator", function () {
    it("Harus menerbitkan sertifikat (ISSUED) tepat pada persetujuan validator ke-5 dan memverifikasi hash dokumen", async function () {
      const sampleHash = "a1b2c3d4e5f67890abcdef1234567890abcdef1234567890abcdef1234567890";

      // Submitter mengajukan permohonan tanah darat valid
      const txSubmit = await registry.connect(submitter).submitProposal(
        "GIRIK-C-001/TNG/2026",
        "Budi Santoso",
        RightType.SHM,
        "-6.085412",
        "106.642311",
        ZoneType.DARAT,
        false,
        sampleHash
      );
      const receiptSubmit = await txSubmit.wait();
      console.log("      [Gas] submitProposal (Darat Valid):", receiptSubmit.gasUsed.toString());

      // 4 Validator pertama approve -> status harus masih PENDING
      for (let i = 0; i < 4; i++) {
        await registry.connect(validatorSigners[i]).voteProposal(1, true, "Data valid");
      }
      let prop = await registry.getProposal(1);
      expect(prop.status).to.equal(ProposalStatus.PENDING);
      expect(prop.approvalCount).to.equal(4);

      // Validator ke-5 (Mahkamah Agung) approve -> status otomatis jadi ISSUED
      const txVote5 = await registry.connect(validatorSigners[4]).voteProposal(1, true, "Bebas sengketa");
      const receiptVote5 = await txVote5.wait();
      console.log("      [Gas] voteProposal (Quorum ke-5 -> ISSUED):", receiptVote5.gasUsed.toString());

      prop = await registry.getProposal(1);
      expect(prop.status).to.equal(ProposalStatus.ISSUED);
      expect(prop.approvalCount).to.equal(5);

      // Verifikasi keaslian dokumen (Modul D)
      const [isMatch, status, girik] = await registry.verifyDocument(1, sampleHash);
      expect(isMatch).to.be.true;
      expect(status).to.equal(ProposalStatus.ISSUED);
      expect(girik).to.equal("GIRIK-C-001/TNG/2026");

      // Cek dokumen palsu (hash berbeda)
      const [isFakeMatch] = await registry.verifyDocument(1, "hash_dokumen_palsu_999");
      expect(isFakeMatch).to.be.false;
    });
  });

  // ===========================================================================
  // SKENARIO 2: SERANGAN PAGAR LAUT (GEOSPATIAL GUARD & ANTI-DUPLIKASI)
  // ===========================================================================
  describe("Skenario 2: Mitigasi Kasus Pagar Laut (Koordinat Perairan & Duplikasi)", function () {
    it("Harus otomatis menolak (revert) pengajuan di zona PERAIRAN tanpa izin KKPRL", async function () {
      await expect(
        registry.connect(submitter).submitProposal(
          "GIRIK-KOHOD-229/2024",
          "PT Pagar Laut Fiktif",
          RightType.SHGB,
          "-6.012345",
          "106.678901",
          ZoneType.PERAIRAN,
          false, // Tidak punya izin KKPRL
          "hash_girik_palsu_kohod_001"
        )
      ).to.be.revertedWith("Geospatial Guard: Koordinat perairan wajib memiliki izin KKPRL dari KKP");
    });

    it("Harus menolak duplikasi nomor girik atau hash dokumen (Anti Sertifikat Ganda)", async function () {
      await registry.connect(submitter).submitProposal(
        "GIRIK-UNIK-100",
        "Siti Aminah",
        RightType.SHM,
        "-6.100000",
        "106.600000",
        ZoneType.DARAT,
        false,
        "hash_unik_100"
      );

      // Coba ajukan nomor girik yang sama
      await expect(
        registry.connect(submitter).submitProposal(
          "GIRIK-UNIK-100",
          "Oknum Mafia Tanah",
          RightType.SHGB,
          "-6.100001",
          "106.600001",
          ZoneType.DARAT,
          false,
          "hash_berbeda_200"
        )
      ).to.be.revertedWith("Duplikasi: Nomor girik sudah terdaftar sebelumnya");

      // Coba ajukan hash dokumen yang sama
      await expect(
        registry.connect(submitter).submitProposal(
          "GIRIK-BARU-200",
          "Oknum Mafia Tanah",
          RightType.SHGB,
          "-6.100001",
          "106.600001",
          ZoneType.DARAT,
          false,
          "hash_unik_100"
        )
      ).to.be.revertedWith("Duplikasi: Hash dokumen sudah digunakan sebelumnya");
    });
  });

  // ===========================================================================
  // SKENARIO 3: INSIDER THREAT, RBAC VIOLATION, DOUBLE-VOTE & KOLUSI < 5 SUARA
  // ===========================================================================
  describe("Skenario 3: Insider Threat, Akses Ilegal, Anti Double-Vote & Penolakan Kuorum", function () {
    beforeEach(async function () {
      await registry.connect(submitter).submitProposal(
        "GIRIK-TEST-003",
        "Hendra Wijaya",
        RightType.SHGB,
        "-6.120000",
        "106.610000",
        ZoneType.DARAT,
        false,
        "hash_dokumen_003"
      );
    });

    it("Harus menolak akun non-validator (Submitter / Observer) yang mencoba voting", async function () {
      await expect(
        registry.connect(submitter).voteProposal(1, true, "Coba sahkan sendiri")
      ).to.be.revertedWith("RBAC: Hanya 7 lembaga Validator resmi yang berhak melakukan voting");

      await expect(
        registry.connect(observer).voteProposal(1, true, "Observer ilegal")
      ).to.be.revertedWith("RBAC: Hanya 7 lembaga Validator resmi yang berhak melakukan voting");
    });

    it("Harus menolak validator yang mencoba voting dua kali (Anti Double-Vote)", async function () {
      await registry.connect(atrBpn).voteProposal(1, true, "Approve pertama");

      await expect(
        registry.connect(atrBpn).voteProposal(1, true, "Approve kedua (curang)")
      ).to.be.revertedWith("Keamanan: Validator ini sudah memberikan suara (Anti Double-Vote)");
    });

    it("Harus gagal menerbitkan sertifikat jika hanya 3 validator yang berkolusi (tetap PENDING)", async function () {
      await registry.connect(atrBpn).voteProposal(1, true, "Kolusi 1");
      await registry.connect(kemendagri).voteProposal(1, true, "Kolusi 2");
      await registry.connect(ippat).voteProposal(1, true, "Kolusi 3");

      const prop = await registry.getProposal(1);
      expect(prop.approvalCount).to.equal(3);
      expect(prop.status).to.equal(ProposalStatus.PENDING);
    });

    it("Harus otomatis berstatus REJECTED jika 3 validator menolak (mustahil capai 5/7)", async function () {
      await registry.connect(kkp).voteProposal(1, false, "Indikasi pelanggaran zona");
      await registry.connect(big).voteProposal(1, false, "Koordinat tumpang tindih");
      await registry.connect(kejagung).voteProposal(1, false, "Terindikasi pidana");

      const prop = await registry.getProposal(1);
      expect(prop.rejectionCount).to.equal(3);
      expect(prop.status).to.equal(ProposalStatus.REJECTED);
    });
  });

  // ===========================================================================
  // SKENARIO 4: PENCABUTAN OLEH MAHKAMAH AGUNG (REVOCATION) & AUDIT PERMANEN
  // ===========================================================================
  describe("Skenario 4: Pencabutan Sertifikat oleh MA & Jejak Audit Permanen", function () {
    beforeEach(async function () {
      await registry.connect(submitter).submitProposal(
        "GIRIK-SENGKETA-004",
        "PT Bermasalah",
        RightType.SHGB,
        "-6.050000",
        "106.650000",
        ZoneType.PERAIRAN,
        true, // Lolos awal karena melampirkan klaim izin KKPRL
        "hash_sengketa_004"
      );
      // 5 validator menyetujui -> ISSUED
      for (let i = 0; i < 5; i++) {
        await registry.connect(validatorSigners[i]).voteProposal(1, true, "Disetujui");
      }
    });

    it("Harus menolak pihak selain Mahkamah Agung (misal ATR/BPN) yang mencoba mencabut sertifikat", async function () {
      await expect(
        registry.connect(atrBpn).revokeCertificate(1, "PUTUSAN-999", "Coba hapus jejak")
      ).to.be.revertedWith("RBAC: Hanya Mahkamah Agung (MA) yang berhak mencabut sertifikat");
    });

    it("Harus mengubah status jadi REVOKED oleh MA sambil mempertahankan jejak 5 approver awal untuk audit KPK/Ombudsman", async function () {
      const txRevoke = await registry.connect(ma).revokeCertificate(
        1,
        "PUTUSAN-MA-NO-13/PID.SUS-TPK/2026/PN.SRG",
        "Terbukti pemalsuan dokumen girik berdasarkan putusan Tipikor"
      );
      const receiptRevoke = await txRevoke.wait();
      console.log("      [Gas] revokeCertificate (oleh MA):", receiptRevoke.gasUsed.toString());

      const prop = await registry.getProposal(1);
      expect(prop.status).to.equal(ProposalStatus.REVOKED);
      expect(prop.revocationRef).to.equal("PUTUSAN-MA-NO-13/PID.SUS-TPK/2026/PN.SRG");

      // Bukti append-only: 5 validator yang dulu menandatangani tetap tersimpan permanen
      const approvers = await registry.getProposalApprovers(1);
      expect(approvers.length).to.equal(5);
      expect(approvers[0]).to.equal(atrBpn.address);

      // Cek ringkasan statistik Dashboard Audit
      const [total, pending, issued, rejected, revoked] = await registry.getAuditSummary();
      expect(total).to.equal(1);
      expect(pending).to.equal(0);
      expect(issued).to.equal(0);
      expect(rejected).to.equal(0);
      expect(revoked).to.equal(1);
    });
  });
});