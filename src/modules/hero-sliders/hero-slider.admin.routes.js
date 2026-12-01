
'use strict';

const express = require('express');

const controller = require('./hero-slider.controller');
const requireAdmin = require('../admin/admin.middleware');

const router = express.Router();

router.use(requireAdmin);

router.get('/', controller.getAllHeroSliders);
router.get('/:id', controller.getHeroSliderById);

router.post('/', controller.createHeroSlider);
router.put('/:id', controller.updateHeroSlider);

router.delete('/:id', controller.deleteHeroSlider);

module.exports = router;
