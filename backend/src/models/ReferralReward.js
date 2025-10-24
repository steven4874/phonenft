const db = require('../database/connection');

class ReferralReward {
  /**
   * 创建推荐奖励记录
   * @param {object} data 
   */
  static async create(data) {
    const sql = `
      INSERT INTO referral_rewards (
        recipient_id, from_user_id, level, amount, purchase_amount, tx_hash
      ) VALUES (?, ?, ?, ?, ?, ?)
    `;
    const result = await db.query(sql, [
      data.recipientId,
      data.fromUserId,
      data.level,
      data.amount,
      data.purchaseAmount,
      data.txHash || null
    ]);
    return result.insertId;
  }

  /**
   * 获取用户的奖励统计
   * @param {number} userId 
   */
  static async getUserStats(userId) {
    const sql = `
      SELECT 
        COUNT(*) as total_count,
        SUM(CASE WHEN level = 1 THEN amount ELSE 0 END) as level1_total,
        SUM(CASE WHEN level = 2 THEN amount ELSE 0 END) as level2_total,
        SUM(amount) as total_rewards
      FROM referral_rewards
      WHERE recipient_id = ?
    `;
    const result = await db.query(sql, [userId]);
    return result[0];
  }

  /**
   * 获取用户的奖励记录
   * @param {number} userId 
   * @param {number} page 
   * @param {number} pageSize 
   */
  static async getUserRewards(userId, page = 1, pageSize = 10) {
    const sql = `
      SELECT rr.*, u.wallet_address as from_wallet
      FROM referral_rewards rr
      JOIN users u ON rr.from_user_id = u.id
      WHERE rr.recipient_id = ?
      ORDER BY rr.created_at DESC
      LIMIT ? OFFSET ?
    `;
    const rewards = await db.query(sql, [
      userId,
      pageSize,
      (page - 1) * pageSize
    ]);

    // 获取总数
    const [{ total }] = await db.query(
      'SELECT COUNT(*) as total FROM referral_rewards WHERE recipient_id = ?',
      [userId]
    );

    return {
      data: rewards,
      total,
      page,
      pageSize
    };
  }
}

module.exports = ReferralReward;
