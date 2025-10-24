// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/**
 * @title EarningDistribution
 * @dev 收益分配合约，用于批量分配项目收益给NFT持有者
 */
contract EarningDistribution is AccessControl, Pausable, ReentrancyGuard {
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant OPERATOR_ROLE = keccak256("OPERATOR_ROLE");

    // USDT代币合约
    IERC20 public usdtToken;

    // 分配记录结构
    struct Distribution {
        uint256 distributionId;      // 分配ID
        uint256 projectId;           // 项目ID
        uint256 totalAmount;         // 总分配金额
        uint256 recipientCount;      // 接收人数量
        uint256 timestamp;           // 分配时间戳
        string period;               // 分配周期（如"2024-H1"）
        bool completed;              // 是否完成
    }

    // 分配ID计数器
    uint256 private _distributionIdCounter;

    // 分配ID到分配记录的映射
    mapping(uint256 => Distribution) public distributions;

    // 项目ID到分配ID列表的映射
    mapping(uint256 => uint256[]) public projectDistributions;

    // 用户到分配ID到金额的映射（用于查询用户获得的某次分配金额）
    mapping(address => mapping(uint256 => uint256)) public userDistributionAmount;

    // 分配池钱包地址
    address public distributionPool;

    // 事件定义
    event DistributionCreated(
        uint256 indexed distributionId,
        uint256 indexed projectId,
        uint256 totalAmount,
        uint256 recipientCount,
        string period
    );

    event EarningsDistributed(
        uint256 indexed distributionId,
        uint256 indexed projectId,
        uint256 totalAmount,
        uint256 recipientCount,
        string period,
        uint256 timestamp
    );

    event BatchDistributed(
        uint256 indexed distributionId,
        uint256 batchNumber,
        uint256 batchCount,
        uint256 batchAmount
    );

    event DistributionPoolUpdated(address newPool);

    /**
     * @dev 构造函数
     * @param _usdtToken USDT代币地址
     * @param _distributionPool 分配池地址
     */
    constructor(address _usdtToken, address _distributionPool) {
        require(_usdtToken != address(0), "Invalid USDT address");
        require(_distributionPool != address(0), "Invalid distribution pool address");

        usdtToken = IERC20(_usdtToken);
        distributionPool = _distributionPool;

        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
        _grantRole(OPERATOR_ROLE, msg.sender);
    }

    /**
     * @dev 批量分配收益
     * @param projectId 项目ID
     * @param recipients 接收人地址数组
     * @param amounts 对应的金额数组
     * @param period 分配周期
     */
    function distributeEarnings(
        uint256 projectId,
        address[] calldata recipients,
        uint256[] calldata amounts,
        string calldata period
    ) external nonReentrant whenNotPaused onlyRole(OPERATOR_ROLE) returns (uint256) {
        require(recipients.length > 0, "No recipients");
        require(recipients.length == amounts.length, "Length mismatch");
        require(bytes(period).length > 0, "Period required");

        // 计算总金额
        uint256 totalAmount = 0;
        for (uint256 i = 0; i < amounts.length; i++) {
            require(recipients[i] != address(0), "Invalid recipient");
            require(amounts[i] > 0, "Invalid amount");
            totalAmount += amounts[i];
        }

        // 创建分配记录
        _distributionIdCounter++;
        uint256 distributionId = _distributionIdCounter;

        distributions[distributionId] = Distribution({
            distributionId: distributionId,
            projectId: projectId,
            totalAmount: totalAmount,
            recipientCount: recipients.length,
            timestamp: block.timestamp,
            period: period,
            completed: false
        });

        projectDistributions[projectId].push(distributionId);

        emit DistributionCreated(
            distributionId,
            projectId,
            totalAmount,
            recipients.length,
            period
        );

        // 执行批量转账
        _executeBatchTransfer(distributionId, recipients, amounts);

        // 标记为完成
        distributions[distributionId].completed = true;

        emit EarningsDistributed(
            distributionId,
            projectId,
            totalAmount,
            recipients.length,
            period,
            block.timestamp
        );

        return distributionId;
    }

    /**
     * @dev 分批分配收益（用于大量接收者的情况）
     * @param projectId 项目ID
     * @param recipients 接收人地址数组
     * @param amounts 对应的金额数组
     * @param period 分配周期
     * @param batchSize 每批数量
     */
    function distributeEarningsInBatches(
        uint256 projectId,
        address[] calldata recipients,
        uint256[] calldata amounts,
        string calldata period,
        uint256 batchSize
    ) external nonReentrant whenNotPaused onlyRole(OPERATOR_ROLE) returns (uint256) {
        require(recipients.length > 0, "No recipients");
        require(recipients.length == amounts.length, "Length mismatch");
        require(batchSize > 0 && batchSize <= 100, "Invalid batch size");

        // 计算总金额
        uint256 totalAmount = 0;
        for (uint256 i = 0; i < amounts.length; i++) {
            require(recipients[i] != address(0), "Invalid recipient");
            require(amounts[i] > 0, "Invalid amount");
            totalAmount += amounts[i];
        }

        // 创建分配记录
        _distributionIdCounter++;
        uint256 distributionId = _distributionIdCounter;

        distributions[distributionId] = Distribution({
            distributionId: distributionId,
            projectId: projectId,
            totalAmount: totalAmount,
            recipientCount: recipients.length,
            timestamp: block.timestamp,
            period: period,
            completed: false
        });

        projectDistributions[projectId].push(distributionId);

        emit DistributionCreated(
            distributionId,
            projectId,
            totalAmount,
            recipients.length,
            period
        );

        // 分批执行转账
        uint256 processedCount = 0;
        uint256 batchNumber = 0;

        while (processedCount < recipients.length) {
            uint256 currentBatchSize = batchSize;
            if (processedCount + currentBatchSize > recipients.length) {
                currentBatchSize = recipients.length - processedCount;
            }

            // 创建当前批次的数组
            address[] memory batchRecipients = new address[](currentBatchSize);
            uint256[] memory batchAmounts = new uint256[](currentBatchSize);
            uint256 batchTotal = 0;

            for (uint256 i = 0; i < currentBatchSize; i++) {
                batchRecipients[i] = recipients[processedCount + i];
                batchAmounts[i] = amounts[processedCount + i];
                batchTotal += batchAmounts[i];
            }

            // 执行批次转账
            _executeBatchTransfer(distributionId, batchRecipients, batchAmounts);

            emit BatchDistributed(
                distributionId,
                batchNumber,
                currentBatchSize,
                batchTotal
            );

            processedCount += currentBatchSize;
            batchNumber++;
        }

        // 标记为完成
        distributions[distributionId].completed = true;

        emit EarningsDistributed(
            distributionId,
            projectId,
            totalAmount,
            recipients.length,
            period,
            block.timestamp
        );

        return distributionId;
    }

    /**
     * @dev 执行批量转账
     */
    function _executeBatchTransfer(
        uint256 distributionId,
        address[] memory recipients,
        uint256[] memory amounts
    ) private {
        for (uint256 i = 0; i < recipients.length; i++) {
            require(
                usdtToken.transferFrom(distributionPool, recipients[i], amounts[i]),
                "Transfer failed"
            );

            // 记录用户获得的分配金额
            userDistributionAmount[recipients[i]][distributionId] = amounts[i];
        }
    }

    /**
     * @dev 更新分配池地址
     * @param newPool 新的分配池地址
     */
    function updateDistributionPool(address newPool) external onlyRole(ADMIN_ROLE) {
        require(newPool != address(0), "Invalid pool address");
        distributionPool = newPool;
        emit DistributionPoolUpdated(newPool);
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
     * @dev 获取分配记录
     * @param distributionId 分配ID
     */
    function getDistribution(uint256 distributionId) external view returns (Distribution memory) {
        require(distributions[distributionId].distributionId != 0, "Distribution does not exist");
        return distributions[distributionId];
    }

    /**
     * @dev 获取项目的所有分配记录
     * @param projectId 项目ID
     */
    function getProjectDistributions(uint256 projectId) external view returns (uint256[] memory) {
        return projectDistributions[projectId];
    }

    /**
     * @dev 获取用户在某次分配中获得的金额
     * @param user 用户地址
     * @param distributionId 分配ID
     */
    function getUserDistributionAmount(
        address user,
        uint256 distributionId
    ) external view returns (uint256) {
        return userDistributionAmount[user][distributionId];
    }

    /**
     * @dev 紧急提取（仅管理员）
     * @param token 代币地址
     * @param to 接收地址
     * @param amount 金额
     */
    function emergencyWithdraw(
        address token,
        address to,
        uint256 amount
    ) external onlyRole(ADMIN_ROLE) {
        require(to != address(0), "Invalid recipient");
        require(amount > 0, "Invalid amount");
        
        IERC20(token).transfer(to, amount);
    }
}
