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

Setup instructions will be added once the project skeleton exists (issue #4).

## Project management

Work is planned as user stories with acceptance criteria in the
[GitHub issues](https://github.com/RukiDV/Capstone_Project/issues), grouped by milestone (Phase 1–4).
