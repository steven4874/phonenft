# 快速开始指南

## 系统概述

手机NFT募资系统已完成以下核心功能开发：

### ✅ 已完成模块

1. **智能合约（100%）**
   - PhoneNFT合约（ERC-1155）
   - ReferralReward推荐奖励合约
   - EarningDistribution收益分配合约
   - 完整的测试套件和部署脚本

2. **后端服务（100%）**
   - 数据库设计和迁移工具
   - 用户端API（用户、项目、推荐）
   - 管理端API（项目管理、收益分配、统计）
   - 区块链事件监听服务
   - 收益分配服务

3. **文档（100%）**
   - API文档
   - 部署指南
   - 开发指南

### ⏳ 待开发模块

- 前端用户界面（需要React/Next.js开发）
- 管理后台界面（需要UI框架开发）

## 快速启动

### 第一步：环境准备

确保安装以下软件：
- Node.js 16.x 或更高版本
- MySQL 5.7 或更高版本
- Git

### 第二步：克隆项目

```bash
git clone <repository-url>
cd phonenft
```

### 第三步：初始化数据库

1. 创建MySQL数据库：
```bash
mysql -u root -p
```

```sql
CREATE DATABASE phonenft CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

2. 运行数据库迁移：
```bash
cd backend
npm install
cp .env.example .env
# 编辑.env配置数据库连接
npm run db:migrate
```

### 第四步：部署智能合约（本地测试）

```bash
# 新开终端1：启动本地区块链
cd contracts
npm install
npx hardhat node
```

```bash
# 新开终端2：部署合约
cd contracts
npx hardhat run scripts/deploy.js --network localhost
```

部署完成后，记录合约地址。

### 第五步：配置后端

编辑 `backend/.env` 文件，填入合约地址：

```env
# 数据库配置
DB_HOST=localhost
DB_PORT=3306
DB_NAME=phonenft
DB_USER=root
DB_PASSWORD=你的密码

# 合约地址（从部署输出复制）
PHONE_NFT_ADDRESS=0x...
REFERRAL_REWARD_ADDRESS=0x...
EARNING_DISTRIBUTION_ADDRESS=0x...
USDT_ADDRESS=0x...

# 区块链配置
NETWORK=localhost
RPC_URL=http://127.0.0.1:8545
CHAIN_ID=1337
```

### 第六步：启动后端服务

```bash
cd backend
npm run dev
```

服务启动后访问：http://localhost:3000/health

### 第七步：测试API

使用Postman或curl测试API：

```bash
# 获取项目列表
curl http://localhost:3000/api/projects

# 获取用户信息（会自动创建）
curl http://localhost:3000/api/users/0x70997970C51812dc3A010C7d01b50e0d17dc79C8
```

## 后续开发建议

### 前端开发

建议使用以下技术栈：
- **框架**: Next.js 13+ (App Router)
- **UI组件**: Ant Design 或 Tailwind CSS + Headless UI
- **Web3集成**: wagmi + viem
- **状态管理**: Zustand 或 React Context
- **表单**: React Hook Form
- **HTTP客户端**: Axios

#### 初始化前端项目

```bash
cd frontend
npx create-next-app@latest . --typescript --tailwind --app
npm install wagmi viem @rainbow-me/rainbowkit
npm install axios zustand react-hook-form
```

#### 关键页面开发顺序

1. **首页** - 展示项目列表
2. **项目详情页** - 显示项目信息和购买组件
3. **钱包连接** - 集成Web3钱包
4. **购买流程** - NFT购买和推荐码输入
5. **我的资产** - 用户NFT和收益展示
6. **推荐中心** - 推荐码和奖励

### 管理后台开发

建议使用：
- **框架**: React + Ant Design Pro
- **路由**: React Router
- **图表**: Apache ECharts

```bash
cd admin-panel
npx create-react-app . --template typescript
npm install antd @ant-design/pro-components
npm install react-router-dom axios echarts
```

#### 核心功能模块

1. **登录/权限** - JWT认证
2. **项目管理** - 创建、编辑、发布项目
3. **收益分配** - 创建分配任务、审批、执行
4. **数据统计** - Dashboard展示关键指标
5. **系统配置** - 配置推荐比例等参数

## 功能测试流程

### 1. 测试项目创建

使用管理端API创建项目：

```bash
curl -X POST http://localhost:3000/api/admin/projects \
  -H "Content-Type: application/json" \
  -d '{
    "name": "iPhone 15 Pro测试项目",
    "description": "这是一个测试项目",
    "coverImage": "https://example.com/image.jpg",
    "fundingGoal": "10000",
    "totalSupply": 100,
    "price": "100",
    "saleType": "份额",
    "dividendPeriod": "半年",
    "operatingMonths": 24,
    "projectWallet": "0x70997970C51812dc3A010C7d01b50e0d17dc79C8"
  }'
```

### 2. 测试NFT购买

通过Hardhat console进行测试：

```javascript
npx hardhat console --network localhost

const usdt = await ethers.getContractAt("MockUSDT", "USDT地址");
const nft = await ethers.getContractAt("PhoneNFT", "NFT地址");

// 授权USDT
await usdt.approve(nft.address, ethers.utils.parseUnits("10000", 6));

// 购买NFT
await nft.buyNFT(1, 10, ethers.constants.AddressZero);
```

### 3. 测试收益分配

```bash
# 创建分配任务
curl -X POST http://localhost:3000/api/admin/distributions \
  -H "Content-Type: application/json" \
  -d '{
    "projectId": 1,
    "totalAmount": "100",
    "period": "2024-H1"
  }'

# 审批分配
curl -X POST http://localhost:3000/api/admin/distributions/1/approve

# 后端会自动执行分配
```

## 开发提示

### 调试技巧

1. **查看后端日志** - 实时显示区块链事件
2. **使用Hardhat Console** - 测试合约交互
3. **检查数据库** - 验证数据是否正确写入

### 常见问题

**Q: 合约部署后地址无法连接？**
A: 确保后端配置的合约地址正确，RPC_URL可访问。

**Q: 数据库迁移失败？**
A: 检查MySQL服务是否运行，用户权限是否正确。

**Q: 事件监听不工作？**
A: 确认合约地址已配置，Hardhat node正在运行。

## 生产部署建议

### 安全检查

- [ ] 智能合约安全审计
- [ ] 后端API鉴权和限流
- [ ] 私钥安全存储（HSM或KMS）
- [ ] HTTPS配置
- [ ] 数据库备份策略

### 性能优化

- [ ] API响应缓存（Redis）
- [ ] 数据库查询优化
- [ ] CDN加速静态资源
- [ ] 负载均衡

### 监控告警

- [ ] 服务器资源监控
- [ ] API错误率监控
- [ ] 区块链同步状态监控
- [ ] 数据库性能监控

## 支持与反馈

- 查看完整文档: `/docs`目录
- API参考: `/docs/api.md`
- 开发指南: `/docs/development.md`
- 部署指南: `/docs/deployment.md`

## 下一步

1. **如果你是前端开发** - 开始开发用户界面和Web3集成
2. **如果你是合约开发** - 进行安全审计和Gas优化
3. **如果你是后端开发** - 优化API性能和添加更多功能
4. **如果你是运维** - 准备生产环境部署方案

---

**项目状态**: 核心功能开发完成，UI开发待开始
**最后更新**: 2024年10月24日
