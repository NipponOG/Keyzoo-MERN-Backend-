'use strict';

const express = require('express');

const controller = require('./admin.tools.controller');
const requireAdmin = require('./admin.middleware');

const router = express.Router();

router.get('/dashboard', requireAdmin, controller.getDashboardOrders);
router.get('/products-count', requireAdmin, controller.getProductsCount);
router.get('/export-orders', requireAdmin, controller.exportOrders);

router.post('/manual-send', requireAdmin, controller.manualSend);
router.post('/resend-order', requireAdmin, controller.resendOrder);
router.post('/delete-order', requireAdmin, controller.deleteOrder);
router.post('/cache/clear', requireAdmin, controller.clearCache);

module.exports = router;
