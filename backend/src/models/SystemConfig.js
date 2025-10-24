const db = require('../database/connection');

class SystemConfig {
  /**
   * 获取所有配置
   */
  static async getAll() {
    const sql = 'SELECT * FROM system_configs ORDER BY config_key';
    const configs = await db.query(sql);
    
    // 转换为键值对对象
    const configObj = {};
    configs.forEach(config => {
      try {
        configObj[config.config_key] = JSON.parse(config.config_value);
      } catch {
        configObj[config.config_key] = config.config_value;
      }
    });
    
    return configObj;
  }

  /**
   * 获取单个配置
   * @param {string} key 
   */
  static async get(key) {
    const sql = 'SELECT * FROM system_configs WHERE config_key = ?';
    const configs = await db.query(sql, [key]);
    
    if (configs.length === 0) {
      return null;
    }
    
    try {
      return JSON.parse(configs[0].config_value);
    } catch {
      return configs[0].config_value;
    }
  }

  /**
   * 更新配置
   * @param {string} key 
   * @param {any} value 
   */
  static async update(key, value) {
    const configValue = typeof value === 'object' 
      ? JSON.stringify(value) 
      : String(value);
    
    const sql = `
      INSERT INTO system_configs (config_key, config_value)
      VALUES (?, ?)
      ON DUPLICATE KEY UPDATE config_value = VALUES(config_value)
    `;
    
    await db.query(sql, [key, configValue]);
  }

  /**
   * 删除配置
   * @param {string} key 
   */
  static async delete(key) {
    const sql = 'DELETE FROM system_configs WHERE config_key = ?';
    await db.query(sql, [key]);
  }

  /**
   * 批量更新配置
   * @param {object} configs 键值对对象
   */
  static async updateBatch(configs) {
    const connection = await db.getTransaction();
    
    try {
      for (const [key, value] of Object.entries(configs)) {
        const configValue = typeof value === 'object' 
          ? JSON.stringify(value) 
          : String(value);
        
        await connection.execute(
          `INSERT INTO system_configs (config_key, config_value)
           VALUES (?, ?)
           ON DUPLICATE KEY UPDATE config_value = VALUES(config_value)`,
          [key, configValue]
        );
      }
      
      await db.commit(connection);
    } catch (error) {
      await db.rollback(connection);
      throw error;
    }
  }
}

module.exports = SystemConfig;
