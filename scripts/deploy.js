const hre = require("hardhat");

async function main() {
  console.log("🚀 Deploying SurveyRewards contract...");

  // Deploy the SurveyRewards contract
  const SurveyRewards = await hre.ethers.getContractFactory("SurveyRewards");
  const surveyRewards = await SurveyRewards.deploy();

  await surveyRewards.deployed();

  console.log("✅ SurveyRewards deployed to:", surveyRewards.address);
  console.log("📡 Network:", hre.network.name);
  console.log("🔗 Contract Address:", surveyRewards.address);
  console.log("⚡ Gasless: Enabled");
  console.log("🌐 Frontend URL: http://localhost:3000");

  // Verify the contract on Snowtrace (Avalanche Fuji testnet)
  if (hre.network.name === "fuji") {
    console.log("🔍 Verifying contract on Snowtrace...");
    try {
      await hre.run("verify:verify", {
        address: surveyRewards.address,
        constructorArguments: [],
      });
      console.log("✅ Contract verified on Snowtrace");
    } catch (error) {
      console.log("⚠️ Verification failed:", error.message);
    }
  }

  // Save deployment info
  const deploymentInfo = {
    network: hre.network.name,
    contractAddress: surveyRewards.address,
    deployer: await surveyRewards.signer.getAddress(),
    timestamp: new Date().toISOString(),
    gasless: true,
    features: [
      "Survey Creation",
      "Gasless Participation",
      "Gasless Withdrawal",
      "AVAX Rewards",
      "Time-based Surveys",
      "MetaMask Integration"
    ]
  };

  console.log("\n📋 Deployment Summary:");
  console.log(JSON.stringify(deploymentInfo, null, 2));

  // Instructions for setup
  console.log("\n🔧 Setup Instructions:");
  console.log("1. Update CONTRACT_ADDRESS in server.js with:", surveyRewards.address);
  console.log("2. Update CONTRACT_ADDRESS in frontend/index.html with:", surveyRewards.address);
  console.log("3. Set PRIVATE_KEY in .env file for the relay server");
  console.log("4. Run: npm start");
  console.log("5. Visit: http://localhost:3000");

  return surveyRewards.address;
}

main()
  .then((address) => {
    console.log("\n🎉 Deployment completed successfully!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });
