# 开发指南

## 开发环境设置

### 1. 克隆项目

```bash
git clone <repository-url>
cd phonenft
```

### 2. 安装所有依赖

```bash
# 智能合约
cd contracts && npm install && cd ..

# 后端服务
cd backend && npm install && cd ..

# 前端应用（需要时）
cd frontend && npm install && cd ..

# 管理后台（需要时）
cd admin-panel && npm install && cd ..
```

### 3. 配置环境变量

为每个模块创建 `.env` 文件（参考 `.env.example`）

### 4. 启动开发服务

```bash
# 终端1: 启动本地区块链
cd contracts
npx hardhat node

# 终端2: 部署合约
npx hardhat run scripts/deploy.js --network localhost

# 终端3: 启动后端
cd backend
npm run dev

# 终端4: 启动前端（需要时）
cd frontend
npm run dev
```

## 项目结构详解

```
phonenft/
├── contracts/              # 智能合约
│   ├── contracts/         # Solidity合约源码
│   │   ├── PhoneNFT.sol              # 主NFT合约
│   │   ├── ReferralReward.sol        # 推荐奖励合约
│   │   ├── EarningDistribution.sol   # 收益分配合约
│   │   └── MockUSDT.sol              # 测试USDT合约
│   ├── test/              # 合约测试
│   ├── scripts/           # 部署脚本
│   └── hardhat.config.js  # Hardhat配置
│
├── backend/               # 后端服务
│   └── src/
│       ├── api/           # API路由
│       │   ├── users.js          # 用户API
│       │   ├── projects.js       # 项目API
│       │   └── referral.js       # 推荐API
│       ├── models/        # 数据模型
│       │   ├── User.js
│       │   ├── Project.js
│       │   ├── NFTHolder.js
│       │   ├── PurchaseRecord.js
│       │   └── ReferralReward.js
│       ├── services/      # 业务逻辑
│       ├── listeners/     # 区块链事件监听
│       ├── database/      # 数据库
│       │   ├── connection.js
│       │   ├── migrate.js
│       │   └── schema.sql
│       ├── config/        # 配置
│       └── index.js       # 入口文件
│
├── frontend/              # 用户前端（待开发）
│   └── src/
│       ├── pages/         # 页面
│       ├── components/    # 组件
│       ├── hooks/         # 自定义Hooks
│       └── utils/         # 工具函数
│
├── admin-panel/           # 管理后台（待开发）
│
├── docs/                  # 文档
│   ├── deployment.md      # 部署指南
│   └── api.md            # API文档
│
└── README.md
```

## 智能合约开发

### 编写合约

1. 在 `contracts/contracts/` 目录创建 `.sol` 文件
2. 使用 OpenZeppelin 库确保安全性
3. 添加详细的注释

### 测试合约

```javascript
// test/YourContract.test.js
const { expect } = require("chai");

describe("YourContract", function () {
  it("应该正确执行功能", async function () {
    // 测试代码
  });
});
```

运行测试：
```bash
npx hardhat test
npx hardhat coverage  # 查看覆盖率
```

### 部署合约

修改 `scripts/deploy.js` 添加新合约：

```javascript
const YourContract = await ethers.getContractFactory("YourContract");
const yourContract = await YourContract.deploy(/* 参数 */);
await yourContract.deployed();
```

## 后端开发

### 添加新的API端点

1. 创建路由文件：`backend/src/api/yourroute.js`

```javascript
const express = require('express');
const router = express.Router();

router.get('/', async (req, res) => {
  try {
    // 业务逻辑
    res.json({ success: true, data: {} });
  } catch (error) {
    res.status(500).json({ error: '错误信息' });
  }
});

module.exports = router;
```

2. 在 `src/index.js` 中注册路由：

```javascript
app.use('/api/yourroute', require('./api/yourroute'));
```

### 添加数据模型

1. 在数据库schema中添加表定义
2. 创建模型文件：`backend/src/models/YourModel.js`

```javascript
const db = require('../database/connection');

class YourModel {
  static async findById(id) {
    const sql = 'SELECT * FROM your_table WHERE id = ?';
    const result = await db.query(sql, [id]);
    return result[0];
  }
}

module.exports = YourModel;
```

### 监听区块链事件

创建监听器：`backend/src/listeners/YourListener.js`

```javascript
const { ethers } = require('ethers');
const config = require('../config');

async function startListener() {
  const provider = new ethers.providers.JsonRpcProvider(config.blockchain.rpcUrl);
  const contract = new ethers.Contract(address, abi, provider);

  contract.on("EventName", async (param1, param2) => {
    // 处理事件
  });
}

module.exports = startListener;
```

