
'use strict';

const categoryTileRepository = require('./category-tile.repository');

const ALLOWED_STATUSES = ['draft', 'published'];
const ALLOWED_ICONS = ['gift', 'key', 'loop', 'bolt'];

const DEFAULT_COLORS = ['#7b1fa2', '#e0448a'];

const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

function createError(message, statusCode = 400) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

function validateTileData(data = {}, isUpdate = false) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
        throw createError('Invalid category tile data.');
    }

    const allowedFields = [
        'name',
        'label',
        'link',
        'colors',
        'icon',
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

    if (!isUpdate || Object.hasOwn(data, 'name')) {
        if (
            typeof data.name !== 'string' ||
            !data.name.trim()
        ) {
            throw createError('Category tile name is required.');
        }
    }

    if (!isUpdate || Object.hasOwn(data, 'label')) {
        if (
            typeof data.label !== 'string' ||
            !data.label.trim()
        ) {
            throw createError('Category tile label is required.');
        }
    }

    if (!isUpdate || Object.hasOwn(data, 'link')) {
        if (
            typeof data.link !== 'string' ||
            !data.link.trim()
        ) {
            throw createError('Category tile link is required.');
        }
    }

    if (Object.hasOwn(data, 'colors')) {
        if (
            !Array.isArray(data.colors) ||
            data.colors.length !== 2
        ) {
            throw createError(
                'Category tile must have exactly two colors.'
            );
        }

        for (const color of data.colors) {
            if (
                typeof color !== 'string' ||
                !HEX_COLOR_REGEX.test(color)
            ) {
                throw createError(
                    'Category tile colors must be valid hex colors.'
                );
            }
        }
    }

    if (Object.hasOwn(data, 'icon')) {
        if (!ALLOWED_ICONS.includes(data.icon)) {
            throw createError(
                `Icon must be one of: ${ALLOWED_ICONS.join(', ')}.`
            );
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
}

function normalizeTileData(data = {}) {
    const normalized = { ...data };

    for (const field of ['name', 'label', 'link', 'icon', 'status']) {
        if (typeof normalized[field] === 'string') {
            normalized[field] = normalized[field].trim();
        }
    }

    if (Array.isArray(normalized.colors)) {
        normalized.colors = normalized.colors.map(
            (color) => color.trim()
        );
    }

    return normalized;
}

// Public: homepage category tiles
async function getPublishedCategoryTiles() {
    return categoryTileRepository.findPublished();
}

// Admin: all category tiles
async function getAllCategoryTiles() {
    return categoryTileRepository.findAll();
}

// Admin: single category tile
async function getCategoryTileById(id) {
    const tile = await categoryTileRepository.findById(id);

    if (!tile) {
        throw createError('Category tile not found.', 404);
    }

    return tile;
}

// Admin: create category tile
async function createCategoryTile(data) {
    validateTileData(data);

    const normalizedData = normalizeTileData(data);

    return categoryTileRepository.create({
        ...normalizedData,
        colors: normalizedData.colors ?? DEFAULT_COLORS,
        icon: normalizedData.icon ?? 'gift',
        status: normalizedData.status ?? 'draft',
        sortOrder: normalizedData.sortOrder ?? 0,
    });
}

// Admin: update category tile
async function updateCategoryTile(id, data) {
    const existingTile = await categoryTileRepository.findById(id);

    if (!existingTile) {
        throw createError('Category tile not found.', 404);
    }

    validateTileData(data, true);

    const normalizedData = normalizeTileData(data);

    const updatedTile = await categoryTileRepository.updateById(
        id,
        normalizedData
    );

    if (!updatedTile) {
        throw createError('Unable to update category tile.', 500);
    }

    return updatedTile;
}

// Admin: delete category tile
async function deleteCategoryTile(id) {
    const existingTile = await categoryTileRepository.findById(id);

    if (!existingTile) {
        throw createError('Category tile not found.', 404);
    }

    await categoryTileRepository.deleteById(id);

    return existingTile;
}

module.exports = {
    getPublishedCategoryTiles,
    getAllCategoryTiles,
    getCategoryTileById,
    createCategoryTile,
    updateCategoryTile,
    deleteCategoryTile,
};
