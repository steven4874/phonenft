const express = require('express');
const router = express.Router();
const Project = require('../models/Project');
const EarningDistribution = require('../models/EarningDistribution');
const SystemConfig = require('../models/SystemConfig');

// 简单的管理员认证中间件（生产环境需要使用JWT）
const adminAuth = (req, res, next) => {
  const token = req.headers.authorization;
  // TODO: 实现真实的JWT验证
  if (!token) {
    return res.status(401).json({ error: '未授权' });
  }
  next();
};

/**
 * 创建项目
 * POST /api/admin/projects
 */
router.post('/projects', adminAuth, async (req, res) => {
  try {
    const {
      name,
      description,
      coverImage,
      fundingGoal,
      totalSupply,
      price,
      saleType,
      dividendPeriod,
      operatingMonths,
      projectWallet
    } = req.body;

    // 验证必填字段
    if (!name || !description || !fundingGoal || !totalSupply || !projectWallet) {
      return res.status(400).json({ error: '缺少必填字段' });
    }

    // 验证金额计算
    const calculatedGoal = parseFloat(totalSupply) * parseFloat(price);
    if (Math.abs(calculatedGoal - parseFloat(fundingGoal)) > 0.01) {
      return res.status(400).json({ error: '募资目标与总份额和单价不匹配' });
    }

    const projectId = await Project.create({
      name,
      description,
      coverImage,
      fundingGoal,
      totalSupply,
      price,
      saleType: saleType || '份额',
      dividendPeriod: dividendPeriod || '半年',
      operatingMonths,
      projectWallet,
      status: 'draft'
    });

    res.json({
      success: true,
      data: { projectId },
      message: '项目创建成功'
    });
  } catch (error) {
    console.error('创建项目失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

/**
 * 更新项目
 * PUT /api/admin/projects/:id
 */
router.put('/projects/:id', adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({ error: '项目不存在' });
    }

    await Project.update(id, updates);

    res.json({
      success: true,
      message: '项目更新成功'
    });
  } catch (error) {
    console.error('更新项目失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

/**
 * 发布项目（部署到区块链）
 * POST /api/admin/projects/:id/publish
 */
router.post('/projects/:id/publish', adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { contractAddress, projectIdOnChain, metadataUri, deadline } = req.body;

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({ error: '项目不存在' });
    }

    if (project.status !== 'draft' && project.status !== 'pending') {
      return res.status(400).json({ error: '项目状态不允许发布' });
    }

    await Project.update(id, {
      contract_address: contractAddress,
      project_id_on_chain: projectIdOnChain,
      metadata_uri: metadataUri,
      deadline: deadline,
      status: 'active'
    });

    res.json({
      success: true,
      message: '项目发布成功'
    });
  } catch (error) {
    console.error('发布项目失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

/**
 * 获取所有项目（管理员视图）
 * GET /api/admin/projects
 */
router.get('/projects', adminAuth, async (req, res) => {
  try {
    const { status, page = 1, pageSize = 20 } = req.query;

    const filters = {};
    if (status) {
      filters.status = status;
    }

    const result = await Project.list(filters, parseInt(page), parseInt(pageSize));

    res.json({
      success: true,
      data: result.data,
      pagination: {
        total: result.total,
        page: result.page,
        pageSize: result.pageSize,
        totalPages: result.totalPages
      }
    });
  } catch (error) {
    console.error('获取项目列表失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

/**
 * 创建收益分配任务
 * POST /api/admin/distributions
 */
router.post('/distributions', adminAuth, async (req, res) => {
  try {
    const { projectId, totalAmount, period } = req.body;

    if (!projectId || !totalAmount || !period) {
      return res.status(400).json({ error: '缺少必填字段' });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ error: '项目不存在' });
    }

    const distributionId = await EarningDistribution.create({
      projectId,
      totalAmount,
      period,
      status: 'pending'
    });

    res.json({
      success: true,
      data: { distributionId },
      message: '分配任务创建成功'
    });
  } catch (error) {
    console.error('创建分配任务失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

/**
 * 获取分配任务列表
 * GET /api/admin/distributions
 */
router.get('/distributions', adminAuth, async (req, res) => {
  try {
    const { projectId, status, page = 1, pageSize = 20 } = req.query;

    const filters = {};
    if (projectId) filters.projectId = projectId;
    if (status) filters.status = status;

    const result = await EarningDistribution.list(
      filters,
      parseInt(page),
      parseInt(pageSize)
    );

    res.json({
      success: true,
      data: result.data,
      pagination: {
        total: result.total,
        page: result.page,
        pageSize: result.pageSize,
        totalPages: result.totalPages
      }
    });
  } catch (error) {
    console.error('获取分配列表失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

/**
 * 获取分配详情
 * GET /api/admin/distributions/:id
 */
router.get('/distributions/:id', adminAuth, async (req, res) => {
  try {
    const { id } = req.params;

    const distribution = await EarningDistribution.findById(id);
    if (!distribution) {
      return res.status(404).json({ error: '分配任务不存在' });
    }

    // 获取分配明细
    const details = await EarningDistribution.getDetails(id);

    res.json({
      success: true,
      data: {
        ...distribution,
        details
      }
    });
  } catch (error) {
    console.error('获取分配详情失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

/**
 * 审批分配任务
 * POST /api/admin/distributions/:id/approve
 */
router.post('/distributions/:id/approve', adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const adminId = req.user?.id || 1; // TODO: 从JWT获取管理员ID

    const distribution = await EarningDistribution.findById(id);
    if (!distribution) {
      return res.status(404).json({ error: '分配任务不存在' });
    }

    if (distribution.status !== 'pending') {
      return res.status(400).json({ error: '任务状态不允许审批' });
    }

    await EarningDistribution.approve(id, adminId);

    res.json({
      success: true,
      message: '审批成功，等待执行'
    });
  } catch (error) {
    console.error('审批失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

/**
 * 获取系统配置
 * GET /api/admin/config
 */
router.get('/config', adminAuth, async (req, res) => {
  try {
    const configs = await SystemConfig.getAll();
    
    res.json({
      success: true,
      data: configs
    });
  } catch (error) {
    console.error('获取配置失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

/**
 * 更新系统配置
 * PUT /api/admin/config
 */
router.put('/config', adminAuth, async (req, res) => {
  try {
    const { configKey, configValue } = req.body;

    if (!configKey || configValue === undefined) {
      return res.status(400).json({ error: '缺少必填字段' });
    }

    await SystemConfig.update(configKey, configValue);

    res.json({
      success: true,
      message: '配置更新成功'
    });
  } catch (error) {
    console.error('更新配置失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

/**
 * 获取统计数据
 * GET /api/admin/stats
 */
router.get('/stats', adminAuth, async (req, res) => {
  try {
    const { type, startDate, endDate } = req.query;

    let stats = {};

    if (type === 'funding' || !type) {
      stats.funding = await getFundingStats(startDate, endDate);
    }

    if (type === 'earnings' || !type) {
      stats.earnings = await getEarningsStats(startDate, endDate);
    }

    if (type === 'referrals' || !type) {
      stats.referrals = await getReferralStats(startDate, endDate);
    }

    if (type === 'users' || !type) {
      stats.users = await getUserStats(startDate, endDate);
    }

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('获取统计失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

// 统计辅助函数
async function getFundingStats(startDate, endDate) {
  const db = require('../database/connection');
  
  let sql = `
    SELECT 
      COUNT(*) as total_projects,
      SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active_projects,
      SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_projects,
      SUM(funding_goal) as total_funding_goal,
      SUM(sold_amount * price) as total_raised
    FROM projects
    WHERE 1=1
  `;
  
  const params = [];
  if (startDate) {
    sql += ' AND created_at >= ?';
    params.push(startDate);
  }
  if (endDate) {
    sql += ' AND created_at <= ?';
    params.push(endDate);
  }
  
  const result = await db.query(sql, params);
  return result[0];
}

async function getEarningsStats(startDate, endDate) {
  const db = require('../database/connection');
  
  let sql = `
    SELECT 
      COUNT(*) as total_distributions,
      SUM(total_amount) as total_distributed,
      SUM(recipient_count) as total_recipients
    FROM earning_distributions
    WHERE status = 'completed'
  `;
  
  const params = [];
  if (startDate) {
    sql += ' AND created_at >= ?';
    params.push(startDate);
  }
  if (endDate) {
    sql += ' AND created_at <= ?';
    params.push(endDate);
  }
  
  const result = await db.query(sql, params);
  return result[0];
}

async function getReferralStats(startDate, endDate) {
  const db = require('../database/connection');
  
  let sql = `
    SELECT 
      COUNT(*) as total_rewards,
      SUM(amount) as total_amount,
      SUM(CASE WHEN level = 1 THEN amount ELSE 0 END) as level1_total,
      SUM(CASE WHEN level = 2 THEN amount ELSE 0 END) as level2_total,
      COUNT(DISTINCT recipient_id) as total_recipients
    FROM referral_rewards
    WHERE 1=1
  `;
  
  const params = [];
  if (startDate) {
    sql += ' AND created_at >= ?';
    params.push(startDate);
  }
  if (endDate) {
    sql += ' AND created_at <= ?';
    params.push(endDate);
  }
  
  const result = await db.query(sql, params);
  return result[0];
}

async function getUserStats(startDate, endDate) {
  const db = require('../database/connection');
  
  let sql = `
    SELECT 
      COUNT(*) as total_users,
      SUM(total_invested) as total_invested,
      SUM(total_earnings) as total_earnings,
      COUNT(CASE WHEN referrer_id IS NOT NULL THEN 1 END) as referred_users
    FROM users
    WHERE 1=1
  `;
  
  const params = [];
  if (startDate) {
    sql += ' AND created_at >= ?';
    params.push(startDate);
  }
  if (endDate) {
    sql += ' AND created_at <= ?';
    params.push(endDate);
  }
  
  const result = await db.query(sql, params);
  return result[0];
}

module.exports = router;
