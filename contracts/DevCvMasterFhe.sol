pragma solidity ^0.8.24;

import { FHE, euint32, externalEuint32 } from "@fhevm/solidity/lib/FHE.sol";
import { ZamaEthereumConfig } from "@fhevm/solidity/config/ZamaConfig.sol";

contract DevCvMasterFhe is ZamaEthereumConfig {
    
    struct DeveloperProfile {
        string encryptedGithubId;       
        euint32 encryptedContributionScore; 
        uint256 publicProjectCount;      
        uint256 publicStarCount;        
        string encryptedSkills;         
        address creator;                
        uint256 timestamp;              
        uint32 decryptedContributionScore; 
        bool isVerified; 
    }
    

    mapping(string => DeveloperProfile) public developerProfiles;
    
    string[] public profileIds;
    
    event ProfileCreated(string indexed profileId, address indexed creator);
    event VerificationCompleted(string indexed profileId, uint32 decryptedScore);
    
    constructor() ZamaEthereumConfig() {
    }
    
    function createDeveloperProfile(
        string calldata profileId,
        string calldata encryptedGithubId,
        externalEuint32 encryptedContributionScore,
        bytes calldata inputProof,
        uint256 publicProjectCount,
        uint256 publicStarCount,
        string calldata encryptedSkills
    ) external {
        require(bytes(developerProfiles[profileId].encryptedGithubId).length == 0, "Profile already exists");
        
        require(FHE.isInitialized(FHE.fromExternal(encryptedContributionScore, inputProof)), "Invalid encrypted score");
        
        developerProfiles[profileId] = DeveloperProfile({
            encryptedGithubId: encryptedGithubId,
            encryptedContributionScore: FHE.fromExternal(encryptedContributionScore, inputProof),
            publicProjectCount: publicProjectCount,
            publicStarCount: publicStarCount,
            encryptedSkills: encryptedSkills,
            creator: msg.sender,
            timestamp: block.timestamp,
            decryptedContributionScore: 0,
            isVerified: false
        });
        
        FHE.allowThis(developerProfiles[profileId].encryptedContributionScore);
        
        FHE.makePubliclyDecryptable(developerProfiles[profileId].encryptedContributionScore);
        
        profileIds.push(profileId);
        
        emit ProfileCreated(profileId, msg.sender);
    }
    
    function verifyContributionScore(
        string calldata profileId, 
        bytes memory abiEncodedClearScore,
        bytes memory decryptionProof
    ) external {
        require(bytes(developerProfiles[profileId].encryptedGithubId).length > 0, "Profile does not exist");
        require(!developerProfiles[profileId].isVerified, "Score already verified");
        
        bytes32[] memory cts = new bytes32[](1);
        cts[0] = FHE.toBytes32(developerProfiles[profileId].encryptedContributionScore);
        
        FHE.checkSignatures(cts, abiEncodedClearScore, decryptionProof);
        
        uint32 decodedScore = abi.decode(abiEncodedClearScore, (uint32));
        
        developerProfiles[profileId].decryptedContributionScore = decodedScore;
        developerProfiles[profileId].isVerified = true;
        
        emit VerificationCompleted(profileId, decodedScore);
    }
    
    function getEncryptedScore(string calldata profileId) external view returns (euint32) {
        require(bytes(developerProfiles[profileId].encryptedGithubId).length > 0, "Profile does not exist");
        return developerProfiles[profileId].encryptedContributionScore;
    }
    
    function getDeveloperProfile(string calldata profileId) external view returns (
        string memory encryptedGithubId,
        uint256 publicProjectCount,
        uint256 publicStarCount,
        string memory encryptedSkills,
        address creator,
        uint256 timestamp,
        bool isVerified,
        uint32 decryptedContributionScore
    ) {
        require(bytes(developerProfiles[profileId].encryptedGithubId).length > 0, "Profile does not exist");
        DeveloperProfile storage profile = developerProfiles[profileId];
        
        return (
            profile.encryptedGithubId,
            profile.publicProjectCount,
            profile.publicStarCount,
            profile.encryptedSkills,
            profile.creator,
            profile.timestamp,
            profile.isVerified,
            profile.decryptedContributionScore
        );
    }
    
    function getAllProfileIds() external view returns (string[] memory) {
        return profileIds;
    }
    
    function isAvailable() public pure returns (bool) {
        return true;
    }
}