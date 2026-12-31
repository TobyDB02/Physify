# Physify – Spotify Companion Application

Physify is a desktop Spotify companion application developed to help users explore their music libraries, understand their listening habits and track their musical progression.

Built with React and Electron, supported by a Node.js and Express backend, Physify extends the Spotify listening experience with interactive library visualisations, listening statistics, album completion tracking, artist progression and playback controls.

**View live demo here:** https://youtu.be/6PAdSqfXsSQ?si=OwvsgRsJW0G3cCem

## Features

### Music Library
- Browse saved Spotify albums using Grid, Cover Flow and Genre Flow.
- Search, filter and sort albums using library and listening information.
- View album listening progress and completion percentages.
- Enrich artist and album genre information using the Last.fm API.

### Listening Statistics
- Explore listening activity across albums, artists and tracks.
- View album listening progress and track-level listening information.
- Use interactive album heatmaps to explore listening patterns.
- Customise heatmap colours and the application's accent colour.

### Artist Progression
- Synchronise an artist's discography and compare releases with your saved library.
- Track album completion and progression across an artist's releases.
- Earn experience points (XP) through listening activity and progress through levels.

### Spotify Playback
- Control Spotify playback from within Physify.
- View available Spotify playback devices and choose where music plays.
- Browse album tracklists and interact with individual tracks.
- View and interact with the playback queue.
- Use Simplified Mode for a more focused playback interface.

## Screenshots

### Home
![Physify Home](docs/screenshots/HomePage.png)

### Music Library
![Music Library](docs/screenshots/Library.png)

### Album Heatmap
![Album Heatmap](docs/screenshots/AlbumPage.png)

## Technology Stack

| Technology | Purpose |
|---|---|
| React | Frontend interface and component architecture |
| Electron | Desktop application environment |
| JavaScript and TypeScript | Application development |
| Node.js | Backend runtime |
| Express | Backend API and routing |
| Spotify Web API | Authentication, music library data and playback integration |
| Last.fm API | Supplementary genre information |
| JSON | Local application data persistence |
| Vite | Frontend development and build tooling |

## Architecture

Physify separates its desktop interface from backend application logic.

### Frontend – React, Electron and Vite

The React frontend provides the application interface and handles user interactions. Electron packages the frontend as a desktop application, while Vite provides the development and build tooling.

### Backend – Node.js and Express

The backend exposes API routes for application functionality, including Spotify authentication and token handling, music library retrieval, playback operations, artist information and supporting data processing.

### External services and persistence

Physify uses the Spotify Web API for core Spotify functionality and Last.fm as a supplementary source of genre information. Application data is stored locally using structured JSON files rather than a traditional database.

## Technical Challenges and Solutions

### Adapting to Spotify Web API restrictions

During development, changes to Spotify's Web API affected access to endpoints and data that the application originally relied on. I adapted the implementation by introducing Last.fm as a supplementary genre data source, allowing genre information to be enriched without relying solely on restricted Spotify functionality.

API rate limits also influenced the design of library and discography synchronisation. The application was adjusted to account for request availability and communicate restrictions through the interface.

### Authentication and playback in Electron

Integrating Spotify authentication with an Electron desktop application required careful handling of the authentication flow and browser environment. The implementation was refined to handle authentication through the external browser and allow the application to verify connection status.

Spotify playback also depends on an available active playback device. Device-status handling and clearer guidance help users understand this requirement.

### Rendering performance

Performance improvements were made to library views when working with larger music collections:

- **Genre Flow:** Rendering was limited to the currently relevant genre path to reduce unnecessary elements.
- **Cover Flow:** DOM virtualisation was introduced so that album covers outside the visible scrolling area did not all need to be rendered.

These changes helped improve responsiveness when navigating larger libraries.

## Installation and Setup

To run your own local instance of Physify, you will need:

- [Node.js](https://nodejs.org/) and npm.
- A Spotify account with Premium for playback functionality.
- Your own Spotify Developer application and credentials.
- Your own Last.fm API key.

### 1. Clone the repository

```bash
git clone https://github.com/TobyDB02/Physify.git
cd Physify
```

### 2. Create your Spotify application

1. Open the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard).
2. Create a new application.
3. Copy your Spotify Client ID and Client Secret.
4. Configure an allowed redirect URI that matches the redirect URI used by your local Physify configuration.

You must use your own Spotify application credentials. The hosted Physify instance uses a separate Spotify application and does not grant access to your own instance.

### 3. Obtain a Last.fm API key

1. Visit the [Last.fm API page](https://www.last.fm/api).
2. Register for an API account/application.
3. Copy your API key.

### 4. Configure environment variables

The repository includes an example environment file at `server/.env.example`.

Create a copy named `.env` in the `server` directory:

```bash
cp server/.env.example server/.env
```

Add your own credentials to `server/.env`:

```dotenv
PORT=5050
SPOTIFY_CLIENT_ID=your_spotify_client_id
SPOTIFY_CLIENT_SECRET=your_spotify_client_secret
SPOTIFY_REDIRECT_URI=your_configured_redirect_uri
LASTFM_API_KEY=your_lastfm_api_key
```

Do not commit your `.env` file or share your API credentials. The example file is provided as a template; the real credentials must be supplied locally.

### 5. Install dependencies

Install the backend dependencies:

```bash
cd server
npm install
```

In a separate terminal, install the frontend dependencies:

```bash
cd app
npm install
```

### 6. Start the application

Start the backend from the `server` directory:

```bash
npm run dev
```

Start the frontend from the `app` directory:

```bash
npm run dev
```

Run both processes while using the application.

## Spotify Development Mode Restrictions

The hosted Physify application operates under Spotify's development-mode access restrictions. Access is limited to a maximum of 25 explicitly authorised Spotify accounts, including the application owners. Authorised users must also meet Spotify's applicable account requirements; **Spotify Premium is required for playback functionality**.

Creating your own Spotify Developer application and configuring your own credentials allows you to run a separate local instance, subject to Spotify's current developer access requirements and API restrictions.

## Development Background

Physify was developed as my final-year Software Engineering dissertation project at the University of Winchester.

The project involved designing, implementing and evaluating a desktop application that extends the Spotify listening experience. Development combined an overall structured project plan with iterative feature development and refinement informed by user feedback.

The work covered frontend and backend development, third-party API integration, authentication, data handling, performance optimisation and application testing.
