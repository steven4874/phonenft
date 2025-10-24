const db = require('../database/connection');

class NFTHolder {
  /**
   * 创建或更新持有记录
   * @param {number} userId 
   * @param {number} projectId 
   * @param {number} amount 
   */
  static async upsert(userId, projectId, amount) {
    const sql = `
      INSERT INTO nft_holders (user_id, project_id, amount)
      VALUES (?, ?, ?)
      ON DUPLICATE KEY UPDATE amount = amount + VALUES(amount)
    `;
    await db.query(sql, [userId, projectId, amount]);
  }

  /**
   * 获取用户的持有列表
   * @param {number} userId 
   * @param {number} page 
   * @param {number} pageSize 
   */
  static async getUserHoldings(userId, page = 1, pageSize = 10) {
    const sql = `
      SELECT nh.*, p.name, p.cover_image, p.price, p.total_supply,
             p.sold_amount, p.status
      FROM nft_holders nh
      JOIN projects p ON nh.project_id = p.id
      WHERE nh.user_id = ? AND nh.amount > 0
      ORDER BY nh.updated_at DESC
      LIMIT ? OFFSET ?
    `;
    const holdings = await db.query(sql, [
      userId,
      pageSize,
      (page - 1) * pageSize
    ]);

    // 获取总数
    const [{ total }] = await db.query(
      'SELECT COUNT(*) as total FROM nft_holders WHERE user_id = ? AND amount > 0',
      [userId]
    );

    return {
      data: holdings,
      total,
      page,
      pageSize
    };
  }

  /**
   * 获取项目的所有持有者
   * @param {number} projectId 
   */
  static async getProjectHolders(projectId) {
    const sql = `
      SELECT nh.user_id, nh.amount, u.wallet_address
      FROM nft_holders nh
      JOIN users u ON nh.user_id = u.id
      WHERE nh.project_id = ? AND nh.amount > 0
      ORDER BY nh.amount DESC
    `;
    return await db.query(sql, [projectId]);
  }

  /**
   * 获取用户在某项目的持有量
   * @param {number} userId 
   * @param {number} projectId 
   */
  static async getHolding(userId, projectId) {
    const sql = `
      SELECT amount FROM nft_holders
      WHERE user_id = ? AND project_id = ?
    `;
    const result = await db.query(sql, [userId, projectId]);
    return result[0]?.amount || 0;
  }
}

module.exports = NFTHolder;
