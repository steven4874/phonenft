const express = require('express');
const router = express.Router();
const User = require('../models/User');

/**
 * 获取推荐码对应的用户
 * GET /api/referral/:code
 */
router.get('/:code', async (req, res) => {
  try {
    const { code } = req.params;

    const user = await User.findByReferralCode(code);
    if (!user) {
      return res.status(404).json({ error: '推荐码不存在' });
    }

    res.json({
      success: true,
      data: {
        referralCode: user.referral_code,
        walletAddress: user.wallet_address
      }
    });
  } catch (error) {
    console.error('验证推荐码失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

/**
 * 绑定推荐关系
 * POST /api/referral/bind
 */
router.post('/bind', async (req, res) => {
  try {
    const { userAddress, referralCode } = req.body;

    if (!userAddress || !referralCode) {
      return res.status(400).json({ error: '缺少必要参数' });
    }

    // 查找用户
    const user = await User.findByWallet(userAddress);
    if (!user) {
      return res.status(404).json({ error: '用户不存在' });
    }

    // 检查是否已绑定
    if (user.referrer_id) {
      return res.status(400).json({ error: '已经绑定过推荐人' });
    }

    // 查找推荐人
    const referrer = await User.findByReferralCode(referralCode);
    if (!referrer) {
      return res.status(404).json({ error: '推荐码不存在' });
    }

    // 不能自己推荐自己
    if (user.id === referrer.id) {
      return res.status(400).json({ error: '不能使用自己的推荐码' });
    }

    // 更新用户的推荐人
    const db = require('../database/connection');
    await db.query('UPDATE users SET referrer_id = ? WHERE id = ?', [
      referrer.id,
      user.id
    ]);

    res.json({
      success: true,
      message: '绑定成功'
    });
  } catch (error) {
    console.error('绑定推荐关系失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

module.exports = router;
