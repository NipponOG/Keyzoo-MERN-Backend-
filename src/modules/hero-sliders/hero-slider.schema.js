
'use strict';

/**
 * Creates a homepage hero slider document.
 */
function createHeroSliderDocument(data = {}) {
    const now = new Date();

    return {
        type: 'hero-slider',

        title: data.title?.trim() ?? '',
        tag: data.tag?.trim() ?? '',
        text: data.text?.trim() ?? '',

        image: data.image ?? null,
        sideImage: data.sideImage ?? null,
        link: data.link?.trim() ?? null,

        price: data.price ?? null,
        oldPrice: data.oldPrice ?? null,
        currency: data.currency ?? 'INR',

        status: data.status ?? 'draft',
        sortOrder: data.sortOrder ?? 0,

        createdAt: data.createdAt ?? now,
        updatedAt: now,
    };
}

module.exports = {
    createHeroSliderDocument,
};
