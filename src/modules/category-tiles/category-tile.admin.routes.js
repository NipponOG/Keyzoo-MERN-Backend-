
'use strict';

const express = require('express');
const controller = require('./category-tile.controller');
const requireAdmin = require('../admin/admin.middleware');

const router = express.Router();

router.use(requireAdmin);

router.get('/', controller.getAllCategoryTiles);
router.get('/:id', controller.getCategoryTileById);
router.post('/', controller.createCategoryTile);
router.put('/:id', controller.updateCategoryTile);
router.delete('/:id', controller.deleteCategoryTile);

module.exports = router;
