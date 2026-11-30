const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

// Muat .env jika sudah dibuat (aman meski dotenv belum terinstall)
try {
  require("dotenv").config();
} catch (_) {}

async function main() {
  const { ethers, network, artifacts } = hre;
  const signers = await ethers.getSigners();
  const deployer = signers[0];
  const chainId = Number((await ethers.provider.getNetwork()).chainId);

  let submitterAddress;
  let validatorAddresses;
  let observerAddress = "";

  // Jika deploy ke Sepolia, ambil 1 Submitter + 7 Validator dari file .env
  if (network.name === "sepolia") {
    submitterAddress = process.env.SUBMITTER_ADDRESS;
    validatorAddresses = [
      process.env.VALIDATOR_ATR_BPN,
      process.env.VALIDATOR_KKP,
      process.env.VALIDATOR_BIG,
      process.env.VALIDATOR_KEMENDAGRI,
      process.env.VALIDATOR_MA,
      process.env.VALIDATOR_IPPAT,
      process.env.VALIDATOR_KEJAGUNG,
    ];
    observerAddress = process.env.OBSERVER_ADDRESS || "";

    if (!submitterAddress || validatorAddresses.some((addr) => !addr)) {
      throw new Error(
        "Deployment ke Sepolia gagal: Lengkapi SUBMITTER_ADDRESS dan 7 VALIDATOR_* di file .env terlebih dahulu."
      );
    }
  } else {
    // Jaringan lokal (Hardhat / Ganache): otomatis pakai 10 akun bawaan
    // Account[0] = Admin/Deployer, Account[1] = Submitter, Account[2..8] = 7 Validator, Account[9] = Observer
    if (signers.length < 9) {
      throw new Error("Jaringan lokal membutuhkan minimal 9 akun (1 Admin + 1 Submitter + 7 Validator).");
    }
    submitterAddress = signers[1].address;
    validatorAddresses = signers.slice(2, 9).map((s) => s.address);
    observerAddress = signers[9] ? signers[9].address : "";
  }

  console.log("=========================================================");
  console.log(`Deploying TanahChain LandRegistry ke network: ${network.name} (Chain ID: ${chainId})`);
  console.log(`Deployer / Admin : ${deployer.address}`);
  console.log(`Submitter        : ${submitterAddress}`);
  console.log("---------------------------------------------------------");

  const institutionNames = [
    "ATR/BPN",
    "KKP",
    "BIG",
    "Kemendagri & Pemda",
    "Mahkamah Agung",
    "IPPAT",
    "Kejaksaan Agung",
  ];
  validatorAddresses.forEach((addr, idx) => {
    console.log(`Validator [${idx + 1}] ${institutionNames[idx].padEnd(18)} : ${addr}`);
  });
  console.log("=========================================================");

  const LandRegistry = await ethers.getContractFactory("LandRegistry");
  const registry = await LandRegistry.deploy(submitterAddress, validatorAddresses);
  await registry.waitForDeployment();

  const contractAddress = await registry.getAddress();
  const deployTx = registry.deploymentTransaction();
  const receipt = deployTx ? await deployTx.wait() : null;

  console.log(`\n[SUKSES] LandRegistry deployed di : ${contractAddress}`);
  if (receipt) {
    console.log(`[GAS]    Deploy Gas Used          : ${receipt.gasUsed.toString()}`);
    console.log(`[TX]     Transaction Hash         : ${receipt.hash}`);
  }

  // Otomatis generate frontend/src/web3/contractConfig.js (Alamat + ABI)
  const artifact = artifacts.readArtifactSync("LandRegistry");
  const targetDir = path.join(__dirname, "..", "frontend", "src", "web3");
  fs.mkdirSync(targetDir, { recursive: true });

  const configContent = `// AUTO-GENERATED oleh scripts/deploy.js — jangan ubah ABI secara manual
export const NETWORK_NAME = "${network.name}";
export const CHAIN_ID = ${chainId};
export const CONTRACT_ADDRESS = "${contractAddress}";

export const ROLE_ADDRESSES = {
  admin: "${deployer.address}",
  submitter: "${submitterAddress}",
  observer: "${observerAddress}",
  validators: [
    { name: "ATR/BPN", address: "${validatorAddresses[0]}" },
    { name: "KKP", address: "${validatorAddresses[1]}" },
    { name: "BIG", address: "${validatorAddresses[2]}" },
    { name: "Kemendagri & Pemda", address: "${validatorAddresses[3]}" },
    { name: "Mahkamah Agung", address: "${validatorAddresses[4]}" },
    { name: "IPPAT", address: "${validatorAddresses[5]}" },
    { name: "Kejaksaan Agung", address: "${validatorAddresses[6]}" },
  ],
};

export const CONTRACT_ABI = ${JSON.stringify(artifact.abi, null, 2)};
`;

  const configPath = path.join(targetDir, "contractConfig.js");
  fs.writeFileSync(configPath, configContent);
  console.log(`[EXPORT] ABI & Config disimpan ke : frontend/src/web3/contractConfig.js\n`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});