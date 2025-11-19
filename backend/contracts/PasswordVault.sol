// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {FHE, euint128, euint64, externalEuint128, externalEuint64} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/**
 * @title PasswordVault
 * @notice Confidential password manager on blockchain using FHE
 * @dev Users can store encrypted passwords, only they can decrypt them
 */
contract PasswordVault is ZamaEthereumConfig {
    struct PasswordEntry {
        string site;              // Website/app name (public for searching)
        euint128 username;        // Encrypted username
        euint128 password;        // Encrypted password
        euint128 notes;           // Encrypted notes
        euint64 timestamp;        // Encrypted creation time
        bool isActive;            // Soft delete flag
    }

    // User address => array of password entries
    mapping(address => PasswordEntry[]) private userPasswords;
    
    // User address => total count (including deleted)
    mapping(address => uint256) public userPasswordCount;

    // Events
    event PasswordAdded(address indexed user, uint256 indexed index, string site);
    event PasswordUpdated(address indexed user, uint256 indexed index);
    event PasswordDeleted(address indexed user, uint256 indexed index);
    event PasswordMadeDecryptable(address indexed user, uint256 indexed index);

    /**
     * @notice Add a new password entry
     * @param _site Website/app name (public)
     * @param _username Encrypted username
     * @param _password Encrypted password
     * @param _notes Encrypted notes
     */
    function addPassword(
        string memory _site,
        externalEuint128 _username,
        bytes memory _usernameProof,
        externalEuint128 _password,
        bytes memory _passwordProof,
        externalEuint128 _notes,
        bytes memory _notesProof
    ) external {
        require(bytes(_site).length > 0, "Site name cannot be empty");
        
        // Convert external encrypted inputs to FHE types
        euint128 encUsername = FHE.fromExternal(_username, _usernameProof);
        euint128 encPassword = FHE.fromExternal(_password, _passwordProof);
        euint128 encNotes = FHE.fromExternal(_notes, _notesProof);
        euint64 encTimestamp = FHE.asEuint64(uint64(block.timestamp));
        
        // Store password entry
        userPasswords[msg.sender].push(
            PasswordEntry({
                site: _site,
                username: encUsername,
                password: encPassword,
                notes: encNotes,
                timestamp: encTimestamp,
                isActive: true
            })
        );
        
        uint256 index = userPasswords[msg.sender].length - 1;
        userPasswordCount[msg.sender]++;
        
        emit PasswordAdded(msg.sender, index, _site);
    }

    /**
     * @notice Update an existing password entry
     * @param _index Index of password to update
     * @param _username New encrypted username (optional, pass empty if no change)
     * @param _password New encrypted password (optional, pass empty if no change)
     * @param _notes New encrypted notes (optional, pass empty if no change)
     */
    function updatePassword(
        uint256 _index,
        externalEuint128 _username,
        bytes memory _usernameProof,
        externalEuint128 _password,
        bytes memory _passwordProof,
        externalEuint128 _notes,
        bytes memory _notesProof
    ) external {
        require(_index < userPasswords[msg.sender].length, "Invalid index");
        require(userPasswords[msg.sender][_index].isActive, "Password deleted");
        
        PasswordEntry storage entry = userPasswords[msg.sender][_index];
        
        // Update fields
        entry.username = FHE.fromExternal(_username, _usernameProof);
        entry.password = FHE.fromExternal(_password, _passwordProof);
        entry.notes = FHE.fromExternal(_notes, _notesProof);
        
        // Update timestamp
        entry.timestamp = FHE.asEuint64(uint64(block.timestamp));
        
        emit PasswordUpdated(msg.sender, _index);
    }

    /**
     * @notice Soft delete a password entry
     * @param _index Index of password to delete
     */
    function deletePassword(uint256 _index) external {
        require(_index < userPasswords[msg.sender].length, "Invalid index");
        require(userPasswords[msg.sender][_index].isActive, "Already deleted");
        
        userPasswords[msg.sender][_index].isActive = false;
        
        emit PasswordDeleted(msg.sender, _index);
    }

    /**
     * @notice Get password entry (returns encrypted data)
     * @param _index Index of password
     * @return site Website name
     * @return username Encrypted username handle
     * @return password Encrypted password handle
     * @return notes Encrypted notes handle
     * @return timestamp Encrypted timestamp handle
     * @return isActive Active status
     */
    function getPassword(uint256 _index)
        external
        view
        returns (
            string memory site,
            euint128 username,
            euint128 password,
            euint128 notes,
            euint64 timestamp,
            bool isActive
        )
    {
        require(_index < userPasswords[msg.sender].length, "Invalid index");
        
        PasswordEntry memory entry = userPasswords[msg.sender][_index];
        
        return (
            entry.site,
            entry.username,
            entry.password,
            entry.notes,
            entry.timestamp,
            entry.isActive
        );
    }

    /**
     * @notice Get all password sites (only public info)
     * @return sites Array of website names
     * @return indices Array of indices
     * @return activeFlags Array of active status
     */
    function getAllPasswordSites()
        external
        view
        returns (
            string[] memory sites,
            uint256[] memory indices,
            bool[] memory activeFlags
        )
    {
        uint256 length = userPasswords[msg.sender].length;
        sites = new string[](length);
        indices = new uint256[](length);
        activeFlags = new bool[](length);
        
        for (uint256 i = 0; i < length; i++) {
            sites[i] = userPasswords[msg.sender][i].site;
            indices[i] = i;
            activeFlags[i] = userPasswords[msg.sender][i].isActive;
        }
        
        return (sites, indices, activeFlags);
    }

    /**
     * @notice Get total password count for user
     * @return count Total passwords (including deleted)
     */
    function getPasswordCount() external view returns (uint256 count) {
        return userPasswords[msg.sender].length;
    }

    /**
     * @notice Make password publicly decryptable (for user's own decryption)
     * @dev This is used for user decryption workflow in v0.9
     * @param _index Index of password
     */
    function makePasswordDecryptable(uint256 _index) external {
        require(_index < userPasswords[msg.sender].length, "Invalid index");
        require(userPasswords[msg.sender][_index].isActive, "Password deleted");
        
        PasswordEntry memory entry = userPasswords[msg.sender][_index];
        
        // Make encrypted fields publicly decryptable
        FHE.makePubliclyDecryptable(entry.username);
        FHE.makePubliclyDecryptable(entry.password);
        FHE.makePubliclyDecryptable(entry.notes);
        FHE.makePubliclyDecryptable(entry.timestamp);
        
        emit PasswordMadeDecryptable(msg.sender, _index);
    }
}

