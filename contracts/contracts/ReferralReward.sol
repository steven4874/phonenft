// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/**
 * @title ReferralReward
 * @dev 推荐奖励合约，处理一级和二级推荐奖励
 */
contract ReferralReward is AccessControl, Pausable, ReentrancyGuard {
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant OPERATOR_ROLE = keccak256("OPERATOR_ROLE");

    // USDT代币合约
    IERC20 public usdtToken;

    // NFT合约地址（授权调用者）
    address public nftContract;

    // 一级推荐奖励比例（基于10000，例如500表示5%）
    uint256 public level1Rate = 500; // 5%

    // 二级推荐奖励比例
    uint256 public level2Rate = 200; // 2%

    // 推荐关系结构
    struct ReferralInfo {
        address referrer;           // 直接推荐人
        uint256 level1Earnings;     // 一级奖励累计
        uint256 level2Earnings;     // 二级奖励累计
        bool isSet;                 // 是否已设置推荐人
    }

    // 用户地址到推荐信息的映射
    mapping(address => ReferralInfo) public referralInfo;

    // 奖励池钱包地址（用于支付奖励）
    address public rewardPool;

    // 事件定义
    event ReferralBound(
        address indexed user,
        address indexed referrer,
        uint256 timestamp
    );

    event ReferralRewardPaid(
        address indexed recipient,
        address indexed fromUser,
        uint256 amount,
        uint8 level,
        uint256 timestamp
    );

    event RatesUpdated(
        uint256 newLevel1Rate,
        uint256 newLevel2Rate
    );

    event RewardPoolUpdated(address newRewardPool);

    event NFTContractUpdated(address newNFTContract);

    /**
     * @dev 构造函数
     * @param _usdtToken USDT代币地址
     * @param _rewardPool 奖励池地址
     */
    constructor(address _usdtToken, address _rewardPool) {
        require(_usdtToken != address(0), "Invalid USDT address");
        require(_rewardPool != address(0), "Invalid reward pool address");

        usdtToken = IERC20(_usdtToken);
        rewardPool = _rewardPool;

        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
        _grantRole(OPERATOR_ROLE, msg.sender);
    }

    /**
     * @dev 设置NFT合约地址
     * @param _nftContract NFT合约地址
     */
    function setNFTContract(address _nftContract) external onlyRole(ADMIN_ROLE) {
        require(_nftContract != address(0), "Invalid NFT contract address");
        nftContract = _nftContract;
        emit NFTContractUpdated(_nftContract);
    }

    /**
     * @dev 绑定推荐关系
     * @param user 用户地址
     * @param referrer 推荐人地址
     */
    function bindReferral(address user, address referrer) external {
        require(msg.sender == nftContract || hasRole(OPERATOR_ROLE, msg.sender), "Not authorized");
        require(user != address(0), "Invalid user address");
        require(referrer != address(0), "Invalid referrer address");
        require(user != referrer, "Cannot refer yourself");
        require(!referralInfo[user].isSet, "Referral already set");
        require(!_isCircularReference(user, referrer), "Circular reference detected");

        referralInfo[user] = ReferralInfo({
            referrer: referrer,
            level1Earnings: 0,
            level2Earnings: 0,
            isSet: true
        });

        emit ReferralBound(user, referrer, block.timestamp);
    }

    /**
     * @dev 处理推荐奖励（由NFT合约调用）
     * @param user 购买用户地址
     * @param referrer 推荐人地址
     * @param purchaseAmount 购买金额
     */
    function processReferralReward(
        address user,
        address referrer,
        uint256 purchaseAmount
    ) external nonReentrant whenNotPaused {
        require(msg.sender == nftContract, "Only NFT contract can call");
        require(purchaseAmount > 0, "Invalid purchase amount");

        // 如果用户还没有推荐人，先绑定
        if (!referralInfo[user].isSet && referrer != address(0)) {
            _bindReferralInternal(user, referrer);
        }

        address level1Referrer = referralInfo[user].referrer;
        
        // 发放一级推荐奖励
        if (level1Referrer != address(0)) {
            uint256 level1Reward = (purchaseAmount * level1Rate) / 10000;
            
            if (level1Reward > 0) {
                require(
                    usdtToken.transferFrom(rewardPool, level1Referrer, level1Reward),
                    "Level 1 reward transfer failed"
                );

                referralInfo[user].level1Earnings += level1Reward;

                emit ReferralRewardPaid(
                    level1Referrer,
                    user,
                    level1Reward,
                    1,
                    block.timestamp
                );
            }

            // 发放二级推荐奖励
            address level2Referrer = referralInfo[level1Referrer].referrer;
            if (level2Referrer != address(0)) {
                uint256 level2Reward = (purchaseAmount * level2Rate) / 10000;
                
                if (level2Reward > 0) {
                    require(
                        usdtToken.transferFrom(rewardPool, level2Referrer, level2Reward),
                        "Level 2 reward transfer failed"
                    );

                    referralInfo[level1Referrer].level2Earnings += level2Reward;

                    emit ReferralRewardPaid(
                        level2Referrer,
                        user,
                        level2Reward,
                        2,
                        block.timestamp
                    );
                }
            }
        }
    }

    /**
     * @dev 内部绑定推荐关系
     */
    function _bindReferralInternal(address user, address referrer) private {
        require(user != referrer, "Cannot refer yourself");
        require(!_isCircularReference(user, referrer), "Circular reference detected");

        referralInfo[user] = ReferralInfo({
            referrer: referrer,
            level1Earnings: 0,
            level2Earnings: 0,
            isSet: true
        });

        emit ReferralBound(user, referrer, block.timestamp);
    }

    /**
     * @dev 检查是否存在循环引用
     */
    function _isCircularReference(address user, address referrer) private view returns (bool) {
        address current = referrer;
        uint256 depth = 0;
        uint256 maxDepth = 10; // 防止无限循环

        while (current != address(0) && depth < maxDepth) {
            if (current == user) {
                return true;
            }
            current = referralInfo[current].referrer;
            depth++;
        }

        return false;
    }

    /**
     * @dev 更新奖励比例
     * @param newLevel1Rate 新的一级奖励比例
     * @param newLevel2Rate 新的二级奖励比例
     */
    function updateRates(
        uint256 newLevel1Rate,
        uint256 newLevel2Rate
    ) external onlyRole(ADMIN_ROLE) {
        require(newLevel1Rate <= 1000, "Level 1 rate too high"); // 最大10%
        require(newLevel2Rate <= 500, "Level 2 rate too high");  // 最大5%

        level1Rate = newLevel1Rate;
        level2Rate = newLevel2Rate;

        emit RatesUpdated(newLevel1Rate, newLevel2Rate);
    }

    /**
     * @dev 更新奖励池地址
     * @param newRewardPool 新的奖励池地址
     */
    function updateRewardPool(address newRewardPool) external onlyRole(ADMIN_ROLE) {
        require(newRewardPool != address(0), "Invalid reward pool address");
        rewardPool = newRewardPool;
        emit RewardPoolUpdated(newRewardPool);
    }

    /**
     * @dev 暂停合约
     */
    function pause() external onlyRole(ADMIN_ROLE) {
        _pause();
    }

    /**
     * @dev 恢复合约
     */
    function unpause() external onlyRole(ADMIN_ROLE) {
        _unpause();
    }

    /**
     * @dev 获取用户的推荐信息
     * @param user 用户地址
     */
    function getReferralInfo(address user) external view returns (
        address referrer,
        uint256 level1Earnings,
        uint256 level2Earnings,
        bool isSet
    ) {
        ReferralInfo memory info = referralInfo[user];
        return (info.referrer, info.level1Earnings, info.level2Earnings, info.isSet);
    }

    /**
     * @dev 计算推荐奖励金额
     * @param purchaseAmount 购买金额
     */
    function calculateRewards(uint256 purchaseAmount) external view returns (
        uint256 level1Reward,
        uint256 level2Reward
    ) {
        level1Reward = (purchaseAmount * level1Rate) / 10000;
        level2Reward = (purchaseAmount * level2Rate) / 10000;
        return (level1Reward, level2Reward);
    }
}
