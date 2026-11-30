import { ethers } from "ethers";
import { CHAIN_ID, NETWORK_NAME } from "./contractConfig";

export const NETWORK_METADATA = {
  31337: {
    chainIdHex: "0x7a69",
    chainName: "Hardhat Localhost",
    rpcUrls: ["http://127.0.0.1:8545"],
    nativeCurrency: { name: "Ethereum", symbol: "ETH", decimals: 18 },
    blockExplorerUrls: [],
  },
  1337: {
    chainIdHex: "0x539",
    chainName: "Ganache Local",
    rpcUrls: ["http://127.0.0.1:8545"],
    nativeCurrency: { name: "Ethereum", symbol: "ETH", decimals: 18 },
    blockExplorerUrls: [],
  },
  11155111: {
    chainIdHex: "0xaa36a7",
    chainName: "Ethereum Sepolia",
    rpcUrls: ["https://rpc.sepolia.org"],
    nativeCurrency: { name: "SepoliaETH", symbol: "ETH", decimals: 18 },
    blockExplorerUrls: ["https://sepolia.etherscan.io"],
  },
};

export function isMetaMaskInstalled() {
  return typeof window !== "undefined" && Boolean(window.ethereum);
}

export function getBrowserProvider() {
  if (!isMetaMaskInstalled()) {
    throw new Error("MetaMask tidak terdeteksi. Silakan instal ekstensi MetaMask di browser.");
  }
  return new ethers.BrowserProvider(window.ethereum);
}

/**
 * Menghubungkan wallet MetaMask dan mengembalikan alamat aktif serta chainId.
 */
export async function connectWallet() {
  const provider = getBrowserProvider();
  const accounts = await provider.send("eth_requestAccounts", []);
  if (!accounts || accounts.length === 0) {
    throw new Error("Tidak ada akun MetaMask yang dipilih.");
  }
  const network = await provider.getNetwork();
  const currentChainId = Number(network.chainId);

  return {
    address: ethers.getAddress(accounts[0]),
    chainId: currentChainId,
    isCorrectNetwork: currentChainId === CHAIN_ID,
  };
}

/**
 * Mengecek wallet yang sudah terhubung sebelumnya (tanpa memicu popup MetaMask).
 */
export async function getConnectedWallet() {
  if (!isMetaMaskInstalled()) return null;
  const provider = getBrowserProvider();
  const accounts = await provider.send("eth_accounts", []);
  if (!accounts || accounts.length === 0) return null;

  const network = await provider.getNetwork();
  const currentChainId = Number(network.chainId);

  return {
    address: ethers.getAddress(accounts[0]),
    chainId: currentChainId,
    isCorrectNetwork: currentChainId === CHAIN_ID,
  };
}

/**
 * Meminta MetaMask berpindah otomatis ke jaringan sesuai contractConfig.js.
 */
export async function switchToExpectedNetwork() {
  if (!isMetaMaskInstalled()) {
    throw new Error("MetaMask tidak terdeteksi.");
  }

  const target = NETWORK_METADATA[CHAIN_ID];
  const chainIdHex = target ? target.chainIdHex : `0x${CHAIN_ID.toString(16)}`;

  try {
    await window.ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: chainIdHex }],
    });
  } catch (err) {
    // Error 4902: jaringan belum ditambahkan ke MetaMask
    if (err.code === 4902 && target) {
      await window.ethereum.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: target.chainIdHex,
            chainName: target.chainName,
            rpcUrls: target.rpcUrls,
            nativeCurrency: target.nativeCurrency,
            ...(target.blockExplorerUrls.length > 0
              ? { blockExplorerUrls: target.blockExplorerUrls }
              : {}),
          },
        ],
      });
    } else {
      throw new Error(
        `Gagal berpindah ke jaringan ${NETWORK_NAME} (Chain ID: ${CHAIN_ID}).`
      );
    }
  }
}

/**
 * Mendaftarkan listener perubahan akun / jaringan di MetaMask.
 * Mengembalikan fungsi cleanup untuk dipakai di useEffect React.
 */
export function subscribeWalletEvents({ onAccountsChanged, onChainChanged }) {
  if (!isMetaMaskInstalled()) return () => {};

  const handleAccounts = (accounts) => {
    const addr = accounts.length > 0 ? ethers.getAddress(accounts[0]) : null;
    if (onAccountsChanged) onAccountsChanged(addr);
  };

  const handleChain = (chainIdHex) => {
    const parsedChainId = parseInt(chainIdHex, 16);
    if (onChainChanged) onChainChanged(parsedChainId);
  };

  window.ethereum.on("accountsChanged", handleAccounts);
  window.ethereum.on("chainChanged", handleChain);

  return () => {
    window.ethereum.removeListener("accountsChanged", handleAccounts);
    window.ethereum.removeListener("chainChanged", handleChain);
  };
}

export function shortenAddress(address) {
  if (!address) return "-";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function getExplorerTxUrl(txHash) {
  const meta = NETWORK_METADATA[CHAIN_ID];
  if (!meta || meta.blockExplorerUrls.length === 0 || !txHash) return null;
  return `${meta.blockExplorerUrls[0]}/tx/${txHash}`;
}