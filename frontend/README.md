# FHE Password Manager - Frontend

A Next.js 15 frontend for the FHE Password Manager using Shadcn/ui and FHEVM v0.9.

## Features

- 🔐 **Fully Homomorphic Encryption**: All passwords encrypted on-chain using Zama's FHEVM
- 🔒 **Privacy-First**: Only you can decrypt your passwords
- ⛓️ **Blockchain Storage**: Passwords stored securely on Sepolia testnet
- 🎨 **Modern UI**: Built with Next.js 15, React 19, and Shadcn/ui
- 🦊 **MetaMask Integration**: Easy wallet connection

## Tech Stack

- **Framework**: Next.js 15 with App Router
- **UI Library**: Shadcn/ui (Radix UI + Tailwind CSS)
- **Blockchain**: Ethers.js v6
- **FHE**: @zama-fhe/relayer-sdk v0.3.0-5
- **Network**: Sepolia Testnet

## Setup

1. Install dependencies:

```bash
npm install
```

2. Configure environment variables:

Create a `.env.local` file:

```env
NEXT_PUBLIC_CONTRACT_ADDRESS=0x794080d9d8E19c37bD5d49EFfe1a15EBEFC18e55
NEXT_PUBLIC_CHAIN_ID=11155111
NEXT_PUBLIC_NETWORK_NAME=sepolia
```

3. Run development server:

```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000)

## Usage

1. **Connect Wallet**: Click "Connect Wallet" and approve MetaMask connection
2. **Add Password**: Click "Add Password" button, fill in details (site, username, password, notes)
3. **View Passwords**: Your passwords will be shown encrypted by default
4. **Decrypt**: Click the eye icon to decrypt and view a specific password
5. **Delete**: Click the trash icon to soft-delete a password

## Smart Contract

The frontend interacts with the `PasswordVault` contract deployed on Sepolia:

- **Address**: `0x794080d9d8E19c37bD5d49EFfe1a15EBEFC18e55`
- **Network**: Sepolia Testnet (Chain ID: 11155111)

## Project Structure

```
frontend/
├── app/
│   ├── layout.tsx          # Root layout with Toaster
│   ├── page.tsx            # Home page
│   └── globals.css         # Global styles
├── components/
│   ├── password-manager.tsx # Main password manager component
│   └── ui/                 # Shadcn/ui components
├── lib/
│   ├── contract.ts         # Contract interaction utilities
│   ├── fhe-utils.ts        # FHE encryption/decryption utilities
│   ├── PasswordVault.json  # Contract ABI
│   └── utils.ts            # General utilities
└── .env.local              # Environment variables (not in git)
```

## How It Works

### Encryption Flow

1. User enters password details in the form
2. Frontend encrypts username, password, and notes using Zama's FHE client
3. Encrypted data + proofs are sent to the smart contract
4. Contract stores encrypted data on-chain
5. Transaction is confirmed and password appears in the list (encrypted)

### Decryption Flow

1. User clicks the eye icon to decrypt
2. Frontend calls contract to get encrypted handles
3. Zama's FHE client decrypts the data locally
4. Decrypted values are displayed to the user

## Security Notes

- ✅ All sensitive data (username, password, notes, timestamp) is encrypted with FHE
- ✅ Only the website/app name is stored as plaintext for searching
- ✅ Decryption happens client-side with user's private key
- ✅ No plaintext passwords ever touch the blockchain
- ⚠️ This is a demo on Sepolia testnet - do NOT use for real passwords yet

## Building for Production

```bash
npm run build
npm start
```

## License

MIT
