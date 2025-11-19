"use client";

import { createInstance, type FhevmInstance, SepoliaConfig, initSDK } from "@zama-fhe/relayer-sdk/web";
import { ethers } from "ethers";
import { CONTRACT_ADDRESS } from "./contract";

// Extend Window interface for TypeScript
declare global {
  interface Window {
    ethereum?: any;
  }
}

let fhevmInstance: FhevmInstance | null = null;
let isSDKInitialized = false;

export async function initFHE(provider: ethers.BrowserProvider): Promise<FhevmInstance> {
  if (fhevmInstance) {
    return fhevmInstance;
  }

  // İlk olarak SDK'nın WASM modüllerini initialize et
  if (!isSDKInitialized) {
    console.log('🔧 Initializing Zama SDK WASM modules...');
    await initSDK();
    isSDKInitialized = true;
    console.log('✅ SDK initialized successfully');
  }

  const network = await provider.getNetwork();
  const chainId = Number(network.chainId);
  
  // Sepolia için önceden tanımlanmış config kullan
  if (chainId === 11155111) {
    // SDK raw EIP-1193 provider istiyor (window.ethereum), ethers.BrowserProvider değil
    if (typeof window === 'undefined' || !window.ethereum) {
      throw new Error('MetaMask not detected');
    }
    
    console.log('🔐 Creating FHE instance...');
    fhevmInstance = await createInstance({
      ...SepoliaConfig,
      network: window.ethereum as any, // Raw MetaMask provider
    });
    console.log('✅ FHE instance created successfully');
  } else {
    throw new Error(`Unsupported network. Please connect to Sepolia (chainId: 11155111)`);
  }

  return fhevmInstance;
}

export function getFHEClient(): FhevmInstance {
  if (!fhevmInstance) {
    throw new Error("FHE client not initialized. Call initFHE first.");
  }
  return fhevmInstance;
}

/**
 * Encrypts a string value to euint128
 */
export async function encryptString(
  instance: FhevmInstance,
  value: string,
  userAddress: string,
  contractAddress: string = CONTRACT_ADDRESS
): Promise<{ encrypted: Uint8Array; proof: Uint8Array }> {
  // Convert string to bytes (UTF-8 encoding)
  const encoder = new TextEncoder();
  const bytes = encoder.encode(value);
  
  // Convert bytes to BigInt (max 16 bytes for euint128)
  let bigIntValue = 0n;
  for (let i = 0; i < Math.min(bytes.length, 16); i++) {
    bigIntValue = bigIntValue | (BigInt(bytes[i]) << BigInt(i * 8));
  }
  
  // Encrypt the value with FHEVM v0.9
  // createEncryptedInput alır: (contractAddress, userAddress)
  const encryptedInput = instance.createEncryptedInput(contractAddress, userAddress);
  encryptedInput.add128(bigIntValue);
  const encrypted = await encryptedInput.encrypt();
  
  // handles[0] ve inputProof zaten Uint8Array - direkt dön
  return {
    encrypted: encrypted.handles[0],
    proof: encrypted.inputProof,
  };
}

/**
 * Decrypts a euint128 handle to string using public decryption
 * Note: The handle must be marked as publicly decryptable first via contract
 */
export async function decryptString(
  instance: FhevmInstance,
  encryptedHandle: string | Uint8Array,
  contractAddress: string = CONTRACT_ADDRESS
): Promise<string> {
  try {
    // Use publicDecrypt to get clear value
    const result = await instance.publicDecrypt([encryptedHandle]);
    
    // result.clearValues is a Record<`0x${string}`, bigint | boolean | `0x${string}`>
    const clearValue = Object.values(result.clearValues)[0];
    
    if (typeof clearValue === 'bigint') {
      // Convert BigInt back to bytes
      const bytes: number[] = [];
      let value = clearValue;
      for (let i = 0; i < 16; i++) {
        const byte = Number(value & 0xFFn);
        if (byte === 0) break; // Stop at null terminator
        bytes.push(byte);
        value = value >> 8n;
      }
      
      // Convert bytes to string
      const decoder = new TextDecoder();
      return decoder.decode(new Uint8Array(bytes));
    }
    
    return "[Invalid decryption result]";
  } catch (error) {
    console.error("Decryption error:", error);
    return "[Decryption failed]";
  }
}

/**
 * Encrypts a number to euint64
 */
export async function encryptNumber(
  instance: FhevmInstance,
  value: number,
  userAddress: string,
  contractAddress: string = CONTRACT_ADDRESS
): Promise<{ encrypted: Uint8Array; proof: Uint8Array }> {
  const encryptedInput = instance.createEncryptedInput(contractAddress, userAddress);
  encryptedInput.add64(BigInt(value));
  const encrypted = await encryptedInput.encrypt();
  
  return {
    encrypted: encrypted.handles[0],
    proof: encrypted.inputProof,
  };
}

/**
 * Decrypts a euint64 handle to number using public decryption
 * Note: The handle must be marked as publicly decryptable first via contract
 */
export async function decryptNumber(
  instance: FhevmInstance,
  encryptedHandle: string | Uint8Array,
  contractAddress: string = CONTRACT_ADDRESS
): Promise<number> {
  try {
    const result = await instance.publicDecrypt([encryptedHandle]);
    const clearValue = Object.values(result.clearValues)[0];
    
    if (typeof clearValue === 'bigint') {
      return Number(clearValue);
    }
    
    return 0;
  } catch (error) {
    console.error("Decryption error:", error);
    return 0;
  }
}

