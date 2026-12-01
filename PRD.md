Gambaran Singkat Struktur Modul Repo
contracts/ & test/ (Naufal): Seluruh logika on-chain Solidity (RBAC 7 validator, kuorum 5/7, auto-reject koordinat laut tanpa KKPRL, dan revocation oleh MA) beserta skrip pengujian skenario serangan.

frontend/src/web3/ (Naufal): Lapisan jembatan Web3 (ethers.js + MetaMask + hashing SHA-256 dokumen di browser). Willson tidak perlu pusing urusan ABI atau signer MetaMask—cukup memanggil fungsi siap pakai dari folder ini.

frontend/src/data/, components/, & pages/ (Willson): Seluruh tampilan antarmuka React + Tailwind CSS dan data simulasi kasus Pagar Laut Tangerang. Nanti kamu tinggal menyambungkan tombol-tombol di halaman buatan Willson ke fungsi di src/web3/.

docs/ & README.md (Kolaborasi, Lead: Willson): Tempat menyimpan PRD.md, bukti pengujian gas fee / tx hash Sepolia untuk dokumentasi (dan bahan bonus artikel ilmiah SINTA jika diambil), serta panduan instalasi di README.md


# Product Requirements Document (PRD)
## TanahChain — Ledger Bersama untuk Sertifikat Tanah (Studi Kasus: Pagar Laut Tangerang)

**Mata Kuliah:** Blockchain Technology — Penilaian Sumatif (UAS) Semester 7  
**Institusi:** Program Studi Informatika, Pradita University  
**Dosen Pengampu:** Refgiufi Patria Avrianto, S.Kom., M.Kom.  
**Tim Pengembang:**
- **Naufal Fadhilla (2310101016)** — Blockchain, Smart Contract (Solidity), Web3 & MetaMask Integration, Security Testing
- **Willson Austin (2310101020)** — Frontend UI (React + Tailwind), Preset Data Simulasi, Dokumentasi (`README.md`) & Demo

---

## 1. Latar Belakang & Tujuan Produk

### 1.1 Masalah Nyata (Kelanjutan AF3)
Sistem pertanahan berbasis database terpusat (termasuk sertifikat elektronik satu pintu) memiliki celah struktural berupa **insider threat**—di mana 60% sengketa pertanahan melibatkan oknum internal dan log audit dikuasai instansi tunggal. Pada kasus **Pagar Laut Tangerang**, pemalsuan 229 surat girik Desa Kohod lolos hingga menerbitkan 280 sertifikat (263 SHGB dan 17 SHM) di atas perairan laut karena tidak adanya mekanisme validasi silang geospasial dan persetujuan lintas lembaga sebelum hak diterbitkan.

### 1.2 Solusi yang Dibangun
**TanahChain** adalah Decentralized Application (dApp) *Proof-of-Concept (PoC)* untuk penerbitan dan audit sertifikat tanah lintas lembaga tanpa backend server terpusat dan tanpa database konvensional. Seluruh aturan bisnis—mulai dari hak akses berbasis peran (RBAC), validasi koordinat laut, kuorum 5 dari 7 validator, hingga pencabutan sertifikat oleh Mahkamah Agung—dieksekusi secara transparan di atas Smart Contract.

---

## 2. Arsitektur & Spesifikasi Teknologi

- **Smart Contract:** Solidity (`^0.8.24`)
- **Jaringan Pengembangan (Lokal):** Ganache (`http://127.0.0.1:8545`, Chain ID `1337`) / Remix IDE
- **Jaringan Deployment (Final & Demo):** Ethereum Sepolia Testnet *(EVM-compatible; logika Smart Contract dirancang agar kompatibel di-deploy ke jaringan konsorsium BFT seperti Hyperledger Besu QBFT/PBFT pada skenario produksi nasional)*
- **Frontend Framework:** React 18 + Vite
- **Styling:** Tailwind CSS
- **Web3 Connector:** `ethers.js` (v6) + MetaMask Browser Extension
- **Penyimpanan Data & Privasi:**
  - **On-Chain:** Metadata pengajuan, koordinat spasial, zona wilayah, status izin KKPRL, hash SHA-256 dokumen, status voting validator, dan *Event Logs* permanen.
  - **Off-Chain (Client-Side Hashing):** Dokumen fisik/PDF girik tidak diunggah ke server mana pun; browser menghitung *fingerprint* **SHA-256** menggunakan Web Crypto API agar privasi data warga tetap terjaga.
