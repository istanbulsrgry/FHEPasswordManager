# FHE Password Manager - Backend

A Solidity smart contract for secure password storage using Fully Homomorphic Encryption (FHEVM v0.9).

## Features

- 🔐 **FHE Encryption**: All sensitive data encrypted using Zama's FHEVM
- 🔒 **Privacy Preserving**: Only the owner can decrypt their passwords
- 📝 **CRUD Operations**: Add, view, update, and delete password entries
- ⛓️ **On-Chain Storage**: Passwords stored securely on blockchain
- 🔍 **Searchable Sites**: Website/app names stored in plaintext for easy searching

## Tech Stack

- **Framework**: Hardhat
- **Language**: Solidity 0.8.27
- **FHE Library**: @fhevm/solidity v0.9.1
- **Network**: Sepolia Testnet

## Contract Architecture

### PasswordVault.sol

The main contract that handles encrypted password storage.

**Encrypted Fields:**
- `username` (euint128) - Encrypted username
- `password` (euint128) - Encrypted password  
- `notes` (euint128) - Encrypted notes
- `timestamp` (euint64) - Encrypted creation time

**Public Fields:**
- `site` (string) - Website/app name for searching
- `isActive` (bool) - Soft delete flag

**Main Functions:**

```solidity
function addPassword(
    string memory _site,
    externalEuint128 _username,
    bytes memory _usernameProof,
    externalEuint128 _password,
    bytes memory _passwordProof,
    externalEuint128 _notes,
    bytes memory _notesProof
) external

function updatePassword(uint256 _index, ...) external

function deletePassword(uint256 _index) external

function getPassword(uint256 _index) external view returns (...)

function getPasswordCount() external view returns (uint256)
```

## Setup

1. Install dependencies:

```bash
npm install
```

2. Configure environment variables:

Create a `.env` file:

```env
PRIVATE_KEY=your_private_key_here
SEPOLIA_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
ETHERSCAN_API_KEY=your_etherscan_api_key (optional)
```

3. Compile contracts:

```bash
npm run compile
```

4. Deploy to Sepolia:

```bash
npm run deploy
```

## Deployed Contract

- **Address**: `0x794080d9d8E19c37bD5d49EFfe1a15EBEFC18e55`
- **Network**: Sepolia Testnet
- **Chain ID**: 11155111
- **Explorer**: [Etherscan](https://sepolia.etherscan.io/address/0x794080d9d8E19c37bD5d49EFfe1a15EBEFC18e55)

## FHEVM v0.9 Migration Changes

This project uses the new FHEVM v0.9 architecture with the following key changes:

1. **Import Changes**:
   ```solidity
   // Old (v0.5)
   import "fhevm/FHE.sol";
   
   // New (v0.9)
   import {FHE, euint128, euint64} from "@fhevm/solidity/lib/FHE.sol";
   import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";
   ```

2. **Type Changes**:
   - `ebytes256` → `euint128`
   - `euint32` → `euint64`
   - Added `externalEuint128` and `externalEuint64` for input parameters

3. **Encryption Changes**:
   ```solidity
   // Old
   FHE.asEuint256(encrypted)
   
   // New
   FHE.fromExternal(externalEncrypted, proof)
   ```

4. **Config Changes**:
   - Must inherit from `ZamaEthereumConfig` instead of manual setup
   - No more Oracle contract
   - Self-relaying decryption

## Testing

Run tests:

```bash
npm test
```

## Gas Costs

Approximate gas costs on Sepolia:

- **Deploy**: ~982,703 gas
- **addPassword**: ~150,000-200,000 gas
- **getPassword**: ~50,000 gas (view function)
- **updatePassword**: ~100,000-150,000 gas
- **deletePassword**: ~50,000 gas

## Security Considerations

- ✅ All sensitive data encrypted with FHE
- ✅ Only owner can decrypt their own data
- ✅ Soft deletes (data never truly removed from blockchain)
- ✅ No plaintext passwords ever stored
- ⚠️ Website names are public for searching
- ⚠️ This is a testnet demo - audit required before mainnet

## Project Structure

```
backend/
├── contracts/
│   └── PasswordVault.sol      # Main smart contract
├── deploy/
│   └── 01_deploy_password_vault.ts  # Deploy script
├── hardhat.config.ts          # Hardhat configuration
├── package.json               # Dependencies
├── .env                       # Environment variables (git ignored)
└── deployed_contracts.json    # Deployment info
```

## Development

Useful commands:

```bash
# Compile contracts
npm run compile

# Deploy to Sepolia
npm run deploy

# Run tests
npm test

# Generate types
npm run typechain
```

## License

MIT

## Resources

- [FHEVM Documentation](https://docs.zama.ai/)
- [Migration Guide](https://docs.zama.org/protocol/solidity-guides/development-guide/migration)
- [Zama Protocol v0.9](https://www.zama.org/post/zama-protocol-testnet-update-mpc-partners-better-performance-audits-and-new-features)
