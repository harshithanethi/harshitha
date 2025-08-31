const express = require('express');
const cors = require('cors');
const { ethers } = require('ethers');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('frontend'));
app.get("/", (req, res) => {
    res.send("Server is running");
});
app.listen(PORT, () => {
    console.log(`Server listening http://localhost:${PORT}`);
});

// Contract configuration
const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS || 'YOUR_CONTRACT_ADDRESS_HERE';
const PRIVATE_KEY = process.env.PRIVATE_KEY;
const RPC_URL = process.env.RPC_URL || 'https://api.avax-test.network/ext/bc/C/rpc';

// Contract ABI (simplified for gasless functions)
const CONTRACT_ABI = [
    "function participateInSurveyGasless(uint256 surveyId, string[] answers, address participant, bytes signature) external",
    "function withdrawRewardsGasless(address participant, bytes signature) external",
    "function getNonce(address user) external view returns (uint256)",
    "function getUserRewards(address user) external view returns (uint256)",
    "function getDomainSeparator() external view returns (bytes32)"
];

// Initialize provider and signer
const provider = new ethers.providers.JsonRpcProvider(RPC_URL);
const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, wallet);

// EIP-712 Domain
const DOMAIN = {
    name: 'SurveyRewards',
    version: '1.0.0',
    chainId: 43113, // Avalanche Fuji testnet
    verifyingContract: CONTRACT_ADDRESS
};

// Types for EIP-712
const PARTICIPATE_TYPES = {
    ParticipateInSurvey: [
        { name: 'surveyId', type: 'uint256' },
        { name: 'answers', type: 'string[]' },
        { name: 'nonce', type: 'uint256' }
    ]
};

const WITHDRAW_TYPES = {
    WithdrawRewards: [
        { name: 'participant', type: 'address' },
        { name: 'amount', type: 'uint256' },
        { name: 'nonce', type: 'uint256' }
    ]
};

// Routes
app.get('/', (req, res) => {
    res.sendFile(__dirname + '/frontend/index.html');
});

// Get user nonce
app.get('/api/nonce/:address', async (req, res) => {
    try {
        const { address } = req.params;
        const nonce = await contract.getNonce(address);
        res.json({ nonce: nonce.toString() });
    } catch (error) {
        console.error('Error getting nonce:', error);
        res.status(500).json({ error: error.message });
    }
});

// Get user rewards
app.get('/api/rewards/:address', async (req, res) => {
    try {
        const { address } = req.params;
        const rewards = await contract.getUserRewards(address);
        res.json({ rewards: ethers.utils.formatEther(rewards) });
    } catch (error) {
        console.error('Error getting rewards:', error);
        res.status(500).json({ error: error.message });
    }
});

// Get domain separator
app.get('/api/domain-separator', async (req, res) => {
    try {
        const domainSeparator = await contract.getDomainSeparator();
        res.json({ domainSeparator });
    } catch (error) {
        console.error('Error getting domain separator:', error);
        res.status(500).json({ error: error.message });
    }
});

// Relay gasless survey participation
app.post('/api/relay/participate', async (req, res) => {
    try {
        const { surveyId, answers, participant, signature } = req.body;
        
        if (!surveyId || !answers || !participant || !signature) {
            return res.status(400).json({ error: 'Missing required parameters' });
        }

        // Verify signature
        const nonce = await contract.getNonce(participant);
        const message = {
            surveyId: surveyId,
            answers: answers,
            nonce: nonce.toString()
        };

        const recoveredAddress = ethers.utils.verifyTypedData(
            DOMAIN,
            PARTICIPATE_TYPES,
            message,
            signature
        );

        if (recoveredAddress.toLowerCase() !== participant.toLowerCase()) {
            return res.status(400).json({ error: 'Invalid signature' });
        }

        // Relay the transaction
        const tx = await contract.participateInSurveyGasless(
            surveyId,
            answers,
            participant,
            signature
        );

        await tx.wait();

        res.json({ 
            success: true, 
            txHash: tx.hash,
            message: 'Survey participation relayed successfully'
        });

    } catch (error) {
        console.error('Error relaying participation:', error);
        res.status(500).json({ error: error.message });
    }
});

// Relay gasless reward withdrawal
app.post('/api/relay/withdraw', async (req, res) => {
    try {
        const { participant, signature } = req.body;
        
        if (!participant || !signature) {
            return res.status(400).json({ error: 'Missing required parameters' });
        }

        // Get current rewards and nonce
        const rewards = await contract.getUserRewards(participant);
        const nonce = await contract.getNonce(participant);

        if (rewards.isZero()) {
            return res.status(400).json({ error: 'No rewards to withdraw' });
        }

        // Verify signature
        const message = {
            participant: participant,
            amount: rewards.toString(),
            nonce: nonce.toString()
        };

        const recoveredAddress = ethers.utils.verifyTypedData(
            DOMAIN,
            WITHDRAW_TYPES,
            message,
            signature
        );

        if (recoveredAddress.toLowerCase() !== participant.toLowerCase()) {
            return res.status(400).json({ error: 'Invalid signature' });
        }

        // Relay the transaction
        const tx = await contract.withdrawRewardsGasless(
            participant,
            signature
        );

        await tx.wait();

        res.json({ 
            success: true, 
            txHash: tx.hash,
            amount: ethers.utils.formatEther(rewards),
            message: 'Reward withdrawal relayed successfully'
        });

    } catch (error) {
        console.error('Error relaying withdrawal:', error);
        res.status(500).json({ error: error.message });
    }
});

// Health check
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'healthy', 
        network: 'Avalanche Fuji Testnet',
        contract: CONTRACT_ADDRESS,
        gasless: true
    });
});

// Error handling middleware
app.use((error, req, res, next) => {
    console.error('Unhandled error:', error);
    res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 SurveyRewards Gasless Server running on port ${PORT}`);
    console.log(`📡 Network: Avalanche Fuji Testnet`);
    console.log(`🔗 Contract: ${CONTRACT_ADDRESS}`);
    console.log(`⚡ Gasless: Enabled`);
    console.log(`🌐 Frontend: http://localhost:${PORT}`);
});

module.exports = app;