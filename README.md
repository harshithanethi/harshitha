# SurveyRewards - Gasless Survey Platform

A decentralized survey platform built on Avalanche with 0xGasless integration, allowing users to create surveys, participate, and earn rewards without paying gas fees.

## 🌟 Features

- **Zero Gas Fees**: Powered by 0xGasless technology
- **Survey Creation**: Create custom surveys with multiple question types
- **Time-based Rewards**: Set time limits and distribute rewards automatically
- **AVAX Rewards**: Earn and withdraw AVAX directly to your wallet
- **MetaMask Integration**: Seamless wallet connection
- **Avalanche Fuji Testnet**: Fast and cost-effective blockchain
- **Modern UI**: Beautiful, responsive interface similar to LimeSurvey

## 🚀 Quick Start

### Prerequisites

- Node.js (v16 or higher)
- MetaMask wallet
- Avalanche Fuji testnet AVAX (get from [faucet](https://faucet.avax.network/))

### Installation

1. **Clone and install dependencies**
   ```bash
   cd harshitha
   npm install
   ```

2. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` with your configuration:
   ```env
   RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
   CHAIN_ID=43113
   CONTRACT_ADDRESS=YOUR_DEPLOYED_CONTRACT_ADDRESS_HERE
   PRIVATE_KEY=YOUR_PRIVATE_KEY_HERE
   SNOWTRACE_API_KEY=YOUR_SNOWTRACE_API_KEY_HERE
   PORT=3000
   ```

3. **Deploy the smart contract**
   ```bash
   npm run deploy:fuji
   ```

4. **Update contract addresses**
   - Copy the deployed contract address
   - Update `CONTRACT_ADDRESS` in `server.js`
   - Update `CONTRACT_ADDRESS` in `frontend/index.html`

5. **Start the application**
   ```bash
   npm start
   ```

6. **Access the application**
   - Open http://localhost:3000
   - Connect your MetaMask wallet
   - Switch to Avalanche Fuji testnet

## 📋 How It Works

### Survey Creation
1. Connect your MetaMask wallet
2. Navigate to "Create Survey" tab
3. Fill in survey details and add questions
4. Set reward amount in AVAX
5. Set start time and duration
6. Submit (requires gas for creation)

### Survey Participation (Gasless)
1. Browse available surveys
2. Click "Participate (Gasless)"
3. Answer survey questions
4. Sign the transaction (no gas fees)
5. Earn rewards automatically

### Reward Withdrawal (Gasless)
1. Check your rewards in "My Rewards" tab
2. Click "Withdraw All Rewards (Gasless)"
3. Sign the transaction (no gas fees)
4. Receive AVAX directly to your wallet

## 🔧 Technical Architecture

### Smart Contract (`SurveyRewards.sol`)
- **EIP-712 Signatures**: Secure gasless transactions
- **Nonce Management**: Prevents replay attacks
- **Reward Distribution**: Automatic AVAX distribution
- **Time-based Logic**: Survey scheduling and completion

### Backend Server (`server.js`)
- **Relay Server**: Handles gasless transaction relaying
- **Signature Verification**: Validates EIP-712 signatures
- **API Endpoints**: RESTful API for frontend integration
- **Error Handling**: Comprehensive error management

### Frontend (`index.html`)
- **MetaMask Integration**: Wallet connection and signing
- **Modern UI**: Responsive design with beautiful animations
- **Real-time Updates**: Live survey and reward updates
- **Gasless UX**: Seamless transaction experience

## 🛠 Development

### Available Scripts

```bash
# Compile contracts
npm run compile

# Run tests
npm run test

# Deploy to Fuji testnet
npm run deploy:fuji

# Start development server
npm start

# Verify contract on Snowtrace
npm run verify
```

### Project Structure

```
harshitha/
├── contracts/
│   └── PollingRewards.sol      # Main smart contract
├── frontend/
│   └── index.html              # Web application
├── scripts/
│   └── deploy.js               # Deployment script
├── test/
│   └── PollingRewards.test.js  # Contract tests
├── server.js                   # Backend server
├── hardhat.config.js           # Hardhat configuration
└── package.json                # Dependencies
```

## 🔒 Security Features

- **EIP-712 Signatures**: Secure message signing
- **Nonce Protection**: Prevents replay attacks
- **Reentrancy Guards**: Protects against reentrancy attacks
- **Access Control**: Owner-only functions
- **Input Validation**: Comprehensive parameter validation

## 🌐 Network Configuration

### Avalanche Fuji Testnet
- **Chain ID**: 43113
- **RPC URL**: https://api.avax-test.network/ext/bc/C/rpc
- **Explorer**: https://testnet.snowtrace.io/
- **Faucet**: https://faucet.avax.network/

### MetaMask Setup
1. Open MetaMask
2. Add Network:
   - Network Name: Avalanche Fuji Testnet
   - RPC URL: https://api.avax-test.network/ext/bc/C/rpc
   - Chain ID: 43113
   - Currency Symbol: AVAX
   - Block Explorer: https://testnet.snowtrace.io/

## 💰 Gasless Technology

This platform uses 0xGasless technology to eliminate gas fees for users:

1. **User Signs Message**: User signs an EIP-712 message
2. **Relay Server**: Backend server receives the signature
3. **Transaction Relay**: Server submits the transaction
4. **Gas Coverage**: Server pays for gas fees
5. **User Benefits**: Users interact without gas costs

## 🎯 Use Cases

- **Market Research**: Conduct surveys for product feedback
- **Academic Research**: Collect data for studies
- **Community Polls**: Engage community members
- **Customer Feedback**: Gather customer insights
- **Event Planning**: Survey attendees for preferences

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

- **Documentation**: Check this README
- **Issues**: Create GitHub issues
- **Discussions**: Use GitHub discussions

## 🔮 Future Enhancements

- [ ] Multiple question types (file upload, matrix)
- [ ] Survey templates
- [ ] Advanced analytics
- [ ] Mobile app
- [ ] Multi-chain support
- [ ] NFT rewards
- [ ] Social features

---

**Built with ❤️ on Avalanche**
