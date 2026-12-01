import React from 'react';

export default function TxNotification({ notification, onClose }) {
  if (!notification) return null;

  const styles = {
    loading: 'bg-[#0B1F3A] text-white border-gray-700',
    success: 'bg-white text-gray-900 border-gray-400 border-l-4 border-l-emerald-600',
    error: 'bg-white text-gray-900 border-gray-400 border-l-4 border-l-red-600',
  };

  const titleColors = {
    loading: 'text-white',
    success: 'text-emerald-800',
    error: 'text-red-800',
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 max-w-md w-full px-4">
      <div className={`border rounded p-3.5 shadow-lg ${styles[notification.type] || styles.loading}`}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h4 className={`text-xs font-bold uppercase tracking-wide ${titleColors[notification.type] || ''}`}>
              {notification.title}
            </h4>
            <p className="text-xs opacity-90 mt-1 leading-relaxed">{notification.message}</p>
            {notification.txHash && (
              <a
                href={`https://sepolia.etherscan.io/tx/${notification.txHash}`}
                target="_blank"
                rel="noreferrer"
                className="inline-block mt-2 text-[11px] underline font-mono text-blue-700 hover:text-blue-900"
              >
                Tx Hash: {notification.txHash.slice(0, 16)}... (Sepolia Etherscan)
              </a>
            )}
          </div>
          <button onClick={onClose} className="text-xs font-mono opacity-60 hover:opacity-100">
            [X]
          </button>
        </div>
      </div>
    </div>
  );
}