'use strict';

const dashboardService = require('./dashboard.service');
const categorySalesService = require('./category-sales.service');

// ?fresh=1 skips the cache (used right after an action that changes numbers)
const isFresh = (req) => req.query.fresh === '1';

/*
 * The three time-series endpoints keep their old shape (`data` is an array of
 * points with `month` + the metric) and add a `meta` block with totals and
 * the change versus the previous period.
 */
function seriesHandler() {
    return async (req, res, next) => {
        try {
            const result = await dashboardService.getSeries(req.query.range, {
                fresh: isFresh(req),
            });

            res.json({
                success: true,
                data: result.points,
                meta: {
                    range: result.range,
                    unit: result.unit,
                    totals: result.totals,
                    previous: result.previous,
                    change: result.change,
                },
            });
        } catch (error) {
            next(error);
        }
    };
}

const getSeries = seriesHandler();
const getRevenueChart = seriesHandler();
const getOrderChart = seriesHandler();
const getRefundsChart = seriesHandler();

async function getSummary(req, res, next) {
    try {
        const data = await dashboardService.getSummary({ fresh: isFresh(req) });
        res.json({ success: true, data });
    } catch (error) {
        next(error);
    }
}

async function getCategorySales(req, res, next) {
    try {
        const data = await dashboardService.getCategorySales();
        res.json({ success: true, data });
    } catch (error) {
        next(error);
    }
}

async function getMonthlyCategorySales(req, res, next) {
    try {
        const data = await categorySalesService.getMonthlyCategorySales(req.query.month);
        res.json({ success: true, data });
    } catch (error) {
        next(error);
    }
}

module.exports = {
    getSeries,
    getRevenueChart,
    getOrderChart,
    getRefundsChart,
    getSummary,
    getCategorySales,
    getMonthlyCategorySales,
};