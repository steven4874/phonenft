const { ethers } = require('ethers');
const config = require('../config');
const User = require('../models/User');
const Project = require('../models/Project');
const NFTHolder = require('../models/NFTHolder');
const PurchaseRecord = require('../models/PurchaseRecord');
const ReferralReward = require('../models/ReferralReward');

// PhoneNFT合约ABI（简化版，只包含需要的事件）
const PHONE_NFT_ABI = [
  "event ProjectCreated(uint256 indexed projectId, uint256 totalSupply, uint256 price, uint256 fundingGoal, uint256 fundingDeadline, string metadataURI)",
  "event NFTPurchased(address indexed buyer, uint256 indexed projectId, uint256 amount, uint256 totalPrice, address indexed referrer, uint256 timestamp)",
  "event ProjectStatusUpdated(uint256 indexed projectId, uint8 newStatus)"
];

// ReferralReward合约ABI
const REFERRAL_REWARD_ABI = [
  "event ReferralBound(address indexed user, address indexed referrer, uint256 timestamp)",
  "event ReferralRewardPaid(address indexed recipient, address indexed fromUser, uint256 amount, uint8 level, uint256 timestamp)"
];

// EarningDistribution合约ABI
const EARNING_DISTRIBUTION_ABI = [
  "event DistributionCreated(uint256 indexed distributionId, uint256 indexed projectId, uint256 totalAmount, uint256 recipientCount, string period)",
  "event EarningsDistributed(uint256 indexed distributionId, uint256 indexed projectId, uint256 totalAmount, uint256 recipientCount, string period, uint256 timestamp)"
];

class BlockchainListener {
  constructor() {
    this.provider = null;
    this.phoneNFT = null;
    this.referralReward = null;
    this.earningDistribution = null;
    this.isRunning = false;
  }

  /**
   * 初始化监听器
   */
  async initialize() {
    try {
      // 创建provider
      this.provider = new ethers.providers.JsonRpcProvider(config.blockchain.rpcUrl);
      
      // 验证连接
      const network = await this.provider.getNetwork();
      console.log(`✓ 连接到区块链网络: ${network.name} (chainId: ${network.chainId})`);

      // 创建合约实例
      if (config.blockchain.contracts.phoneNFT) {
        this.phoneNFT = new ethers.Contract(
          config.blockchain.contracts.phoneNFT,
          PHONE_NFT_ABI,
          this.provider
        );
      }

      if (config.blockchain.contracts.referralReward) {
        this.referralReward = new ethers.Contract(
          config.blockchain.contracts.referralReward,
          REFERRAL_REWARD_ABI,
          this.provider
        );
      }

      if (config.blockchain.contracts.earningDistribution) {
        this.earningDistribution = new ethers.Contract(
          config.blockchain.contracts.earningDistribution,
          EARNING_DISTRIBUTION_ABI,
          this.provider
        );
      }

      console.log('✓ 区块链监听器初始化完成');
      return true;
    } catch (error) {
      console.error('✗ 区块链监听器初始化失败:', error.message);
      return false;
    }
  }

  /**
   * 启动事件监听
   */
  async start() {
    if (this.isRunning) {
      console.log('监听器已在运行中');
      return;
    }

    const initialized = await this.initialize();
    if (!initialized) {
      console.error('监听器初始化失败，无法启动');
      return;
    }

    this.isRunning = true;
    console.log('='.repeat(50));
    console.log('区块链事件监听服务已启动');
    console.log('='.repeat(50));

    // 监听PhoneNFT事件
    if (this.phoneNFT) {
      this.listenToPhoneNFT();
    }

    // 监听ReferralReward事件
    if (this.referralReward) {
      this.listenToReferralReward();
    }

    // 监听EarningDistribution事件
    if (this.earningDistribution) {
      this.listenToEarningDistribution();
    }
  }

