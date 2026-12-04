# PixelVault

A retro arcade web app where you can simply play a game whenever you want, or take on the daily challenge and climb the leaderboard.
The first game is **Pixel Viper**, a Snake-style game.

> Neue Fische capstone project, deadline 15.01.2027. Work in progress.

## Core idea

Open the app, pick a game and play. Two ways to play:

- **Free play:** just play a game, no pressure.
- **Daily challenge:** an extra feature. Everyone gets the same board each day, so scores are comparable and ranked on a leaderboard.

## Tech stack

- **Frontend:** React, game drawn on an HTML `<canvas>`
- **Backend:** Express (REST API)
- **Database:** MongoDB (Atlas)
- **Login:** GitHub OAuth
- **Tests:** Supertest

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

| Variable      | Description                                                                                      |
| ------------- | ------------------------------------------------------------------------------------------------ |
| `PORT`        | Port of the backend server (default `3001`)                                                      |
| `MONGODB_URI` | MongoDB Atlas connection string, including the database name `pixelvault` after the host name |

The `.env` file contains secrets and is never committed to git.

### 3. Start the backend

```bash
cd backend
node index.js
```

The console shows `Connected to MongoDB` and `Server running on http://localhost:3001`.
Check that the API works: [http://localhost:3001/api/health](http://localhost:3001/api/health) returns `{"status":"ok"}`.

### 4. Start the frontend

In a second terminal:

```bash
cd frontend
npm run dev
```

Open the address shown in the terminal (usually [http://localhost:5173](http://localhost:5173)).

## Project management

Work is planned as user stories with acceptance criteria in the
[GitHub issues](https://github.com/RukiDV/Capstone_Project/issues), grouped by milestone (Phase 1–4).
