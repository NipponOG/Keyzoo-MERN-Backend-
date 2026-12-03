'use strict';

const { ObjectId } = require('mongodb');
const { getDatabase } = require('../../config/database');

// Months follow Indian time (UTC+05:30, no daylight saving).
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

function getMonthRange(month) {
    const value = month || new Date(Date.now() + IST_OFFSET_MS).toISOString().slice(0, 7);
    const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(value);

    if (!match) {
        const error = new Error('month must be in YYYY-MM format.');
        error.statusCode = 400;
        throw error;
    }

    const year = Number(match[1]);
    const index = Number(match[2]) - 1;

    return {
        month: value,
        start: new Date(Date.UTC(year, index, 1) - IST_OFFSET_MS),
        end: new Date(Date.UTC(year, index + 1, 1) - IST_OFFSET_MS),
    };
}

// Paid sales per item and currency, with each order's coupon discount shared across its items.
function getItemSales(start, end) {
    const quantity = { $ifNull: ['$cartSnapshot.quantity', 1] };

    const gross = {
        $ifNull: [
            '$cartSnapshot.subtotal',
            {
                $multiply: [
                    { $ifNull: ['$cartSnapshot.unitPrice', { $ifNull: ['$cartSnapshot.price', 0] }] },
                    quantity,
                ],
            },
        ],
    };

    const discountRatio = {
        $cond: [
            { $gt: ['$subtotalAmount', 0] },
            {
                $max: [
                    0,
                    {
                        $subtract: [
                            1,
                            { $divide: [{ $ifNull: ['$discountAmount', 0] }, '$subtotalAmount'] },
                        ],
                    },
                ],
            },
            1,
        ],
    };

    return getDatabase()
        .collection('orders')
        .aggregate([
            { $match: { paymentStatus: 'paid', createdAt: { $gte: start, $lt: end } } },
            { $unwind: '$cartSnapshot' },
            {
                $group: {
                    _id: {
                        itemId: '$cartSnapshot.id',
                        type: '$cartSnapshot.type',
                        currency: { $ifNull: ['$currency', 'INR'] },
                    },
                    amount: { $sum: { $multiply: [gross, discountRatio] } },
                    units: { $sum: quantity },
                },
            },
        ])
        .toArray();
}

// Map of item id -> category, read from the current product and gift card records.
async function getCategories(rows) {
    const ids = rows
        .map((row) => String(row._id.itemId))
        .filter((id) => ObjectId.isValid(id))
        .map((id) => new ObjectId(id));

    const find = (name) =>
        getDatabase()
            .collection(name)
            .find({ _id: { $in: ids } }, { projection: { category: 1 } })
            .toArray();

    const [products, giftCards] = await Promise.all([find('products'), find('gift_cards')]);

    return new Map([...products, ...giftCards].map((doc) => [String(doc._id), doc.category]));
}

function categoryName(category, type) {
    const name = typeof category === 'string' ? category.trim() : '';

    if (type === 'gift-card' && (!name || name.toLowerCase() === 'gift-card')) return 'Gift Cards';
    if (name) return name;
    if (type === 'product') return 'Games';

    return 'Other';
}

const round = (value) => Math.round(value * 100) / 100;

async function getMonthlyCategorySales(requestedMonth) {
    const { month, start, end } = getMonthRange(requestedMonth);
    const rows = await getItemSales(start, end);
    const categories = await getCategories(rows);

    // currency -> category name -> totals (currencies are never added together)
    const currencies = new Map();

    for (const { _id, amount, units } of rows) {
        const name = categoryName(categories.get(String(_id.itemId)), _id.type);
        const byName = currencies.get(_id.currency) || new Map();
        const entry = byName.get(name) || { name, amount: 0, units: 0 };

        entry.amount += amount;
        entry.units += units;
        byName.set(name, entry);
        currencies.set(_id.currency, byName);
    }

    return {
        month,
        currencies: [...currencies].map(([currency, byName]) => {
            const list = [...byName.values()].sort((a, b) => b.amount - a.amount);
            const total = list.reduce((sum, entry) => sum + entry.amount, 0);

            return {
                currency,
                total: round(total),
                categories: list.map((entry) => ({
                    ...entry,
                    amount: round(entry.amount),
                    percent: total > 0 ? Math.round((entry.amount / total) * 1000) / 10 : 0,
                })),
            };
        }),
    };
}

module.exports = {
    getMonthRange,
    getMonthlyCategorySales,
};
