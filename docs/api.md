# API文档

## 基础信息

- **Base URL**: `http://localhost:3000/api`
- **Content-Type**: `application/json`
- **字符编码**: UTF-8

## 响应格式

### 成功响应
```json
{
  "success": true,
  "data": {}
}
```

### 错误响应
```json
{
  "error": "错误信息"
}
```

## 用户相关API

### 1. 获取/创建用户

**接口**: `GET /users/:address`

**描述**: 通过钱包地址获取用户信息，如果用户不存在则自动创建

**参数**:
- `address`: 钱包地址（路径参数）

**响应示例**:
```json
{
  "success": true,
  "data": {
    "id": 1,
    "walletAddress": "0x1234...",
    "referralCode": "ABC12345",
    "totalInvested": "1000.000000",
    "totalEarnings": "50.000000",
    "totalReferralRewards": "20.000000",
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### 2. 获取用户NFT持有

**接口**: `GET /users/:address/nfts`

**描述**: 获取用户持有的所有NFT

**参数**:
- `address`: 钱包地址（路径参数）
- `page`: 页码（可选，默认1）
- `pageSize`: 每页数量（可选，默认10）

**响应示例**:
```json
{
  "success": true,
  "data": {
    "data": [
      {
        "id": 1,
        "user_id": 1,
        "project_id": 1,
        "amount": 100,
        "name": "iPhone 15 Pro",
        "cover_image": "https://...",
        "price": "100.000000",
        "updated_at": "2024-01-01T00:00:00.000Z"
      }
    ],
    "total": 5,
    "page": 1,
    "pageSize": 10
  }
}
```

### 3. 获取用户购买记录

**接口**: `GET /users/:address/purchases`

**参数**:
- `address`: 钱包地址
- `page`: 页码
- `pageSize`: 每页数量

### 4. 获取用户推荐信息

**接口**: `GET /users/:address/referrals`

**响应示例**:
```json
{
  "success": true,
  "data": {
    "referralCode": "ABC12345",
    "referrals": [
      {
        "id": 2,
        "wallet_address": "0x5678...",
        "created_at": "2024-01-02T00:00:00.000Z",
        "total_invested": "500.000000"
      }
    ],
    "totalReferrals": 10,
    "rewardStats": {
      "total_count": 15,
      "level1_total": "50.000000",
      "level2_total": "20.000000",
      "total_rewards": "70.000000"
    }
  }
}
```

## 项目相关API

### 1. 获取项目列表

**接口**: `GET /projects`

**参数**:
- `status`: 项目状态（可选）：active, completed, cancelled
- `page`: 页码（可选）
- `pageSize`: 每页数量（可选）

**响应示例**:
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "iPhone 15 Pro 募资",
      "description": "...",
      "cover_image": "https://...",
      "funding_goal": "100000.000000",
      "total_supply": 1000,
      "price": "100.000000",
      "sold_amount": 500,
      "status": "active",
      "deadline": "2024-12-31T23:59:59.000Z"
    }
  ],
  "pagination": {
    "total": 20,
    "page": 1,
    "pageSize": 10,
    "totalPages": 2
  }
}
```

### 2. 获取项目详情

**接口**: `GET /projects/:id`

**参数**:
- `id`: 项目ID

**响应示例**:
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "iPhone 15 Pro 募资",
    "description": "详细介绍...",
    "cover_image": "https://...",
    "funding_goal": "100000.000000",
    "total_supply": 1000,
    "price": "100.000000",
    "sold_amount": 500,
    "sale_type": "份额",
    "dividend_period": "半年",
    "operating_months": 24,
    "status": "active",
    "metadata_uri": "ipfs://...",
    "deadline": "2024-12-31T23:59:59.000Z",
    "created_at": "2024-01-01T00:00:00.000Z"
  }
}
```

### 3. 获取项目统计

**接口**: `GET /projects/:id/stats`

**响应示例**:
```json
{
  "success": true,
  "data": {
    "projectId": 1,
    "fundingGoal": "100000.000000",
    "totalRaised": "50000.000000",
    "progress": 50.00,
    "totalSupply": 1000,
    "soldAmount": 500,
    "remainingSupply": 500,
    "holderCount": 50,
    "price": "100.000000",
    "status": "active"
  }
}
```

## 推荐相关API

### 1. 验证推荐码

**接口**: `GET /referral/:code`

**参数**:
- `code`: 推荐码

**响应示例**:
```json
{
  "success": true,
  "data": {
    "referralCode": "ABC12345",
    "walletAddress": "0x1234..."
  }
}
```

### 2. 绑定推荐关系

**接口**: `POST /referral/bind`

**请求体**:
```json
{
  "userAddress": "0x5678...",
  "referralCode": "ABC12345"
}
```

**响应示例**:
```json
{
  "success": true,
  "message": "绑定成功"
}
```

## 管理员API

### 1. 创建项目

**接口**: `POST /admin/projects`

**请求头**:
```
Authorization: Bearer {token}
```

**请求体**:
```json
{
  "name": "iPhone 15 Pro 募资",
  "description": "项目详情...",
  "coverImage": "https://...",
  "fundingGoal": "100000",
  "totalSupply": 1000,
  "price": "100",
  "saleType": "份额",
  "dividendPeriod": "半年",
  "operatingMonths": 24,
  "projectWallet": "0x..."
}
```

### 2. 更新项目状态

**接口**: `PUT /admin/projects/:id/status`

**请求体**:
```json
{
  "status": "active"
}
```

### 3. 创建收益分配

**接口**: `POST /admin/distributions`

**请求体**:
```json
{
  "projectId": 1,
  "totalAmount": "10000",
  "period": "2024-H1"
}
```

### 4. 审批收益分配

**接口**: `POST /admin/distributions/:id/approve`

### 5. 获取统计数据

**接口**: `GET /admin/stats`

**参数**:
- `type`: 统计类型（funding, earnings, referrals）
- `startDate`: 开始日期
- `endDate`: 结束日期

## 错误码

| 错误码 | 说明 |
|-------|------|
| 400 | 请求参数错误 |
| 401 | 未授权 |
| 404 | 资源不存在 |
| 500 | 服务器内部错误 |

## 限流规则

- 普通接口：100次/分钟
- 查询接口：200次/分钟
- 管理接口：50次/分钟

## WebSocket事件（待实现）

### 连接
```javascript
const socket = io('http://localhost:3000');
```

### 监听事件
- `project:created` - 新项目创建
- `nft:purchased` - NFT购买
- `earnings:distributed` - 收益分配
- `referral:rewarded` - 推荐奖励
