# 部署指南

## 前置要求

### 环境要求
- Node.js >= 16.x
- MySQL >= 5.7 或 MariaDB >= 10.3
- npm 或 yarn
- Git

### 开发工具（可选）
- MetaMask 钱包
- Hardhat（智能合约开发）
- Postman（API测试）

## 一、智能合约部署

### 1. 安装依赖

```bash
cd contracts
npm install
```

### 2. 配置环境变量

复制 `.env.example` 为 `.env` 并配置：

```bash
cp .env.example .env
```

编辑 `.env` 文件：
```
PRIVATE_KEY=你的私钥
GOERLI_RPC_URL=你的Goerli节点URL（如Infura）
POLYGON_RPC_URL=你的Polygon节点URL
ETHERSCAN_API_KEY=你的Etherscan API密钥
```

### 3. 编译合约

```bash
npx hardhat compile
```

### 4. 运行测试

```bash
npx hardhat test
```

### 5. 部署合约

#### 本地网络部署（开发测试）

```bash
# 启动本地节点
npx hardhat node

# 新开终端，部署合约
npx hardhat run scripts/deploy.js --network localhost
```

#### 测试网部署（Goerli）

```bash
npx hardhat run scripts/deploy.js --network goerli
```

#### 主网部署（Polygon）

```bash
npx hardhat run scripts/deploy.js --network polygon
```

### 6. 验证合约（可选）

```bash
npx hardhat verify --network goerli 合约地址 构造函数参数
```

## 二、后端服务部署

### 1. 安装依赖

```bash
cd backend
npm install
```

### 2. 配置环境变量

```bash
cp .env.example .env
```

编辑 `.env` 文件，填写数据库和合约地址：

```
# 数据库配置
DB_HOST=localhost
DB_PORT=3306
DB_NAME=phonenft
DB_USER=root
DB_PASSWORD=你的数据库密码

# 合约地址（从部署输出中获取）
PHONE_NFT_ADDRESS=0x...
REFERRAL_REWARD_ADDRESS=0x...
EARNING_DISTRIBUTION_ADDRESS=0x...
USDT_ADDRESS=0x...

# 区块链配置
NETWORK=goerli
RPC_URL=你的RPC URL
CHAIN_ID=5
```

### 3. 创建数据库

```bash
# 登录MySQL
mysql -u root -p

# 创建数据库
CREATE DATABASE phonenft CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 4. 运行数据库迁移

```bash
npm run db:migrate
```

### 5. 启动服务

#### 开发模式
```bash
npm run dev
```

#### 生产模式
```bash
npm start
```

### 6. 验证服务

访问 `http://localhost:3000/health` 应该返回：
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "env": "development"
}
```

## 三、前端应用部署

### 1. 安装依赖

```bash
cd frontend
npm install
```

### 2. 配置环境变量

```bash
cp .env.example .env.local
```

编辑 `.env.local`：
```
NEXT_PUBLIC_API_URL=http://localhost:3000
NEXT_PUBLIC_CHAIN_ID=5
NEXT_PUBLIC_RPC_URL=你的RPC URL
NEXT_PUBLIC_PHONE_NFT_ADDRESS=0x...
NEXT_PUBLIC_USDT_ADDRESS=0x...
```

### 3. 启动开发服务器

```bash
npm run dev
```

访问 `http://localhost:3001`

### 4. 构建生产版本

```bash
npm run build
npm start
```

## 四、管理后台部署

### 1. 安装依赖

```bash
cd admin-panel
npm install
```

### 2. 配置环境变量

```bash
cp .env.example .env.local
```

### 3. 启动服务

```bash
npm run dev
```

访问 `http://localhost:3002`

## 五、生产环境部署

### 使用Docker部署（推荐）

1. 创建 `docker-compose.yml`
2. 构建镜像：`docker-compose build`
3. 启动服务：`docker-compose up -d`

### 使用PM2部署

#### 后端服务
```bash
cd backend
npm install pm2 -g
pm2 start src/index.js --name phonenft-backend
pm2 save
```

#### 前端应用
```bash
cd frontend
npm run build
pm2 start npm --name phonenft-frontend -- start
```

### Nginx配置示例

```nginx
server {
    listen 80;
    server_name api.phonenft.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}

server {
    listen 80;
    server_name phonenft.com;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## 六、验证部署

### 1. 检查智能合约
- 访问区块链浏览器查看合约
- 验证合约代码
- 测试合约交互

### 2. 检查后端服务
```bash
curl http://localhost:3000/health
curl http://localhost:3000/api/projects
```

### 3. 检查前端应用
- 访问首页
- 测试钱包连接
- 测试项目列表显示

## 七、安全检查清单

- [ ] 更改所有默认密码
- [ ] 启用HTTPS
- [ ] 配置防火墙规则
- [ ] 设置数据库访问限制
- [ ] 备份私钥到安全位置
- [ ] 启用日志记录
- [ ] 配置监控告警
- [ ] 进行安全审计

## 八、常见问题

### 合约部署失败
- 检查网络配置
- 确认账户余额充足
- 查看Gas价格设置

### 数据库连接失败
- 检查数据库服务是否启动
- 验证用户名密码
- 确认网络连接

### 前端无法连接钱包
- 检查MetaMask是否安装
- 确认网络ID是否正确
- 查看浏览器控制台错误

## 九、监控和维护

### 日志管理
- 应用日志：`/var/log/phonenft/`
- 数据库日志：MySQL慢查询日志
- 区块链事件日志

### 备份策略
- 数据库：每日自动备份
- 配置文件：版本控制
- 私钥：离线冷存储

### 性能监控
- 使用PM2监控进程
- 设置数据库性能监控
- 配置服务器资源告警

## 支持

如遇到问题，请查看：
- GitHub Issues
- 技术文档
- 联系开发团队
