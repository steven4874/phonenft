// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/**
 * @title PhoneNFT
 * @dev ERC1155 NFT合约用于手机募资项目
 */
contract PhoneNFT is ERC1155, AccessControl, Pausable, ReentrancyGuard {
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant OPERATOR_ROLE = keccak256("OPERATOR_ROLE");

    // 项目状态枚举
    enum ProjectStatus {
        Active,      // 募资中
        Completed,   // 已完成
        Cancelled    // 已取消
    }

    // 项目信息结构
    struct Project {
        uint256 projectId;           // 项目ID（也是NFT类型ID）
        uint256 totalSupply;         // 总份额
        uint256 price;               // 单价（USDT，18位精度）
        uint256 soldAmount;          // 已售份额
        uint256 fundingGoal;         // 募资目标
        uint256 fundingDeadline;     // 募资截止时间戳
        ProjectStatus status;        // 项目状态
        string metadataURI;          // 元数据URI
        address projectWallet;       // 项目方钱包地址
    }

    // USDT代币合约地址
    IERC20 public usdtToken;
    
    // 推荐奖励合约地址
    address public referralContract;

    // 项目ID计数器
    uint256 private _projectIdCounter;

    // 项目ID到项目信息的映射
    mapping(uint256 => Project) public projects;

    // 项目ID数组（用于遍历）
    uint256[] public projectIds;

    // 事件定义
    event ProjectCreated(
        uint256 indexed projectId,
        uint256 totalSupply,
        uint256 price,
        uint256 fundingGoal,
        uint256 fundingDeadline,
        string metadataURI
    );

    event NFTPurchased(
        address indexed buyer,
        uint256 indexed projectId,
        uint256 amount,
        uint256 totalPrice,
        address indexed referrer,
        uint256 timestamp
    );

    event ProjectStatusUpdated(
        uint256 indexed projectId,
        ProjectStatus newStatus
    );

    event ReferralContractUpdated(address newContract);

    /**
     * @dev 构造函数
     * @param _usdtToken USDT代币合约地址
     * @param _baseURI 基础URI
     */
    constructor(address _usdtToken, string memory _baseURI) ERC1155(_baseURI) {
        require(_usdtToken != address(0), "Invalid USDT address");
        
        usdtToken = IERC20(_usdtToken);
        
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
        _grantRole(OPERATOR_ROLE, msg.sender);
    }

    /**
     * @dev 创建新项目
     * @param totalSupply 总份额
     * @param price 单价
     * @param fundingGoal 募资目标
     * @param fundingDeadline 募资截止时间
     * @param metadataURI 元数据URI
     * @param projectWallet 项目方钱包地址
     */
    function createProject(
        uint256 totalSupply,
        uint256 price,
        uint256 fundingGoal,
        uint256 fundingDeadline,
        string memory metadataURI,
        address projectWallet
    ) external onlyRole(ADMIN_ROLE) returns (uint256) {
        require(totalSupply > 0, "Total supply must be positive");
        require(price > 0, "Price must be positive");
        require(fundingGoal > 0, "Funding goal must be positive");
        require(fundingDeadline > block.timestamp, "Deadline must be in future");
        require(projectWallet != address(0), "Invalid project wallet");
        require(totalSupply * price == fundingGoal, "Price calculation mismatch");

        _projectIdCounter++;
        uint256 projectId = _projectIdCounter;

        projects[projectId] = Project({
            projectId: projectId,
            totalSupply: totalSupply,
            price: price,
            soldAmount: 0,
            fundingGoal: fundingGoal,
            fundingDeadline: fundingDeadline,
            status: ProjectStatus.Active,
            metadataURI: metadataURI,
            projectWallet: projectWallet
        });

        projectIds.push(projectId);

        emit ProjectCreated(
            projectId,
            totalSupply,
            price,
            fundingGoal,
            fundingDeadline,
            metadataURI
        );

        return projectId;
    }

    /**
     * @dev 购买NFT
     * @param projectId 项目ID
     * @param amount 购买份额
     * @param referrer 推荐人地址
     */
    function buyNFT(
        uint256 projectId,
        uint256 amount,
        address referrer
    ) external nonReentrant whenNotPaused {
        Project storage project = projects[projectId];
        
        require(project.projectId != 0, "Project does not exist");
        require(project.status == ProjectStatus.Active, "Project is not active");
        require(block.timestamp <= project.fundingDeadline, "Funding deadline passed");
        require(amount > 0, "Amount must be positive");
        require(project.soldAmount + amount <= project.totalSupply, "Exceeds available supply");
        require(referrer != msg.sender, "Cannot refer yourself");

        uint256 totalPrice = amount * project.price;

        // 转移USDT到项目方钱包
        require(
            usdtToken.transferFrom(msg.sender, project.projectWallet, totalPrice),
            "USDT transfer failed"
        );

        // 铸造NFT给购买者
        _mint(msg.sender, projectId, amount, "");

        // 更新已售份额
        project.soldAmount += amount;

        // 如果达到募资目标，更新状态
        if (project.soldAmount == project.totalSupply) {
            project.status = ProjectStatus.Completed;
            emit ProjectStatusUpdated(projectId, ProjectStatus.Completed);
        }

        emit NFTPurchased(
            msg.sender,
            projectId,
            amount,
            totalPrice,
            referrer,
            block.timestamp
        );

        // 如果设置了推荐合约且有推荐人，触发推荐奖励
        if (referralContract != address(0) && referrer != address(0)) {
            (bool success, ) = referralContract.call(
                abi.encodeWithSignature(
                    "processReferralReward(address,address,uint256)",
                    msg.sender,
                    referrer,
                    totalPrice
                )
            );
            // 推荐奖励失败不影响购买
            if (!success) {
                // 可以记录日志
            }
        }
    }

    /**
     * @dev 更新项目状态
     * @param projectId 项目ID
     * @param newStatus 新状态
     */
    function updateProjectStatus(
        uint256 projectId,
        ProjectStatus newStatus
    ) external onlyRole(ADMIN_ROLE) {
        require(projects[projectId].projectId != 0, "Project does not exist");
        
        projects[projectId].status = newStatus;
        
        emit ProjectStatusUpdated(projectId, newStatus);
    }

    /**
     * @dev 设置推荐合约地址
     * @param _referralContract 推荐合约地址
     */
    function setReferralContract(address _referralContract) external onlyRole(ADMIN_ROLE) {
        require(_referralContract != address(0), "Invalid contract address");
        referralContract = _referralContract;
        emit ReferralContractUpdated(_referralContract);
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
     * @dev 获取项目信息
     * @param projectId 项目ID
     */
    function getProject(uint256 projectId) external view returns (Project memory) {
        require(projects[projectId].projectId != 0, "Project does not exist");
        return projects[projectId];
    }

    /**
     * @dev 获取所有项目ID
     */
    function getAllProjectIds() external view returns (uint256[] memory) {
        return projectIds;
    }

    /**
     * @dev 获取项目总数
     */
    function getProjectCount() external view returns (uint256) {
        return projectIds.length;
    }

    /**
     * @dev 获取用户在某个项目中的持有量
     * @param account 用户地址
     * @param projectId 项目ID
     */
    function getHolding(address account, uint256 projectId) external view returns (uint256) {
        return balanceOf(account, projectId);
    }

    /**
     * @dev 重写URI函数
     */
    function uri(uint256 projectId) public view override returns (string memory) {
        require(projects[projectId].projectId != 0, "Project does not exist");
        return projects[projectId].metadataURI;
    }

    /**
     * @dev 支持的接口
     */
    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC1155, AccessControl)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
