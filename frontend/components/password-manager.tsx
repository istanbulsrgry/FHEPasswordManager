"use client";

import { useState, useEffect } from "react";
import { ethers } from "ethers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import { connectWallet, getContract } from "@/lib/contract";
import { initFHE, encryptString, decryptString, decryptNumber, getFHEClient } from "@/lib/fhe-utils";
import { Loader2, Plus, Eye, EyeOff, Trash2, Lock, Wallet } from "lucide-react";
import type { FhevmInstance } from "@zama-fhe/relayer-sdk/web";

interface PasswordEntry {
  index: number;
  site: string;
  username: string;
  password: string;
  notes: string;
  timestamp: string;
  isActive: boolean;
  isDecrypted: boolean;
}

export function PasswordManager() {
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [provider, setProvider] = useState<ethers.BrowserProvider | null>(null);
  const [signer, setSigner] = useState<ethers.Signer | null>(null);
  const [fheClient, setFheClient] = useState<FhevmInstance | null>(null);
  const [passwords, setPasswords] = useState<PasswordEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  
  // Form states
  const [newSite, setNewSite] = useState("");
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newNotes, setNewNotes] = useState("");
  
  const { toast } = useToast();

  const handleConnectWallet = async () => {
    try {
      setIsLoading(true);
      const { provider: prov, signer: sign, address } = await connectWallet();
      
      setProvider(prov);
      setSigner(sign);
      setWalletAddress(address);
      
      // Initialize FHE
      const client = await initFHE(prov);
      setFheClient(client);
      
      toast({
        title: "Wallet Connected",
        description: `Connected: ${address.slice(0, 6)}...${address.slice(-4)}`,
      });
      
      // Load passwords
      await loadPasswords(sign, client);
    } catch (error: any) {
      console.error("Connection error:", error);
      toast({
        title: "Connection Failed",
        description: error.message || "Failed to connect wallet",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const loadPasswords = async (signerObj: ethers.Signer, client: FhevmInstance) => {
    try {
      const contract = getContract(signerObj);
      const count = await contract.getPasswordCount();
      
      const loadedPasswords: PasswordEntry[] = [];
      
      for (let i = 0; i < Number(count); i++) {
        const entry = await contract.getPassword(i);
        
        loadedPasswords.push({
          index: i,
          site: entry.site,
          username: "[Encrypted]",
          password: "[Encrypted]",
          notes: "[Encrypted]",
          timestamp: "[Encrypted]",
          isActive: entry.isActive,
          isDecrypted: false,
        });
      }
      
      setPasswords(loadedPasswords);
    } catch (error) {
      console.error("Error loading passwords:", error);
    }
  };

  const handleAddPassword = async () => {
    if (!signer || !fheClient || !walletAddress) {
      toast({
        title: "Error",
        description: "Please connect your wallet first",
        variant: "destructive",
      });
      return;
    }
    
    if (!newSite || !newUsername || !newPassword) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }
    
    try {
      setIsLoading(true);
      
      // Encrypt all fields with userAddress
      const encUsername = await encryptString(fheClient, newUsername, walletAddress);
      const encPassword = await encryptString(fheClient, newPassword, walletAddress);
      const encNotes = await encryptString(fheClient, newNotes || "", walletAddress);
      
      const contract = getContract(signer);
      
      // Direkt Uint8Array'leri gönder - ethers.js otomatik encode eder
      const tx = await contract.addPassword(
        newSite,
        encUsername.encrypted,
        encUsername.proof,
        encPassword.encrypted,
        encPassword.proof,
        encNotes.encrypted,
        encNotes.proof
      );
      
      toast({
        title: "Transaction Sent",
        description: "Adding password to blockchain...",
      });
      
      await tx.wait();
      
      toast({
        title: "Success!",
        description: "Password added securely to blockchain",
      });
      
      // Reset form
      setNewSite("");
      setNewUsername("");
      setNewPassword("");
      setNewNotes("");
      setIsAddDialogOpen(false);
      
      // Reload passwords
      await loadPasswords(signer, fheClient);
    } catch (error: any) {
      console.error("Add password error:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to add password",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDecrypt = async (index: number) => {
    if (!signer || !fheClient) return;
    
    try {
      setIsLoading(true);
      const contract = getContract(signer);
      
      // Step 1: Make password decryptable on-chain
      toast({
        title: "Step 1/2",
        description: "Making password decryptable on-chain...",
      });
      
      const tx = await contract.makePasswordDecryptable(index);
      await tx.wait();
      
      toast({
        title: "Step 2/2",
        description: "Decrypting password off-chain...",
      });
      
      // Step 2: Get encrypted handles
      const entry = await contract.getPassword(index);
      
      // Step 3: Decrypt values using publicDecrypt
      const username = await decryptString(fheClient, entry.username);
      const password = await decryptString(fheClient, entry.password);
      const notes = await decryptString(fheClient, entry.notes);
      const timestampNum = await decryptNumber(fheClient, entry.timestamp);
      
      // Update state
      setPasswords(prev => prev.map((p, i) => 
        i === index ? {
          ...p,
          username,
          password,
          notes,
          timestamp: new Date(timestampNum * 1000).toLocaleString(),
          isDecrypted: true,
        } : p
      ));
      
      toast({
        title: "Success!",
        description: "Password decrypted successfully",
      });
    } catch (error: any) {
      console.error("Decryption error:", error);
      toast({
        title: "Decryption Failed",
        description: error.message || "Failed to decrypt password",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (index: number) => {
    if (!signer) return;
    
    try {
      setIsLoading(true);
      const contract = getContract(signer);
      const tx = await contract.deletePassword(index);
      
      toast({
        title: "Transaction Sent",
        description: "Deleting password...",
      });
      
      await tx.wait();
      
      toast({
        title: "Deleted",
        description: "Password deleted successfully",
      });
      
      // Reload passwords
      if (fheClient) {
        await loadPasswords(signer, fheClient);
      }
    } catch (error: any) {
      console.error("Delete error:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to delete password",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container mx-auto py-10 px-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl font-bold flex items-center gap-3">
            <Lock className="h-10 w-10 text-primary" />
            FHE Password Manager
          </h1>
          <p className="text-muted-foreground mt-2">
            Your passwords, encrypted on blockchain. Forever safe.
          </p>
        </div>
        
        {!walletAddress ? (
          <Button onClick={handleConnectWallet} size="lg" disabled={isLoading}>
            {isLoading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Wallet className="mr-2 h-5 w-5" />}
            Connect Wallet
          </Button>
        ) : (
          <div className="flex items-center gap-4">
            <div className="text-sm">
              <div className="text-muted-foreground">Connected</div>
              <div className="font-mono">{walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}</div>
            </div>
          </div>
        )}
      </div>

      {/* Main Content */}
      {!walletAddress ? (
        <Card className="max-w-2xl mx-auto mt-20">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Welcome!</CardTitle>
            <CardDescription>
              Connect your wallet to start using FHE Password Manager
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center pb-8">
            <Button onClick={handleConnectWallet} size="lg" className="w-full max-w-sm" disabled={isLoading}>
              {isLoading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Wallet className="mr-2 h-5 w-5" />}
              Connect MetaMask
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6">
          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Total Passwords
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{passwords.filter(p => p.isActive).length}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Encrypted
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">FHE</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Network
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">Sepolia</div>
              </CardContent>
            </Card>
          </div>

          {/* Passwords List */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Your Passwords</CardTitle>
                  <CardDescription>
                    All passwords are encrypted on-chain with FHE
                  </CardDescription>
                </div>
                <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                  <DialogTrigger asChild>
                    <Button disabled={isLoading}>
                      <Plus className="mr-2 h-4 w-4" />
                      Add Password
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add New Password</DialogTitle>
                      <DialogDescription>
                        Your password will be encrypted on-chain using FHE
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="site">Website/App Name *</Label>
                        <Input
                          id="site"
                          value={newSite}
                          onChange={(e) => setNewSite(e.target.value)}
                          placeholder="e.g., Gmail, Twitter"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="username">Username *</Label>
                        <Input
                          id="username"
                          value={newUsername}
                          onChange={(e) => setNewUsername(e.target.value)}
                          placeholder="Your username or email"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="password">Password *</Label>
                        <Input
                          id="password"
                          type="password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Your password"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="notes">Notes (optional)</Label>
                        <Textarea
                          id="notes"
                          value={newNotes}
                          onChange={(e) => setNewNotes(e.target.value)}
                          placeholder="Additional notes..."
                        />
                      </div>
                      <Button onClick={handleAddPassword} disabled={isLoading} className="w-full">
                        {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Add Password
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              {passwords.filter(p => p.isActive).length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Lock className="h-12 w-12 mx-auto mb-4 opacity-20" />
                  <p>No passwords yet.</p>
                  <p className="text-sm">Add your first password to get started!</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {passwords.map((entry) => (
                    entry.isActive && (
                      <div key={entry.index} className="p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                        <div className="flex items-start justify-between">
                          <div className="space-y-2 flex-1">
                            <h3 className="font-semibold text-lg">{entry.site}</h3>
                            {entry.isDecrypted ? (
                              <div className="space-y-1">
                                <p className="text-sm">
                                  <span className="text-muted-foreground">Username:</span>{" "}
                                  <span className="font-mono">{entry.username}</span>
                                </p>
                                <p className="text-sm">
                                  <span className="text-muted-foreground">Password:</span>{" "}
                                  <span className="font-mono bg-secondary px-2 py-1 rounded">{entry.password}</span>
                                </p>
                                {entry.notes && (
                                  <p className="text-sm">
                                    <span className="text-muted-foreground">Notes:</span> {entry.notes}
                                  </p>
                                )}
                                <p className="text-xs text-muted-foreground mt-2">{entry.timestamp}</p>
                              </div>
                            ) : (
                              <p className="text-sm text-muted-foreground">🔒 Encrypted - Click to decrypt</p>
                            )}
                          </div>
                          <div className="flex gap-2 ml-4">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDecrypt(entry.index)}
                              disabled={isLoading || entry.isDecrypted}
                            >
                              {entry.isDecrypted ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => handleDelete(entry.index)}
                              disabled={isLoading}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    )
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
