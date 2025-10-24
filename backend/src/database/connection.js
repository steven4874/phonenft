const mysql = require('mysql2/promise');
require('dotenv').config();

// 数据库连接池配置
const poolConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'phonenft',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  timezone: '+00:00'
};

// 创建连接池
const pool = mysql.createPool(poolConfig);

/**
 * 执行查询
 * @param {string} sql SQL语句
 * @param {Array} params 参数
 * @returns {Promise}
 */
async function query(sql, params = []) {
  try {
    const [rows] = await pool.execute(sql, params);
    return rows;
  } catch (error) {
    console.error('Database query error:', error);
    throw error;
  }
}

/**
 * 开始事务
 * @returns {Promise<Connection>}
 */
async function getTransaction() {
  const connection = await pool.getConnection();
  await connection.beginTransaction();
  return connection;
}

/**
 * 提交事务
 * @param {Connection} connection
 */
async function commit(connection) {
  await connection.commit();
  connection.release();
}

/**
 * 回滚事务
 * @param {Connection} connection
 */
async function rollback(connection) {
  await connection.rollback();
  connection.release();
}

/**
 * 测试数据库连接
 */
async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log('✓ 数据库连接成功');
    connection.release();
    return true;
  } catch (error) {
    console.error('✗ 数据库连接失败:', error.message);
    return false;
  }
}

module.exports = {
  pool,
  query,
  getTransaction,
  commit,
  rollback,
  testConnection
};