- **Tanpa Backend & Tanpa Firebase:** Smart Contract bertindak langsung sebagai satu-satunya *source of truth* (mencegah sentralisasi ulang).

---

## 3. Pemetaan Aktor & Role-Based Access Control (RBAC)

Setiap aktor direpresentasikan oleh alamat wallet Ethereum unik di MetaMask:

| Role di Smart Contract | Instansi Dunia Nyata | Hak Akses & Aksi di Sistem |
| :--- | :--- | :--- |
| `ADMIN` | Deployer / Konsorsium Setup | Mendaftarkan alamat wallet Submitter dan 7 Validator saat inisialisasi jaringan. |
| `SUBMITTER` | Kantor Pertanahan (Kantah) & Pemdes | Mengajukan permohonan sertifikat baru (input nomor girik, hash dokumen, koordinat, zona). **Tidak bisa** menyetujui/menerbitkan sertifikat sendiri. |
| `VALIDATOR` (7 Akun) | 1. ATR/BPN<br>2. KKP (Kelautan & Perikanan)<br>3. BIG (Informasi Geospasial)<br>4. Kemendagri & Pemda<br>5. Mahkamah Agung (MA)<br>6. IPPAT<br>7. Kejaksaan Agung | Melakukan verifikasi dan voting `APPROVE` atau `REJECT` (1 lembaga = 1 suara, anti *double-vote*). Pengesahan otomatis tercapai jika minimal **5 dari 7 validator** menyetujui. |
| `MA_ROLE` (Khusus) | Mahkamah Agung (MA) | Memiliki fungsi tambahan `revokeCertificate()` untuk mengubah status sertifikat `ISSUED` menjadi `REVOKED` berdasarkan putusan sengketa, tanpa menghapus riwayat blok lama. |
| `OBSERVER` (Public/Read-Only) | Ombudsman RI, KPK, Perbankan (OJK), & Publik | Membaca seluruh data sertifikat dan menarik *real-time audit trail* (siapa pengaju, siapa saja yang tanda tangan, *timestamp*, dan *tx hash*) tanpa hak ubah data. |

---

## 4. Fitur Utama & Aturan Keamanan Smart Contract

### Modul A — Pengajuan Permohonan Sertifikat (`Submit Proposal`)
- Input: ID Bidang/Nomor Girik, Nama Pemohon, Jenis Hak (`SHM` / `SHGB`), Koordinat (`latitude`, `longitude`), Zona Spasial (`DARAT` / `PERAIRAN`), Status Izin KKPRL (`true`/`false`), dan unggah file PDF/teks untuk di-*hash* menjadi **SHA-256**.
- **Validasi Keamanan 1 (Anti-Duplikasi):** Smart Contract menolak (`revert`) jika Nomor Girik atau Hash Dokumen sudah pernah terdaftar sebelumnya.
- **Validasi Keamanan 2 (Geospatial Guard / Anti-Pagar Laut):** Jika pengajuan terdeteksi berada pada zona `PERAIRAN` (atau melampaui batas koordinat garis pantai) **tanpa** izin KKPRL yang valid, Smart Contract langsung menolak transaksi secara otomatis (`auto-reject`) dan mencatat *event* pelanggaran untuk audit.

### Modul B — Konsensus Kuorum 5 dari 7 Validator (`Validator Panel`)
- Menampilkan daftar permohonan berstatus `PENDING` beserta progress kuorum (misal: `3 / 5 Persetujuan`).
- Hanya wallet yang terdaftar pada `VALIDATOR` yang bisa menekan tombol `Approve` atau `Reject`.
- **Validasi Keamanan 3 (Anti Double-Vote):** Satu alamat validator hanya bisa memberikan suara 1 kali per permohonan.
- **Finalitas Otomatis:** Begitu suara `APPROVE` menyentuh angka **5**, status sertifikat langsung berubah menjadi `ISSUED` secara permanen. Jika suara `REJECT` mencapai **3** (mustahil lagi mencapai kuorum 5 dari 7), status otomatis berubah menjadi `REJECTED`.

