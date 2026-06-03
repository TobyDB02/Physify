const requestCooldowns = new Map();
const requestPacing = new Map();
const requestCounts = new Map();

const requestCountWindows = new Map();

const DETAIL_REQUEST_INACTIVITY_RESET_MS = 10 * 60 * 1000;
const DETAIL_REQUEST_INSTANT_LIMIT = 2;
const DETAIL_REQUEST_INSTANT_GAP_MS = 0;
const DETAIL_REQUEST_PACED_GAP_MS = 5 * 1000;
const SAVED_ALBUMS_PACING_GAP_MS = 0;
const SEARCH_REQUEST_PACING_GAP_MS = 3 * 1000;

function getWindowedRequestCount(pacingKey) {
    const now = Date.now();
    const currentWindow = requestCountWindows.get(pacingKey);

    if (!currentWindow || now - currentWindow.lastRequestAt > DETAIL_REQUEST_INACTIVITY_RESET_MS) {
        requestCountWindows.set(pacingKey, {
            startedAt: now,
            lastRequestAt: now,
            count: 0
        });

        return 0;
    }

    return currentWindow.count;
}

function incrementWindowedRequestCount(pacingKey) {
    const now = Date.now();
    const currentWindow = requestCountWindows.get(pacingKey);

    if (!currentWindow || now - currentWindow.lastRequestAt > DETAIL_REQUEST_INACTIVITY_RESET_MS) {
        requestCountWindows.set(pacingKey, {
            startedAt: now,
            lastRequestAt: now,
            count: 1
        });
        return;
    }

    requestCountWindows.set(pacingKey, {
        ...currentWindow,
        lastRequestAt: now,
        count: currentWindow.count + 1
    });
}

function getPacingRuleMs(endpoint, method = "GET") {
    if (method !== "GET") return 0;

    if (endpoint.startsWith("/me/player")) return 0;
    if (endpoint.startsWith("/me/albums")) return SAVED_ALBUMS_PACING_GAP_MS;
    if (endpoint.startsWith("/search")) return SEARCH_REQUEST_PACING_GAP_MS;

    if (endpoint.startsWith("/albums/") || endpoint.startsWith("/artists/")) {
        const pacingKey = getPacingKey(endpoint, method);
        const requestCount = getWindowedRequestCount(pacingKey);

        return requestCount < DETAIL_REQUEST_INSTANT_LIMIT ? DETAIL_REQUEST_INSTANT_GAP_MS : DETAIL_REQUEST_PACED_GAP_MS;
    }

    return 0;
}

function getPacingKey(endpoint, method = "GET") {
    if (endpoint.startsWith("/me/albums")) return `${method}:/me/albums`;
    if (endpoint.startsWith("/search")) return `${method}:/search`;
    if (endpoint.startsWith("/albums/")) return `${method}:/albums`;
    if (endpoint.startsWith("/artists/")) return `${method}:/artists`;

    return `${method}:${endpoint}`;
}

function isDetailPacedEndpoint(endpoint, method = "GET") {
    if (method !== "GET") return false;

    return endpoint.startsWith("/albums/") || endpoint.startsWith("/artists/");
}

function getPacingWaitSeconds(endpoint, method = "GET") {
    const minimumGapMs = getPacingRuleMs(endpoint, method);

    if (minimumGapMs <= 0) return 0;

    const pacingKey = getPacingKey(endpoint, method);
    const lastRequestAt = requestPacing.get(pacingKey);

    if (!lastRequestAt) return 0;

    const nextAllowedAt = lastRequestAt + minimumGapMs;

    if (Date.now() >= nextAllowedAt) return 0;

    return Math.max(Math.ceil((nextAllowedAt - Date.now()) / 1000), 0);
}

function canStartSpotifyRequest(endpoint, method = "GET") {
    return getPacingWaitSeconds(endpoint, method) === 0;
}

function recordSpotifyRequest(endpoint, method = "GET") {
    const minimumGapMs = getPacingRuleMs(endpoint, method);
    const pacingKey = getPacingKey(endpoint, method);
    const shouldTrackDetailPacing = isDetailPacedEndpoint(endpoint, method);

    if (minimumGapMs <= 0 && !shouldTrackDetailPacing) return;

    requestPacing.set(pacingKey, Date.now());
    requestCounts.set(pacingKey, (requestCounts.get(pacingKey) || 0) + 1);

    if (shouldTrackDetailPacing) {
        incrementWindowedRequestCount(pacingKey);
    }
}

function isRequestCoolingDown(key) {
    const nextAllowedAt = requestCooldowns.get(key);

    if (!nextAllowedAt) return false;

    if (Date.now() >= nextAllowedAt) {
        requestCooldowns.delete(key);
        return false;
    }

    return true;
}

function setRequestCooldown(key, cooldownMs) {
    const safeCooldownMs = Number(cooldownMs);

    if (!Number.isFinite(safeCooldownMs) || safeCooldownMs <= 0) return;

    const nextAllowedAt = Date.now() + safeCooldownMs;
    const existingNextAllowedAt = requestCooldowns.get(key) || 0;

    requestCooldowns.set(key, Math.max(existingNextAllowedAt, nextAllowedAt));
}

function getRemainingCooldownSeconds(key) {
    const nextAllowedAt = requestCooldowns.get(key);

    if (!nextAllowedAt) return 0;

    if (Date.now() >= nextAllowedAt) {
        requestCooldowns.delete(key);
        return 0;
    }

    return Math.max(Math.ceil((nextAllowedAt - Date.now()) / 1000), 0);
}

function clearRequestCooldown(key) {
    requestCooldowns.delete(key);
}

function clearAllRequestCooldowns() {
    requestCooldowns.clear();
    requestPacing.clear();
    requestCounts.clear();
    requestCountWindows.clear();
}

function getActiveCooldowns() {
    const activeCooldowns = [];

    for (const [key, nextAllowedAt] of requestCooldowns.entries()) {
        if (Date.now() >= nextAllowedAt) {
            requestCooldowns.delete(key);
            continue;
        }

        activeCooldowns.push({
            key,
            remainingSeconds: Math.max(Math.ceil((nextAllowedAt - Date.now()) / 1000), 0)
        });
    }

    return activeCooldowns;
}

function getPacingStatus(endpoint, method = "GET") {
    const pacingKey = getPacingKey(endpoint, method);
    const minimumGapMs = getPacingRuleMs(endpoint, method);
    const waitSeconds = getPacingWaitSeconds(endpoint, method);
    const windowData = requestCountWindows.get(pacingKey) || null;

    return {
        key: pacingKey,
        minimumGapMs,
        waitSeconds,
        canStart: waitSeconds === 0,
        requestCount: windowData?.count || 0,
        requestWindowStartedAt: windowData?.startedAt || null,
        requestWindowLastRequestAt: windowData?.lastRequestAt || null,
        inactivityResetMs: endpoint.startsWith("/albums/") || endpoint.startsWith("/artists/") ? DETAIL_REQUEST_INACTIVITY_RESET_MS : null,
        savedAlbumsPacingGapMs: endpoint.startsWith("/me/albums") ? SAVED_ALBUMS_PACING_GAP_MS : null
    };
}

module.exports = {
    isRequestCoolingDown,
    setRequestCooldown,
    getRemainingCooldownSeconds,
    clearRequestCooldown,
    clearAllRequestCooldowns,
    getActiveCooldowns,
    getPacingWaitSeconds,
    canStartSpotifyRequest,
    recordSpotifyRequest,
    getPacingStatus
};