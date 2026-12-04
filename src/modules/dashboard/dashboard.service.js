'use strict';

const repository = require('./dashboard.repository');
const { remember } = require('./dashboard.cache');

// Buckets follow Indian time (UTC+05:30, no daylight saving), the same
// convention category-sales.service.js already uses.
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const RANGES = {
    '7d': { unit: 'day', count: 7 },
    '30d': { unit: 'day', count: 30 },
    '6m': { unit: 'month', count: 6 },
    '12m': { unit: 'month', count: 12 },
};

const SERIES_TTL = 60;
const SUMMARY_TTL = 30;

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
const round1 = (n) => Math.round((Number(n) + Number.EPSILON) * 10) / 10;

function istToday() {
    const shifted = new Date(Date.now() + IST_OFFSET_MS);
    return { y: shifted.getUTCFullYear(), m: shifted.getUTCMonth(), d: shifted.getUTCDate() };
}

// Real instant at which the given IST calendar date begins
function istStart(y, m, d) {
    return new Date(Date.UTC(y, m, d) - IST_OFFSET_MS);
}

function parseRange(value) {
    const range = value || '12m';

    if (!RANGES[range]) {
        const error = new Error(`range must be one of: ${Object.keys(RANGES).join(', ')}`);
        error.statusCode = 400;
        throw error;
    }

    return range;
}

// Oldest -> newest. Covers the period AND the one before it (for % change).
function buildBuckets(unit, count) {
    const { y, m, d } = istToday();
    const buckets = [];

    for (let i = count * 2 - 1; i >= 0; i--) {
        const anchor =
            unit === 'month' ? new Date(Date.UTC(y, m - i, 1)) : new Date(Date.UTC(y, m, d - i));

        const iso = anchor.toISOString();
        const year = anchor.getUTCFullYear();
        const monthIndex = anchor.getUTCMonth();
        const day = anchor.getUTCDate();

        buckets.push({
            key: unit === 'month' ? iso.slice(0, 7) : iso.slice(0, 10),
            year,
            start: istStart(year, monthIndex, unit === 'month' ? 1 : day),
            label: unit === 'month' ? MONTHS[monthIndex] : `${day} ${MONTHS[monthIndex]}`,
            fullLabel:
                unit === 'month'
                    ? `${MONTHS[monthIndex]} ${year}`
                    : `${day} ${MONTHS[monthIndex]} ${year}`,
        });
    }

    return buckets;
}

function sum(points, field) {
    return points.reduce((total, p) => total + p[field], 0);
}

function totalsOf(points) {
    const revenue = round2(sum(points, 'revenue'));
    const orders = sum(points, 'orders');

    return {
        revenue,
        orders,
        refunds: round2(sum(points, 'refunds')),
        placed: sum(points, 'placed'),
        avgOrderValue: orders ? round2(revenue / orders) : 0,
    };
}

const change = (current, previous) =>
    previous > 0 ? round1(((current - previous) / previous) * 100) : null;

async function loadSeries(range) {
    const { unit, count } = RANGES[range];
    const buckets = buildBuckets(unit, count);

    const { y, m, d } = istToday();
    const start = buckets[0].start;
    const end = istStart(y, m, d + 1); // tomorrow 00:00 IST, so today is included
    const format = unit === 'month' ? '%Y-%m' : '%Y-%m-%d';

    const rows = await repository.getSeries(start, end, format);
    const byKey = new Map(rows.map((row) => [row._id, row]));

    // Zero-fill: months/days with no orders still appear on the chart
    const all = buckets.map(({ key, year, label, fullLabel }) => {
        const row = byKey.get(key) || {};

        return {
            key,
            year,
            label,
            fullLabel,
            month: label, // kept for the existing chart components
            revenue: round2(row.revenue || 0),
            orders: row.orders || 0,
            refunds: round2(row.refunds || 0),
            refundedOrders: row.refundedOrders || 0,
            placed: row.placed || 0,
        };
    });

    const previous = all.slice(0, count);
    const points = all.slice(count);

    const totals = totalsOf(points);
    const previousTotals = totalsOf(previous);

    return {
        range,
        unit,
        points,
        totals,
        previous: previousTotals,
        change: {
            revenue: change(totals.revenue, previousTotals.revenue),
            orders: change(totals.orders, previousTotals.orders),
            refunds: change(totals.refunds, previousTotals.refunds),
        },
    };
}

// revenue-chart, order-chart and refunds-chart all share this one cached query
function getSeries(rangeInput, options = {}) {
    const range = parseRange(rangeInput);
    return remember(`series:${range}`, SERIES_TTL, () => loadSeries(range), options);
}

function loadSummary() {
    const { y, m, d } = istToday();

    return repository
        .getSummary({
            startOfToday: istStart(y, m, d),
            sevenDaysAgo: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
            startOfMonth: istStart(y, m, 1),
        })
        .then(({ stats, revenue }) => ({
            stats: {
                total: stats.total || 0,
                pending: stats.pending || 0,
                partial: stats.partial || 0,
                completed: stats.completed || 0,
                manual: stats.manual || 0,
            },
            today: round2(revenue.today || 0),
            week: round2(revenue.week || 0),
            month: round2(revenue.month || 0),
        }));
}

function getSummary(options = {}) {
    return remember('summary', SUMMARY_TTL, loadSummary, options);
}

async function getCategorySales() {
    const rows = await repository.getCategorySales();

    const categories = rows.map((row) => {
        let name = row._id;

        if (name === 'product') name = 'Games';
        else if (name === 'gift-card') name = 'Gift Cards';
        else if (!name) name = 'Other';

        return { name, value: row.value || 0 };
    });

    const total = categories.reduce((s, c) => s + c.value, 0);
    if (total === 0) return [];

    return categories.map((c) => ({
        name: c.name,
        value: Math.round((c.value / total) * 100),
    }));
}

module.exports = {
    RANGES,
    parseRange,
    buildBuckets,
    getSeries,
    getSummary,
    getCategorySales,
};