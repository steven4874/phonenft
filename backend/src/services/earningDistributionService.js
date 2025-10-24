const { ethers } = require('ethers');
const config = require('../config');
const Project = require('../models/Project');
const NFTHolder = require('../models/NFTHolder');
const EarningDistribution = require('../models/EarningDistribution');
const EarningRecord = require('../models/EarningRecord');
const db = require('../database/connection');

// EarningDistribution合约ABI
const EARNING_DISTRIBUTION_ABI = [
  "function distributeEarnings(uint256 projectId, address[] calldata recipients, uint256[] calldata amounts, string calldata period) external returns (uint256)",
  "function distributeEarningsInBatches(uint256 projectId, address[] calldata recipients, uint256[] calldata amounts, string calldata period, uint256 batchSize) external returns (uint256)"
];

class EarningDistributionService {
  constructor() {
    this.provider = null;
    this.contract = null;
    this.signer = null;
  }

  /**
   * 初始化服务
   */
  async initialize() {
    try {
      this.provider = new ethers.providers.JsonRpcProvider(config.blockchain.rpcUrl);
      
      // 创建签名者（需要私钥）
      // 注意：生产环境应使用安全的密钥管理方案
      if (process.env.OPERATOR_PRIVATE_KEY) {
        this.signer = new ethers.Wallet(process.env.OPERATOR_PRIVATE_KEY, this.provider);
      }

      if (config.blockchain.contracts.earningDistribution && this.signer) {
        this.contract = new ethers.Contract(
          config.blockchain.contracts.earningDistribution,
          EARNING_DISTRIBUTION_ABI,
          this.signer
        );
      }

      return true;
    } catch (error) {
      console.error('收益分配服务初始化失败:', error.message);
      return false;
    }
  }

  /**
   * 计算收益分配
   * @param {number} projectId 项目ID
   * @param {number} totalAmount 总分配金额
   * @param {string} period 分配周期
   */
  async calculateDistribution(projectId, totalAmount, period) {
    try {
      // 获取项目
      const project = await Project.findById(projectId);
      if (!project) {
        throw new Error('项目不存在');
      }

      // 获取所有NFT持有者
      const holders = await NFTHolder.getProjectHolders(projectId);
      if (holders.length === 0) {
        throw new Error('没有NFT持有者');
      }

      // 计算总份额
      const totalShares = holders.reduce((sum, holder) => sum + parseInt(holder.amount), 0);

      // 计算每个持有者应得金额
      const distributions = holders.map(holder => {
        const shareRatio = parseInt(holder.amount) / totalShares;
        const earnAmount = parseFloat(totalAmount) * shareRatio;
        
        return {
          userId: holder.user_id,
          walletAddress: holder.wallet_address,
          holdingAmount: parseInt(holder.amount),
          shareRatio: shareRatio,
          earningAmount: earnAmount
        };
      });

      // 过滤掉小额分配（低于最小金额）
      const minAmount = 0.01; // 最小分配金额
      const validDistributions = distributions.filter(d => d.earningAmount >= minAmount);

      return {
        projectId,
        period,
        totalAmount: parseFloat(totalAmount),
        totalShares,
        recipientCount: validDistributions.length,
        distributions: validDistributions
      };
    } catch (error) {
      console.error('计算收益分配失败:', error);
      throw error;
    }
  }

  /**
   * 创建分配任务
   * @param {number} projectId 
   * @param {number} totalAmount 
   * @param {string} period 
   */
  async createDistribution(projectId, totalAmount, period) {
    try {
      // 计算分配
      const calculation = await this.calculateDistribution(projectId, totalAmount, period);

      // 创建分配记录
      const distributionId = await EarningDistribution.create({
        projectId,
        totalAmount,
        period,
        status: 'pending'
      });

      // 更新接收人数量
      await EarningDistribution.updateRecipientCount(distributionId, calculation.recipientCount);

      // 保存分配明细到earning_records表（待执行状态）
      const connection = await db.getTransaction();
      try {
        for (const dist of calculation.distributions) {
          await connection.execute(
            `INSERT INTO earning_records (distribution_id, user_id, holding_amount, earning_amount)
             VALUES (?, ?, ?, ?)`,
            [distributionId, dist.userId, dist.holdingAmount, dist.earningAmount]
          );
        }
        await db.commit(connection);
      } catch (error) {
        await db.rollback(connection);
        throw error;
      }

      return {
        distributionId,
        ...calculation
      };
    } catch (error) {
      console.error('创建分配任务失败:', error);
      throw error;
    }
  }

