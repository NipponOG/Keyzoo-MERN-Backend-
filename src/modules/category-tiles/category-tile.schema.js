'use strict';

function createCategoryTileDocument(data = {}) {
    const now = new Date();

    return {
        type: 'category-tile',

        name: data.name?.trim() ?? '',
        label: data.label?.trim() ?? '',
        link: data.link?.trim() ?? '',

        colors: Array.isArray(data.colors)
            ? data.colors
            : ['#7b1fa2', '#e0448a'],

        icon: data.icon ?? 'gift',

        status: data.status ?? 'draft',
        sortOrder: data.sortOrder ?? 0,

        createdAt: data.createdAt ?? now,
        updatedAt: now,
    };
}

module.exports = {
    createCategoryTileDocument,
};