export const CONSORTIUM_INSTITUTIONS = [
  {
    index: 0,
    name: "ATR/BPN",
    fullName: "Kementerian Agraria dan Tata Ruang / BPN",
    focus: "Verifikasi riwayat alas hak girik, peta bidang tanah, dan bebas tumpang tindih sertifikat.",
  },
  {
    index: 1,
    name: "KKP",
    fullName: "Kementerian Kelautan dan Perikanan",
    focus: "Validasi garis pantai, zona ruang laut, dan kepemilikan izin KKPRL.",
  },
  {
    index: 2,
    name: "BIG",
    fullName: "Badan Informasi Geospasial",
    focus: "Audit akurasi titik koordinat GPS terhadap Peta Rupabumi Indonesia (RBI).",
  },
  {
    index: 3,
    name: "Kemendagri & Pemda",
    fullName: "Kementerian Dalam Negeri & Pemerintah Daerah",
    focus: "Validasi batas administrasi desa/kelurahan dan register leter C desa.",
  },
  {
    index: 4,
    name: "Mahkamah Agung",
    fullName: "Mahkamah Agung Republik Indonesia (MA)",
    focus: "Verifikasi bebas sengketa perdata/PTUN serta pemegang otoritas pencabutan (Revoke).",
    isMA: true,
  },
  {
    index: 5,
    name: "IPPAT",
    fullName: "Ikatan Pejabat Pembuat Akta Tanah",
    focus: "Validasi keabsahan akta peralihan hak dan tanda tangan para pihak.",
  },
  {
    index: 6,
    name: "Kejaksaan Agung",
    fullName: "Kejaksaan Agung Republik Indonesia",
    focus: "Pengawasan kepatuhan hukum, pencegahan gratifikasi, dan indikasi tindak pidana korupsi.",
  },
];

export const DEMO_PRESETS = {
  validDarat: {
    label: "Preset 1: Tanah Darat Valid (Normal Flow)",
    girikNumber: "GIRIK-C-104/KHD/2026",
    applicantName: "Ahmad Fauzi",
    rightType: 0, // SHM
    latitude: "-6.085412",
    longitude: "106.642311",
    zone: 0, // DARAT
    hasKKPRL: false,
  },
  pagarLautIlegal: {
    label: "Preset 2: Kasus Pagar Laut Tanpa KKPRL (Harus Ditolak Guard)",
    girikNumber: "GIRIK-LAUT-229/TNG/2026",
    applicantName: "PT Samudra Fiktif Nusantara",
    rightType: 1, // SHGB
    latitude: "-6.012890",
    longitude: "106.678450",
    zone: 1, // PERAIRAN
    hasKKPRL: false,
  },
};