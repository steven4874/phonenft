const express = require('express');
const router = express.Router();
const User = require('../models/User');
const NFTHolder = require('../models/NFTHolder');
const PurchaseRecord = require('../models/PurchaseRecord');
const ReferralReward = require('../models/ReferralReward');

/**
 * 获取或创建用户
 * GET /api/users/:address
 */
router.get('/:address', async (req, res) => {
  try {
    const { address } = req.params;
    
    if (!address || !/^0x[a-fA-F0-9]{40}$/.test(address)) {
      return res.status(400).json({ error: '无效的钱包地址' });
    }

    let user = await User.findByWallet(address);

    if (!user) {
      // 创建新用户
      const referralCode = await User.generateReferralCode();
      const userId = await User.create(address, referralCode);
      user = await User.findByWallet(address);
    }

    res.json({
      success: true,
      data: {
        id: user.id,
        walletAddress: user.wallet_address,
        referralCode: user.referral_code,
        totalInvested: user.total_invested,
        totalEarnings: user.total_earnings,
        totalReferralRewards: user.total_referral_rewards,
        createdAt: user.created_at
      }
    });
  } catch (error) {
    console.error('获取用户失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

/**
 * 获取用户的NFT持有
 * GET /api/users/:address/nfts
 */
router.get('/:address/nfts', async (req, res) => {
  try {
    const { address } = req.params;
    const { page = 1, pageSize = 10 } = req.query;

    const user = await User.findByWallet(address);
    if (!user) {
      return res.status(404).json({ error: '用户不存在' });
    }

    // 这里需要实现NFTHolder模型
    const holdings = await NFTHolder.getUserHoldings(
      user.id,
      parseInt(page),
      parseInt(pageSize)
    );

    res.json({
      success: true,
      data: holdings
    });
  } catch (error) {
    console.error('获取NFT失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

/**
 * 获取用户的购买记录
 * GET /api/users/:address/purchases
 */
router.get('/:address/purchases', async (req, res) => {
  try {
    const { address } = req.params;
    const { page = 1, pageSize = 10 } = req.query;

    const user = await User.findByWallet(address);
    if (!user) {
      return res.status(404).json({ error: '用户不存在' });
    }

    const purchases = await PurchaseRecord.getUserPurchases(
      user.id,
      parseInt(page),
      parseInt(pageSize)
    );

    res.json({
      success: true,
      data: purchases
    });
  } catch (error) {
    console.error('获取购买记录失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

/**
 * 获取用户的推荐信息
 * GET /api/users/:address/referrals
 */
router.get('/:address/referrals', async (req, res) => {
  try {
    const { address } = req.params;

    const user = await User.findByWallet(address);
    if (!user) {
      return res.status(404).json({ error: '用户不存在' });
    }

    // 获取推荐列表
    const referrals = await User.getReferrals(user.id);

    // 获取推荐奖励统计
    const rewardStats = await ReferralReward.getUserStats(user.id);

    res.json({
      success: true,
      data: {
        referralCode: user.referral_code,
        referrals: referrals,
        totalReferrals: referrals.length,
        rewardStats: rewardStats
      }
    });
  } catch (error) {
    console.error('获取推荐信息失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

module.exports = router;
