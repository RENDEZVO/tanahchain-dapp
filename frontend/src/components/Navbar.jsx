import React from 'react';
import { DEMO_ACCOUNTS } from '../data/institutions';

const TABS = [
  { id: 'audit', label: 'Log Audit & Pengawasan' },
  { id: 'submit', label: 'Permohonan Sertifikat' },
  { id: 'validator', label: 'Konsorsium Validator (7 Lembaga)' },
  { id: 'verify', label: 'Verifikasi Dokumen' },
];

export default function Navbar({ activeTab, setActiveTab, currentAccount, onSelectDemoAccount, onConnectMetaMask }) {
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
            JARINGAN: ETHEREUM SEPOLIA / LOKAL RPC
          </div>
        </div>
      </div>

      {/* Main Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-center gap-3">
            {/* Emblem Geometris Bidang Tanah */}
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
                  PoC v1.0
                </span>
              </div>
              <p className="text-xs text-gray-600">
                Ledger Validasi Sertifikat Tanah & Pengawasan Tata Ruang Pesisir
              </p>
            </div>
          </div>

          {/* Kontrol Akun & Wallet */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-col">
              <label className="text-[10px] font-mono uppercase text-gray-500 mb-0.5">Simulasi Akun Lembaga</label>
              <select
                value={currentAccount.address}
                onChange={(e) => onSelectDemoAccount(e.target.value)}
                className="bg-gray-50 text-xs text-gray-800 border border-gray-300 rounded px-2.5 py-1.5 focus:outline-none focus:border-[#0B1F3A]"
              >
                {DEMO_ACCOUNTS.map((acc) => (
                  <option key={acc.address} value={acc.address}>
                    {acc.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col">
              <span className="text-[10px] font-mono uppercase text-transparent mb-0.5 select-none hidden sm:block">Wallet</span>
              <button
                onClick={onConnectMetaMask}
                className="bg-[#0B1F3A] hover:bg-[#15345E] text-white text-xs font-medium px-3.5 py-1.5 rounded border border-[#0B1F3A] transition"
              >
                Hubungkan MetaMask
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs (Underline Style) */}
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