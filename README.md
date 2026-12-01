# TanahChain — Consortium Land Registry dApp

![Solidity](https://img.shields.io/badge/Solidity-0.8.24-363636?logo=solidity)
![Hardhat](https://img.shields.io/badge/Hardhat-Development-FFF100?logo=ethereum&logoColor=black)
![React](https://img.shields.io/badge/React-Vite-61DAFB?logo=react&logoColor=black)
![TailwindCSS](https://img.shields.io/badge/Tailwind%20CSS-UI-06B6D4?logo=tailwindcss&logoColor=white)
![Leaflet](https://img.shields.io/badge/GIS%20Map-Leaflet%20%2B%20Esri-199900?logo=leaflet&logoColor=white)
![Network](https://img.shields.io/badge/Network-Ethereum%20Sepolia-627EEA?logo=ethereum&logoColor=white)

**TanahChain** adalah prototipe sistem registrasi sertifikat pertanahan berbasis **Consortium Blockchain** yang dirancang untuk mencegah penerbitan sertifikat ilegal di wilayah perairan/pesisir (studi kasus *Pagar Laut Desa Kohod, Kabupaten Tangerang*), menghilangkan *single point of failure*, serta menyediakan jejak audit permanen bagi lembaga pengawas (KPK, Ombudsman RI, perbankan, dan publik).

---

## Live Demo & Deployment (Ethereum Sepolia)

| Komponen | Keterangan |
| :--- | :--- |
| **Live Web App** | `https://tanahchain-dapp-homd.vercel.app/` |
| **Smart Contract (`LandRegistry`)** | `0x511bAF08Aa15Bc3a4129eF5DEdce23549D0d94CE` |
| **Network** | Ethereum Sepolia Testnet (`Chain ID: 11155111`) |
| **Block Explorer** | [Lihat Kontrak di Sepolia Etherscan](https://sepolia.etherscan.io/address/0x511bAF08Aa15Bc3a4129eF5DEdce23549D0d94CE) |
| **Deploy Tx Hash** | `0x8c2035f7e0b33d8fd0e99170d2c76a770c636744e254ce23cc988dd588dd1185` |

---

## Masalah & Arsitektur Solusi

Sistem pertanahan terpusat rentan terhadap kolusi oknum, manipulasi dokumen girik/warkah, dan penerbitan hak atas tanah di zona terlarang tanpa koordinasi lintas kementerian. **TanahChain** mengunci aturan hukum langsung pada Smart Contract dan antarmuka Web3 melalui 5 mekanisme utama:

1. **Role-Based Access Control (RBAC) On-Chain**
   - `SUBMITTER` (Kantor Pertanahan / Pemdes): Satu-satunya pihak yang berhak mengajukan permohonan sertifikat baru.
   - `VALIDATOR` (7 Lembaga Konsorsium): Memeriksa dan memberikan suara persetujuan/penolakan.
   - `MA_ROLE` (Mahkamah Agung): Validator sekaligus pemegang otoritas eksklusif untuk mencabut sertifikat cacat hukum (`REVOKED`).
   - `OBSERVER` (KPK, Ombudsman, Perbankan, Publik): Akses baca transparan terhadap seluruh catatan audit, peta spasial, dan verifikasi keaslian dokumen.
2. **Geospatial Guard & Peta Satelit Spasial Kohod (Anti-Pagar Laut)**
   - Pengajuan bidang dengan zona `PERAIRAN` **tanpa** izin **KKPRL** (Kesesuaian Kegiatan Pemanfaatan Ruang Laut) dari KKP akan otomatis ditolak (*revert*) langsung di level Smart Contract sebelum masuk ke antrean validasi.
   - Dilengkapi **Peta Satelit Interaktif Pesisir Desa Kohod** (Esri World Imagery + Leaflet) untuk pemetaan titik koordinat bidang tanah, deteksi garis pantai, pencegahan tumpang tindih lahan (*Anti-Overlap Guard*), serta pemantauan status bidang (`PENDING`, `ISSUED`, `REVOKED`).
3. **Konsensus Kuorum 5 dari 7 Lembaga (Anti-Kolusi)**
   - Sertifikat hanya otomatis berstatus `ISSUED` apabila disetujui minimal **5 dari 7** instansi validator (ATR/BPN, KKP, BIG, Kemendagri & Pemda, Mahkamah Agung, IPPAT, Kejaksaan Agung).
   - Apabila **3 instansi** menolak, permohonan otomatis gugur (`REJECTED`). Dilengkapi mekanisme *Anti Double-Vote* dan anti-duplikasi nomor girik/hash dokumen.
4. **e-Sertifikat Digital & Client-Side SHA-256**
   - Berkas fisik (PDF/scan girik) dihitung sidik jarinya (SHA-256) langsung di browser melalui Web Crypto API tanpa mengunggah file ke server pusat, lalu disimpan *on-chain*.
   - Bidang yang telah mencapai kuorum (`ISSUED`) dapat dibuka dalam tampilan **Modal e-Sertifikat Digital** lengkap dengan metadata koordinat, hash dokumen, daftar validator pengesah, serta stempel pembatalan resmi apabila dicabut oleh Mahkamah Agung.
5. **Immutable Audit Trail (KPK & Ombudsman)**
   - Jika sertifikat yang sudah terbit dicabut oleh Mahkamah Agung (`REVOKED`), riwayat 5 lembaga yang meloloskannya di awal **tidak terhapus** sehingga tetap dapat diaudit secara forensik melalui pembacaan *event logs* Sepolia.

---

## Alur Kerja Konsorsium (End-to-End)

```text
[SUBMITTER: Kantah/Pemdes]
       │  Ajukan Girik + Koordinat Peta + SHA-256 Dokumen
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
        Status: ISSUED (e-Sertifikat Digital Terbit)
               │
               ▼ (Jika terbukti cacat hukum)
[MA_ROLE: Mahkamah Agung] ──► revokeCertificate() ──► Status: REVOKED
                                                      (Jejak 5 Approver Awal Tetap Permanen)
```

---

## Struktur Direktori

```text
tanahchain-dapp/
├── contracts/
│   └── LandRegistry.sol                 # Smart Contract utama (RBAC, Geospatial Guard, Kuorum 5/7, Revoke)
├── scripts/
│   └── deploy.js                        # Skrip deploy (Sepolia & Localhost) + ekspor otomatis ABI & contractConfig.js
├── test/
│   └── LandRegistry.test.js             # Unit test otomatis (normal flow & attack/revert scenarios)
├── docs/                                # Dokumentasi teknis & pendukung proyek
├── frontend/
│   └── src/
│       ├── components/                  # Navbar, RoleBanner, StatusBadge, Peta Kohod, Modal e-Sertifikat, QuorumTracker
│       ├── data/                        # Daftar 7 instansi konsorsium, batas wilayah Kohod & preset skenario uji
│       ├── pages/
│       │   ├── DashboardAuditPage.jsx   # Statistik, Peta Satelit Spasial Kohod & Immutable Audit Trail
│       │   ├── SubmitProposalPage.jsx   # Modul A: Form pengajuan interaktif peta & hashing SHA-256 lokal
│       │   ├── ValidatorPanelPage.jsx   # Modul B & C: Panel voting 7 validator & pencabutan MA
│       │   └── VerifyDocumentPage.jsx   # Modul D: Verifikasi keaslian sertifikat, e-Sertifikat & SHA-256 on-chain
│       ├── web3/
│       │   ├── contractConfig.js        # Alamat kontrak Sepolia aktif, Chain ID, dan ABI (auto-generated)
│       │   ├── walletService.js         # Koneksi MetaMask, network switcher, dan account change listener
│       │   ├── landRegistryService.js   # Integrasi transaksi & windowed event query (Sepolia RPC) via Ethers.js
│       │   └── hashHelper.js            # Utilitas hashing SHA-256 berbasis Web Crypto API
│       └── App.jsx                      # State management utama & orkestrasi UI dengan Web3
├── hardhat.config.js                    # Konfigurasi jaringan Hardhat (sepolia & localhost)
└── PRD.md                               # Product Requirements Document
```

---

## Cara Menjalankan Proyek

### Prasyarat
- **Node.js** v18 atau lebih baru
- Ekstensi browser **MetaMask** (terhubung ke jaringan **Sepolia Testnet**)

### 1. Clone & Instalasi Dependensi
```bash
git clone [https://github.com/RENDEZVO/tanahchain-dapp.git](https://github.com/RENDEZVO/tanahchain-dapp.git)
cd tanahchain-dapp

# Install dependensi Hardhat (root)
npm install

# Install dependensi Frontend
cd frontend
npm install
cd ..
```

### 2. Menjalankan Aplikasi Web (Terhubung ke Sepolia Testnet)
Aplikasi sudah dikonfigurasi langsung ke Smart Contract `LandRegistry` di jaringan **Ethereum Sepolia** (`0x511bAF08Aa15Bc3a4129eF5DEdce23549D0d94CE`), sehingga tidak perlu menjalankan node lokal:

```bash
cd frontend
npm run dev
```

Buka **`http://localhost:5173`**, pastikan MetaMask berada pada jaringan **Sepolia**, lalu klik **Hubungkan MetaMask** untuk memantau dashboard audit sebagai *Observer* atau bertransaksi menggunakan akun instansi konsorsium yang terdaftar.

### 3. (Opsional) Menjalankan Unit Test Smart Contract
Untuk menguji seluruh skenario logika kontrak secara lokal menggunakan Hardhat:

```bash
npx hardhat test
```