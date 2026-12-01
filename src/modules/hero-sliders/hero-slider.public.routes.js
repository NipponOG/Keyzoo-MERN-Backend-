
'use strict';

const express = require('express');
const controller = require('./hero-slider.controller');

const router = express.Router();

router.get('/', controller.getPublishedHeroSliders);

module.exports = router;
