'use strict';

const service = require('./admin.tools.service');

// Wraps a handler so every error reaches the error middleware.
function handle(work) {
    return async (req, res, next) => {
        try {
            res.json({ success: true, ...(await work(req)) });
        } catch (error) {
            next(error);
        }
    };
}

async function exportOrders(req, res, next) {
    try {
        const csv = await service.buildOrdersCsv();

        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', 'attachment; filename="orders.csv"');
        res.send(csv);
    } catch (error) {
        next(error);
    }
}

module.exports = {
    exportOrders,

    getDashboardOrders: handle(async () => ({
        data: await service.getDashboardOrders(),
    })),

    getProductsCount: handle(async () => ({
        total: await service.getPublishedCount(),
    })),

    manualSend: handle((req) => service.manualSend(req.body?.orderId)),
    resendOrder: handle((req) => service.resendOrder(req.body?.orderId)),
    deleteOrder: handle((req) => service.deleteOrder(req.body?.orderId)),
    clearCache: handle(() => service.clearCache()),
};
