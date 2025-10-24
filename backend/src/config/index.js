require('dotenv').config();

module.exports = {
  // 服务器配置
  server: {
    port: process.env.PORT || 3000,
    env: process.env.NODE_ENV || 'development'
  },

  // 数据库配置
  database: {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    name: process.env.DB_NAME || 'phonenft',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || ''
  },

  // 区块链配置
  blockchain: {
    network: process.env.NETWORK || 'localhost',
    rpcUrl: process.env.RPC_URL || 'http://127.0.0.1:8545',
    chainId: parseInt(process.env.CHAIN_ID) || 1337,
    contracts: {
      phoneNFT: process.env.PHONE_NFT_ADDRESS || '',
      referralReward: process.env.REFERRAL_REWARD_ADDRESS || '',
      earningDistribution: process.env.EARNING_DISTRIBUTION_ADDRESS || '',
      usdt: process.env.USDT_ADDRESS || ''
    }
  },

  // JWT配置
  jwt: {
    secret: process.env.JWT_SECRET || 'your-secret-key-change-in-production',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  },

  // IPFS配置
  ipfs: {
    apiUrl: process.env.IPFS_API_URL || 'https://ipfs.infura.io:5001',
    gateway: process.env.IPFS_GATEWAY || 'https://ipfs.io/ipfs/'
  },

  // 管理员配置
  admin: {
    walletAddress: process.env.ADMIN_WALLET_ADDRESS || ''
  },

  // 服务配置
  service: {
    blockConfirmation: parseInt(process.env.BLOCK_CONFIRMATION) || 3,
    eventPollInterval: parseInt(process.env.EVENT_POLL_INTERVAL) || 5000
  },

  // CORS配置
  cors: {
    origin: process.env.CORS_ORIGIN || '*',
    credentials: true
  }
};