### Modul C — Pencabutan Sertifikat Sengketa (`Revocation by MA`)
- Hanya wallet dengan `MA_ROLE` yang dapat mengeksekusi pencabutan pada sertifikat berstatus `ISSUED` dengan menyertakan nomor putusan pengadilan/alasan.
- Status terkini berubah menjadi `REVOKED`, namun seluruh jejak pengajuan dan daftar validator yang pernah menyetujuinya tetap tersimpan permanen di *ledger* sebagai barang bukti audit.

### Modul D — Dashboard Audit Real-Time & Verifikasi (`Audit & Verify`)
- Dirancang untuk tampilan **Ombudsman RI, KPK, dan Perbankan (OJK)**.
- Menampilkan statistik ringkas (Total Pengajuan, Terbit, Ditolak Sistem/Geospasial, Dicabut) dan tabel *Event Logs* langsung dari blockchain lengkap dengan tautan ke Sepolia Etherscan.
- Menyediakan fitur **Cek Keaslian Dokumen**: pengguna bisa memasukkan nomor sertifikat atau *drop* file PDF girik untuk dicocokkan *hash* SHA-256-nya dengan data *on-chain*.

---

## 5. Struktur Folder & File Repositori

Struktur ini memisahkan secara jelas modul kerja Naufal dan Willson agar mudah dikelola via Git dan mudah dijelaskan saat presentasi demo.

