export const VALIDATORS = [
  {
    id: 'atr-bpn',
    code: 'ATR/BPN',
    name: 'Kementerian ATR/BPN',
    roleDetail: 'Verifikasi Yuridis & Administrasi Pertanahan',
    address: '0x1111000000000000000000000000000000000001',
    isMA: false,
  },
  {
    id: 'kkp',
    code: 'KKP',
    name: 'Kementerian Kelautan & Perikanan',
    roleDetail: 'Validasi Zonasi Laut & Izin KKPRL',
    address: '0x1111000000000000000000000000000000000002',
    isMA: false,
  },
  {
    id: 'big',
    code: 'BIG',
    name: 'Badan Informasi Geospasial',
    roleDetail: 'Validasi Koordinat & Batas Garis Pantai',
    address: '0x1111000000000000000000000000000000000003',
    isMA: false,
  },
  {
    id: 'kemendagri',
    code: 'KEMENDAGRI',
    name: 'Kemendagri & Pemda Kab. Tangerang',
    roleDetail: 'Validasi Batas Administrasi Desa & Tata Ruang',
    address: '0x1111000000000000000000000000000000000004',
    isMA: false,
  },
  {
    id: 'ma',
    code: 'MA',
    name: 'Mahkamah Agung (MA)',
    roleDetail: 'Validator Hukum & Otoritas Pencabutan Sengketa',
    address: '0x1111000000000000000000000000000000000005',
    isMA: true,
  },
  {
    id: 'ippat',
    code: 'IPPAT',
    name: 'Ikatan Pejabat Pembuat Akta Tanah',
    roleDetail: 'Verifikasi Keabsahan Akta & Riwayat Girik',
    address: '0x1111000000000000000000000000000000000006',
    isMA: false,
  },
  {
    id: 'kejagung',
    code: 'KEJAGUNG',
    name: 'Kejaksaan Agung RI',
    roleDetail: 'Pengawasan Aset Negara & Pencegahan Mafia Tanah',
    address: '0x1111000000000000000000000000000000000007',
    isMA: false,
  },
];

export const OBSERVERS = [
  { name: 'Ombudsman RI', focus: 'Pengawasan Maladministrasi Layanan Publik' },
  { name: 'Komisi Pemberantasan Korupsi (KPK)', focus: 'Audit Pencegahan Suap & Gratifikasi Izin' },
  { name: 'Perbankan & OJK', focus: 'Verifikasi Agunan Hak Tanggungan' },
];

export const DEMO_ACCOUNTS = [
  {
    address: '0x9999000000000000000000000000000000000001',
    role: 'SUBMITTER',
    label: 'Kantah Tangerang & Pemdes (SUBMITTER)',
    institution: 'Kantor Pertanahan / Pemdes',
  },
  ...VALIDATORS.map((v) => ({
    address: v.address,
    role: v.isMA ? 'MA_ROLE' : 'VALIDATOR',
    validatorId: v.id,
    label: `${v.code} — ${v.name} (${v.isMA ? 'VALIDATOR + MA' : 'VALIDATOR'})`,
    institution: v.name,
  })),
  {
    address: '0x8888000000000000000000000000000000000001',
    role: 'OBSERVER',
    label: 'KPK & Ombudsman RI (OBSERVER / READ-ONLY)',
    institution: 'KPK & Ombudsman RI',
  },
];