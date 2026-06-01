const crypto = require("crypto");
const express = require("express");

const router = express.Router();

let storedState = null;
let storedCodeVerifier = null;

function generateRandomString(length) {
  return crypto.randomBytes(length).toString("hex").slice(0, length);
}

function base64UrlEncode(buffer) {
  return buffer
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function generateCodeChallenge(codeVerifier) {
  return base64UrlEncode(crypto.createHash("sha256").update(codeVerifier).digest());
}

router.get("/login", (req, res) => {
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const redirectUri = process.env.SPOTIFY_REDIRECT_URI;

  if (!clientId || !redirectUri) {
    return res.status(500).json({
      error: "Missing Spotify environment variables"
    });
  }

  const state = generateRandomString(16);
  const codeVerifier = generateRandomString(64);
  const codeChallenge = generateCodeChallenge(codeVerifier);

  storedState = state;
  storedCodeVerifier = codeVerifier;

  const scopes = [
    "user-read-private",
    "user-read-email",
    "user-library-read",
    "user-read-playback-state",
    "user-read-currently-playing",
    "user-read-recently-played",
    "streaming"
  ];

  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    scope: scopes.join(" "),
    redirect_uri: redirectUri,
    state,
    code_challenge_method: "S256",
    code_challenge: codeChallenge
  });

  return res.redirect(`https://accounts.spotify.com/authorize?${params.toString()}`);
});

router.get("/callback", (req, res) => {
  const { code, state, error } = req.query;

  if (error) {
    return res.status(400).json({ error });
  }

  if (!code) {
    return res.status(400).json({
      error: "Missing Spotify authorization code"
    });
  }

  if (!state || state !== storedState) {
    return res.status(400).json({
      error: "Spotify state mismatch"
    });
  }

  return res.json({
    message: "Spotify authorization code received",
    code,
    codeVerifier: storedCodeVerifier
  });
});

router.get("/me", (req, res) => {
  res.json({
    message: "Spotify me route working"
  });
});

module.exports = router;