## 前端开发（指南）

### 连接钱包

```javascript
import { ethers } from 'ethers';

async function connectWallet() {
  if (typeof window.ethereum !== 'undefined') {
    const provider = new ethers.providers.Web3Provider(window.ethereum);
    await provider.send("eth_requestAccounts", []);
    const signer = provider.getSigner();
    const address = await signer.getAddress();
    return { provider, signer, address };
  }
}
```

### 调用合约

```javascript
const contract = new ethers.Contract(contractAddress, abi, signer);
const tx = await contract.buyNFT(projectId, amount, referrer);
await tx.wait();
```

### 调用后端API

```javascript
async function fetchProjects() {
  const response = await fetch('http://localhost:3000/api/projects');
  const data = await response.json();
  return data.data;
}
```

## 数据库操作

### 添加新表

1. 修改 `backend/src/database/schema.sql`
2. 运行迁移：`npm run db:migrate`

### 事务处理

```javascript
const db = require('../database/connection');

async function complexOperation() {
  const connection = await db.getTransaction();
  try {
    await connection.execute('INSERT INTO ...', []);
    await connection.execute('UPDATE ...', []);
    await db.commit(connection);
  } catch (error) {
    await db.rollback(connection);
    throw error;
  }
}
```

## 测试

### 单元测试

```javascript
// backend/test/models/User.test.js
const User = require('../src/models/User');

describe('User Model', () => {
  it('应该创建用户', async () => {
    const userId = await User.create('0x123...', 'ABC123');
    expect(userId).toBeDefined();
  });
});
```

### 集成测试

```javascript
const request = require('supertest');
const app = require('../src/index');

describe('GET /api/projects', () => {
  it('应该返回项目列表', async () => {
    const res = await request(app).get('/api/projects');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});
```

## 代码规范

### JavaScript/Solidity规范

- 使用2空格缩进
- 函数和变量使用驼峰命名
- 类名使用帕斯卡命名
- 添加详细注释
- 使用ES6+语法

### Git提交规范

```
feat: 添加新功能
fix: 修复bug
docs: 文档更新
style: 代码格式调整
refactor: 重构
test: 测试相关
chore: 构建工具或辅助工具的变动
```

示例：
```bash
git commit -m "feat: 添加用户推荐功能"
git commit -m "fix: 修复项目列表分页问题"
```

## 调试技巧

### 智能合约调试

```bash
# 使用Hardhat console
npx hardhat console --network localhost

# 查看合约事件
contract.on("EventName", console.log);

# 打印Gas消耗
const tx = await contract.method();
const receipt = await tx.wait();
console.log("Gas used:", receipt.gasUsed.toString());
```

### 后端调试

```javascript
// 使用调试日志
console.log('Debug info:', variable);

// 使用Node.js调试器
node --inspect src/index.js

// Chrome DevTools调试
chrome://inspect
```

### 前端调试

- 使用浏览器DevTools
- React DevTools扩展
- 查看Network请求
- 使用console.log

## 常见问题

### 合约编译错误
- 检查Solidity版本
- 确认依赖库已安装
- 查看错误提示具体行

### 数据库连接失败
- 确认MySQL服务运行
- 检查连接配置
- 验证用户权限

### 前端钱包连接失败
- 确认MetaMask已安装
- 检查网络ID
- 查看浏览器控制台

## 性能优化

### 智能合约
- 使用事件而非返回值
- 批量操作减少Gas
- 优化存储布局

### 后端
- 使用数据库索引
- 实现缓存机制
- 优化SQL查询

### 前端
- 组件懒加载
- 图片优化
- 使用CDN

## 安全最佳实践

### 智能合约
- 使用OpenZeppelin库
- 实现访问控制
- 添加重入保护
- 进行安全审计

### 后端
- 输入验证
- SQL注入防护
- 使用HTTPS
- 实现限流

### 前端
- XSS防护
- CSRF防护
- 验证用户输入

## 持续集成/部署

### GitHub Actions配置

```yaml
name: CI/CD

on: [push]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Run tests
        run: npm test
```

## 资源链接

- [Hardhat文档](https://hardhat.org/docs)
- [OpenZeppelin文档](https://docs.openzeppelin.com/)
- [ethers.js文档](https://docs.ethers.io/)
- [Express.js文档](https://expressjs.com/)
- [MySQL文档](https://dev.mysql.com/doc/)
