# PixelVault

[![CI](https://github.com/RukiDV/Capstone_Project/actions/workflows/ci.yml/badge.svg)](https://github.com/RukiDV/Capstone_Project/actions/workflows/ci.yml)
[![Quality gate](https://sonarcloud.io/api/project_badges/measure?project=rukidv_capstone-project&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=rukidv_capstone-project)

A retro arcade web app where you can simply play a game whenever you want, or take on the daily challenge and climb the leaderboard.
The first game is **Pixel Viper**, a Snake-style game.

> Neue Fische capstone project, deadline 15.01.2027. Work in progress.

## Live demo

**[https://pixelvault-bltw.onrender.com](https://pixelvault-bltw.onrender.com)**

The app runs on the free plan of Render. When nobody has used it for a while, the server goes to sleep and the first request can take up to a minute. Open the link a bit before a demo.

## Core idea

Open the app, pick a game and play. Two ways to play:

- **Free play:** just play a game, no pressure.
- **Daily challenge:** an extra feature. Everyone gets the same board each day, so scores are comparable and ranked on a leaderboard.

## Tech stack

- **Language:** TypeScript (strict mode) in frontend and backend
- **Frontend:** React, game drawn on an HTML `<canvas>`
- **Backend:** Express (REST API)
- **Database:** MongoDB (Atlas)
- **Login:** GitHub OAuth
- **Tests:** Supertest

## Design

- **Figma design:** [PixelVault Design](https://www.figma.com/design/pe6sGD6GAvFa6lbI6NLEeh/PixelVault-Design?node-id=2-2) with the color palette, pixel fonts and the screens (lobby, game, result, leaderboards including loading, empty and error states).
- **Wireframes:** quick layout sketches made with Excalidraw, in [`docs/wireframes/`](docs/wireframes/).

The look is a retro arcade style: dark background, neon green, magenta and gold, pixel fonts (Press Start 2P and VT323) and a CRT scanline effect. All colors and fonts are original or free to use.

## Planned features (Phase 1 – MVP)

- Pixel Viper game with sound and score effects
- Free play mode
- Daily challenge as an extra (same seed for everyone)
- Score submission and daily / all-time leaderboard
- Personal best and instant retry
- GitHub login
- Arcade lobby and retro look (CRT scanlines, pixel art, chiptune)
- Deployment

Later phases (rivalry, more games, coins and skins, friends) are tracked as GitHub issues and milestones.

## Modifiers

A modifier is a small rule twist for one run, for example "everything is faster today".
A game receives a list of modifiers when it starts. The daily twist, friend curses and Glitch mode will all use this one system.

The modifiers are turned into plain settings (`resolveModifiers` in `frontend/src/engine/modifiers.ts`).
A game only reads the settings and never needs to know which modifier changed them.

| Modifier | Effect                                  | Setting changed         |
| -------- | --------------------------------------- | ----------------------- |
| `turbo`  | The snake moves twice as fast           | `speedMultiplier` = 2   |
| `mirror` | Left and right are swapped              | `mirrorControls` = true |

How the list is applied:

- Modifiers can be combined, for example `["turbo", "mirror"]`. They are applied in the order of the list.
- Unknown modifier names are ignored, so a wrong name never crashes a game.
- More modifiers (Blackout, Time Attack, Three Lives, Moving Obstacles, Glitch Switch) are planned for later phases.

### Adding a new modifier

1. If the modifier needs a new setting, add it to `GameSettings` and to `defaultSettings`.
2. Add an entry to `modifierEffects`. It takes the current settings and returns a changed copy.
3. Add a test in `modifiers.test.ts`.

The `Modifier` type is built from the entries of `modifierEffects`, so the list of names exists in only one place.

## Getting started

### Requirements

- [Node.js](https://nodejs.org/) (developed with v24) and npm
- A [MongoDB Atlas](https://www.mongodb.com/atlas) cluster with a database user for this project

### 1. Clone the repository and install the dependencies

```bash
git clone https://github.com/RukiDV/Capstone_Project.git
cd Capstone_Project

cd backend && npm install
cd ../frontend && npm install
```

### 2. Set up the environment variables

Copy the example file and fill in your own values:

```bash
cp backend/.env.example backend/.env
```

| Variable               | Description                                                                                      |
| ---------------------- | ------------------------------------------------------------------------------------------------ |
| `PORT`                 | Port of the backend server (default `3001`)                                                      |
| `MONGODB_URI`          | MongoDB Atlas connection string, including the database name `pixelvault` after the host name |
| `GITHUB_CLIENT_ID`     | Client id of your GitHub OAuth app for development                                               |
| `GITHUB_CLIENT_SECRET` | Client secret of that app                                                                        |
| `SESSION_SECRET`       | Long random text that signs the session cookie, create one with `openssl rand -hex 32`          |

To get the GitHub keys, register an OAuth app in GitHub under Settings → Developer settings → OAuth Apps.
Use `http://localhost:5173` as homepage URL and `http://localhost:5173/api/auth/github/callback` as callback URL.

The `.env` file contains secrets and is never committed to git.

### 3. Start the backend

```bash
cd backend
npm run dev
```

`npm run dev` runs the TypeScript code directly and restarts on changes. For production, run `npm run build` and then `npm start`.

The console shows `Connected to MongoDB` and `Server running on http://localhost:3001`.
Check that the API works: [http://localhost:3001/api/health](http://localhost:3001/api/health) returns `{"status":"ok"}`.

### 4. Start the frontend

In a second terminal:

```bash
cd frontend
npm run dev
```

Open the address shown in the terminal (usually [http://localhost:5173](http://localhost:5173)).

## Deployment

The whole app runs as **one web service on [Render](https://render.com)**, with the database on MongoDB Atlas.
In production the Express server also delivers the built React app (`frontend/dist`), so the website and the API
share one address. This is needed for the session cookie and for the GitHub login.

| Setting | Value |
| --- | --- |
| Build command | `npm ci --include=dev --prefix frontend && npm run build --prefix frontend && npm ci --include=dev --prefix backend && npm run build --prefix backend` |
| Start command | `npm start --prefix backend` |
| Health check path | `/api/health` |
| Branch | `master`, every merge is deployed automatically |

Environment variables on the host (the values are secret and only set there):

| Variable | Value |
| --- | --- |
| `NODE_ENV` | `production` (turns on the secure cookie, `trust proxy` and serving the frontend) |
| `NODE_VERSION` | `22` |
| `MONGODB_URI` | Atlas connection string with its own database name `pixelvault-prod`, so development data stays out of the live site |
| `SESSION_SECRET` | its own long random text, different from development |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | keys of a separate GitHub OAuth app whose callback URL is `https://pixelvault-bltw.onrender.com/api/auth/github/callback` |

MongoDB Atlas must allow the host in Network Access. A free Render service has no fixed IP address, so the entry is `0.0.0.0/0`.

## CI pipeline

A GitHub Actions workflow (`.github/workflows/ci.yml`) runs on every pull request and on every push to `master`.
It has three jobs that run in parallel:

| Job                      | What it does                                                         |
| ------------------------ | -------------------------------------------------------------------- |
| Backend install | Installs the backend dependencies with `npm ci`, checks the types, compiles the TypeScript and runs the Supertest tests |
| Frontend lint and build  | Installs the frontend dependencies, runs ESLint, checks the types, builds the app and runs the unit tests |
| SonarQube Cloud scan     | Analyses `backend/` and `frontend/src` for bugs, security issues and code smells |

The backend tests use Supertest with an in-memory MongoDB, so they never touch the real database.

The `master` branch is protected by a ruleset: changes are only merged through a pull request,
and all three checks must be green before the merge button is enabled.

The scan needs the repository secret `SONAR_TOKEN` (Settings → Secrets and variables → Actions).
Its settings live in `sonar-project.properties`.

## Project management

Work is planned as user stories with acceptance criteria in the
[GitHub issues](https://github.com/RukiDV/Capstone_Project/issues), grouped by milestone (Phase 1–4).
