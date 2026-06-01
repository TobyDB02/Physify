const crypto = require("crypto");
const express = require("express");
const router = express.Router();

let storedState = null;
let storedCodeVerifier = null;
let accessToken = null;
let refreshToken = null;
let tokenExpiresAt = null;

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

router.get("/callback", async (req, res) => {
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

  try {
    const tokenResponse = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: process.env.SPOTIFY_REDIRECT_URI,
        client_id: process.env.SPOTIFY_CLIENT_ID,
        code_verifier: storedCodeVerifier
      })
    });

    const tokenData = await tokenResponse.json();

    if (!tokenResponse.ok) {
      return res.status(400).json({
        error: "Failed to get Spotify access token",
        details: tokenData
      });
    }
    accessToken = tokenData.access_token;
    refreshToken = tokenData.refresh_token;
    tokenExpiresAt = Date.now() + tokenData.expires_in * 1000;
    return res.send(`
      <!doctype html>
      <html lang="en">
        <head>
          <meta charset="UTF-8" />
          <title>Spotify Connected</title>
        </head>
        <body style="font-family: system-ui, sans-serif; background: #121212; color: #fff; display: grid; place-items: center; min-height: 100vh; margin: 0;">
          <main style="text-align: center; max-width: 420px; padding: 24px;">
            <h1>Spotify connected</h1>
            <p>This window will close automatically.</p>
          </main>

          <script>
            if (window.opener) {
              window.opener.postMessage({ type: "SPOTIFY_CONNECTED" }, "*");
            }

            setTimeout(() => {
              window.close();
            }, 800);
          </script>
        </body>
      </html>
    `);
  } catch (err) {
    return res.status(500).json({
      error: "Spotify token request failed",
      details: err.message
    });
  }
});

router.get("/me", async (req, res) => {
  if (!accessToken) {
    return res.status(401).json({
      error: "Spotify is not connected yet"
    });
  }

  try {
    const spotifyResponse = await fetch("https://api.spotify.com/v1/me", {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });

    const spotifyData = await spotifyResponse.json();

    if (!spotifyResponse.ok) {
      return res.status(spotifyResponse.status).json({
        error: "Failed to fetch Spotify profile",
        details: spotifyData
      });
    }

    return res.json(spotifyData);
  } catch (err) {
    return res.status(500).json({
      error: "Spotify profile request failed",
      details: err.message
    });
  }
});

module.exports = router;