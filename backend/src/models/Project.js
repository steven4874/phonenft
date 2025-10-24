const db = require('../database/connection');

class Project {
  /**
   * 创建项目
   * @param {object} projectData 
   */
  static async create(projectData) {
    const sql = `
      INSERT INTO projects (
        name, description, cover_image, funding_goal, total_supply,
        price, sale_type, dividend_period, operating_months,
        status, project_wallet
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    const result = await db.query(sql, [
      projectData.name,
      projectData.description,
      projectData.coverImage,
      projectData.fundingGoal,
      projectData.totalSupply,
      projectData.price,
      projectData.saleType,
      projectData.dividendPeriod,
      projectData.operatingMonths,
      projectData.status || 'draft',
      projectData.projectWallet
    ]);
    return result.insertId;
  }

  /**
   * 获取项目列表
   * @param {object} filters 
   * @param {number} page 
   * @param {number} pageSize 
   */
  static async list(filters = {}, page = 1, pageSize = 10) {
    let sql = 'SELECT * FROM projects WHERE 1=1';
    const params = [];

    if (filters.status) {
      sql += ' AND status = ?';
      params.push(filters.status);
    }

    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(pageSize, (page - 1) * pageSize);

    const projects = await db.query(sql, params);

    // 获取总数
    let countSql = 'SELECT COUNT(*) as total FROM projects WHERE 1=1';
    const countParams = [];
    if (filters.status) {
      countSql += ' AND status = ?';
      countParams.push(filters.status);
    }
    const [{ total }] = await db.query(countSql, countParams);

    return {
      data: projects,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize)
    };
  }

  /**
   * 通过ID获取项目
   * @param {number} id 
   */
  static async findById(id) {
    const sql = 'SELECT * FROM projects WHERE id = ?';
    const projects = await db.query(sql, [id]);
    return projects[0];
  }

  /**
   * 通过链上ID获取项目
   * @param {number} projectIdOnChain 
   */
  static async findByChainId(projectIdOnChain) {
    const sql = 'SELECT * FROM projects WHERE project_id_on_chain = ?';
    const projects = await db.query(sql, [projectIdOnChain]);
    return projects[0];
  }

  /**
   * 更新项目
   * @param {number} id 
   * @param {object} updates 
   */
  static async update(id, updates) {
    const fields = [];
    const values = [];

    const allowedFields = [
      'name', 'description', 'cover_image', 'status', 'contract_address',
      'project_id_on_chain', 'metadata_uri', 'deadline', 'sold_amount'
    ];

    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        fields.push(`${field} = ?`);
        values.push(updates[field]);
      }
    }

    if (fields.length === 0) return;

    values.push(id);
    const sql = `UPDATE projects SET ${fields.join(', ')} WHERE id = ?`;
    await db.query(sql, values);
  }

  /**
   * 增加已售份额
   * @param {number} id 
   * @param {number} amount 
   */
  static async increaseSoldAmount(id, amount) {
    const sql = 'UPDATE projects SET sold_amount = sold_amount + ? WHERE id = ?';
    await db.query(sql, [amount, id]);
  }

  /**
   * 获取项目统计
   * @param {number} id 
   */
  static async getStats(id) {
    const sql = `
      SELECT 
        p.*,
        COUNT(DISTINCT nh.user_id) as holder_count,
        COALESCE(SUM(pr.total_price), 0) as total_raised
      FROM projects p
      LEFT JOIN nft_holders nh ON p.id = nh.project_id
      LEFT JOIN purchase_records pr ON p.id = pr.project_id
      WHERE p.id = ?
      GROUP BY p.id
    `;
    const result = await db.query(sql, [id]);
    return result[0];
  }
}

module.exports = Project;
