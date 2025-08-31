const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("PollingRewards", function () {
  let PollingRewards;
  let pollingRewards;
  let owner;
  let organizer;
  let voter1;
  let voter2;
  let voter3;
  let rewardToken;

  beforeEach(async function () {
    [owner, organizer, voter1, voter2, voter3] = await ethers.getSigners();

    // Deploy a mock ERC20 token for testing
    const MockToken = await ethers.getContractFactory("MockERC20");
    rewardToken = await MockToken.deploy("Test Token", "TEST");
    await rewardToken.deployed();

    // Mint some tokens to the organizer
    await rewardToken.mint(organizer.address, ethers.utils.parseEther("1000"));

    // Deploy the PollingRewards contract
    PollingRewards = await ethers.getContractFactory("PollingRewards");
    pollingRewards = await PollingRewards.deploy();
    await pollingRewards.deployed();
  });

  describe("Deployment", function () {
    it("Should set the right owner", async function () {
      expect(await pollingRewards.owner()).to.equal(owner.address);
    });
  });

  describe("Poll Creation", function () {
    it("Should create a poll successfully", async function () {
      const title = "Test Poll";
      const description = "This is a test poll";
      const options = ["Option 1", "Option 2", "Option 3"];
      const rewardAmount = ethers.utils.parseEther("100");
      const startTime = Math.floor(Date.now() / 1000) + 60; // 1 minute from now
      const duration = 3600; // 1 hour

      // Approve tokens
      await rewardToken.connect(organizer).approve(pollingRewards.address, rewardAmount);

      await expect(
        pollingRewards.connect(organizer).createPoll(
          title,
          description,
          options,
          rewardAmount,
          rewardToken.address,
          startTime,
          duration
        )
      ).to.emit(pollingRewards, "PollCreated");

      expect(await pollingRewards.getTotalPolls()).to.equal(1);
    });

    it("Should fail if title is empty", async function () {
      const options = ["Option 1", "Option 2"];
      const rewardAmount = ethers.utils.parseEther("100");
      const startTime = Math.floor(Date.now() / 1000) + 60;
      const duration = 3600;

      await rewardToken.connect(organizer).approve(pollingRewards.address, rewardAmount);

      await expect(
        pollingRewards.connect(organizer).createPoll(
          "",
          "Description",
          options,
          rewardAmount,
          rewardToken.address,
          startTime,
          duration
        )
      ).to.be.revertedWith("Title cannot be empty");
    });

    it("Should fail if less than 2 options", async function () {
      const options = ["Option 1"];
      const rewardAmount = ethers.utils.parseEther("100");
      const startTime = Math.floor(Date.now() / 1000) + 60;
      const duration = 3600;

      await rewardToken.connect(organizer).approve(pollingRewards.address, rewardAmount);

      await expect(
        pollingRewards.connect(organizer).createPoll(
          "Test Poll",
          "Description",
          options,
          rewardAmount,
          rewardToken.address,
          startTime,
          duration
        )
      ).to.be.revertedWith("Must have at least 2 options");
    });
  });

  describe("Voting", function () {
    let pollId;

    beforeEach(async function () {
      const title = "Test Poll";
      const description = "This is a test poll";
      const options = ["Option 1", "Option 2", "Option 3"];
      const rewardAmount = ethers.utils.parseEther("100");
      const startTime = Math.floor(Date.now() / 1000) + 60;
      const duration = 3600;

      await rewardToken.connect(organizer).approve(pollingRewards.address, rewardAmount);

      await pollingRewards.connect(organizer).createPoll(
        title,
        description,
        options,
        rewardAmount,
        rewardToken.address,
        startTime,
        duration
      );

      pollId = 1;
    });

    it("Should allow voting after poll starts", async function () {
      // Wait for poll to start
      await ethers.provider.send("evm_increaseTime", [61]);
      await ethers.provider.send("evm_mine");

      await expect(
        pollingRewards.connect(voter1).vote(pollId, 0)
      ).to.emit(pollingRewards, "VoteCast");

      expect(await pollingRewards.hasUserVoted(pollId, voter1.address)).to.be.true;
    });

    it("Should prevent double voting", async function () {
      await ethers.provider.send("evm_increaseTime", [61]);
      await ethers.provider.send("evm_mine");

      await pollingRewards.connect(voter1).vote(pollId, 0);

      await expect(
        pollingRewards.connect(voter1).vote(pollId, 1)
      ).to.be.revertedWith("Already voted");
    });

    it("Should fail if voting before poll starts", async function () {
      await expect(
        pollingRewards.connect(voter1).vote(pollId, 0)
      ).to.be.revertedWith("Poll has not started");
    });

    it("Should fail if voting after poll ends", async function () {
      await ethers.provider.send("evm_increaseTime", [3661]); // More than 1 hour
      await ethers.provider.send("evm_mine");

      await expect(
        pollingRewards.connect(voter1).vote(pollId, 0)
      ).to.be.revertedWith("Poll has ended");
    });
  });

  describe("Poll Completion", function () {
    let pollId;

    beforeEach(async function () {
      const title = "Test Poll";
      const description = "This is a test poll";
      const options = ["Option 1", "Option 2", "Option 3"];
      const rewardAmount = ethers.utils.parseEther("100");
      const startTime = Math.floor(Date.now() / 1000) + 60;
      const duration = 3600;

      await rewardToken.connect(organizer).approve(pollingRewards.address, rewardAmount);

      await pollingRewards.connect(organizer).createPoll(
        title,
        description,
        options,
        rewardAmount,
        rewardToken.address,
        startTime,
        duration
      );

      pollId = 1;
    });

    it("Should complete poll and determine winner", async function () {
      // Wait for poll to start and vote
      await ethers.provider.send("evm_increaseTime", [61]);
      await ethers.provider.send("evm_mine");

      await pollingRewards.connect(voter1).vote(pollId, 0);
      await pollingRewards.connect(voter2).vote(pollId, 0);
      await pollingRewards.connect(voter3).vote(pollId, 1);

      // Wait for poll to end
      await ethers.provider.send("evm_increaseTime", [3600]);
      await ethers.provider.send("evm_mine");

      await expect(
        pollingRewards.connect(organizer).completePoll(pollId)
      ).to.emit(pollingRewards, "PollCompleted");
    });

    it("Should fail if completed before poll ends", async function () {
      await ethers.provider.send("evm_increaseTime", [61]);
      await ethers.provider.send("evm_mine");

      await expect(
        pollingRewards.connect(organizer).completePoll(pollId)
      ).to.be.revertedWith("Poll has not ended");
    });
  });
});

// Mock ERC20 Token for testing
const MockERC20 = `
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract MockERC20 is ERC20, Ownable {
    constructor(string memory name, string memory symbol) ERC20(name, symbol) {}

    function mint(address to, uint256 amount) public onlyOwner {
        _mint(to, amount);
    }
}
`;
