const { ethers } = require("hardhat");

async function main() {
  console.log("PollingRewards Contract Interaction Demo\n");

  // Get signers
  const [owner, organizer, voter1, voter2, voter3] = await ethers.getSigners();
  
  console.log("Deploying contracts...");
  
  // Deploy mock token
  const MockToken = await ethers.getContractFactory("MockERC20");
  const rewardToken = await MockToken.deploy("Poll Reward Token", "PRT");
  await rewardToken.deployed();
  console.log("Mock Token deployed to:", rewardToken.address);

  // Deploy PollingRewards contract
  const PollingRewards = await ethers.getContractFactory("PollingRewards");
  const pollingRewards = await PollingRewards.deploy();
  await pollingRewards.deployed();
  console.log("PollingRewards deployed to:", pollingRewards.address);

  // Mint tokens to organizer
  await rewardToken.mint(organizer.address, ethers.utils.parseEther("1000"));
  console.log("Minted 1000 tokens to organizer");

  console.log("\n=== Creating a Poll ===");
  
  // Create a poll
  const title = "Favorite Programming Language";
  const description = "Vote for your favorite programming language";
  const options = ["JavaScript", "Python", "Solidity", "Rust"];
  const rewardAmount = ethers.utils.parseEther("100");
  const startTime = Math.floor(Date.now() / 1000) + 60; // Start in 1 minute
  const duration = 3600; // 1 hour

  // Approve tokens
  await rewardToken.connect(organizer).approve(pollingRewards.address, rewardAmount);
  console.log("Approved tokens for poll creation");

  // Create poll
  const tx = await pollingRewards.connect(organizer).createPoll(
    title,
    description,
    options,
    rewardAmount,
    rewardToken.address,
    startTime,
    duration
  );
  await tx.wait();
  console.log("Poll created successfully!");

  const pollId = 1;
  console.log("Poll ID:", pollId);

  console.log("\n=== Poll Details ===");
  console.log("Title:", title);
  console.log("Description:", description);
  console.log("Options:", options);
  console.log("Reward Amount:", ethers.utils.formatEther(rewardAmount), "tokens");
  console.log("Start Time:", new Date(startTime * 1000).toLocaleString());
  console.log("End Time:", new Date((startTime + duration) * 1000).toLocaleString());

  console.log("\n=== Waiting for poll to start... ===");
  
  // Wait for poll to start
  await ethers.provider.send("evm_increaseTime", [61]);
  await ethers.provider.send("evm_mine");
  console.log("Poll is now active!");

  console.log("\n=== Voting ===");
  
  // Vote
  await pollingRewards.connect(voter1).vote(pollId, 0); // JavaScript
  console.log("Voter 1 voted for JavaScript");
  
  await pollingRewards.connect(voter2).vote(pollId, 1); // Python
  console.log("Voter 2 voted for Python");
  
  await pollingRewards.connect(voter3).vote(pollId, 0); // JavaScript
  console.log("Voter 3 voted for JavaScript");

  console.log("\n=== Vote Results ===");
  for (let i = 0; i < options.length; i++) {
    const [optionText, voteCount] = await pollingRewards.getPollOption(pollId, i);
    console.log(`${optionText}: ${voteCount} votes`);
  }

  console.log("\n=== Waiting for poll to end... ===");
  
  // Wait for poll to end
  await ethers.provider.send("evm_increaseTime", [3600]);
  await ethers.provider.send("evm_mine");
  console.log("Poll has ended!");

  console.log("\n=== Completing Poll ===");
  
  // Complete poll
  const completeTx = await pollingRewards.connect(organizer).completePoll(pollId);
  await completeTx.wait();
  console.log("Poll completed successfully!");

  console.log("\n=== Final Results ===");
  console.log("Total polls created:", await pollingRewards.getTotalPolls());
  console.log("Poll is completed!");

  console.log("\n=== Demo Completed ===");
  console.log("Contract addresses:");
  console.log("PollingRewards:", pollingRewards.address);
  console.log("Reward Token:", rewardToken.address);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
