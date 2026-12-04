'use strict';

const redis = require('../../config/redis');

// "cache:*" keys are the ones the admin "Clear cache" tool deletes.
const PREFIX = 'cache:dashboard:';
const REDIS_TIMEOUT_MS = 300;

const inflight = new Map();

function withTimeout(promise, ms) {
    return Promise.race([
        promise,
        new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Redis timeout')), ms)
        ),
    ]);
}

/**
 * Returns a cached value, or runs `loader` and caches the result.
 * - Concurrent requests for the same key share ONE database query.
 * - If Redis is slow or down, the dashboard still works (just uncached).
 */
async function remember(key, ttlSeconds, loader, { fresh = false } = {}) {
    const redisKey = PREFIX + key;

    if (!fresh) {
        try {
            const hit = await withTimeout(redis.get(redisKey), REDIS_TIMEOUT_MS);
            if (hit) return JSON.parse(hit);
        } catch (error) {
            console.error('Dashboard cache read failed:', error.message);
        }
    }

    if (inflight.has(redisKey)) return inflight.get(redisKey);

    const promise = (async () => {
        const value = await loader();

        try {
            await withTimeout(
                redis.set(redisKey, JSON.stringify(value), 'EX', ttlSeconds),
                REDIS_TIMEOUT_MS
            );
        } catch (error) {
            console.error('Dashboard cache write failed:', error.message);
        }

        return value;
    })().finally(() => inflight.delete(redisKey));

    inflight.set(redisKey, promise);
    return promise;
}

module.exports = { remember };