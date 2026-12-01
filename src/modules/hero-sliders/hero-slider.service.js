
'use strict';

const heroSliderRepository = require('./hero-slider.repository');

const ALLOWED_STATUSES = ['draft', 'published'];

function createError(message, statusCode = 400) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

function validateSliderData(data = {}, isUpdate = false) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
        throw createError('Invalid slider data.');
    }

    const allowedFields = [
        'title',
        'tag',
        'text',
        'image',
        'sideImage',
        'link',
        'price',
        'oldPrice',
        'currency',
        'status',
        'sortOrder',
    ];

    const unknownFields = Object.keys(data).filter(
        (field) => !allowedFields.includes(field)
    );

    if (unknownFields.length > 0) {
        throw createError(
            `Unsupported fields: ${unknownFields.join(', ')}`
        );
    }

    if (!isUpdate || Object.hasOwn(data, 'title')) {
        if (
            typeof data.title !== 'string' ||
            !data.title.trim()
        ) {
            throw createError('Slider title is required.');
        }
    }

    if (!isUpdate || Object.hasOwn(data, 'image')) {
        if (
            typeof data.image !== 'string' ||
            !data.image.trim()
        ) {
            throw createError('Slider image is required.');
        }
    }

    if (Object.hasOwn(data, 'tag') && typeof data.tag !== 'string') {
        throw createError('Slider tag must be a string.');
    }

    if (Object.hasOwn(data, 'text') && typeof data.text !== 'string') {
        throw createError('Slider text must be a string.');
    }

    if (Object.hasOwn(data, 'link')) {
        if (
            data.link !== null &&
            typeof data.link !== 'string'
        ) {
            throw createError('Slider link must be a string or null.');
        }
    }

    if (Object.hasOwn(data, 'currency')) {
        if (
            typeof data.currency !== 'string' ||
            !data.currency.trim()
        ) {
            throw createError('Currency must be a non-empty string.');
        }
    }

    for (const field of ['price', 'oldPrice']) {
        if (Object.hasOwn(data, field)) {
            const value = data[field];

            if (
                value !== null &&
                (
                    typeof value !== 'number' ||
                    !Number.isFinite(value) ||
                    value < 0
                )
            ) {
                throw createError(
                    `${field} must be a non-negative number or null.`
                );
            }
        }
    }

    if (Object.hasOwn(data, 'status')) {
        if (!ALLOWED_STATUSES.includes(data.status)) {
            throw createError(
                `Status must be one of: ${ALLOWED_STATUSES.join(', ')}.`
            );
        }
    }

    if (Object.hasOwn(data, 'sortOrder')) {
        if (
            !Number.isInteger(data.sortOrder) ||
            data.sortOrder < 0
        ) {
            throw createError(
                'Sort order must be a non-negative integer.'
            );
        }
    }

    // in validateSliderData, before the 'tag' check:
    if (Object.hasOwn(data, 'sideImage')) {
        if (data.sideImage !== null && (typeof data.sideImage !== 'string' || !data.sideImage.trim())) {
            throw createError('Slider side image must be a non-empty string or null.');
        }
    }
}

function normalizeSliderData(data = {}) {
    const normalized = { ...data };

    for (const field of ['title', 'tag', 'text', 'link', 'currency', 'sideImage']) {
        if (typeof normalized[field] === 'string') {
            normalized[field] = normalized[field].trim();
        }
    }

    return normalized;
}

// Public: homepage sliders
async function getPublishedHeroSliders() {
    return heroSliderRepository.findPublished();
}

// Admin: all sliders
async function getAllHeroSliders() {
    return heroSliderRepository.findAll();
}

// Admin: single slider
async function getHeroSliderById(id) {
    const slider = await heroSliderRepository.findById(id);

    if (!slider) {
        throw createError('Hero slider not found.', 404);
    }

    return slider;
}

// Admin: create slider
async function createHeroSlider(data) {
    validateSliderData(data);

    const normalizedData = normalizeSliderData(data);

    return heroSliderRepository.create({
        ...normalizedData,
        status: normalizedData.status ?? 'draft',
        sortOrder: normalizedData.sortOrder ?? 0,
        currency: normalizedData.currency ?? 'INR',
    });
}

// Admin: update slider
async function updateHeroSlider(id, data) {
    const existingSlider = await heroSliderRepository.findById(id);

    if (!existingSlider) {
        throw createError('Hero slider not found.', 404);
    }

    validateSliderData(data, true);

    const normalizedData = normalizeSliderData(data);

    const updatedSlider = await heroSliderRepository.updateById(
        id,
        normalizedData
    );

    if (!updatedSlider) {
        throw createError('Unable to update hero slider.', 500);
    }

    return updatedSlider;
}

// Admin: delete slider
async function deleteHeroSlider(id) {
    const existingSlider = await heroSliderRepository.findById(id);

    if (!existingSlider) {
        throw createError('Hero slider not found.', 404);
    }

    await heroSliderRepository.deleteById(id);

    return existingSlider;
}

module.exports = {
    getPublishedHeroSliders,
    getAllHeroSliders,
    getHeroSliderById,
    createHeroSlider,
    updateHeroSlider,
    deleteHeroSlider,
};
