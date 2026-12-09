const getPlanNameFromProductId = (productId, provider) => {
    const map = {
        apple: { premium_1months: 'monthly', premium_3months: 'quarterly' },
        google: { premium_1months: 'monthly', premium_3months: 'quarterly' },
    };
    return map[provider][productId] || 'unknown';
};

module.exports = {
    getPlanNameFromProductId
};