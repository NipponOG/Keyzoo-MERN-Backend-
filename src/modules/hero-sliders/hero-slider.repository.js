
'use strict';

const { ObjectId } = require('mongodb');

const { getDatabase } = require('../../config/database');
const { createHeroSliderDocument } = require('./hero-slider.schema');

const COLLECTION = 'hero_sliders';

function getCollection() {
    return getDatabase().collection(COLLECTION);
}

function toObjectId(id) {
    if (!id || !ObjectId.isValid(id)) {
        return null;
    }

    return new ObjectId(id);
}

// Find all sliders (admin)
async function findAll() {
    return getCollection()
        .find({
            type: 'hero-slider',
        })
        .sort({
            sortOrder: 1,
            createdAt: -1,
            _id: -1,
        })
        .toArray();
}

// Find published sliders (public homepage)
async function findPublished() {
    return getCollection()
        .find({
            type: 'hero-slider',
            status: 'published',
        })
        .sort({
            sortOrder: 1,
            createdAt: -1,
            _id: -1,
        })
        .toArray();
}

// Find a slider by MongoDB _id
async function findById(id) {
    const objectId = toObjectId(id);

    if (!objectId) {
        return null;
    }

    return getCollection().findOne({
        _id: objectId,
        type: 'hero-slider',
    });
}

// Create a new slider
async function create(sliderData) {
    const document = createHeroSliderDocument(sliderData);

    const result = await getCollection().insertOne(document);

    return {
        ...document,
        _id: result.insertedId,
    };
}

// Update an existing slider
async function updateById(id, updateData) {
    const objectId = toObjectId(id);

    if (!objectId) {
        return null;
    }

    return getCollection().findOneAndUpdate(
        {
            _id: objectId,
            type: 'hero-slider',
        },
        {
            $set: {
                ...updateData,
                updatedAt: new Date(),
            },
        },
        {
            returnDocument: 'after',
        }
    );
}

// Delete a slider
async function deleteById(id) {
    const objectId = toObjectId(id);

    if (!objectId) {
        return null;
    }

    return getCollection().findOneAndDelete({
        _id: objectId,
        type: 'hero-slider',
    });
}

module.exports = {
    findAll,
    findPublished,
    findById,
    create,
    updateById,
    deleteById,
};
