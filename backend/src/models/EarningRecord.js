const db = require('../database/connection');

class EarningRecord {
  /**
   * 创建收益记录
   * @param {object} data 
   */
  static async create(data) {
    const sql = `
      INSERT INTO earning_records (
        distribution_id, user_id, holding_amount, earning_amount, tx_hash
      ) VALUES (?, ?, ?, ?, ?)
    `;
    const result = await db.query(sql, [
      data.distributionId,
      data.userId,
      data.holdingAmount,
      data.earningAmount,
      data.txHash || null
    ]);
    return result.insertId;
  }

  /**
   * 获取用户的收益记录
   * @param {number} userId 
   * @param {number} page 
   * @param {number} pageSize 
   */
  static async getUserEarnings(userId, page = 1, pageSize = 10) {
    const sql = `
      SELECT er.*, ed.period, ed.project_id, p.name as project_name
      FROM earning_records er
      JOIN earning_distributions ed ON er.distribution_id = ed.id
      JOIN projects p ON ed.project_id = p.id
      WHERE er.user_id = ?
      ORDER BY er.created_at DESC
      LIMIT ? OFFSET ?
    `;
    const records = await db.query(sql, [
      userId,
      pageSize,
      (page - 1) * pageSize
    ]);

    // 获取总数
    const [{ total }] = await db.query(
      'SELECT COUNT(*) as total FROM earning_records WHERE user_id = ?',
      [userId]
    );

    return {
      data: records,
      total,
      page,
      pageSize
    };
  }

  /**
   * 获取用户的总收益
   * @param {number} userId 
   */
  static async getUserTotalEarnings(userId) {
    const sql = `
      SELECT SUM(earning_amount) as total_earnings
      FROM earning_records
      WHERE user_id = ?
    `;
    const result = await db.query(sql, [userId]);
    return result[0]?.total_earnings || 0;
  }

  /**
   * 获取项目的收益记录
   * @param {number} projectId 
   */
  static async getProjectEarnings(projectId) {
    const sql = `
      SELECT er.*, u.wallet_address, ed.period
      FROM earning_records er
      JOIN earning_distributions ed ON er.distribution_id = ed.id
      JOIN users u ON er.user_id = u.id
      WHERE ed.project_id = ?
      ORDER BY er.created_at DESC
    `;
    return await db.query(sql, [projectId]);
  }
}

module.exports = EarningRecord;