  /**
   * 监听PhoneNFT合约事件
   */
  listenToPhoneNFT() {
    console.log('监听 PhoneNFT 合约事件...');

    // 监听NFT购买事件
    this.phoneNFT.on('NFTPurchased', async (buyer, projectId, amount, totalPrice, referrer, timestamp, event) => {
      try {
        console.log('\n[NFTPurchased 事件]');
        console.log('买家:', buyer);
        console.log('项目ID:', projectId.toString());
        console.log('数量:', amount.toString());
        console.log('总价:', ethers.utils.formatUnits(totalPrice, 6), 'USDT');
        console.log('交易哈希:', event.transactionHash);

        await this.handleNFTPurchase({
          buyer,
          projectId: projectId.toString(),
          amount: amount.toString(),
          totalPrice: ethers.utils.formatUnits(totalPrice, 6),
          referrer,
          txHash: event.transactionHash,
          timestamp: timestamp.toString()
        });

        console.log('✓ NFT购买事件处理完成');
      } catch (error) {
        console.error('✗ 处理NFT购买事件失败:', error);
      }
    });

    // 监听项目状态更新事件
    this.phoneNFT.on('ProjectStatusUpdated', async (projectId, newStatus, event) => {
      try {
        console.log('\n[ProjectStatusUpdated 事件]');
        console.log('项目ID:', projectId.toString());
        console.log('新状态:', newStatus);

        await this.handleProjectStatusUpdate({
          projectId: projectId.toString(),
          newStatus: newStatus
        });

        console.log('✓ 项目状态更新事件处理完成');
      } catch (error) {
        console.error('✗ 处理项目状态更新事件失败:', error);
      }
    });
  }

  /**
   * 监听ReferralReward合约事件
   */
  listenToReferralReward() {
    console.log('监听 ReferralReward 合约事件...');

    // 监听推荐奖励发放事件
    this.referralReward.on('ReferralRewardPaid', async (recipient, fromUser, amount, level, timestamp, event) => {
      try {
        console.log('\n[ReferralRewardPaid 事件]');
        console.log('接收人:', recipient);
        console.log('来自用户:', fromUser);
        console.log('金额:', ethers.utils.formatUnits(amount, 6), 'USDT');
        console.log('级别:', level);

        await this.handleReferralReward({
          recipient,
          fromUser,
          amount: ethers.utils.formatUnits(amount, 6),
          level,
          txHash: event.transactionHash
        });

        console.log('✓ 推荐奖励事件处理完成');
      } catch (error) {
        console.error('✗ 处理推荐奖励事件失败:', error);
      }
    });
  }

  /**
   * 监听EarningDistribution合约事件
   */
  listenToEarningDistribution() {
    console.log('监听 EarningDistribution 合约事件...');

    // 监听收益分配事件
    this.earningDistribution.on('EarningsDistributed', async (distributionId, projectId, totalAmount, recipientCount, period, timestamp, event) => {
      try {
        console.log('\n[EarningsDistributed 事件]');
        console.log('分配ID:', distributionId.toString());
        console.log('项目ID:', projectId.toString());
        console.log('总金额:', ethers.utils.formatUnits(totalAmount, 6), 'USDT');
        console.log('接收人数:', recipientCount.toString());

        await this.handleEarningDistribution({
          distributionId: distributionId.toString(),
          projectId: projectId.toString(),
          totalAmount: ethers.utils.formatUnits(totalAmount, 6),
          recipientCount: recipientCount.toString(),
          period
        });

        console.log('✓ 收益分配事件处理完成');
      } catch (error) {
        console.error('✗ 处理收益分配事件失败:', error);
      }
    });
  }

