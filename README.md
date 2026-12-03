# STOA — Stoic Philosophy Daily Companion

Full-stack mobile application and REST API for daily Stoic contemplation, classical reading, quote curation, and evening examination.

## Monorepo Structure

```text
.
├── .env.example             # Shared environment variables template
├── docker-compose.yml       # Local MySQL 8.0 database service
├── apps/
│   └── mobile/              # React + TypeScript + Vite + Tailwind CSS + Tauri v2
└── services/
    └── api/                 # Standalone Rust Axum + SQLx REST API & migrations
```

## Quickstart

### 1. Start MySQL 8.0

```bash
cp .env.example .env
cp .env.example services/api/.env
docker compose up -d
```

### 2. Run Migrations & Start the Rust API (`/services/api`)

```bash
cd services/api
# Optional: cargo install sqlx-cli --no-default-features --features mysql,rustls
sqlx migrate run
cargo run
```

The API listens on `http://localhost:8080` and runs embedded `sqlx::migrate!("./migrations")` on startup as well.

### 3. Run the Mobile Frontend (`/apps/mobile`)

```bash
cd apps/mobile
npm install
npm run dev
```

Vite serves on `http://localhost:5173`. If the Rust API is not running locally yet, the client automatically serves the canonical seed dataset so all 4 screens remain interactive.

### 4. Tauri v2 Mobile Targets (Android / iOS)

```bash
cd apps/mobile
npx tauri android init
npx tauri ios init
npx tauri android dev
```

## API Endpoints

- `GET /health` — Server and MySQL connection health check
- `GET /api/today?user_id=1` — Daily Virtue, Axiom of the Day, Daily Discourse, Evening Examination, Memento Mori
- `GET /api/library?user_id=1&category=&q=` — Active reading progress, Canonical Works, Thematic Anthologies, Random Fragment
- `GET /api/quotes?user_id=1&philosopher=&tag=&mode=&q=` — Searchable Quotes Explorer with tag and philosopher filters
- `GET /api/figures?user_id=1&era=&q=` — Spotlight Sage and chronological Stoic philosophers directory

## Database Schema Overview

Defined in `services/api/migrations/0001_initial_schema.sql`:

- `philosophers` — Stoic sages with era, lifespan, core focus, and masterpiece metadata
- `works` & `passages` — Canonical books/letters/essays and full-text passages with read time
- `quotes`, `tags`, `quote_tags` — Curated wisdom quotes with virtue/theme tagging
- `anthologies` & `anthology_passages` — Ordered multi-passage thematic reading paths
- `users`, `user_reading_progress`, `user_favorite_quotes`, `journal_entries` — Streaks, reading state, bookmarks, and Dichotomy of Control reflections
