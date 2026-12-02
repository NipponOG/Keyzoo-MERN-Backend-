
'use strict';

const express = require('express');
const controller = require('./category-tile.controller');

const router = express.Router();

router.get('/', controller.getPublishedCategoryTiles);

module.exports = router;
