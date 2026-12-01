'use strict';

/**
 * Creates a clean homepage hero banner document.
 */
function createHeroBannerDocument(data = {}) {
    const now = new Date();

    return {
        type: 'hero-slider',

        title: data.title?.trim() ?? '',
        tag: data.tag?.trim() ?? '',
        text: data.text?.trim() ?? '',

        image: data.image ?? null,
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
    createHeroBannerDocument,
};