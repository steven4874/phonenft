const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config();

/**
 * 数据库迁移脚本
 */
async function migrate() {
  let connection;
  
  try {
    // 创建不指定数据库的连接
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      multipleStatements: true
    });

    console.log('开始执行数据库迁移...\n');

    // 读取schema.sql文件
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');

    // 执行SQL
    await connection.query(schemaSql);
    
    console.log('✓ 数据库表创建成功');
    console.log('✓ 默认配置插入成功');
    console.log('\n数据库迁移完成！');

  } catch (error) {
    console.error('✗ 数据库迁移失败:', error.message);
    throw error;
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

// 如果直接执行此文件
if (require.main === module) {
  migrate()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = migrate;
