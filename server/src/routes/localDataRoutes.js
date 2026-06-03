

const express = require("express");
const {
  readProgression,
  writeProgression,
  readStats,
  writeStats,
  readSettings,
  writeSettings,
  readLibrary,
  writeLibrary,
  readArtistDiscographyCache,
  writeArtistDiscographyCache
} = require("../services/localJsonDatabaseService");

const router = express.Router();

function sendRouteError(res, message, err) {
  return res.status(500).json({
    error: message,
    details: err.message
  });
}

router.get("/progression", async (req, res) => {
  try {
    const progression = await readProgression();
    return res.json(progression);
  } catch (err) {
    return sendRouteError(res, "Failed to read progression data", err);
  }
});

router.put("/progression", async (req, res) => {
  try {
    const savedProgression = await writeProgression(req.body || {});
    return res.json(savedProgression);
  } catch (err) {
    return sendRouteError(res, "Failed to save progression data", err);
  }
});

router.get("/stats", async (req, res) => {
  try {
    const stats = await readStats();
    return res.json(stats);
  } catch (err) {
    return sendRouteError(res, "Failed to read stats data", err);
  }
});

router.put("/stats", async (req, res) => {
  try {
    const savedStats = await writeStats(req.body || {});
    return res.json(savedStats);
  } catch (err) {
    return sendRouteError(res, "Failed to save stats data", err);
  }
});

router.get("/settings", async (req, res) => {
  try {
    const settings = await readSettings();
    return res.json(settings);
  } catch (err) {
    return sendRouteError(res, "Failed to read settings data", err);
  }
});

router.put("/settings", async (req, res) => {
  try {
    const savedSettings = await writeSettings(req.body || {});
    return res.json(savedSettings);
  } catch (err) {
    return sendRouteError(res, "Failed to save settings data", err);
  }
});

router.get("/library", async (req, res) => {
  try {
    const library = await readLibrary();
    return res.json(library);
  } catch (err) {
    return sendRouteError(res, "Failed to read library data", err);
  }
});

router.put("/library", async (req, res) => {
  try {
    const savedLibrary = await writeLibrary(req.body || {});
    return res.json(savedLibrary);
  } catch (err) {
    return sendRouteError(res, "Failed to save library data", err);
  }
});

router.get("/artist-discography-cache", async (req, res) => {
  try {
    const artistDiscographyCache = await readArtistDiscographyCache();
    return res.json(artistDiscographyCache);
  } catch (err) {
    return sendRouteError(res, "Failed to read artist discography cache", err);
  }
});

router.put("/artist-discography-cache", async (req, res) => {
  try {
    const savedArtistDiscographyCache = await writeArtistDiscographyCache(req.body || {});
    return res.json(savedArtistDiscographyCache);
  } catch (err) {
    return sendRouteError(res, "Failed to save artist discography cache", err);
  }
});

module.exports = router;