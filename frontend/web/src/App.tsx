import { ConnectButton } from '@rainbow-me/rainbowkit';
import '@rainbow-me/rainbowkit/styles.css';
import React, { useEffect, useState } from "react";
import { getContractReadOnly, getContractWithSigner } from "./components/useContract";
import "./App.css";
import { useAccount } from 'wagmi';
import { useFhevm, useEncrypt, useDecrypt } from '../fhevm-sdk/src';

interface ResumeData {
  id: string;
  name: string;
  encryptedContribution: string;
  publicSkill: number;
  publicProjects: number;
  description: string;
  creator: string;
  timestamp: number;
  isVerified?: boolean;
  decryptedValue?: number;
}

const App: React.FC = () => {
  const { address, isConnected } = useAccount();
  const [loading, setLoading] = useState(true);
  const [resumes, setResumes] = useState<ResumeData[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creatingResume, setCreatingResume] = useState(false);
  const [transactionStatus, setTransactionStatus] = useState<{ visible: boolean; status: "pending" | "success" | "error"; message: string; }>({ 
    visible: false, 
    status: "pending" as const, 
    message: "" 
  });
  const [newResumeData, setNewResumeData] = useState({ name: "", contribution: "", skill: "", projects: "", description: "" });
  const [selectedResume, setSelectedResume] = useState<ResumeData | null>(null);
  const [decryptedValue, setDecryptedValue] = useState<number | null>(null);
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [contractAddress, setContractAddress] = useState("");
  const [fhevmInitializing, setFhevmInitializing] = useState(false);
  const [showConnectPrompt, setShowConnectPrompt] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterVerified, setFilterVerified] = useState(false);
  const [userHistory, setUserHistory] = useState<string[]>([]);
  const [stats, setStats] = useState({ total: 0, verified: 0, avgSkill: 0 });

  const { status, initialize, isInitialized } = useFhevm();
  const { encrypt, isEncrypting} = useEncrypt();
  const { verifyDecryption, isDecrypting: fheIsDecrypting } = useDecrypt();

  useEffect(() => {
    const initFhevmAfterConnection = async () => {
      if (!isConnected) {
        return;
      }
      
      if (isInitialized) {
        return;
      }
      
      if (fhevmInitializing) {
        return;
      }
      
      try {
        setFhevmInitializing(true);
        await initialize();
      } catch (error) {
        console.error('Failed to initialize FHEVM:', error);
        setTransactionStatus({ 
          visible: true, 
          status: "error", 
          message: "FHEVM initialization failed." 
        });
        setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      } finally {
        setFhevmInitializing(false);
      }
    };

    initFhevmAfterConnection();
  }, [isConnected, isInitialized, initialize, fhevmInitializing]);

  useEffect(() => {
    const loadDataAndContract = async () => {
      try {
        await loadData();
        if (isConnected) {
          const contract = await getContractReadOnly();
          if (contract) setContractAddress(await contract.getAddress());
        }
      } catch (error) {
        console.error('Failed to load data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadDataAndContract();
  }, [isConnected]);

  const loadData = async () => {
    setIsRefreshing(true);
    try {
      const contract = await getContractReadOnly();
      if (!contract) {
        console.warn('No contract available');
        setResumes([]);
        return;
      }
      
      const businessIds = await contract.getAllBusinessIds();
      const resumesList: ResumeData[] = [];
      
      for (const businessId of businessIds) {
        try {
          const businessData = await contract.getBusinessData(businessId);
          resumesList.push({
            id: businessId,
            name: businessData.name,
            encryptedContribution: businessId,
            publicSkill: Number(businessData.publicValue1) || 0,
            publicProjects: Number(businessData.publicValue2) || 0,
            description: businessData.description,
            timestamp: Number(businessData.timestamp),
            creator: businessData.creator,
            isVerified: businessData.isVerified,
            decryptedValue: Number(businessData.decryptedValue) || 0
          });
        } catch (e) {
          console.error('Error loading business data:', e);
        }
      }
      
      setResumes(resumesList);
      updateStats(resumesList);
    } catch (e) {
      console.error('Failed to load data from blockchain:', e);
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "Failed to load data from blockchain" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      setResumes([]);
    } finally { 
      setIsRefreshing(false); 
    }
  };

  const updateStats = (data: ResumeData[]) => {
    const total = data.length;
    const verified = data.filter(r => r.isVerified).length;
    const avgSkill = data.length > 0 ? data.reduce((sum, r) => sum + r.publicSkill, 0) / data.length : 0;
    setStats({ total, verified, avgSkill });
  };

  const filteredResumes = resumes.filter(resume => {
    const matchesSearch = resume.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         resume.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = !filterVerified || resume.isVerified;
    return matchesSearch && matchesFilter;
  });

  const handleCreateClick = () => {
    if (!isConnected) {
      setShowConnectPrompt(true);
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "Please connect your wallet" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return;
    }
    
    if (!isInitialized || fhevmInitializing) {
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "FHEVM initializing" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return;
    }
    
    setShowCreateModal(true);
  };

  const createResume = async () => {
    if (!isConnected || !address) { 
      setTransactionStatus({ visible: true, status: "error", message: "Connect wallet first" });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return; 
    }
    
    if (!isInitialized) {
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "FHEVM not initialized" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return;
    }
    
    setCreatingResume(true);
    setTransactionStatus({ visible: true, status: "pending", message: "Creating resume with FHE..." });
    
    try {
      const contract = await getContractWithSigner();
      if (!contract) throw new Error("No contract with signer");
      
      const contributionValue = parseInt(newResumeData.contribution) || 0;
      const businessId = `resume-${Date.now()}`;
      
      const encryptedResult = await encrypt(contractAddress, address, contributionValue);
      
      const tx = await contract.createBusinessData(
        businessId,
        newResumeData.name,
        encryptedResult.encryptedData,
        encryptedResult.proof,
        parseInt(newResumeData.skill) || 0,
        parseInt(newResumeData.projects) || 0,
        newResumeData.description
      );
      
      setTransactionStatus({ visible: true, status: "pending", message: "Waiting for transaction..." });
      await tx.wait();
      
      addUserHistory(`Created resume: ${newResumeData.name}`);
      setTransactionStatus({ visible: true, status: "success", message: "Resume created!" });
      setTimeout(() => {
        setTransactionStatus({ visible: false, status: "pending", message: "" });
      }, 2000);
      
      await loadData();
      setShowCreateModal(false);
      setNewResumeData({ name: "", contribution: "", skill: "", projects: "", description: "" });
    } catch (e: any) {
      const errorMessage = e.message?.includes("user rejected transaction") 
        ? "Transaction rejected" 
        : "Submission failed: " + (e.message || "Unknown error");
      setTransactionStatus({ visible: true, status: "error", message: errorMessage });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
    } finally { 
      setCreatingResume(false); 
    }
  };

  const handleDecryptClick = async (resumeId: string) => {
    if (!isConnected) {
      setShowConnectPrompt(true);
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "Connect wallet to decrypt" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return null;
    }
    
    if (!isInitialized) {
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "FHEVM not initialized" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return null;
    }
    
    return await decryptData(resumeId);
  };

  const decryptData = async (businessId: string): Promise<number | null> => {
    if (!isConnected || !address) { 
      setTransactionStatus({ visible: true, status: "error", message: "Connect wallet first" });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return null; 
    }
    
    setIsDecrypting(true);
    try {
      const contractRead = await getContractReadOnly();
      if (!contractRead) return null;
      
      const businessData = await contractRead.getBusinessData(businessId);
      if (businessData.isVerified) {
        const storedValue = Number(businessData.decryptedValue) || 0;
        
        addUserHistory(`Decrypted verified: ${businessData.name}`);
        setTransactionStatus({ 
          visible: true, 
          status: "success", 
          message: "Already verified" 
        });
        setTimeout(() => {
          setTransactionStatus({ visible: false, status: "pending", message: "" });
        }, 2000);
        
        return storedValue;
      }
      
      const contractWrite = await getContractWithSigner();
      if (!contractWrite) return null;
      
      const encryptedValueHandle = await contractRead.getEncryptedValue(businessId);
      
      const result = await verifyDecryption(
        [encryptedValueHandle],
        contractAddress,
        (abiEncodedClearValues: string, decryptionProof: string) => 
          contractWrite.verifyDecryption(businessId, abiEncodedClearValues, decryptionProof)
      );
      
      setTransactionStatus({ visible: true, status: "pending", message: "Verifying..." });
      
      const clearValue = result.decryptionResult.clearValues[encryptedValueHandle];
      
      await loadData();
      addUserHistory(`Decrypted new: ${businessData.name}`);
      
      setTransactionStatus({ visible: true, status: "success", message: "Decrypted successfully!" });
      setTimeout(() => {
        setTransactionStatus({ visible: false, status: "pending", message: "" });
      }, 2000);
      
      return Number(clearValue);
      
    } catch (e: any) { 
      if (e.message?.includes("Data already verified")) {
        setTransactionStatus({ 
          visible: true, 
          status: "success", 
          message: "Already verified" 
        });
        setTimeout(() => {
          setTransactionStatus({ visible: false, status: "pending", message: "" });
        }, 2000);
        
        await loadData();
        return null;
      }
      
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "Decryption failed: " + (e.message || "Unknown error") 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return null; 
    } finally { 
      setIsDecrypting(false); 
    }
  };

  const addUserHistory = (action: string) => {
    setUserHistory(prev => [`${new Date().toLocaleTimeString()}: ${action}`, ...prev.slice(0, 9)]);
  };

  const handleCheckAvailability = async () => {
    try {
      const contract = await getContractReadOnly();
      if (!contract) return;
      
      const isAvailable = await contract.isAvailable();
      if (isAvailable) {
        setTransactionStatus({ 
          visible: true, 
          status: "success", 
          message: "Contract is available" 
        });
        setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 2000);
      }
    } catch (error) {
      console.error('Error checking availability:', error);
    }
  };

  if (loading) return (
    <div className="loading-screen">
      <div className="fhe-spinner"></div>
      <p>Loading encrypted resumes...</p>
    </div>
  );

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="logo">
          <h1>DevCvMasterFHE</h1>
          <p>Private On-chain Resume</p>
        </div>
        
        <div className="header-actions">
          <button 
            onClick={handleCreateClick} 
            className={`create-btn ${!isConnected || !isInitialized ? 'disabled' : ''}`}
          >
            + New Resume
          </button>
          <div className="wallet-connect-wrapper">
            <ConnectButton accountStatus="address" chainStatus="icon" showBalance={false}/>
          </div>
        </div>
      </header>
      
      {!isConnected && (
        <div className="connection-banner">
          <div className="banner-content">
            <span className="banner-icon">🔐</span>
            <div className="banner-text">
              <strong>Connect Wallet</strong> to initialize FHE SDK
            </div>
            <button 
              className="banner-close" 
              onClick={() => setShowConnectPrompt(false)}
            >
              ×
            </button>
          </div>
        </div>
      )}
      
      {showConnectPrompt && (
        <div className="modal-overlay">
          <div className="connect-prompt-modal">
            <div className="modal-header">
              <h2>Connect Wallet</h2>
              <button onClick={() => setShowConnectPrompt(false)} className="close-modal">&times;</button>
            </div>
            
            <div className="modal-body">
              <div className="connect-icon">🔐</div>
              <h3>Wallet Required</h3>
              <p>Connect wallet to use FHE features</p>
              
              <div className="connect-steps">
                <div className="step">
                  <div className="step-number">1</div>
                  <div className="step-content">
                    <h4>Connect Wallet</h4>
                    <p>Use button in top right</p>
                  </div>
                </div>
                
                <div className="step">
                  <div className="step-number">2</div>
                  <div className="step-content">
                    <h4>Initialize FHE</h4>
                    <p>FHEVM initializes automatically</p>
                  </div>
                </div>
              </div>
              
              <div className="wallet-connect-center">
                <ConnectButton accountStatus="address" chainStatus="icon" showBalance={false}/>
              </div>
            </div>
            
            <div className="modal-footer">
              <button onClick={() => setShowConnectPrompt(false)} className="cancel-btn">Cancel</button>
            </div>
          </div>
        </div>
      )}
      
      <div className="main-content-container">
        <div className="dashboard-section">
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon">📊</div>
              <div className="stat-content">
                <h3>Total Resumes</h3>
                <div className="stat-value">{stats.total}</div>
              </div>
            </div>
            
            <div className="stat-card">
              <div className="stat-icon">✅</div>
              <div className="stat-content">
                <h3>Verified</h3>
                <div className="stat-value">{stats.verified}/{stats.total}</div>
              </div>
            </div>
            
            <div className="stat-card">
              <div className="stat-icon">⚡</div>
              <div className="stat-content">
                <h3>Avg Skill</h3>
                <div className="stat-value">{stats.avgSkill.toFixed(1)}/10</div>
              </div>
            </div>
          </div>
          
          <div className="search-filter">
            <div className="search-box">
              <input 
                type="text" 
                placeholder="Search resumes..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="filter-options">
              <label className="filter-checkbox">
                <input 
                  type="checkbox" 
                  checked={filterVerified}
                  onChange={(e) => setFilterVerified(e.target.checked)}
                />
                Show Verified Only
              </label>
              <button onClick={handleCheckAvailability} className="availability-btn">
                Check Contract
              </button>
              <button onClick={loadData} className="refresh-btn">
                {isRefreshing ? "Refreshing..." : "Refresh"}
              </button>
            </div>
          </div>
        </div>
        
        <div className="content-grid">
          <div className="resumes-section">
            <div className="section-header">
              <h2>Developer Resumes</h2>
              <div className="section-actions">
                <button 
                  onClick={handleCreateClick} 
                  className={`create-btn small ${!isConnected || !isInitialized ? 'disabled' : ''}`}
                >
                  + New
                </button>
              </div>
            </div>
            
            {!isConnected && (
              <div className="view-only-notice">
                <div className="notice-icon">👀</div>
                <div className="notice-content">
                  <h4>View Only Mode</h4>
                  <p>Connect wallet to create and decrypt resumes</p>
                </div>
              </div>
            )}
            
            <div className="resumes-list">
              {filteredResumes.length === 0 ? (
                <div className="no-resumes">
                  <p>No resumes found</p>
                  <button 
                    className={`create-btn ${!isConnected || !isInitialized ? 'disabled' : ''}`}
                    onClick={handleCreateClick}
                  >
                    {!isConnected ? "Connect to Create" : "Create First Resume"}
                  </button>
                </div>
              ) : filteredResumes.map((resume, index) => (
                <div 
                  className={`resume-item ${selectedResume?.id === resume.id ? "selected" : ""} ${resume.isVerified ? "verified" : ""}`} 
                  key={index}
                  onClick={() => {
                    setSelectedResume(resume);
                    setDecryptedValue(null);
                  }}
                >
                  <div className="resume-header">
                    <div className="resume-title">{resume.name}</div>
                    <div className="resume-badge">
                      {resume.isVerified ? "✅ Verified" : "🔒 Encrypted"}
                    </div>
                  </div>
                  <div className="resume-meta">
                    <span>Skill: {resume.publicSkill}/10</span>
                    <span>Projects: {resume.publicProjects}</span>
                  </div>
                  <div className="resume-description">{resume.description}</div>
                  <div className="resume-footer">
                    <span className="creator">Creator: {resume.creator.substring(0, 6)}...{resume.creator.substring(38)}</span>
                    {resume.isVerified && resume.decryptedValue && (
                      <span className="decrypted-value">Contributions: {resume.decryptedValue}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
          
          <div className="right-panel">
            {selectedResume ? (
              <div className="detail-panel">
                <div className="panel-header">
                  <h3>Resume Details</h3>
                  <button onClick={() => setSelectedResume(null)} className="close-btn">&times;</button>
                </div>
                
                <div className="panel-content">
                  <div className="detail-item">
                    <label>Name:</label>
                    <div className="value">{selectedResume.name}</div>
                  </div>
                  
                  <div className="detail-item">
                    <label>Description:</label>
                    <div className="value">{selectedResume.description}</div>
                  </div>
                  
                  <div className="detail-row">
                    <div className="detail-item">
                      <label>Public Skill:</label>
                      <div className="value">{selectedResume.publicSkill}/10</div>
                    </div>
                    
                    <div className="detail-item">
                      <label>Public Projects:</label>
                      <div className="value">{selectedResume.publicProjects}</div>
                    </div>
                  </div>
                  
                  <div className="detail-item">
                    <label>Encrypted Contributions:</label>
                    <div className="value encrypted">
                      {selectedResume.isVerified && selectedResume.decryptedValue ? 
                        `${selectedResume.decryptedValue} ✅` : 
                        "🔒 FHE Encrypted Integer"
                      }
                    </div>
                    {!isConnected ? (
                      <button className="decrypt-btn disabled">
                        Connect to Decrypt
                      </button>
                    ) : !isInitialized ? (
                      <button className="decrypt-btn disabled">
                        Initializing...
                      </button>
                    ) : (
                      <button 
                        className={`decrypt-btn ${selectedResume.isVerified ? 'verified' : ''}`}
                        onClick={async () => {
                          const value = await handleDecryptClick(selectedResume.id);
                          if (value !== null) setDecryptedValue(value);
                        }}
                        disabled={isDecrypting}
                      >
                        {isDecrypting ? "Decrypting..." : 
                         selectedResume.isVerified ? "✅ Verified" : 
                         "🔓 Decrypt"}
                      </button>
                    )}
                  </div>
                  
                  <div className="fhe-process">
                    <h4>FHE Process</h4>
                    <div className="process-steps">
                      <div className="step">
                        <div className="step-icon">1</div>
                        <div className="step-text">Integer encrypted with FHE</div>
                      </div>
                      <div className="step">
                        <div className="step-icon">2</div>
                        <div className="step-text">Stored on-chain privately</div>
                      </div>
                      <div className="step">
                        <div className="step-icon">3</div>
                        <div className="step-text">Decrypted with proof</div>
                      </div>
                      <div className="step">
                        <div className="step-icon">4</div>
                        <div className="step-text">Verified on-chain</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="detail-panel">
                <div className="panel-header">
                  <h3>User History</h3>
                </div>
                
                <div className="panel-content">
                  <div className="history-list">
                    {userHistory.length === 0 ? (
                      <div className="empty-history">No recent actions</div>
                    ) : userHistory.map((item, index) => (
                      <div className="history-item" key={index}>
                        {item}
                      </div>
                    ))}
                  </div>
                  
                  <div className="info-section">
                    <h4>About FHE Resumes</h4>
                    <p>Resumes store contribution counts encrypted with FHE. Only the creator can decrypt and verify the actual value.</p>
                    <div className="info-points">
                      <div className="point">🔐 Contributions encrypted</div>
                      <div className="point">✅ Public skills visible</div>
                      <div className="point">⚡ On-chain verification</div>
                      <div className="point">🔑 Owner-controlled decryption</div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      
      {showCreateModal && (
        <div className="modal-overlay">
          <div className="create-resume-modal">
            <div className="modal-header">
              <h2>New Private Resume</h2>
              <button onClick={() => setShowCreateModal(false)} className="close-modal">&times;</button>
            </div>
            
            <div className="modal-body">
              <div className="fhe-notice">
                <strong>FHE 🔐 Encryption</strong>
                <p>Contributions encrypted, skills and projects are public</p>
              </div>
              
              <div className="form-group">
                <label>Developer Name *</label>
                <input 
                  type="text" 
                  value={newResumeData.name} 
                  onChange={(e) => setNewResumeData({...newResumeData, name: e.target.value})} 
                  placeholder="Your name..." 
                />
              </div>
              
              <div className="form-group">
                <label>GitHub Contributions (Integer) *</label>
                <input 
                  type="number" 
                  value={newResumeData.contribution} 
                  onChange={(e) => setNewResumeData({...newResumeData, contribution: e.target.value})} 
                  placeholder="Number of contributions..." 
                  step="1"
                  min="0"
                />
                <div className="data-type-label">FHE Encrypted</div>
              </div>
              
              <div className="form-row">
                <div className="form-group">
                  <label>Skill Level (1-10)</label>
                  <input 
                    type="number" 
                    min="1" 
                    max="10" 
                    value={newResumeData.skill} 
                    onChange={(e) => setNewResumeData({...newResumeData, skill: e.target.value})} 
                    placeholder="1-10" 
                  />
                  <div className="data-type-label">Public</div>
                </div>
                
                <div className="form-group">
                  <label>Projects Count</label>
                  <input 
                    type="number" 
                    value={newResumeData.projects} 
                    onChange={(e) => setNewResumeData({...newResumeData, projects: e.target.value})} 
                    placeholder="Number of projects..." 
                    step="1"
                    min="0"
                  />
                  <div className="data-type-label">Public</div>
                </div>
              </div>
              
              <div className="form-group">
                <label>Description</label>
                <input 
                  type="text" 
                  value={newResumeData.description} 
                  onChange={(e) => setNewResumeData({...newResumeData, description: e.target.value})} 
                  placeholder="Short description..." 
                />
              </div>
            </div>
            
            <div className="modal-footer">
              <button onClick={() => setShowCreateModal(false)} className="cancel-btn">Cancel</button>
              <button 
                onClick={createResume} 
                disabled={creatingResume || isEncrypting || !newResumeData.name || !newResumeData.contribution} 
                className="submit-btn"
              >
                {creatingResume || isEncrypting ? "Encrypting..." : "Create Resume"}
              </button>
            </div>
          </div>
        </div>
      )}
      
      {transactionStatus.visible && (
        <div className="transaction-modal">
          <div className="transaction-content">
            <div className={`transaction-icon ${transactionStatus.status}`}>
              {transactionStatus.status === "pending" && <div className="fhe-spinner"></div>}
              {transactionStatus.status === "success" && <div className="success-icon">✓</div>}
              {transactionStatus.status === "error" && <div className="error-icon">✗</div>}
            </div>
            <div className="transaction-message">{transactionStatus.message}</div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;