
'use strict';

const categoryTileService = require('./category-tile.service');

// Public: get published homepage category tiles
async function getPublishedCategoryTiles(req, res, next) {
    try {
        const tiles =
            await categoryTileService.getPublishedCategoryTiles();

        return res.json({
            success: true,
            data: tiles,
        });
    } catch (error) {
        return next(error);
    }
}

// Admin: get all category tiles
async function getAllCategoryTiles(req, res, next) {
    try {
        const tiles =
            await categoryTileService.getAllCategoryTiles();

        return res.json({
            success: true,
            data: tiles,
        });
    } catch (error) {
        return next(error);
    }
}

// Admin: get category tile by ID
async function getCategoryTileById(req, res, next) {
    try {
        const tile =
            await categoryTileService.getCategoryTileById(
                req.params.id
            );

        return res.json({
            success: true,
            data: tile,
        });
    } catch (error) {
        return next(error);
    }
}

// Admin: create category tile
async function createCategoryTile(req, res, next) {
    try {
        const tile =
            await categoryTileService.createCategoryTile(req.body);

        return res.status(201).json({
            success: true,
            message: 'Category tile created successfully.',
            data: tile,
        });
    } catch (error) {
        return next(error);
    }
}

// Admin: update category tile
async function updateCategoryTile(req, res, next) {
    try {
        const tile =
            await categoryTileService.updateCategoryTile(
                req.params.id,
                req.body
            );

        return res.json({
            success: true,
            message: 'Category tile updated successfully.',
            data: tile,
        });
    } catch (error) {
        return next(error);
    }
}

// Admin: delete category tile
async function deleteCategoryTile(req, res, next) {
    try {
        const tile =
            await categoryTileService.deleteCategoryTile(
                req.params.id
            );

        return res.json({
            success: true,
            message: 'Category tile deleted successfully.',
            data: tile,
        });
    } catch (error) {
        return next(error);
    }
}

module.exports = {
    getPublishedCategoryTiles,
    getAllCategoryTiles,
    getCategoryTileById,
    createCategoryTile,
    updateCategoryTile,
    deleteCategoryTile,
};
