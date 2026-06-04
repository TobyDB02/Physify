const fs = require("fs/promises");
const path = require("path");

const DATA_DIRECTORY = path.join(__dirname, "..", "data");

const FILE_NAMES = {
  progression: "progression.json",
  stats: "stats.json",
  settings: "settings.json",
  library: "library.json",
  artistDiscographyCache: "artistDiscographyCache.json",
  genreTree: "genreTree.json"
};

const FALLBACK_DATA = {
  progression: {
    totalExp: 0,
    songProgress: {},
    albumProgress: {},
    artistProgress: {},
    unlockedMilestones: []
  },
  stats: {
    songStats: {},
    albumStats: {},
    artistStats: {},
    playlistStats: {},
    calculatedStats: {
      totalMinutesListened: 0
    }
  },
  settings: {
    theme: "dark",
    lastUpdated: null
  },
  library: {
    lastUpdated: null,
    albums: {}
  },
  artistDiscographyCache: {},
  genreTree: {}
};

function getFilePath(fileName) {
  return path.join(DATA_DIRECTORY, fileName);
}

function cloneFallbackData(fallbackData) {
  return JSON.parse(JSON.stringify(fallbackData));
}

async function ensureDataDirectoryExists() {
  await fs.mkdir(DATA_DIRECTORY, { recursive: true });
}

async function ensureJsonFileExists(fileName, fallbackData) {
  await ensureDataDirectoryExists();

  const filePath = getFilePath(fileName);

  try {
    await fs.access(filePath);
  } catch {
    await writeJsonFile(fileName, fallbackData);
  }
}

async function readJsonFile(fileName, fallbackData = {}) {
  await ensureJsonFileExists(fileName, fallbackData);

  const filePath = getFilePath(fileName);

  try {
    const fileContents = await fs.readFile(filePath, "utf8");

    if (!fileContents.trim()) {
      return cloneFallbackData(fallbackData);
    }

    return JSON.parse(fileContents);
  } catch (err) {
    console.error(`Failed to read ${fileName}:`, err.message);
    return cloneFallbackData(fallbackData);
  }
}

async function writeJsonFile(fileName, data) {
  await ensureDataDirectoryExists();

  const filePath = getFilePath(fileName);
  const temporaryFilePath = `${filePath}.tmp`;
  const jsonData = JSON.stringify(data, null, 2);

  await fs.writeFile(temporaryFilePath, `${jsonData}\n`, "utf8");
  await fs.rename(temporaryFilePath, filePath);

  return data;
}

function addLastUpdated(data) {
  return {
    ...data,
    lastUpdated: new Date().toISOString()
  };
}

async function readProgression() {
  return readJsonFile(FILE_NAMES.progression, FALLBACK_DATA.progression);
}

async function writeProgression(data) {
  return writeJsonFile(FILE_NAMES.progression, addLastUpdated(data));
}

async function readStats() {
  return readJsonFile(FILE_NAMES.stats, FALLBACK_DATA.stats);
}

async function writeStats(data) {
  return writeJsonFile(FILE_NAMES.stats, addLastUpdated(data));
}

async function readSettings() {
  return readJsonFile(FILE_NAMES.settings, FALLBACK_DATA.settings);
}

async function writeSettings(data) {
  return writeJsonFile(FILE_NAMES.settings, addLastUpdated(data));
}

async function readLibrary() {
  return readJsonFile(FILE_NAMES.library, FALLBACK_DATA.library);
}

async function writeLibrary(data) {
  return writeJsonFile(FILE_NAMES.library, addLastUpdated(data));
}

async function readArtistDiscographyCache() {
  return readJsonFile(FILE_NAMES.artistDiscographyCache, FALLBACK_DATA.artistDiscographyCache);
}

async function writeArtistDiscographyCache(data) {
  return writeJsonFile(FILE_NAMES.artistDiscographyCache, data);
}

async function readGenreTree() {
  return readJsonFile(FILE_NAMES.genreTree, FALLBACK_DATA.genreTree);
}

module.exports = {
  FILE_NAMES,
  FALLBACK_DATA,
  readJsonFile,
  writeJsonFile,
  readProgression,
  writeProgression,
  readStats,
  writeStats,
  readSettings,
  writeSettings,
  readLibrary,
  writeLibrary,
  readArtistDiscographyCache,
  writeArtistDiscographyCache,
  readGenreTree
};