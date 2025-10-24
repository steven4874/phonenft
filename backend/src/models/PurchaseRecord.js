const db = require('../database/connection');

class PurchaseRecord {
  /**
   * 创建购买记录
   * @param {object} data 
   */
  static async create(data) {
    const sql = `
      INSERT INTO purchase_records (
        tx_hash, user_id, project_id, amount, total_price, referrer_id
      ) VALUES (?, ?, ?, ?, ?, ?)
    `;
    const result = await db.query(sql, [
      data.txHash,
      data.userId,
      data.projectId,
      data.amount,
      data.totalPrice,
      data.referrerId || null
    ]);
    return result.insertId;
  }

  /**
   * 获取用户的购买记录
   * @param {number} userId 
   * @param {number} page 
   * @param {number} pageSize 
   */
  static async getUserPurchases(userId, page = 1, pageSize = 10) {
    const sql = `
      SELECT pr.*, p.name as project_name, p.cover_image
      FROM purchase_records pr
      JOIN projects p ON pr.project_id = p.id
      WHERE pr.user_id = ?
      ORDER BY pr.created_at DESC
      LIMIT ? OFFSET ?
    `;
    const purchases = await db.query(sql, [
      userId,
      pageSize,
      (page - 1) * pageSize
    ]);

    // 获取总数
    const [{ total }] = await db.query(
      'SELECT COUNT(*) as total FROM purchase_records WHERE user_id = ?',
      [userId]
    );

    return {
      data: purchases,
      total,
      page,
      pageSize
    };
  }

  /**
   * 通过交易哈希获取记录
   * @param {string} txHash 
   */
  static async findByTxHash(txHash) {
    const sql = 'SELECT * FROM purchase_records WHERE tx_hash = ?';
    const records = await db.query(sql, [txHash]);
    return records[0];
  }

  /**
   * 获取项目的购买记录
   * @param {number} projectId 
   */
  static async getProjectPurchases(projectId) {
    const sql = `
      SELECT pr.*, u.wallet_address
      FROM purchase_records pr
      JOIN users u ON pr.user_id = u.id
      WHERE pr.project_id = ?
      ORDER BY pr.created_at DESC
    `;
    return await db.query(sql, [projectId]);
  }
}

module.exports = PurchaseRecord;
