"use client";

import { ethers } from "ethers";
import PasswordVaultABI from "./PasswordVault.json";

export const CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || "0x794080d9d8E19c37bD5d49EFfe1a15EBEFC18e55";
export const CHAIN_ID = parseInt(process.env.NEXT_PUBLIC_CHAIN_ID || "11155111");

export function getContract(signerOrProvider: ethers.Signer | ethers.Provider) {
  return new ethers.Contract(CONTRACT_ADDRESS, PasswordVaultABI.abi, signerOrProvider);
}

export async function connectWallet(): Promise<{
  provider: ethers.BrowserProvider;
  signer: ethers.Signer;
  address: string;
}> {
  if (typeof window === "undefined" || !window.ethereum) {
    throw new Error("MetaMask not detected. Please install MetaMask.");
  }

  const provider = new ethers.BrowserProvider(window.ethereum);
  
  // Request account access
  await provider.send("eth_requestAccounts", []);
  
  const signer = await provider.getSigner();
  const address = await signer.getAddress();
  
  // Check if connected to Sepolia
  const network = await provider.getNetwork();
  if (Number(network.chainId) !== CHAIN_ID) {
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: `0x${CHAIN_ID.toString(16)}` }],
      });
    } catch (error: any) {
      if (error.code === 4902) {
        throw new Error("Please add Sepolia network to MetaMask");
      }
      throw error;
    }
  }
  
  return { provider, signer, address };
}

// Type definitions for window.ethereum
declare global {
  interface Window {
    ethereum?: any;
  }
}

