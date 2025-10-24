const db = require('../database/connection');

class User {
  /**
   * 通过钱包地址获取用户
   * @param {string} walletAddress 
   */
  static async findByWallet(walletAddress) {
    const sql = 'SELECT * FROM users WHERE wallet_address = ?';
    const users = await db.query(sql, [walletAddress.toLowerCase()]);
    return users[0];
  }

  /**
   * 通过推荐码获取用户
   * @param {string} referralCode 
   */
  static async findByReferralCode(referralCode) {
    const sql = 'SELECT * FROM users WHERE referral_code = ?';
    const users = await db.query(sql, [referralCode]);
    return users[0];
  }

  /**
   * 创建用户
   * @param {string} walletAddress 
   * @param {string} referralCode 
   * @param {number} referrerId 
   */
  static async create(walletAddress, referralCode, referrerId = null) {
    const sql = `
      INSERT INTO users (wallet_address, referral_code, referrer_id)
      VALUES (?, ?, ?)
    `;
    const result = await db.query(sql, [
      walletAddress.toLowerCase(),
      referralCode,
      referrerId
    ]);
    return result.insertId;
  }

  /**
   * 生成唯一推荐码
   */
  static async generateReferralCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code;
    let exists = true;

    while (exists) {
      code = '';
      for (let i = 0; i < 8; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      const user = await this.findByReferralCode(code);
      exists = !!user;
    }

    return code;
  }

  /**
   * 更新用户统计
   * @param {number} userId 
   * @param {object} updates 
   */
  static async updateStats(userId, updates) {
    const fields = [];
    const values = [];

    if (updates.totalInvested !== undefined) {
      fields.push('total_invested = total_invested + ?');
      values.push(updates.totalInvested);
    }
    if (updates.totalEarnings !== undefined) {
      fields.push('total_earnings = total_earnings + ?');
      values.push(updates.totalEarnings);
    }
    if (updates.totalReferralRewards !== undefined) {
      fields.push('total_referral_rewards = total_referral_rewards + ?');
      values.push(updates.totalReferralRewards);
    }

    if (fields.length === 0) return;

    values.push(userId);
    const sql = `UPDATE users SET ${fields.join(', ')} WHERE id = ?`;
    await db.query(sql, values);
  }

  /**
   * 获取用户的推荐人信息
   * @param {number} userId 
   */
  static async getReferrerChain(userId) {
    const sql = `
      SELECT u1.id as level1_id, u1.wallet_address as level1_wallet,
             u2.id as level2_id, u2.wallet_address as level2_wallet
      FROM users u1
      LEFT JOIN users u2 ON u1.referrer_id = u2.id
      WHERE u1.id = ?
    `;
    const result = await db.query(sql, [userId]);
    return result[0];
  }

  /**
   * 获取用户的推荐列表
   * @param {number} userId 
   */
  static async getReferrals(userId) {
    const sql = `
      SELECT id, wallet_address, created_at, 
             total_invested, total_earnings
      FROM users
      WHERE referrer_id = ?
      ORDER BY created_at DESC
    `;
    return await db.query(sql, [userId]);
  }
}

module.exports = User;