  /**
   * 执行分配（调用智能合约）
   * @param {number} distributionId 
   */
  async executeDistribution(distributionId) {
    if (!this.contract) {
      await this.initialize();
      if (!this.contract) {
        throw new Error('合约未初始化或未配置签名者');
      }
    }

    try {
      // 获取分配记录
      const distribution = await EarningDistribution.findById(distributionId);
      if (!distribution) {
        throw new Error('分配任务不存在');
      }

      if (distribution.status !== 'approved') {
        throw new Error('分配任务未审批');
      }

      // 获取项目
      const project = await Project.findById(distribution.project_id);
      if (!project || !project.project_id_on_chain) {
        throw new Error('项目不存在或未部署到链上');
      }

      // 获取分配明细
      const details = await EarningDistribution.getDetails(distributionId);
      if (details.length === 0) {
        throw new Error('没有分配明细');
      }

      // 准备合约调用参数
      const recipients = details.map(d => d.wallet_address);
      const amounts = details.map(d => 
        ethers.utils.parseUnits(d.earning_amount.toString(), 6) // USDT 6位小数
      );

      // 更新状态为执行中
      await EarningDistribution.updateStatus(distributionId, 'executing');

      console.log(`开始执行分配任务 ${distributionId}...`);
      console.log(`接收人数: ${recipients.length}`);
      console.log(`总金额: ${distribution.total_amount} USDT`);

      // 调用智能合约
      let tx;
      if (recipients.length <= 50) {
        // 一次性分配
        tx = await this.contract.distributeEarnings(
          project.project_id_on_chain,
          recipients,
          amounts,
          distribution.period
        );
      } else {
        // 分批分配
        tx = await this.contract.distributeEarningsInBatches(
          project.project_id_on_chain,
          recipients,
          amounts,
          distribution.period,
          50 // 每批50个
        );
      }

      console.log(`交易已提交: ${tx.hash}`);
      
      // 等待交易确认
      const receipt = await tx.wait(config.service.blockConfirmation || 3);
      console.log(`交易已确认，Gas消耗: ${receipt.gasUsed.toString()}`);

      // 更新分配记录中的交易哈希
      const connection = await db.getTransaction();
      try {
        await connection.execute(
          'UPDATE earning_records SET tx_hash = ? WHERE distribution_id = ?',
          [tx.hash, distributionId]
        );
        await db.commit(connection);
      } catch (error) {
        await db.rollback(connection);
      }

      // 标记为完成
      await EarningDistribution.markCompleted(distributionId);

      // 更新用户收益统计
      for (const detail of details) {
        const User = require('../models/User');
        await User.updateStats(detail.user_id, {
          totalEarnings: parseFloat(detail.earning_amount)
        });
      }

      return {
        success: true,
        txHash: tx.hash,
        gasUsed: receipt.gasUsed.toString()
      };
    } catch (error) {
      // 标记为失败
      await EarningDistribution.updateStatus(distributionId, 'failed');
      console.error('执行分配失败:', error);
      throw error;
    }
  }

  /**
   * 获取分配预览
   * @param {number} projectId 
   * @param {number} totalAmount 
   */
  async previewDistribution(projectId, totalAmount) {
    const period = 'preview';
    return await this.calculateDistribution(projectId, totalAmount, period);
  }
}

// 导出单例
const service = new EarningDistributionService();
module.exports = service;
