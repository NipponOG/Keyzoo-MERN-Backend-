
'use strict';

const heroSliderService = require('./hero-slider.service');

// Public: get published homepage sliders
async function getPublishedHeroSliders(req, res, next) {
    try {
        const sliders =
            await heroSliderService.getPublishedHeroSliders();

        return res.json({
            success: true,
            data: sliders,
        });
    } catch (error) {
        return next(error);
    }
}

// Admin: get all sliders
async function getAllHeroSliders(req, res, next) {
    try {
        const sliders =
            await heroSliderService.getAllHeroSliders();

        return res.json({
            success: true,
            data: sliders,
        });
    } catch (error) {
        return next(error);
    }
}

// Admin: get slider by ID
async function getHeroSliderById(req, res, next) {
    try {
        const slider =
            await heroSliderService.getHeroSliderById(
                req.params.id
            );

        return res.json({
            success: true,
            data: slider,
        });
    } catch (error) {
        return next(error);
    }
}

// Admin: create slider
async function createHeroSlider(req, res, next) {
    try {
        const slider =
            await heroSliderService.createHeroSlider(req.body);

        return res.status(201).json({
            success: true,
            message: 'Hero slider created successfully.',
            data: slider,
        });
    } catch (error) {
        return next(error);
    }
}

// Admin: update slider
async function updateHeroSlider(req, res, next) {
    try {
        const slider =
            await heroSliderService.updateHeroSlider(
                req.params.id,
                req.body
            );

        return res.json({
            success: true,
            message: 'Hero slider updated successfully.',
            data: slider,
        });
    } catch (error) {
        return next(error);
    }
}

// Admin: delete slider
async function deleteHeroSlider(req, res, next) {
    try {
        const slider =
            await heroSliderService.deleteHeroSlider(
                req.params.id
            );

        return res.json({
            success: true,
            message: 'Hero slider deleted successfully.',
            data: slider,
        });
    } catch (error) {
        return next(error);
    }
}

module.exports = {
    getPublishedHeroSliders,
    getAllHeroSliders,
    getHeroSliderById,
    createHeroSlider,
    updateHeroSlider,
    deleteHeroSlider,
};
