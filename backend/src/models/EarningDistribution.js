const db = require('../database/connection');

class EarningDistribution {
  /**
   * 创建分配任务
   * @param {object} data 
   */
  static async create(data) {
    const sql = `
      INSERT INTO earning_distributions (
        project_id, period, total_amount, recipient_count, status
      ) VALUES (?, ?, ?, 0, ?)
    `;
    const result = await db.query(sql, [
      data.projectId,
      data.period,
      data.totalAmount,
      data.status || 'pending'
    ]);
    return result.insertId;
  }

  /**
   * 获取分配列表
   * @param {object} filters 
   * @param {number} page 
   * @param {number} pageSize 
   */
  static async list(filters = {}, page = 1, pageSize = 10) {
    let sql = `
      SELECT ed.*, p.name as project_name
      FROM earning_distributions ed
      JOIN projects p ON ed.project_id = p.id
      WHERE 1=1
    `;
    const params = [];

    if (filters.projectId) {
      sql += ' AND ed.project_id = ?';
      params.push(filters.projectId);
    }

    if (filters.status) {
      sql += ' AND ed.status = ?';
      params.push(filters.status);
    }

    sql += ' ORDER BY ed.created_at DESC LIMIT ? OFFSET ?';
    params.push(pageSize, (page - 1) * pageSize);

    const distributions = await db.query(sql, params);

    // 获取总数
    let countSql = 'SELECT COUNT(*) as total FROM earning_distributions WHERE 1=1';
    const countParams = [];
    if (filters.projectId) {
      countSql += ' AND project_id = ?';
      countParams.push(filters.projectId);
    }
    if (filters.status) {
      countSql += ' AND status = ?';
      countParams.push(filters.status);
    }

    const [{ total }] = await db.query(countSql, countParams);

    return {
      data: distributions,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize)
    };
  }

  /**
   * 通过ID获取分配
   * @param {number} id 
   */
  static async findById(id) {
    const sql = 'SELECT * FROM earning_distributions WHERE id = ?';
    const distributions = await db.query(sql, [id]);
    return distributions[0];
  }

  /**
   * 获取分配详情（包含每个接收人的金额）
   * @param {number} distributionId 
   */
  static async getDetails(distributionId) {
    const sql = `
      SELECT er.*, u.wallet_address
      FROM earning_records er
      JOIN users u ON er.user_id = u.id
      WHERE er.distribution_id = ?
      ORDER BY er.earning_amount DESC
    `;
    return await db.query(sql, [distributionId]);
  }

  /**
   * 审批分配
   * @param {number} id 
   * @param {number} adminId 
   */
  static async approve(id, adminId) {
    const sql = `
      UPDATE earning_distributions
      SET status = 'approved', approved_by = ?, approved_at = NOW()
      WHERE id = ? AND status = 'pending'
    `;
    await db.query(sql, [adminId, id]);
  }

  /**
   * 更新状态
   * @param {number} id 
   * @param {string} status 
   */
  static async updateStatus(id, status) {
    const sql = 'UPDATE earning_distributions SET status = ? WHERE id = ?';
    await db.query(sql, [status, id]);
  }

  /**
   * 更新接收人数量
   * @param {number} id 
   * @param {number} count 
   */
  static async updateRecipientCount(id, count) {
    const sql = 'UPDATE earning_distributions SET recipient_count = ? WHERE id = ?';
    await db.query(sql, [count, id]);
  }

  /**
   * 标记为执行完成
   * @param {number} id 
   */
  static async markCompleted(id) {
    const sql = `
      UPDATE earning_distributions
      SET status = 'completed', executed_at = NOW()
      WHERE id = ?
    `;
    await db.query(sql, [id]);
  }
}

module.exports = EarningDistribution;
