'use strict';

const { getDatabase } = require('../../config/database');

const COLLECTION = 'orders';
const TIMEZONE = 'Asia/Kolkata';

function getCollection() {
    return getDatabase().collection(COLLECTION);
}

const isStatus = (status) => ({ $eq: ['$paymentStatus', status] });
const amount = { $ifNull: ['$totalAmount', 0] };

/**
 * ONE aggregation returns revenue, orders, refunds and placed-orders per bucket.
 * It replaces the three separate full-collection scans the old charts ran.
 * Uses the { createdAt: -1 } index through the range $match.
 *
 * @param {Date}   start   inclusive
 * @param {Date}   end     exclusive
 * @param {string} format  '%Y-%m' (monthly) or '%Y-%m-%d' (daily)
 */
async function getSeries(start, end, format) {
    return getCollection()
        .aggregate([
            { $match: { createdAt: { $gte: start, $lt: end } } },
            {
                $group: {
                    _id: {
                        $dateToString: { format, date: '$createdAt', timezone: TIMEZONE },
                    },
                    revenue: { $sum: { $cond: [isStatus('paid'), amount, 0] } },
                    orders: { $sum: { $cond: [isStatus('paid'), 1, 0] } },
                    refunds: { $sum: { $cond: [isStatus('refunded'), amount, 0] } },
                    refundedOrders: { $sum: { $cond: [isStatus('refunded'), 1, 0] } },
                    placed: { $sum: 1 },
                },
            },
        ])
        .toArray();
}

/**
 * Everything the dashboard cards need in a single round trip,
 * instead of downloading every order to the browser.
 */
async function getSummary({ startOfToday, sevenDaysAgo, startOfMonth }) {
    const revenueFrom = sevenDaysAgo < startOfMonth ? sevenDaysAgo : startOfMonth;
    const count = (field, value) => ({
        $sum: { $cond: [{ $eq: [`$${field}`, value] }, 1, 0] },
    });
    const paidSince = (date) => ({
        $sum: { $cond: [{ $gte: ['$createdAt', date] }, amount, 0] },
    });

    const [result] = await getCollection()
        .aggregate([
            {
                $facet: {
                    stats: [
                        {
                            $group: {
                                _id: null,
                                total: { $sum: 1 },
                                pending: count('deliveryStatus', 'pending'),
                                partial: count('deliveryStatus', 'partial'),
                                completed: count('deliveryStatus', 'completed'),
                                manual: {
                                    $sum: { $cond: [{ $eq: ['$manualDeliveryRequired', true] }, 1, 0] },
                                },
                            },
                        },
                    ],
                    revenue: [
                        { $match: { paymentStatus: 'paid', createdAt: { $gte: revenueFrom } } },
                        {
                            $group: {
                                _id: null,
                                today: paidSince(startOfToday),
                                week: paidSince(sevenDaysAgo),
                                month: paidSince(startOfMonth),
                            },
                        },
                    ],
                },
            },
        ])
        .toArray();

    return {
        stats: result?.stats?.[0] || {},
        revenue: result?.revenue?.[0] || {},
    };
}

// Unchanged: all-time paid sales split by item type
async function getCategorySales() {
    return getCollection()
        .aggregate([
            { $match: { paymentStatus: 'paid' } },
            { $unwind: '$cartSnapshot' },
            {
                $group: {
                    _id: '$cartSnapshot.type',
                    value: {
                        $sum: {
                            $multiply: [
                                { $ifNull: ['$cartSnapshot.price', 0] },
                                { $ifNull: ['$cartSnapshot.quantity', 1] },
                            ],
                        },
                    },
                },
            },
            { $sort: { value: -1 } },
        ])
        .toArray();
}

module.exports = { getSeries, getSummary, getCategorySales };