  /**
   * 处理NFT购买事件
   */
  async handleNFTPurchase(data) {
    const { buyer, projectId, amount, totalPrice, referrer, txHash } = data;

    // 检查是否已处理
    const existing = await PurchaseRecord.findByTxHash(txHash);
    if (existing) {
      console.log('该交易已处理，跳过');
      return;
    }

    // 确保买家用户存在
    let buyerUser = await User.findByWallet(buyer);
    if (!buyerUser) {
      const referralCode = await User.generateReferralCode();
      await User.create(buyer, referralCode);
      buyerUser = await User.findByWallet(buyer);
    }

    // 如果有推荐人，确保推荐人用户存在
    let referrerId = null;
    if (referrer && referrer !== ethers.constants.AddressZero) {
      let referrerUser = await User.findByWallet(referrer);
      if (!referrerUser) {
        const referralCode = await User.generateReferralCode();
        await User.create(referrer, referralCode);
        referrerUser = await User.findByWallet(referrer);
      }
      referrerId = referrerUser.id;

      // 如果用户还没有推荐人，绑定推荐关系
      if (!buyerUser.referrer_id) {
        const db = require('../database/connection');
        await db.query('UPDATE users SET referrer_id = ? WHERE id = ?', [
          referrerId,
          buyerUser.id
        ]);
      }
    }

    // 获取项目
    const project = await Project.findByChainId(projectId);
    if (!project) {
      console.error('项目不存在:', projectId);
      return;
    }

    // 记录购买
    await PurchaseRecord.create({
      txHash,
      userId: buyerUser.id,
      projectId: project.id,
      amount: parseInt(amount),
      totalPrice: parseFloat(totalPrice),
      referrerId
    });

    // 更新NFT持有记录
    await NFTHolder.upsert(buyerUser.id, project.id, parseInt(amount));

    // 更新项目已售份额
    await Project.increaseSoldAmount(project.id, parseInt(amount));

    // 更新用户投资统计
    await User.updateStats(buyerUser.id, {
      totalInvested: parseFloat(totalPrice)
    });
  }

  /**
   * 处理项目状态更新事件
   */
  async handleProjectStatusUpdate(data) {
    const { projectId, newStatus } = data;

    const project = await Project.findByChainId(projectId);
    if (!project) {
      console.error('项目不存在:', projectId);
      return;
    }

    const statusMap = {
      0: 'active',
      1: 'completed',
      2: 'cancelled'
    };

    await Project.update(project.id, {
      status: statusMap[newStatus] || 'active'
    });
  }

  /**
   * 处理推荐奖励事件
   */
  async handleReferralReward(data) {
    const { recipient, fromUser, amount, level, txHash } = data;

    // 获取用户
    const recipientUser = await User.findByWallet(recipient);
    const fromUserObj = await User.findByWallet(fromUser);

    if (!recipientUser || !fromUserObj) {
      console.error('用户不存在');
      return;
    }

    // 获取购买记录以获取购买金额
    const purchases = await PurchaseRecord.getUserPurchases(fromUserObj.id, 1, 1);
    const purchaseAmount = purchases.data[0]?.total_price || 0;

    // 记录推荐奖励
    await ReferralReward.create({
      recipientId: recipientUser.id,
      fromUserId: fromUserObj.id,
      level: parseInt(level),
      amount: parseFloat(amount),
      purchaseAmount: parseFloat(purchaseAmount),
      txHash
    });

    // 更新用户推荐奖励统计
    await User.updateStats(recipientUser.id, {
      totalReferralRewards: parseFloat(amount)
    });
  }

  /**
   * 处理收益分配事件
   */
  async handleEarningDistribution(data) {
    const EarningDistribution = require('../models/EarningDistribution');
    const { distributionId, projectId } = data;

    // 查找数据库中的分配记录并标记为完成
    const distributions = await EarningDistribution.list({ projectId }, 1, 100);
    // 这里需要根据链上distributionId找到对应的数据库记录
    // 简化处理：更新最新的pending状态记录
    for (const dist of distributions.data) {
      if (dist.status === 'approved' || dist.status === 'executing') {
        await EarningDistribution.markCompleted(dist.id);
        break;
      }
    }
  }

  /**
   * 停止监听
   */
  stop() {
    if (!this.isRunning) {
      return;
    }

    if (this.phoneNFT) {
      this.phoneNFT.removeAllListeners();
    }
    if (this.referralReward) {
      this.referralReward.removeAllListeners();
    }
    if (this.earningDistribution) {
      this.earningDistribution.removeAllListeners();
    }

    this.isRunning = false;
    console.log('区块链事件监听服务已停止');
  }
}

// 导出单例
const listener = new BlockchainListener();
module.exports = listener;
