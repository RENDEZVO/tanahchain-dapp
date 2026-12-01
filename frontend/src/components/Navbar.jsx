import React from 'react';
import { CHAIN_ID, CONTRACT_ADDRESS, NETWORK_NAME } from '../web3/contractConfig';
import { shortenAddress } from '../web3/walletService';

const TABS = [
  { id: 'audit', label: 'Log Audit & Pengawasan' },
  { id: 'submit', label: 'Permohonan Sertifikat' },
  { id: 'validator', label: 'Konsorsium Validator (7 Lembaga)' },
  { id: 'verify', label: 'Verifikasi Dokumen' },
];

export default function Navbar({
  activeTab,
  setActiveTab,
  wallet,
  loadingData,
  onConnectMetaMask,
  onSwitchNetwork,
  onRefresh,
}) {
  const isSepoliaActive = wallet?.isCorrectNetwork && Number(CHAIN_ID) === 11155111;

  return (
    <header className="bg-white border-b border-gray-300">
      {/* Top Institutional Strip */}
      <div className="bg-[#0B1F3A] text-gray-300 text-[11px] border-b border-[#16325B]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-1.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
          <div className="flex items-center gap-2 font-mono">
            <span className="inline-block w-2 h-2 bg-amber-400 rounded-full" />
            <span>SISTEM REGISTRASI PERTANAHAN TERPADU — KONSORSIUM LINTAS LEMBAGA</span>
          </div>
          <div className="font-mono text-gray-400">
            JARINGAN: {NETWORK_NAME.toUpperCase()} (ID {CHAIN_ID}) · KONTRAK: {shortenAddress(CONTRACT_ADDRESS)}
          </div>
        </div>
      </div>

      {/* Main Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#0B1F3A] border border-amber-500/60 rounded flex items-center justify-center shrink-0">
              <svg className="w-5 h-5 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="square" strokeLinejoin="miter" d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3V6z" />
                <path strokeLinecap="square" strokeLinejoin="miter" d="M9 3v15M15 6v15" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-[#0B1F3A]">TANAHCHAIN</h1>
                <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 bg-gray-100 border border-gray-300 text-gray-700">
                  On-Chain PoC
                </span>
                {isSepoliaActive && (
                  <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 bg-emerald-50 border border-emerald-500 text-emerald-800 rounded-sm">
                    SEPOLIA TESTNET
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-600">
                Ledger Validasi Sertifikat Tanah & Pengawasan Tata Ruang Pesisir
              </p>
            </div>
          </div>

          {/* Kontrol Wallet MetaMask */}
          <div className="flex flex-wrap items-center gap-2">
            {wallet?.address ? (
              <>
                {!wallet.isCorrectNetwork ? (
                  <button
                    onClick={onSwitchNetwork}
                    className="bg-red-700 hover:bg-red-800 text-white text-xs font-semibold px-3 py-1.5 rounded border border-red-800 transition"
                  >
                    Pindah ke {NETWORK_NAME}
                  </button>
                ) : (
                  <button
                    onClick={onRefresh}
                    disabled={loadingData}
                    className="bg-gray-100 hover:bg-gray-200 disabled:opacity-50 text-gray-800 text-xs font-medium px-3 py-1.5 rounded border border-gray-300 transition"
                  >
                    {loadingData ? 'Menyinkronkan...' : 'Sinkronkan Ledger'}
                  </button>
                )}

                <div className="bg-[#0B1F3A] text-white text-xs font-mono px-3 py-1.5 rounded border border-[#0B1F3A] flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      wallet.isCorrectNetwork ? 'bg-emerald-400' : 'bg-red-400'
                    }`}
                  />
                  <span>{shortenAddress(wallet.address)}</span>
                </div>
              </>
            ) : (
              <button
                onClick={onConnectMetaMask}
                className="bg-[#0B1F3A] hover:bg-[#15345E] text-white text-xs font-medium px-4 py-2 rounded border border-[#0B1F3A] transition"
              >
                Hubungkan MetaMask
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-gray-50 border-t border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-6 overflow-x-auto">
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-2.5 text-xs sm:text-sm whitespace-nowrap border-b-2 transition ${
                    isActive
                      ? 'border-[#0B1F3A] text-[#0B1F3A] font-semibold'
                      : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
}