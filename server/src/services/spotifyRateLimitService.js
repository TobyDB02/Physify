const requestCooldowns = new Map();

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
    requestCooldowns.set(key, Date.now() + cooldownMs);
}

function getRemainingCooldownSeconds(key) {
    const nextAllowedAt = requestCooldowns.get(key);

    if (!nextAllowedAt) return 0;

    return Math.max(Math.ceil((nextAllowedAt - Date.now()) / 1000), 0);
}

function clearRequestCooldown(key) {
    requestCooldowns.delete(key);
}

function clearAllRequestCooldowns() {
    requestCooldowns.clear();
}

module.exports = {
    isRequestCoolingDown,
    setRequestCooldown,
    getRemainingCooldownSeconds,
    clearRequestCooldown,
    clearAllRequestCooldowns
};