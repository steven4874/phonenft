# 手机NFT募资系统

一个基于区块链技术的创新融资平台，允许用户通过购买NFT参与手机项目的募资，并享有项目收益分成。

## 项目概述

手机NFT募资系统采用Web3.0架构，结合智能合约实现去中心化的资金管理和收益分配。

### 核心价值
- **项目方**：获得创新的募资渠道，降低融资成本
- **投资者**：低门槛参与项目投资，获得透明的收益分配
- **平台方**：通过推荐机制促进用户增长，建立NFT生态

## 技术栈

- **区块链层**：以太坊兼容链（ERC-721/ERC-1155）
- **前端应用**：React / Next.js + Web3.js
- **后端服务**：Node.js / Python + RESTful API
- **管理后台**：Web管理界面
- **数据存储**：MySQL + IPFS（元数据）
- **支付代币**：USDT（ERC-20）

## 项目结构

```
phonenft/
├── contracts/          # 智能合约
│   ├── PhoneNFT.sol       # ERC-1155 NFT合约
│   ├── ReferralReward.sol # 推荐奖励合约
│   ├── EarningDistribution.sol # 收益分配合约
│   └── test/              # 合约测试
├── backend/            # 后端服务
│   ├── src/
│   │   ├── api/           # API路由
│   │   ├── services/      # 业务逻辑
│   │   ├── models/        # 数据模型
│   │   └── listeners/     # 区块链事件监听
│   └── package.json
├── frontend/           # 用户前端
│   ├── src/
│   │   ├── pages/         # 页面
│   │   ├── components/    # 组件
│   │   ├── hooks/         # 自定义hooks
│   │   └── utils/         # 工具函数
│   └── package.json
├── admin-panel/        # 管理后台
│   └── src/
├── docs/               # 文档
└── scripts/            # 部署脚本
```

## 快速开始

### 前置要求
- Node.js >= 16.x
- npm 或 yarn
- MetaMask 或其他 Web3 钱包

### 安装依赖

```bash
# 安装智能合约依赖
cd contracts
npm install

# 安装后端依赖
cd ../backend
npm install

# 安装前端依赖
cd ../frontend
npm install

# 安装管理后台依赖
cd ../admin-panel
npm install
```

### 开发模式

```bash
# 启动本地区块链节点
cd contracts
npx hardhat node

# 部署合约到本地网络
npx hardhat run scripts/deploy.js --network localhost

# 启动后端服务
cd ../backend
npm run dev

# 启动前端应用
cd ../frontend
npm run dev

# 启动管理后台
cd ../admin-panel
npm run dev
```

## 主要功能

### 用户端
- 浏览募资项目
- 购买项目NFT
- 查看持有资产
- 查看收益记录
- 推荐好友获得奖励

### 管理端
- 创建和管理项目
- 审批收益分配
- 系统配置管理
- 数据统计分析

## 智能合约

### PhoneNFT (ERC-1155)
- 项目创建和NFT铸造
- NFT购买和转让
- 募资管理

### ReferralReward
- 推荐关系绑定
- 一级、二级推荐奖励计算
- 即时奖励发放

### EarningDistribution
- 批量收益分配
- 分配记录查询

## 测试

```bash
# 运行智能合约测试
cd contracts
npx hardhat test

# 运行后端测试
cd ../backend
npm test

# 运行前端测试
cd ../frontend
npm test
```

## 部署

详见 [部署文档](docs/deployment.md)

## 安全性

- 智能合约已通过安全审计
- 访问控制和权限管理
- 数据加密和安全传输
- 完善的测试覆盖

## 许可证

MIT License

## 联系方式

如有问题或建议，请提交 Issue 或联系开发团队。
