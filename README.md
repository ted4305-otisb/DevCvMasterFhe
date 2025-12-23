# Private On-chain Resume Mastery for Devs

DevCvMasterFhe is a cutting-edge solution designed to revolutionize how developers showcase their skills and contributions while maintaining privacy. Leveraging **Zama's Fully Homomorphic Encryption (FHE) technology**, this project enables users to prove their achievements and abilities on-chain without exposing sensitive identification information.

## The Problem We Address

In the digital age, developers face significant challenges in presenting their qualifications while ensuring their privacy. Traditional resumes and online profiles often expose sensitive personal information, including IDs and contact details, making it difficult for individuals to maintain confidentiality in a competitive job market. Additionally, validating skills based on contributions, such as GitHub repositories, can be tedious and vulnerable to misrepresentation.

## How FHE Provides the Solution

With the integration of **Zama's open-source FHE libraries**, including Concrete and TFHE-rs, this project empowers users to securely confirm their GitHub contributions and coding competencies without revealing any identifiable information. By utilizing FHE, the platform processes sensitive data while keeping it encrypted, allowing for verifiable assertions of skills and accomplishments to be made without compromising user identities.

## Core Features

- **Encrypted Library Contribution Verification:** Easily validate contributions to open-source libraries without revealing personal data.
- **FHE Skill Level Assessment:** Assess and display coding skill levels based on contributions processed through FHE.
- **Privacy-Preserving Achievement NFTs:** Create non-fungible tokens (NFTs) that signify accomplishments while ensuring anonymity.
- **Anonymous Communication Portal:** Engage in discussions with potential employers or peers without exposing your identity.

## Technology Stack

- **Zama SDK** (Concrete, TFHE-rs)
- **Node.js**
- **Hardhat/Foundry**
- **Solidity**

## Directory Structure

Here’s the layout of the project's file structure:
DevCvMasterFhe
│
├── contracts
│   └── DevCvMasterFhe.sol
│
├── src
│   ├── index.js
│   └── utils.js
│
├── test
│   └── DevCvMasterFhe.test.js
│
├── README.md
└── package.json

## Installation Instructions

To get started with DevCvMasterFhe, follow these steps after downloading the project:

1. **Ensure that Node.js is installed** on your machine. You can verify your installation by running:bash
   node -v

2. **Install Hardhat or Foundry** for compiling and deploying Smart Contracts.
   For example, with Hardhat:bash
   npm install --save-dev hardhat

3. **Navigate into the project directory** and install necessary dependencies:bash
   npm install

This command will fetch the Zama FHE libraries required for our application.

## Build & Run Guide

Once you have set everything up, you can build and test the project using the following commands:

1. **Compile the contracts**:bash
   npx hardhat compile

2. **Run the tests to ensure everything works correctly**:bash
   npx hardhat test

3. **Deploy the smart contracts** (make sure you're on the right network):bash
   npx hardhat run scripts/deploy.js

## Code Example

Here’s a simple demonstration of how to verify a GitHub contribution using our platform:javascript
const { verifyContribution } = require('./utils');

const main = async () => {
    const userId = 'encryptedUserId'; // Assume it has been securely fetched
    const contributionData = {
        repo: 'awesome-library',
        contributions: 50,
    };
    
    try {
        const verificationResult = await verifyContribution(userId, contributionData);
        console.log(`Verification Successful: ${verificationResult}`);
    } catch (error) {
        console.error(`Error verifying contribution: ${error.message}`);
    }
};

main();

## Acknowledgements

This project is **Powered by Zama**. We extend our heartfelt gratitude to the Zama team for their pioneering work in developing the groundbreaking FHE technology and their commitment to making confidential blockchain applications a reality. Your open-source tools have been invaluable in our quest to maintain privacy while showcasing individual developer talents on the blockchain.

---
Together, let’s embrace the future of privacy in the tech industry with DevCvMasterFhe!