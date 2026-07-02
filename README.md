# TgMediaSaver

Self-hosted tool for downloading audio files from Telegram channels and chats. Parses channel history, downloads audio documents, and optionally processes them with [beets](https://beets.io/) for library management.

## Stack

- **Backend** — .NET 10, WTelegramClient, MongoDB
- **Frontend** — React + Vite (TypeScript)
- **Database** — MongoDB 7
- **Runtime** — Docker + Docker Compose

## Requirements

- Docker ≥ 24
- Docker Compose v2 (`docker compose` command)
- A Telegram account with API credentials from [my.telegram.org](https://my.telegram.org)

## Quick Start

```bash
# 1. Clone the repository
git clone https://github.com/yourname/TgMediaSaver.git
cd TgMediaSaver

# 2. Copy and edit environment variables
cp .env.example .env

# 3. Build and start all services
docker compose up -d --build

# 4. Open the web UI
open http://localhost:3000
```

## Environment Variables (`.env`)

| Variable | Default | Description |
|---|---|---|
| `MUSIC_PATH` | `./music` | Host path where downloaded files are stored |
| `BACKEND_PORT` | `5050` | Backend API port |
| `FRONTEND_PORT` | `3000` | Frontend web UI port |

## First Run Setup

1. **Open Settings** — navigate to `http://localhost:3000/settings`
2. **Enter API credentials** — get them at [my.telegram.org](https://my.telegram.org) → API development tools
3. **Set download path** — `/music` maps to `MUSIC_PATH` on host
4. **Authorize** — enter your phone number, receive and confirm the code from Telegram
5. **Add channels** — go to Communities, add Telegram channel usernames (e.g. `@musicchannel`)
6. **Run parser** — go to Parser, click Start

## Proxy Configuration

If Telegram is blocked in your network, configure a proxy in **Settings → Proxy**:

| Type | Notes |
|---|---|
| **HTTP** | Supports Basic Auth (username/password). Uses CONNECT tunneling. |
| **SOCKS5** | Supports username/password authentication. |
| **MTProto** | Native Telegram proxy. Requires host, port, and optionally a secret key. |

Proxy settings are stored in the database and applied on the next connection. After changing proxy settings, re-authorize your account.

MTProto proxy link format: `https://t.me/proxy?server=HOST&port=PORT&secret=SECRET`

## Media Format Filters

When starting the parser, you can set a format filter:

- **All formats** — download all supported audio files (default)
- **Include only** — whitelist specific extensions (e.g. mp3, flac)
- **Exclude** — download everything except the listed extensions (e.g. exclude wav)

Supported formats: `.mp3` `.flac` `.ogg` `.m4a` `.wav` `.aac` `.opus` `.wma` `.aiff`

## Parser Options

| Option | Description |
|---|---|
| Force redownload | Ignore existing tracks in the database |
| Include historical | Continue past batches where all tracks are already downloaded |
| Date range | Restrict parsing to a specific date window |
| Track limit | Stop after N downloaded tracks per session |
| Delay | Pause between downloads (0–3000ms, default 500ms) |

## Services

| Service | Port | URL |
|---|---|---|
| Frontend | 3000 | `http://localhost:3000` |
| Backend API | 5050 | `http://localhost:5050` |
| Swagger / Scalar | 5050 | `http://localhost:5050/scalar` |
| MongoDB | (internal) | `mongodb://localhost:27017` (no external port by default) |

## Useful Commands

```bash
# View logs
docker compose logs -f backend
docker compose logs -f frontend

# Stop all services
docker compose down

# Stop and remove all data (including MongoDB)
docker compose down -v

# Rebuild after code changes
docker compose up -d --build
```

## Data Storage

- **MongoDB** — stores settings, Telegram session, communities, download history, session logs
- **Music files** — stored on the host at `MUSIC_PATH`, mounted into the container at `/music`
- Session data (Telegram authorization) is encrypted and stored in MongoDB. It persists across container restarts.

## Beets Integration

[beets](https://beets.io/) is an optional music library manager. If installed in the container, you can trigger `beets import` from the Beets page to auto-tag and organize downloaded files.
