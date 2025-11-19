# 🔐 FHE Password Manager

A secure, blockchain-based password manager using **Fully Homomorphic Encryption (FHE)** technology powered by Zama Protocol.

## 🌟 Features

- **🔒 Fully Encrypted Storage**: All passwords are encrypted on-chain using FHE technology
- **🛡️ Privacy-First**: Only you can decrypt your passwords
- **⛓️ Blockchain-Based**: Passwords stored permanently on Ethereum Sepolia testnet
- **🎨 Modern UI**: Built with Next.js 15 and Shadcn/ui
- **📱 Responsive Design**: Works on desktop and mobile devices

## 🏗️ Architecture

### Frontend
- **Framework**: Next.js 15 with React 19
- **UI**: Shadcn/ui + Tailwind CSS
- **FHE Client**: Zama FHE Relayer SDK v0.3.0-5
- **Web3**: Ethers.js v6

### Backend (Smart Contracts)
- **Framework**: Hardhat
- **Blockchain**: Ethereum Sepolia Testnet
- **FHE Library**: @fhevm/solidity v0.9.1
- **Language**: Solidity 0.8.27

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- MetaMask wallet
- Sepolia testnet ETH (get from [Sepolia Faucet](https://sepoliafaucet.com/))

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/istanbulsrgry/FHEPasswordManager.git
cd FHEPasswordManager
```

2. **Install backend dependencies**
```bash
cd backend
npm install
```

3. **Configure environment variables**
```bash
# backend/.env
PRIVATE_KEY=your_private_key_here
SEPOLIA_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
ETHERSCAN_API_KEY=your_etherscan_api_key
```

4. **Deploy smart contracts**
```bash
npm run deploy
```

5. **Install frontend dependencies**
```bash
cd ../frontend
npm install
```

6. **Configure frontend environment**
```bash
# frontend/.env.local
NEXT_PUBLIC_CONTRACT_ADDRESS=deployed_contract_address
NEXT_PUBLIC_CHAIN_ID=11155111
```

7. **Run the frontend**
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 🔐 How It Works

### Adding a Password

1. Click "Add Password" button
2. Enter website name, username, password, and optional notes
3. All sensitive data is encrypted using FHE before being sent to the blockchain
4. Confirm the transaction in MetaMask
5. Password is stored encrypted on-chain

### Decrypting a Password

FHE Password Manager uses FHEVM v0.9's **two-step decryption process**:

1. **Step 1 (On-Chain)**: Click the eye icon to make the password decryptable
   - Calls `makePasswordDecryptable(index)` on the smart contract
   - Marks encrypted fields as publicly decryptable
   - Requires gas fee and MetaMask confirmation

2. **Step 2 (Off-Chain)**: Automatic decryption
   - Fetches encrypted handles from blockchain
   - Uses Zama's `publicDecrypt` to decrypt locally
   - No additional transaction required

### Deleting a Password

- Click the trash icon to soft-delete a password
- Password entry is marked as inactive but remains on-chain
- Cannot be recovered after deletion

## 🛠️ Technology Stack

### Smart Contract Features
- **Encrypted Types**: `euint128` for passwords, usernames, notes
- **Access Control**: Only the owner can decrypt their passwords
- **Gas Optimized**: Uses FHE.asEuint64 for timestamps
- **Event Logging**: Track password additions, updates, and deletions

### Frontend Features
- **Server-Side Rendering (SSR)**: Disabled for FHE SDK compatibility
- **Dynamic Imports**: Components loaded on-demand
- **Real-time Feedback**: Toast notifications for all actions
- **State Management**: React hooks for efficient state handling

## 📝 Smart Contract Functions

```solidity
// Add a new password
function addPassword(
    string memory _site,
    externalEuint128 _username,
    bytes memory _usernameProof,
    externalEuint128 _password,
    bytes memory _passwordProof,
    externalEuint128 _notes,
    bytes memory _notesProof
) external

// Update existing password
function updatePassword(uint256 _index, ...) external

// Delete password (soft delete)
function deletePassword(uint256 _index) external

// Get encrypted password data
function getPassword(uint256 _index) external view returns (...)

// Make password decryptable (required before decryption)
function makePasswordDecryptable(uint256 _index) external

// Get total password count
function getPasswordCount() external view returns (uint256)
```

## 🔒 Security Features

- **End-to-End Encryption**: All sensitive data encrypted before leaving your browser
- **No Plaintext Storage**: Passwords never stored in plaintext anywhere
- **User-Controlled Decryption**: Only you can decrypt your passwords
- **Blockchain Immutability**: Encrypted passwords stored permanently
- **Zero-Knowledge**: Smart contract never sees unencrypted data

## 🌐 Network Details

- **Network**: Ethereum Sepolia Testnet
- **Chain ID**: 11155111
- **FHE Gateway**: Zama Protocol Gateway (Chain ID: 10901)
- **Relayer URL**: https://relayer.testnet.zama.org

## 📚 Documentation

- [Zama FHEVM Documentation](https://docs.zama.org/protocol)
- [Migration to v0.9](https://docs.zama.org/protocol/solidity-guides/development-guide/migration)
- [Next.js Documentation](https://nextjs.org/docs)
- [Shadcn/ui Components](https://ui.shadcn.com/)

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

This project is licensed under the MIT License.

## ⚠️ Disclaimer

This is a testnet application for demonstration purposes. Do not use it to store real, sensitive passwords on mainnet without proper security audits.

## 🙏 Acknowledgments

- [Zama](https://zama.ai/) for the FHE technology
- [Shadcn](https://ui.shadcn.com/) for the beautiful UI components
- The Ethereum community for the robust blockchain infrastructure

---

Built with ❤️ using Zama Protocol v0.9
