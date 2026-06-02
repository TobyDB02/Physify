const cache = new Map();

function getCachedValue(key) {
    const cachedItem = cache.get(key);

    if (!cachedItem) return null;

    if (Date.now() > cachedItem.expiresAt) {
        cache.delete(key);
        return null;
    }

    return cachedItem.value;
}

function setCachedValue(key, value, ttlMs = 5 * 60 * 1000) {
    cache.set(key, {
        value,
        expiresAt: Date.now() + ttlMs
    });
}

function hasCachedValue(key) {
    return getCachedValue(key) !== null;
}

function deleteCachedValue(key) {
    cache.delete(key);
}

function clearCache() {
    cache.clear();
}

function getCacheSize() {
    return cache.size;
}

module.exports = {
    getCachedValue,
    setCachedValue,
    hasCachedValue,
    deleteCachedValue,
    clearCache,
    getCacheSize
};