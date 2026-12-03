'use strict';

const { getDatabase } = require('../../config/database');
const redis = require('../../config/redis');
const orderRepository = require('../orders/order.repository');
const { fulfillPaidOrder } = require('../orders/order.fulfillment.service');
const { sendEmail } = require('../../services/email.service');
const { buildOrderDeliveryEmail } = require('../../services/email.templates');

function fail(message, statusCode) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

async function findOrder(orderId) {
    if (typeof orderId !== 'string' || !orderId) {
        throw fail('orderId is required.', 400);
    }

    const order = await orderRepository.findById(orderId);

    if (!order) throw fail('Order not found.', 404);

    return order;
}

// Only the fields the dashboard totals need.
function getDashboardOrders() {
    return getDatabase()
        .collection('orders')
        .find(
            {},
            {
                projection: {
                    _id: 0,
                    createdAt: 1,
                    totalAmount: 1,
                    paymentStatus: 1,
                    deliveryStatus: 1,
                    manualDeliveryRequired: 1,
                },
            }
        )
        .toArray();
}

async function getPublishedCount() {
    const db = getDatabase();

    const [products, giftCards] = await Promise.all([
        db.collection('products').countDocuments({ status: 'published' }),
        db.collection('gift_cards').countDocuments({ status: 'published' }),
    ]);

    return products + giftCards;
}

async function manualSend(orderId) {
    const order = await findOrder(orderId);

    if (order.paymentStatus !== 'paid') {
        throw fail('Keys can only be sent for paid orders.', 400);
    }

    if (order.gameKeysAssigned === true) {
        throw fail('Keys are already assigned. Use Resend Key.', 409);
    }

    // Reuses the payment flow: atomic claim, transaction, then email.
    const result = await fulfillPaidOrder(order.orderNumber);

    if (result.alreadyProcessing) {
        throw fail('This order is already being processed.', 409);
    }

    return { message: 'Keys assigned.' };
}

// Emails the keys already on the order. Never assigns new ones.
async function resendOrder(orderId) {
    const order = await findOrder(orderId);
    const assignedKeys = order.assignedKeys || [];

    if (order.paymentStatus !== 'paid' || assignedKeys.length === 0) {
        throw fail('This order has no delivered keys to resend.', 400);
    }

    const items = (order.cartSnapshot || []).map((item) => ({
        ...item,
        keys: assignedKeys
            .filter(
                (key) =>
                    String(key.itemId) === String(item.id) &&
                    key.itemType === item.type
            )
            .map((key) => key.code),
    }));

    // Don't send an email with missing keys (e.g. older record formats).
    const matched = items.reduce((sum, item) => sum + item.keys.length, 0);

    if (matched !== assignedKeys.length) {
        throw fail('Stored keys do not match the order items. Check this order manually.', 409);
    }

    const html = buildOrderDeliveryEmail({
        orderNumber: order.orderNumber,
        deliveryEmail: order.deliveryEmail,
        items,
        subtotalAmount: order.subtotalAmount,
        discountAmount: order.discountAmount || 0,
        totalAmount: order.totalAmount,
        feeAmount: order.feeAmount || 0,
        currency: order.currency || 'INR',
        paymentMethod: order.paymentMethod,
        orderDate: order.createdAt,
        frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
        orderId: order._id?.toString(),
    });

    await sendEmail({
        to: order.deliveryEmail,
        subject: `Your Keyzoo Order ${order.orderNumber} Is Ready 🎮`,
        html,
    });

    return { message: 'Email sent.' };
}

async function deleteOrder(orderId) {
    const order = await findOrder(orderId);

    // Paid orders are financial records and may hold sold keys.
    if (order.paymentStatus === 'paid') {
        throw fail('Paid orders cannot be deleted.', 409);
    }

    await orderRepository.deleteById(orderId);

    return { message: 'Order deleted.' };
}

// Deletes only "cache:*" keys. Never flushes Redis, which also holds
// rate limits, login attempts and sign-in handoffs.
async function clearCache() {
    let cursor = '0';
    let cleared = 0;

    do {
        const [next, keys] = await redis.scan(cursor, 'MATCH', 'cache:*', 'COUNT', 200);
        cursor = next;

        if (keys.length) cleared += await redis.del(...keys);
    } while (cursor !== '0');

    return { cleared };
}

function csvCell(value) {
    let text = String(value ?? '');

    // Stop spreadsheet apps from running a cell as a formula.
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;

    return `"${text.replace(/"/g, '""')}"`;
}

// Game keys are deliberately left out of the export.
const COLUMNS = [
    'orderNumber',
    'createdAt',
    'deliveryEmail',
    'totalAmount',
    'currency',
    'paymentMethod',
    'paymentStatus',
    'deliveryStatus',
    'totalKeysAssigned',
    'totalKeysRequired',
];

async function buildOrdersCsv() {
    const orders = await getDatabase()
        .collection('orders')
        .find({}, { projection: Object.fromEntries(COLUMNS.map((c) => [c, 1])) })
        .sort({ createdAt: -1 })
        .toArray();

    const rows = orders.map((order) =>
        COLUMNS.map((column) => {
            const value = order[column];
            return csvCell(value instanceof Date ? value.toISOString() : value);
        }).join(',')
    );

    return [COLUMNS.join(','), ...rows].join('\r\n');
}

module.exports = {
    getDashboardOrders,
    getPublishedCount,
    manualSend,
    resendOrder,
    deleteOrder,
    clearCache,
    buildOrdersCsv,
};
