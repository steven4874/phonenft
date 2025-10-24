const express = require('express');
const router = express.Router();
const Project = require('../models/Project');

/**
 * 获取项目列表
 * GET /api/projects
 */
router.get('/', async (req, res) => {
  try {
    const { status, page = 1, pageSize = 10 } = req.query;

    const filters = {};
    if (status) {
      filters.status = status;
    }

    const result = await Project.list(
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
    console.error('获取项目列表失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

/**
 * 获取项目详情
 * GET /api/projects/:id
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({ error: '项目不存在' });
    }

    res.json({
      success: true,
      data: project
    });
  } catch (error) {
    console.error('获取项目详情失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

/**
 * 获取项目统计
 * GET /api/projects/:id/stats
 */
router.get('/:id/stats', async (req, res) => {
  try {
    const { id } = req.params;

    const stats = await Project.getStats(id);
    if (!stats) {
      return res.status(404).json({ error: '项目不存在' });
    }

    // 计算募资进度
    const progress = stats.funding_goal > 0
      ? (stats.sold_amount * stats.price / stats.funding_goal * 100).toFixed(2)
      : 0;

    const remainingSupply = stats.total_supply - stats.sold_amount;

    res.json({
      success: true,
      data: {
        projectId: stats.id,
        fundingGoal: stats.funding_goal,
        totalRaised: stats.total_raised,
        progress: parseFloat(progress),
        totalSupply: stats.total_supply,
        soldAmount: stats.sold_amount,
        remainingSupply: remainingSupply,
        holderCount: stats.holder_count,
        price: stats.price,
        status: stats.status,
        deadline: stats.deadline
      }
    });
  } catch (error) {
    console.error('获取项目统计失败:', error);
    res.status(500).json({ error: '服务器错误' });
  }
});

module.exports = router;
