
'use strict';

const { ObjectId } = require('mongodb');

const { getDatabase } = require('../../config/database');
const { createCategoryTileDocument } = require('./category-tile.schema');

const COLLECTION = 'category_tiles';

function getCollection() {
    return getDatabase().collection(COLLECTION);
}

function toObjectId(id) {
    if (!id || !ObjectId.isValid(id)) {
        return null;
    }

    return new ObjectId(id);
}

// Find all category tiles (admin)
async function findAll() {
    return getCollection()
        .find({
            type: 'category-tile',
        })
        .sort({
            sortOrder: 1,
            createdAt: -1,
            _id: -1,
        })
        .toArray();
}

// Find published category tiles (public homepage)
async function findPublished() {
    return getCollection()
        .find({
            type: 'category-tile',
            status: 'published',
        })
        .sort({
            sortOrder: 1,
            createdAt: -1,
            _id: -1,
        })
        .toArray();
}

// Find a category tile by MongoDB _id
async function findById(id) {
    const objectId = toObjectId(id);

    if (!objectId) {
        return null;
    }

    return getCollection().findOne({
        _id: objectId,
        type: 'category-tile',
    });
}

// Create a new category tile
async function create(tileData) {
    const document = createCategoryTileDocument(tileData);

    const result = await getCollection().insertOne(document);

    return {
        ...document,
        _id: result.insertedId,
    };
}

// Update an existing category tile
async function updateById(id, updateData) {
    const objectId = toObjectId(id);

    if (!objectId) {
        return null;
    }

    return getCollection().findOneAndUpdate(
        {
            _id: objectId,
            type: 'category-tile',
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

// Delete a category tile
async function deleteById(id) {
    const objectId = toObjectId(id);

    if (!objectId) {
        return null;
    }

    return getCollection().findOneAndDelete({
        _id: objectId,
        type: 'category-tile',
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
