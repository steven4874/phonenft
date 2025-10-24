const express = require('express');
const cors = require('cors');
const config = require('./config');
const db = require('./database/connection');
const blockchainListener = require('./listeners/blockchainListener');

// 创建Express应用
const app = express();

// 中间件
app.use(cors(config.cors));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 请求日志
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// API路由
app.use('/api/projects', require('./api/projects'));
app.use('/api/users', require('./api/users'));
app.use('/api/referral', require('./api/referral'));
app.use('/api/admin', require('./api/admin'));

// 健康检查
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    env: config.server.env
  });
});

// 404处理
app.use((req, res) => {
  res.status(404).json({ error: '接口不存在' });
});

// 错误处理
app.use((err, req, res, next) => {
  console.error('服务器错误:', err);
  res.status(500).json({ error: '服务器内部错误' });
});

// 启动服务器
async function start() {
  try {
    // 测试数据库连接
    const dbConnected = await db.testConnection();
    if (!dbConnected) {
      console.error('数据库连接失败，请检查配置');
      process.exit(1);
    }

    // 启动区块链事件监听（如果配置了合约地址）
    if (config.blockchain.contracts.phoneNFT) {
      await blockchainListener.start();
    } else {
      console.log('未配置合约地址，跳过区块链事件监听');
    }

    // 启动HTTP服务器
    app.listen(config.server.port, () => {
      console.log('='.repeat(50));
      console.log('手机NFT募资系统后端服务');
      console.log('='.repeat(50));
      console.log(`环境: ${config.server.env}`);
      console.log(`端口: ${config.server.port}`);
      console.log(`数据库: ${config.database.name}@${config.database.host}`);
      console.log(`区块链网络: ${config.blockchain.network}`);
      console.log('='.repeat(50));
      console.log(`服务已启动: http://localhost:${config.server.port}`);
      console.log(`健康检查: http://localhost:${config.server.port}/health`);
      console.log('='.repeat(50));
    });

  } catch (error) {
    console.error('启动失败:', error);
    process.exit(1);
  }
}

// 优雅退出
process.on('SIGINT', async () => {
  console.log('\n正在关闭服务器...');
  blockchainListener.stop();
  await db.pool.end();
  process.exit(0);
});

// 启动
start();

module.exports = app;