```text
tanahchain-dapp/
├── contracts/
│   └── LandRegistry.sol                # [Naufal] Smart Contract utama (RBAC, Kuorum 5/7, Guard Laut, Revoke)
├── scripts/
│   └── deploy.js                       # [Naufal] Skrip deployment & inisialisasi 7 alamat validator
├── test/
│   └── LandRegistry.test.js            # [Naufal] Pengujian otomatis 4 skenario (Normal, Fraud Laut, Ilegal, Revoke)
├── frontend/
│   ├── index.html                      # [Willson] Entry HTML Vite
│   ├── package.json                    # [Shared] Dependensi React, Vite, Tailwind, ethers.js
│   ├── tailwind.config.js              # [Willson] Konfigurasi tema & warna Tailwind
│   ├── vite.config.js                  # [Naufal] Konfigurasi build Vite
│   └── src/
│       ├── main.jsx                    # [Willson] Root React render
│       ├── App.jsx                     # [Shared] Routing halaman & state global akun MetaMask aktif
│       ├── web3/                       # --- MODUL WEB3 & BLOCKCHAIN [NAUFAL] ---
│       │   ├── contractConfig.js       # Alamat kontrak ter-deploy (Sepolia/Ganache) & ABI JSON
│       │   ├── walletService.js        # Koneksi MetaMask, deteksi ganti akun/jaringan, identifikasi Role aktif
│       │   ├── landRegistryService.js  # Fungsi panggil Smart Contract (submit, vote, revoke, getAll, getEvents)
│       │   └── hashHelper.js           # Utilitas generate SHA-256 file dokumen di browser (Web Crypto API)
│       ├── data/                       # --- MODUL DATA SIMULASI [WILLSON] ---
│       │   ├── institutions.js         # Daftar metadata 7 Validator & 3 Pengawas (nama, peran, warna badge)
│       │   └── mockCases.js            # Preset tombol "Isi Contoh Kasus" (Darat Valid vs Kasus Kohod/Laut)
│       ├── components/                 # --- MODUL KOMPONEN UI [WILLSON] ---
│       │   ├── Navbar.jsx              # Navigasi tab halaman + tombol Connect MetaMask & indikator Role aktif
│       │   ├── RoleBanner.jsx          # Banner informasi identitas wallet yang sedang login (misal: "Login sebagai KKP")
│       │   ├── StatusBadge.jsx         # Badge status visual (PENDING, ISSUED, REJECTED, REVOKED)
│       │   ├── QuorumTracker.jsx       # Progress bar visual 5/7 persetujuan + daftar centang 7 lembaga
│       │   ├── CertificateCard.jsx     # Kartu ringkasan bidang tanah, koordinat, dan hash dokumen
│       │   └── TxNotification.jsx      # Toast/modal status transaksi (loading, sukses + link Etherscan, atau pesan error revert)
│       └── pages/                      # --- MODUL HALAMAN UTAMA [UI: WILLSON | WIRING WEB3: NAUFAL] ---
│           ├── DashboardAuditPage.jsx  # Halaman Monitoring KPK, Ombudsman & Bank (statistik + live event logs)
│           ├── SubmitProposalPage.jsx  # Halaman Pengajuan Pemdes/Kantah + tombol preset kasus Kohod vs Darat
│           ├── ValidatorPanelPage.jsx  # Halaman Voting 7 Validator (Approve/Reject) & tombol Revoke khusus MA
│           └── VerifyDocumentPage.jsx  # Halaman Cek Keaslian Sertifikat & verifikasi kecocokan hash SHA-256
├── docs/
│   ├── PRD.md                          # [Shared] Dokumen spesifikasi produk & struktur repo ini
│   ├── TESTING_REPORT.md               # [Naufal & Willson] Tabel hasil uji: Gas Fee, Latensi, Tx Hash, & Screenshot
│   └── screenshots/                    # [Willson] Kumpulan tangkapan layar demo & Etherscan untuk README/Paper
└── README.md                           # [Willson] Dokumentasi akhir: Arsitektur AF3, instalasi, cara pakai, pembagian tugas


Skenario Pengujian Wajib (Demo & Laporan)
Seluruh skenario berikut wajib diuji dan didokumentasikan tangkapan layar serta transaction hash-nya:

Skenario 1 — Alur Normal (Tanah Darat Valid):

Login sebagai SUBMITTER → Ajukan sertifikat zona DARAT dengan file girik valid.

Ganti akun MetaMask berturut-turut untuk 5 Validator berbeda → masing-masing klik Approve.

Hasil yang Diharapkan: Pada persetujuan ke-5, status otomatis berubah menjadi ISSUED dan tercatat di Dashboard Audit.

Skenario 2 — Simulasi Serangan Pagar Laut (Koordinat Perairan Tanpa KKPRL):

Login sebagai SUBMITTER → Gunakan preset data Kasus Desa Kohod (zona PERAIRAN, izin KKPRL = false).

Hasil yang Diharapkan: Transaksi otomatis ditolak (revert dengan pesan "Geospatial Guard: Koordinat perairan wajib memiliki izin KKPRL").

Skenario 3 — Simulasi Insider Threat & Kolusi (< 5 Validator):

Uji A: Akun OBSERVER atau SUBMITTER mencoba memanggil fungsi approve → Ditolak (RBAC Violation).

Uji B: Satu Validator mencoba approve dua kali pada permohonan yang sama → Ditolak (Anti Double-Vote).

Uji C: Hanya 3 Validator yang menyetujui → Status tetap PENDING, sertifikat gagal terbit.

Skenario 4 — Pencabutan Sertifikat oleh MA & Audit Permanen:

Login sebagai Validator MA_ROLE → Eksekusi Revoke pada sertifikat ISSUED beserta nomor putusan.

Hasil yang Diharapkan: Status berubah menjadi REVOKED, namun Dashboard Audit KPK & Ombudsman tetap menampilkan daftar 5 validator awal yang dulu meloloskan sertifikat tersebut.

7. Alur Kolaborasi Git (Anti-Conflict)
Untuk memastikan bukti kontribusi kode kedua anggota terekam rapi di GitHub:

Branching:

main: Branch stabil untuk versi demo & pengumpulan.

feat/smart-contract & feat/web3-integration: Branch kerja Naufal.

feat/frontend-ui & docs/readme-assets: Branch kerja Willson.

Aturan Commit:

Setiap anggota wajib git push menggunakan akun GitHub masing-masing.

Gunakan format pesan commit yang deskriptif, contoh:

feat(contract): implement 5-of-7 quorum and marine geospatial guard

feat(ui): build ValidatorPanelPage and QuorumTracker component

docs(readme): add architecture overview and installation guide

Integrasi:

Willson membangun UI terlebih dahulu menggunakan data dari src/data/mockCases.js.

Naufal melakukan merge dan menyambungkan prop/event UI ke src/web3/landRegistryService.js.

8. Checklist Luaran Akhir (Deliverables LMS)
[ ] Repositori GitHub publik dengan riwayat commit jelas dari Naufal & Willson.

[ ] Smart Contract LandRegistry.sol berhasil ter-deploy dan terverifikasi di Ethereum Sepolia Testnet.

[ ] Aplikasi Web React berjalan mulus terhubung ke MetaMask untuk seluruh 4 skenario uji.

[ ] README.md lengkap (ringkasan AF3, spesifikasi jaringan, panduan install & deploy, cara pakai, tabel pembagian modul).

[ ] Video / Presentasi Demo Aplikasi (ringkasan AF3 + live demo transaksi).

[ ] (Opsional Bonus +15%) Draft Manuskrip Karya Ilmiah format SINTA (6–8 halaman) lengkap dengan tabel gas fee, latensi, dan tangkapan layar pengujian.

simpanan output gas used:
TanahChain - LandRegistry Smart Contract
    Setup Konsorsium & Role-Based Access Control (RBAC)
      ✔ Harus mendaftarkan 1 Submitter dan 7 Validator instansi dengan benar
      ✔ Harus menolak deploy jika Submitter merangkap sebagai Validator
    Skenario 1: Alur Normal & Kuorum 5 dari 7 Validator
      [Gas] submitProposal (Darat Valid): 330865
      [Gas] voteProposal (Quorum ke-5 -> ISSUED): 138136
      ✔ Harus menerbitkan sertifikat (ISSUED) tepat pada persetujuan validator ke-5 dan memverifikasi hash dokumen
    Skenario 2: Mitigasi Kasus Pagar Laut (Koordinat Perairan & Duplikasi)
      ✔ Harus otomatis menolak (revert) pengajuan di zona PERAIRAN tanpa izin KKPRL
      ✔ Harus menolak duplikasi nomor girik atau hash dokumen (Anti Sertifikat Ganda)
    Skenario 3: Insider Threat, Akses Ilegal, Anti Double-Vote & Penolakan Kuorum
      ✔ Harus menolak akun non-validator (Submitter / Observer) yang mencoba voting
      ✔ Harus menolak validator yang mencoba voting dua kali (Anti Double-Vote)
      ✔ Harus gagal menerbitkan sertifikat jika hanya 3 validator yang berkolusi (tetap PENDING)
      ✔ Harus otomatis berstatus REJECTED jika 3 validator menolak (mustahil capai 5/7)
    Skenario 4: Pencabutan Sertifikat oleh MA & Jejak Audit Permanen
      ✔ Harus menolak pihak selain Mahkamah Agung (misal ATR/BPN) yang mencoba mencabut sertifikat
      [Gas] revokeCertificate (oleh MA): 196779
      ✔ Harus mengubah status jadi REVOKED oleh MA sambil mempertahankan jejak 5 approver awal untuk audit KPK/Ombudsman


  11 passing (1s)

Deploying TanahChain LandRegistry ke network: hardhat (Chain ID: 31337)
Deployer / Admin : 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
Submitter        : 0x70997970C51812dc3A010C7d01b50e0d17dc79C8
---------------------------------------------------------
Validator [1] ATR/BPN            : 0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC
Validator [2] KKP                : 0x90F79bf6EB2c4f870365E785982E1f101E93b906
Validator [3] BIG                : 0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65
Validator [4] Kemendagri & Pemda : 0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc
Validator [5] Mahkamah Agung     : 0x976EA74026E726554dB657fA54763abd0C3a0aa9
Validator [6] IPPAT              : 0x14dC79964da2C08b23698B3D3cc7Ca32193d9955
Validator [7] Kejaksaan Agung    : 0x23618e81E3f5cdF7f54C3d65f7FBc0aBf5B21E8f
=========================================================

[SUKSES] LandRegistry deployed di : 0x5FbDB2315678afecb367f032d93F642f64180aa3
[GAS]    Deploy Gas Used          : 2839939
[TX]     Transaction Hash         : 0x9a0e3954ee1f41d277b5ea967db76a2d8a2ec8c2a5e1e48363316cd7434810d4
[EXPORT] ABI & Config disimpan ke : frontend/src/web3/contractConfig.js