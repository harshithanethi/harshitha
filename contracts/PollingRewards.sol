// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Counters.sol";
import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import "@openzeppelin/contracts/utils/cryptography/EIP712.sol";

contract SurveyRewards is Ownable, ReentrancyGuard, EIP712 {
    using Counters for Counters.Counter;
    using ECDSA for bytes32;

    struct Survey {
        uint256 surveyId;
        address creator;
        string title;
        string description;
        uint256 rewardAmount;
        uint256 startTime;
        uint256 endTime;
        bool isActive;
        bool isCompleted;
        uint256 totalParticipants;
        mapping(uint256 => Question) questions;
        mapping(address => bool) hasParticipated;
        mapping(address => uint256) participantReward;
        uint256 questionCount;
        uint256 totalRewardDistributed;
    }

    struct Question {
        string questionText;
        string questionType; // "multiple_choice", "text", "rating"
        string[] options; // For multiple choice questions
        mapping(address => string) answers;
        mapping(address => bool) hasAnswered;
    }

    // EIP-712 Domain Separator
    bytes32 public constant PARTICIPATE_TYPEHASH = keccak256(
        "ParticipateInSurvey(uint256 surveyId,string[] answers,uint256 nonce)"
    );

    Counters.Counter private _surveyIds;
    mapping(uint256 => Survey) public surveys;
    mapping(address => uint256[]) public userSurveys;
    mapping(address => uint256[]) public userParticipations;
    mapping(address => uint256) public userTotalRewards;
    mapping(address => uint256) public nonces;

    event SurveyCreated(uint256 indexed surveyId, address indexed creator, string title, uint256 rewardAmount);
    event SurveyParticipated(uint256 indexed surveyId, address indexed participant);
    event SurveyCompleted(uint256 indexed surveyId, uint256 totalParticipants);
    event RewardDistributed(uint256 indexed surveyId, address indexed participant, uint256 amount);
    event RewardWithdrawn(address indexed participant, uint256 amount);
    event GaslessTransaction(address indexed user, uint256 indexed surveyId, string action);

    modifier surveyExists(uint256 surveyId) {
        require(surveyId <= _surveyIds.current(), "Survey does not exist");
        _;
    }

    modifier surveyActive(uint256 surveyId) {
        require(surveys[surveyId].isActive, "Survey is not active");
        require(block.timestamp >= surveys[surveyId].startTime, "Survey has not started");
        require(block.timestamp <= surveys[surveyId].endTime, "Survey has ended");
        _;
    }

    modifier hasNotParticipated(uint256 surveyId) {
        require(!surveys[surveyId].hasParticipated[msg.sender], "Already participated");
        _;
    }

    constructor() EIP712("SurveyRewards", "1.0.0") {
        // Initialize with some AVAX for rewards
    }

    // Function to receive AVAX
    receive() external payable {}

    function createSurvey(
        string memory title,
        string memory description,
        string[] memory questionTexts,
        string[] memory questionTypes,
        string[][] memory questionOptions,
        uint256 startTime,
        uint256 duration
    ) external payable nonReentrant {
        require(bytes(title).length > 0, "Title cannot be empty");
        require(questionTexts.length > 0, "Must have at least one question");
        require(msg.value > 0, "Reward amount must be greater than 0");
        require(startTime > block.timestamp, "Start time must be in the future");
        require(questionTexts.length == questionTypes.length, "Question arrays must match");

        _surveyIds.increment();
        uint256 surveyId = _surveyIds.current();

        Survey storage newSurvey = surveys[surveyId];
        newSurvey.surveyId = surveyId;
        newSurvey.creator = msg.sender;
        newSurvey.title = title;
        newSurvey.description = description;
        newSurvey.rewardAmount = msg.value;
        newSurvey.startTime = startTime;
        newSurvey.endTime = startTime + duration;
        newSurvey.isActive = true;
        newSurvey.questionCount = questionTexts.length;

        for (uint256 i = 0; i < questionTexts.length; i++) {
            Question storage question = newSurvey.questions[i];
            question.questionText = questionTexts[i];
            question.questionType = questionTypes[i];
            
            if (questionOptions.length > i) {
                question.options = questionOptions[i];
            }
        }

        userSurveys[msg.sender].push(surveyId);
        emit SurveyCreated(surveyId, msg.sender, title, msg.value);
    }

    function participateInSurvey(
        uint256 surveyId,
        string[] memory answers
    ) external surveyExists(surveyId) surveyActive(surveyId) hasNotParticipated(surveyId) {
        _participateInSurvey(surveyId, answers, msg.sender);
    }

    function participateInSurveyGasless(
        uint256 surveyId,
        string[] memory answers,
        address participant,
        bytes memory signature
    ) external surveyExists(surveyId) surveyActive(surveyId) {
        require(!surveys[surveyId].hasParticipated[participant], "Already participated");
        
        // Verify signature
        bytes32 structHash = keccak256(abi.encode(
            PARTICIPATE_TYPEHASH,
            surveyId,
            keccak256(abi.encodePacked(answers)),
            nonces[participant]
        ));
        
        bytes32 hash = _hashTypedDataV4(structHash);
        address signer = hash.recover(signature);
        require(signer == participant, "Invalid signature");
        
        nonces[participant]++;
        _participateInSurvey(surveyId, answers, participant);
        emit GaslessTransaction(participant, surveyId, "participate");
    }

    function _participateInSurvey(uint256 surveyId, string[] memory answers, address participant) internal {
        Survey storage survey = surveys[surveyId];
        require(answers.length == survey.questionCount, "Must answer all questions");

        survey.hasParticipated[participant] = true;
        survey.totalParticipants++;

        for (uint256 i = 0; i < answers.length; i++) {
            Question storage question = survey.questions[i];
            question.answers[participant] = answers[i];
            question.hasAnswered[participant] = true;
        }

        userParticipations[participant].push(surveyId);
        emit SurveyParticipated(surveyId, participant);
    }

    function completeSurvey(uint256 surveyId) external surveyExists(surveyId) nonReentrant {
        Survey storage survey = surveys[surveyId];
        require(msg.sender == survey.creator || msg.sender == owner(), "Not authorized");
        require(block.timestamp > survey.endTime, "Survey has not ended");
        require(!survey.isCompleted, "Survey already completed");

        survey.isActive = false;
        survey.isCompleted = true;

        if (survey.totalParticipants > 0 && survey.rewardAmount > 0) {
            uint256 rewardPerParticipant = survey.rewardAmount / survey.totalParticipants;
            survey.totalRewardDistributed = rewardPerParticipant * survey.totalParticipants;

            // Distribute rewards to all participants
            for (uint256 i = 0; i < userParticipations[msg.sender].length; i++) {
                uint256 userSurveyId = userParticipations[msg.sender][i];
                if (userSurveyId == surveyId && survey.hasParticipated[msg.sender]) {
                    survey.participantReward[msg.sender] = rewardPerParticipant;
                    userTotalRewards[msg.sender] += rewardPerParticipant;
                    emit RewardDistributed(surveyId, msg.sender, rewardPerParticipant);
                }
            }
        }

        emit SurveyCompleted(surveyId, survey.totalParticipants);
    }

    function withdrawRewards() external nonReentrant {
        uint256 amount = userTotalRewards[msg.sender];
        require(amount > 0, "No rewards to withdraw");

        userTotalRewards[msg.sender] = 0;
        
        (bool success, ) = payable(msg.sender).call{value: amount}("");
        require(success, "Transfer failed");

        emit RewardWithdrawn(msg.sender, amount);
    }

    function withdrawRewardsGasless(
        address participant,
        bytes memory signature
    ) external nonReentrant {
        uint256 amount = userTotalRewards[participant];
        require(amount > 0, "No rewards to withdraw");

        // Verify signature for withdrawal
        bytes32 structHash = keccak256(abi.encode(
            keccak256("WithdrawRewards(address participant,uint256 amount,uint256 nonce)"),
            participant,
            amount,
            nonces[participant]
        ));
        
        bytes32 hash = _hashTypedDataV4(structHash);
        address signer = hash.recover(signature);
        require(signer == participant, "Invalid signature");

        nonces[participant]++;
        userTotalRewards[participant] = 0;
        
        (bool success, ) = payable(participant).call{value: amount}("");
        require(success, "Transfer failed");

        emit RewardWithdrawn(participant, amount);
        emit GaslessTransaction(participant, 0, "withdraw");
    }

    function getSurveyQuestion(uint256 surveyId, uint256 questionIndex) 
        external view surveyExists(surveyId) returns (string memory, string memory, string[] memory) {
        Survey storage survey = surveys[surveyId];
        require(questionIndex < survey.questionCount, "Invalid question index");
        
        Question storage question = survey.questions[questionIndex];
        return (question.questionText, question.questionType, question.options);
    }

    function hasUserParticipated(uint256 surveyId, address user) external view surveyExists(surveyId) returns (bool) {
        return surveys[surveyId].hasParticipated[user];
    }

    function getUserAnswer(uint256 surveyId, uint256 questionIndex, address user) 
        external view surveyExists(surveyId) returns (string memory) {
        Survey storage survey = surveys[surveyId];
        require(questionIndex < survey.questionCount, "Invalid question index");
        return survey.questions[questionIndex].answers[user];
    }

    function getTotalSurveys() external view returns (uint256) {
        return _surveyIds.current();
    }

    function getUserRewards(address user) external view returns (uint256) {
        return userTotalRewards[user];
    }

    function getNonce(address user) external view returns (uint256) {
        return nonces[user];
    }

    function getSurveyDetails(uint256 surveyId) external view surveyExists(surveyId) returns (
        address creator,
        string memory title,
        string memory description,
        uint256 rewardAmount,
        uint256 startTime,
        uint256 endTime,
        bool isActive,
        bool isCompleted,
        uint256 totalParticipants,
        uint256 questionCount
    ) {
        Survey storage survey = surveys[surveyId];
        return (
            survey.creator,
            survey.title,
            survey.description,
            survey.rewardAmount,
            survey.startTime,
            survey.endTime,
            survey.isActive,
            survey.isCompleted,
            survey.totalParticipants,
            survey.questionCount
        );
    }

    // Emergency function to withdraw contract balance (owner only)
    function emergencyWithdraw() external onlyOwner {
        uint256 balance = address(this).balance;
        require(balance > 0, "No balance to withdraw");
        
        (bool success, ) = payable(owner()).call{value: balance}("");
        require(success, "Transfer failed");
    }

    // Function to get domain separator for frontend
    function getDomainSeparator() external view returns (bytes32) {
        return _domainSeparatorV4();
    }
}