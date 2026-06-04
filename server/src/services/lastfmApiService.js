const genreTree = require("../data/genreTree.json");

function getLastFmApiKey() {
  return process.env.LASTFM_API_KEY || "";
}

function normaliseLastFmTag(tagName = "") {
  return String(tagName)
    .toLowerCase()
    .replace(/r\s*&\s*b/g, "rnb")
    .replace(/drum\s*&\s*bass/g, "drumandbass")
    .replace(/rock\s*&\s*roll/g, "rockandroll")
    .replace(/hip\s*-?\s*hop/g, "hiphop")
    .replace(/neo\s*-?\s*soul/g, "neosoul")
    .replace(/trip\s*-?\s*hop/g, "triphop")
    .replace(/lo\s*-?\s*fi/g, "lofi")
    .replace(/j\s*-?\s*pop/g, "jpop")
    .replace(/k\s*-?\s*pop/g, "kpop")
    .replace(/c\s*-?\s*pop/g, "cpop")
    .replace(/[^a-z]/g, "");
}

function collectGenreKeys(tree = {}, genreKeys = new Set()) {
  Object.entries(tree).forEach(([genreKey, genreNode]) => {
    genreKeys.add(normaliseLastFmTag(genreKey));

    if (genreNode?.name) {
      genreKeys.add(normaliseLastFmTag(genreNode.name));
    }

    if (genreNode?.children) {
      collectGenreKeys(genreNode.children, genreKeys);
    }
  });

  return genreKeys;
}

const recognisedGenreKeys = collectGenreKeys(genreTree);

const genreAliases = new Map([
  ["rb", "rnb"],
  ["rhythmandblues", "rhythmblues"],
  ["randb", "rnb"],
  ["altrock", "alternativerock"],
  ["altcountry", "alternativecountry"],
  ["altrap", "alternativerap"],
  ["edm", "electronicdancemusic"],
  ["dnb", "drumandbass"],
  ["drumnbass", "drumandbass"],
  ["drumandbass", "drumandbass"],
  ["singersongwriter", "singersongwriter"],
  ["singersongwriters", "singersongwriter"],
  ["hiphoprap", "hiphoprap"],
  ["hiphop", "hiphop"],
  ["rap", "rap"],
  ["indie", "indierock"],
  ["indiepop", "indiepop"],
  ["indierock", "indierock"],
  ["electronical", "electronic"],
  ["electro", "electro"],
  ["synthpop", "synthpop"],
  ["dream pop", "dreampop"]
]);

function resolveRecognisedGenreKey(tagName = "") {
  const normalisedTag = normaliseLastFmTag(tagName);
  const aliasGenreKey = genreAliases.get(normalisedTag) || normalisedTag;
  return recognisedGenreKeys.has(aliasGenreKey) ? aliasGenreKey : null;
}

function isUsefulLastFmTag(tagName = "") {
  return Boolean(resolveRecognisedGenreKey(tagName));
}

async function getLastFmArtistTags(artistName) {
  const apiKey = getLastFmApiKey();

  if (!apiKey) {
    throw new Error("LASTFM_API_KEY is missing from server/.env");
  }

  const params = new URLSearchParams({
    method: "artist.getInfo",
    artist: artistName,
    api_key: apiKey,
    format: "json",
    autocorrect: "1"
  });
  const response = await fetch(`https://ws.audioscrobbler.com/2.0/?${params.toString()}`);
  const data = await response.json();

  if (!response.ok || data.error) {
    throw new Error(data.message || "Failed to fetch Last.fm artist tags");
  }

  const tags = data.artist?.tags?.tag || [];

  return [...new Set(tags
    .map((tag) => resolveRecognisedGenreKey(tag.name))
    .filter(Boolean))]
    .slice(0, 5);
}

module.exports = {
  getLastFmArtistTags
};