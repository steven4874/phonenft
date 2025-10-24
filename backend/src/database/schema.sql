-- 手机NFT募资系统数据库表结构

-- 创建数据库
CREATE DATABASE IF NOT EXISTS phonenft CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE phonenft;

-- 1. 用户表
CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    wallet_address VARCHAR(42) UNIQUE NOT NULL COMMENT '钱包地址',
    referral_code VARCHAR(20) UNIQUE NOT NULL COMMENT '推荐码',
    referrer_id BIGINT COMMENT '推荐人ID',
    total_invested DECIMAL(20,6) DEFAULT 0 COMMENT '累计投资',
    total_earnings DECIMAL(20,6) DEFAULT 0 COMMENT '累计收益',
    total_referral_rewards DECIMAL(20,6) DEFAULT 0 COMMENT '累计推荐奖励',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '注册时间',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_wallet (wallet_address),
    INDEX idx_referral_code (referral_code),
    INDEX idx_referrer (referrer_id),
    FOREIGN KEY (referrer_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户表';

-- 2. 项目表
CREATE TABLE IF NOT EXISTS projects (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL COMMENT '项目名称',
    description TEXT NOT NULL COMMENT '项目详情',
    cover_image VARCHAR(500) NOT NULL COMMENT '封面图片URL',
    funding_goal DECIMAL(20,6) NOT NULL COMMENT '募资目标（USDT）',
    total_supply BIGINT NOT NULL COMMENT '总份额',
    price DECIMAL(20,6) NOT NULL COMMENT '单价',
    sold_amount BIGINT DEFAULT 0 COMMENT '已售份额',
    sale_type VARCHAR(20) NOT NULL COMMENT '按份/按枚',
    dividend_period VARCHAR(20) NOT NULL COMMENT '半年/一年',
    operating_months INT NOT NULL COMMENT '运营周期（月）',
    status VARCHAR(20) NOT NULL COMMENT '状态：draft/pending/active/completed/cancelled',
    contract_address VARCHAR(42) COMMENT '合约地址',
    project_id_on_chain BIGINT COMMENT '链上项目ID',
    metadata_uri VARCHAR(500) COMMENT 'IPFS URI',
    deadline TIMESTAMP COMMENT '募资截止时间',
    project_wallet VARCHAR(42) COMMENT '项目方钱包地址',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_status (status),
    INDEX idx_created_at (created_at),
    INDEX idx_project_id_on_chain (project_id_on_chain)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='项目表';

-- 3. NFT持有表
CREATE TABLE IF NOT EXISTS nft_holders (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL COMMENT '用户ID',
    project_id BIGINT NOT NULL COMMENT '项目ID',
    amount BIGINT NOT NULL COMMENT '持有份额',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_user_project (user_id, project_id),
    INDEX idx_project (project_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='NFT持有表';

-- 4. 购买记录表
CREATE TABLE IF NOT EXISTS purchase_records (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    tx_hash VARCHAR(66) UNIQUE NOT NULL COMMENT '交易哈希',
    user_id BIGINT NOT NULL COMMENT '购买者ID',
    project_id BIGINT NOT NULL COMMENT '项目ID',
    amount BIGINT NOT NULL COMMENT '购买份额',
    total_price DECIMAL(20,6) NOT NULL COMMENT '总价',
    referrer_id BIGINT COMMENT '推荐人ID',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '购买时间',
    INDEX idx_tx_hash (tx_hash),
    INDEX idx_user (user_id),
    INDEX idx_project (project_id),
    INDEX idx_created_at (created_at),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (referrer_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='购买记录表';

-- 5. 收益分配表
CREATE TABLE IF NOT EXISTS earning_distributions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    project_id BIGINT NOT NULL COMMENT '项目ID',
    period VARCHAR(20) NOT NULL COMMENT '分配周期',
    total_amount DECIMAL(20,6) NOT NULL COMMENT '总分配金额',
    recipient_count INT NOT NULL COMMENT '接收人数',
    status VARCHAR(20) NOT NULL COMMENT '状态：pending/calculating/approved/executing/completed/failed',
    approved_by BIGINT COMMENT '审批人ID',
    approved_at TIMESTAMP COMMENT '审批时间',
    executed_at TIMESTAMP COMMENT '执行完成时间',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    INDEX idx_project (project_id),
    INDEX idx_status (status),
    UNIQUE KEY uk_project_period (project_id, period),
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='收益分配表';

-- 6. 收益记录表
CREATE TABLE IF NOT EXISTS earning_records (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    distribution_id BIGINT NOT NULL COMMENT '分配任务ID',
    user_id BIGINT NOT NULL COMMENT '用户ID',
    holding_amount BIGINT NOT NULL COMMENT '持有份额',
    earning_amount DECIMAL(20,6) NOT NULL COMMENT '收益金额',
    tx_hash VARCHAR(66) COMMENT '交易哈希',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    INDEX idx_distribution (distribution_id),
    INDEX idx_user (user_id),
    INDEX idx_created_at (created_at),
    FOREIGN KEY (distribution_id) REFERENCES earning_distributions(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='收益记录表';

-- 7. 推荐奖励表
CREATE TABLE IF NOT EXISTS referral_rewards (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    recipient_id BIGINT NOT NULL COMMENT '接收人ID',
    from_user_id BIGINT NOT NULL COMMENT '触发用户ID',
    level TINYINT NOT NULL COMMENT '奖励级别（1/2）',
    amount DECIMAL(20,6) NOT NULL COMMENT '奖励金额',
    purchase_amount DECIMAL(20,6) NOT NULL COMMENT '购买金额',
    tx_hash VARCHAR(66) COMMENT '交易哈希',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    INDEX idx_recipient (recipient_id),
    INDEX idx_from_user (from_user_id),
    INDEX idx_created_at (created_at),
    FOREIGN KEY (recipient_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (from_user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='推荐奖励表';

-- 8. 系统配置表
CREATE TABLE IF NOT EXISTS system_configs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    config_key VARCHAR(50) UNIQUE NOT NULL COMMENT '配置键',
    config_value TEXT NOT NULL COMMENT '配置值（JSON）',
    description VARCHAR(200) COMMENT '说明',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    INDEX idx_config_key (config_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='系统配置表';

-- 9. 管理员表
CREATE TABLE IF NOT EXISTS admins (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL COMMENT '用户名',
    password_hash VARCHAR(255) NOT NULL COMMENT '密码哈希',
    wallet_address VARCHAR(42) COMMENT '钱包地址',
    role VARCHAR(20) NOT NULL COMMENT '角色：super_admin/admin/operator',
    status VARCHAR(20) DEFAULT 'active' COMMENT '状态：active/inactive',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='管理员表';

-- 10. 操作日志表
CREATE TABLE IF NOT EXISTS operation_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    admin_id BIGINT COMMENT '管理员ID',
    action VARCHAR(50) NOT NULL COMMENT '操作类型',
    resource VARCHAR(50) NOT NULL COMMENT '资源类型',
    resource_id BIGINT COMMENT '资源ID',
    details TEXT COMMENT '详细信息（JSON）',
    ip_address VARCHAR(45) COMMENT 'IP地址',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '操作时间',
    INDEX idx_admin (admin_id),
    INDEX idx_action (action),
    INDEX idx_created_at (created_at),
    FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='操作日志表';

-- 插入默认系统配置
INSERT INTO system_configs (config_key, config_value, description) VALUES
('referral_level1_rate', '0.05', '一级推荐奖励比例'),
('referral_level2_rate', '0.02', '二级推荐奖励比例'),
('min_distribution_amount', '1', '最小分配金额（USDT）'),
('platform_fee_rate', '0.01', '平台手续费比例')
ON DUPLICATE KEY UPDATE config_value = VALUES(config_value);
