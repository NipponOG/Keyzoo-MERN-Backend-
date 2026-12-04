'use strict';

const express = require('express');

const controller = require('./dashboard.controller');
const requireAdmin = require('../admin/admin.middleware');

const router = express.Router();

// /series returns the same data as the three below; the dashboard uses it so
// all charts can share ONE request.
router.get('/series', requireAdmin, controller.getSeries);

// Time series. Optional: ?range=7d|30d|6m|12m (default 12m), ?fresh=1
router.get('/revenue-chart', requireAdmin, controller.getRevenueChart);
router.get('/order-chart', requireAdmin, controller.getOrderChart);
router.get('/refunds-chart', requireAdmin, controller.getRefundsChart);

// Dashboard cards: today / 7 days / month revenue + order delivery stats
router.get('/summary', requireAdmin, controller.getSummary);

router.get('/category-sales', requireAdmin, controller.getCategorySales);
router.get('/category-sales/monthly', requireAdmin, controller.getMonthlyCategorySales);

module.exports = router;