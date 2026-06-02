const cache = new Map();

function getCachedEntry(key) {
    return cache.get(key) || null;
}

function isCacheEntryExpired(cachedItem) {
    if (!cachedItem) return true;

    return Date.now() > cachedItem.expiresAt;
}

function getCachedValue(key) {
    const cachedItem = getCachedEntry(key);

    if (!cachedItem) return null;

    if (isCacheEntryExpired(cachedItem)) {
        cache.delete(key);
        return null;
    }

    return cachedItem.value;
}

function getStaleCachedValue(key) {
    const cachedItem = getCachedEntry(key);

    if (!cachedItem) return null;

    return cachedItem.value;
}

function getCachedValueMetadata(key) {
    const cachedItem = getCachedEntry(key);

    if (!cachedItem) return null;

    const now = Date.now();

    return {
        key,
        createdAt: cachedItem.createdAt,
        expiresAt: cachedItem.expiresAt,
        isExpired: now > cachedItem.expiresAt,
        remainingTtlMs: Math.max(cachedItem.expiresAt - now, 0),
        ageMs: Math.max(now - cachedItem.createdAt, 0)
    };
}

function setCachedValue(key, value, ttlMs = 5 * 60 * 1000) {
    const now = Date.now();

    cache.set(key, {
        value,
        createdAt: now,
        expiresAt: now + ttlMs
    });
}

function hasCachedValue(key) {
    return getCachedValue(key) !== null;
}

function hasStaleCachedValue(key) {
    return getStaleCachedValue(key) !== null;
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
    getCachedEntry,
    getCachedValue,
    getStaleCachedValue,
    getCachedValueMetadata,
    setCachedValue,
    hasCachedValue,
    hasStaleCachedValue,
    deleteCachedValue,
    clearCache,
    getCacheSize
};