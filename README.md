<div align="center">

<img src="apps/mobile/public/favicon.svg" alt="STOA Column Icon" width="96" height="96" />

# STOA — Stoic Philosophy Daily Companion

**A full-stack classical Stoicism mobile app, curator CMS, and Rust API — built for daily reflection, unhurried canonical reading, and evening self-examination.**

[![CI](https://github.com/Nadzz677/STOA/actions/workflows/ci.yml/badge.svg)](https://github.com/Nadzz677/STOA/actions/workflows/ci.yml)
[![Release Android APK](https://github.com/Nadzz677/STOA/actions/workflows/release-android.yml/badge.svg)](https://github.com/Nadzz677/STOA/actions/workflows/release-android.yml)
[![Latest Release](https://img.shields.io/github/v/release/Nadzz677/STOA?color=8B4A2B&label=Android%20APK)](https://github.com/Nadzz677/STOA/releases/latest)
[![Rust](https://img.shields.io/badge/API-Rust%20Axum%20%2B%20SQLx-000000?logo=rust)](services/api)
[![React 19](https://img.shields.io/badge/Frontend-React%2019%20%2B%20Tailwind%20v4-149ECA?logo=react)](apps/mobile)
[![Tauri v2](https://img.shields.io/badge/Mobile-Tauri%20v2-FFC131?logo=tauri)](apps/mobile/src-tauri)
[![TiDB Cloud](https://img.shields.io/badge/Database-TiDB%20Cloud%20Serverless-DC382D?logo=mysql&logoColor=white)](https://tidbcloud.com)
[![Cloudflare Pages](https://img.shields.io/badge/Admin%20CMS-Cloudflare%20Pages-F38020?logo=cloudflare&logoColor=white)](https://stoa-admin.pages.dev)

[Download Android APK](https://github.com/Nadzz677/STOA/releases/latest) · [Open Curator CMS](https://stoa-admin.pages.dev) · [Live API Health](https://stoa-api-3prx.onrender.com/health)

</div>

---

## Live Architecture

```mermaid
flowchart LR
    Mobile["STOA Android App<br/>(Tauri v2 + React 19)"] -->|HTTPS + Bearer Auth| API["Render Web Service<br/>(Rust Axum · Docker)"]
    Admin["STOA Curator CMS<br/>(Cloudflare Pages)"] -->|HTTPS + Admin RBAC| API
    API -->|TLS 1.2+ / SQLx| DB["TiDB Cloud Serverless<br/>(MySQL-compatible)"]
```

| Layer | Technology | Hosting | Purpose |
| :--- | :--- | :--- | :--- |
| **Android Companion** | React 19, TypeScript, Tailwind CSS v4, Tauri v2 | [GitHub Releases](https://github.com/Nadzz677/STOA/releases/latest) | Daily Virtue, Library Reader, Quotes Compendium, Sages, Journal & Reminders |
| **Curator CMS** | React 19, TypeScript, Vite, Tailwind CSS v4 | [Cloudflare Pages](https://stoa-admin.pages.dev) | Authenticated editorial portal for Daily Curations & Catalog CRUD |
| **Backend API** | Rust, Axum 0.7, SQLx 0.8, Argon2id | [Render](https://stoa-api-3prx.onrender.com/health) | REST API, RBAC auth, embedded migrations & connection pooling |
| **Database** | MySQL 8 / TiDB Serverless (`utf8mb4`) | TiDB Cloud (`ap-southeast-1`) | Stoic Canon archive, user accounts, reading progress & journals |

---

## Classical Archive at a Glance

The STOA database seeds and curates an interconnected canon spanning the **Early Stoa**, **Middle Stoa**, and **Roman Imperial Stoa**:

| Collection | Count | Highlights |
| :--- | :---: | :--- |
| **Stoic Sages** | **18** | Zeno of Citium, Cleanthes, Chrysippus, Panaetius, Posidonius, Cato the Younger, Cicero, Seneca, Musonius Rufus, Epictetus, Marcus Aurelius & more |
| **Canonical Works** | **50** | *Meditations*, *Letters from a Stoic*, *Enchiridion*, *On Shortness of Life*, *On Anger*, *Hymn to Zeus*, *De Officiis*, *Stoic Fragments* |
| **Full-Text Passages** | **102** | Structured multi-passage chapters with reading progress tracking and read-time estimates |
| **Wisdom Quotes** | **57** | Categorized across the Four Cardinal Virtues (*Phronesis*, *Andreia*, *Dikaiosyne*, *Sophrosyne*) |
| **Thematic Anthologies** | **5** | Curated multi-passage paths for grief, morning preparation, anger, inner freedom & cosmopolitan duty |
| **Virtue & Theme Tags** | **12** | Cross-indexed filters for instant exploration across works and aphorisms |

---

## Mobile App & Admin CMS Highlights

- **Today Sanctuary:** Daily Cardinal Virtue (*Wisdom*, *Courage*, *Justice*, *Temperance*), Axiom of the Day, Daily Discourse reader, Memento Mori week-grid visualizer, and Stoic Evening Examination journal (Dichotomy of Control).
- **Library & Immersion Reader:** Progress-tracked canonical works, thematic anthologies, full-text reader with custom typography sizing, and Random Fragment discovery.
- **Quotes & Sages:** Filterable Stoic quotes compendium with shareable wallpaper/card export, personal bookmarks, and chronological biographies of 18 Stoic philosophers.
- **Native Notifications:** Local morning & evening reflection reminders powered by `tauri-plugin-notification` alongside cloud profile sync.
- **Offline Seed Resilience:** Graceful fallback to bundled canonical data when offline, syncing automatically once connected.

---

## Security & Hardening

- **Bearer Session Auth & Admin RBAC:** Cryptographic `OsRng` SHA-256-hashed session tokens with `DATETIME` expiry and explicit `ADMIN` role enforcement across `/api/admin/*`.
- **Argon2id & Auth Rate Limiting:** Password hashing offloaded via `tokio::task::spawn_blocking` with constant-time failure padding and per-IP/identifier rate limiting.
- **Mobile Hardening:** Strict Tauri Content Security Policy (`freezePrototype: true`), `android:allowBackup="false"`, cleartext traffic disabled in release builds, and environment-injected Android release signing.
- **Database Safety:** TLS-verified TiDB Cloud connection, UTF-8 + UTC session defaults, parameterized SQLx queries, and zero committed credentials or keystores.

---

## Monorepo Structure

```text
.
├── .github/workflows/
│   ├── ci.yml                 # Automated Rust tests, Admin CMS build, Mobile Vitest + build
│   └── release-android.yml    # Automated signed Android APK build & GitHub Release publish
├── apps/
│   ├── admin/                 # STOA Curator CMS (React + Vite -> Cloudflare Pages)
│   └── mobile/                # STOA Android & Web Companion (React + Tauri v2)
│       ├── scripts/           # Idempotent Android release & adaptive-icon patcher
│       └── src-tauri/         # Rust Tauri v2 Android host & Column launcher icons
├── services/
│   └── api/                   # Standalone Rust Axum + SQLx API & TiDB/MySQL migrations
│       ├── Dockerfile         # Multi-stage Rust 1 -> Debian slim TLS image for Render
│       └── migrations/        # SQLx schema & Stoic canon seed migrations (0001–0008)
├── docker-compose.yml         # Local MySQL 8.0 database service
└── render.yaml                # Render Blueprint service definition
```

---

## Quickstart (Local Development)

### 1. Start Local MySQL 8.0

```bash
cp .env.example .env
cp services/api/.env.example services/api/.env
docker compose up -d
```

### 2. Run the Rust API (`services/api`)

```bash
cd services/api
cargo run
```

The API listens on `http://localhost:8080` and runs embedded `sqlx::migrate!("./migrations")` on startup.

### 3. Run the Mobile App (`apps/mobile`)

```bash
cd apps/mobile
npm ci
npm run dev
```

### 4. Run the Admin Curator CMS (`apps/admin`)

```bash
cd apps/admin
npm ci
npm run dev
```

---

## CI/CD & Android Release Pipeline

- **Continuous Integration ([ci.yml](.github/workflows/ci.yml)):** Runs on every push and pull request to `main` — verifies `cargo test --locked` (`SQLX_OFFLINE=true`), `apps/admin` TypeScript + Vite build, and `apps/mobile` Vitest suite + production build.
- **Android Release CD ([release-android.yml](.github/workflows/release-android.yml)):** Triggers on version tags (`v*`) or manual dispatch — initializes Tauri Android, applies the STOA Column adaptive icon, decodes the release keystore from GitHub Secrets, compiles a signed `aarch64` release APK against `https://stoa-api-3prx.onrender.com`, and publishes `STOA-<tag>-android-arm64.apk` to **GitHub Releases**.
