# TanahChain — Consortium Land Registry dApp

![Solidity](https://img.shields.io/badge/Solidity-Smart%20Contract-363636?logo=solidity)
![Hardhat](https://img.shields.io/badge/Hardhat-Development-FFF100?logo=ethereum&logoColor=black)
![React](https://img.shields.io/badge/React-Vite-61DAFB?logo=react&logoColor=black)
![TailwindCSS](https://img.shields.io/badge/Tailwind%20CSS-UI-06B6D4?logo=tailwindcss&logoColor=white)
![Network](https://img.shields.io/badge/Network-Ethereum%20Sepolia%20%2F%20Localhost-627EEA?logo=ethereum&logoColor=white)

**TanahChain** adalah prototipe sistem registrasi sertifikat pertanahan berbasis **Consortium Blockchain** yang dirancang untuk mencegah penerbitan sertifikat ilegal di wilayah perairan/pesisir (studi kasus *Pagar Laut Desa Kohod, Kabupaten Tangerang*), menghilangkan *single point of failure*, serta menyediakan jejak audit permanen bagi lembaga pengawas (KPK, Ombudsman RI, dan publik).

---

## Live Demo & Deployment

| Komponen | Keterangan |
| :--- | :--- |
| **Live Web App** | `[ISI_LINK_VERCEL_SETELAH_DEPLOY]` |
| **Smart Contract (`LandRegistry`)** | `[ISI_ADDRESS_SEPOLIA_SETELAH_DEPLOY]` |
| **Network** | Ethereum Sepolia Testnet (`Chain ID: 11155111`) / Hardhat Local (`Chain ID: 31337`) |
| **Block Explorer** | `https://sepolia.etherscan.io/address/[ISI_ADDRESS_SEPOLIA_SETELAH_DEPLOY]` |

---

## Masalah & Arsitektur Solusi

Sistem pertanahan terpusat rentan terhadap kolusi oknum, manipulasi dokumen girik/warkah, dan penerbitan hak atas tanah di zona terlarang tanpa koordinasi lintas kementerian. **TanahChain** mengunci aturan hukum langsung pada Smart Contract melalui 4 mekanisme utama:

1. **Role-Based Access Control (RBAC) On-Chain**
   * `SUBMITTER` (Kantor Pertanahan / Pemdes): Satu-satunya pihak yang berhak mengajukan permohonan sertifikat baru.
   * `VALIDATOR` (7 Lembaga Konsorsium): Memeriksa dan memberikan suara persetujuan/penolakan.
   * `MA_ROLE` (Mahkamah Agung): Validator sekaligus pemegang otoritas eksklusif untuk mencabut sertifikat cacat hukum (`REVOKED`).
   * `OBSERVER` (KPK, Ombudsman, Perbankan, Publik): Akses baca transparan terhadap seluruh catatan audit dan verifikasi keaslian dokumen.
2. **Geospatial Guard (Anti-Pagar Laut)**
   * Pengajuan bidang dengan zona `PERAIRAN` **tanpa** izin **KKPRL** (Kesesuaian Kegiatan Pemanfaatan Ruang Laut) dari KKP akan otomatis ditolak (*revert*) langsung di level Smart Contract sebelum masuk ke antrean validasi.
3. **Konsensus Kuorum 5 dari 7 Lembaga (Anti-Kolusi)**
   * Sertifikat hanya otomatis berstatus `ISSUED` apabila disetujui minimal **5 dari 7** instansi validator (ATR/BPN, KKP, BIG, Kemendagri & Pemda, Mahkamah Agung, IPPAT, Kejaksaan Agung).
   * Apabila **3 instansi** menolak, permohonan otomatis gugur (`REJECTED`). Dilengkapi mekanisme *Anti Double-Vote* dan anti-duplikasi nomor girik/hash dokumen.
4. **Client-Side SHA-256 & Immutable Audit Trail**
   * Berkas fisik (PDF/scan girik) dihitung sidik jarinya (SHA-256) langsung di browser melalui Web Crypto API tanpa mengunggah file ke server pusat, lalu disimpan *on-chain*.
   * Jika sertifikat yang sudah terbit dicabut oleh Mahkamah Agung (`REVOKED`), riwayat 5 lembaga yang meloloskannya di awal **tidak terhapus** sehingga tetap dapat diaudit secara forensik.

---

## Alur Kerja Konsorsium (End-to-End)

```text
[SUBMITTER: Kantah/Pemdes]
       │  Ajukan Girik + Koordinat + SHA-256 Dokumen
       ▼
┌─────────────────────────────┐
│   Geospatial Guard Check    │──► Zona PERAIRAN & KKPRL = false ──► REVERT (Ditolak Otomatis)
└──────────────┬──────────────┘
               │ Valid
               ▼
       Status: PENDING
               │
               ▼
┌─────────────────────────────┐
│  Voting 7 Lembaga Validator │──► ≥ 3 Tolak ──► Status: REJECTED
└──────────────┬──────────────┘
               │ ≥ 5 Setuju (Kuorum Tercapai)
               ▼
        Status: ISSUED
               │
               ▼ (Jika terbukti cacat hukum)
[MA_ROLE: Mahkamah Agung] ──► revokeCertificate() ──► Status: REVOKED
                                                      (Jejak 5 Approver Awal Tetap Permanen)


Struktur Direktori
tanahchain-dapp/
├── contracts/
│   └── LandRegistry.sol                 # Smart Contract utama (RBAC, Geospatial Guard, Kuorum 5/7, Revoke)
├── scripts/
│   └── deploy.js                        # Skrip deploy + ekspor otomatis ABI & contractConfig.js
├── test/
│   └── LandRegistry.test.js             # 11 unit test otomatis (normal flow & attack/revert scenarios)
├── frontend/
│   └── src/
│       ├── components/                  # Navbar, RoleBanner, StatusBadge, CertificateCard, QuorumTracker, TxNotification
│       ├── data/                        # Daftar 7 instansi konsorsium & preset skenario uji
│       ├── pages/
│       │   ├── DashboardAuditPage.jsx   # Rekapitulasi statistik & Immutable Audit Trail (KPK/Ombudsman)
│       │   ├── SubmitProposalPage.jsx   # Modul A: Form pengajuan & hashing SHA-256 lokal
│       │   ├── ValidatorPanelPage.jsx   # Modul B & C: Panel voting 7 validator & pencabutan MA
│       │   └── VerifyDocumentPage.jsx   # Modul D: Verifikasi keaslian sertifikat & pencocokan SHA-256 on-chain
│       ├── web3/
│       │   ├── contractConfig.js        # Alamat kontrak aktif, Chain ID, dan ABI (auto-generated)
│       │   ├── walletService.js         # Koneksi MetaMask, network switcher, dan account change listener
│       │   ├── landRegistryService.js   # Integrasi transaksi & pembacaan event via Ethers.js
│       │   └── hashHelper.js            # Utilitas hashing SHA-256 berbasis Web Crypto API
│       └── App.jsx                      # State management utama & orkestrasi UI dengan Web3
├── hardhat.config.js                    # Konfigurasi jaringan Hardhat (localhost & sepolia)
└── PRD.md                               # Product Requirements Document

Cara Menjalankan Proyek Secara Lokal
Prasyarat
- Node.js v18 atau lebih baru
- Ekstensi browser MetaMask

1. Clone & Instalasi Dependensi
git clone [https://github.com/RENDEZVO/tanahchain-dapp.git](https://github.com/RENDEZVO/tanahchain-dapp.git)
cd tanahchain-dapp

# Install dependensi Hardhat (root)
npm install

# Install dependensi Frontend
cd frontend
npm install
cd ..

2. Jalankan Unit Test Smart Contract
Pastikan seluruh 11 skenario pengujian (termasuk Geospatial Guard, kuorum 5/7, anti double-vote, dan RBAC) lulus:

npx hardhat test

3. Jalankan Blockchain Lokal, Deploy, & Frontend
Buka 3 terminal terpisah di VS Code:

Terminal 1 — Jalankan node blockchain lokal:
npx hardhat node

Terminal 2 — Deploy Smart Contract ke localhost:
npx hardhat run scripts/deploy.js --network localhost

Terminal 3 — Jalankan aplikasi web React:
cd frontend
npm run dev

4. Konfigurasi MetaMask untuk Uji Lokal
Tambahkan jaringan khusus di MetaMask:

Network Name: Hardhat Local

RPC URL: http://localhost:8545

Chain ID: 31337

Currency Symbol: ETH

Impor akun dari output npx hardhat node:

Account #1 → SUBMITTER (Kantor Pertanahan / Pemdes)

Account #2 s.d. #5 → Validator 1–4 (ATR/BPN, KKP, BIG, Kemendagri & Pemda)

Account #6 → Validator 5 & MA_ROLE (Mahkamah Agung)

Account #7 & #8 → Validator 6–7 (IPPAT & Kejaksaan Agung)

Buka http://localhost:5173 dan klik Hubungkan MetaMask.

Catatan: Setiap kali me-restart npx hardhat node, lakukan reset riwayat transaksi di MetaMask melalui Settings → Advanced → Clear activity tab data agar tidak terjadi error Nonce too high.


