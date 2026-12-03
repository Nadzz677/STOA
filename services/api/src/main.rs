mod auth;
mod config;
mod error;
mod models;
mod routes;
mod state;

use std::net::SocketAddr;

use axum::{
    http::{
        header::{ACCEPT, AUTHORIZATION, CONTENT_TYPE},
        HeaderValue, Method,
    },
    routing::{get, post, put},
    Router,
};
use sqlx::mysql::MySqlPoolOptions;
use tower_http::{cors::CorsLayer, trace::TraceLayer};
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

use crate::{config::Config, state::AppState};

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    dotenvy::dotenv().ok();

    tracing_subscriber::registry()
        .with(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "stoa_api=debug,tower_http=info".into()),
        )
        .with(tracing_subscriber::fmt::layer())
        .init();

    let config = Config::from_env();

    tracing::info!("Connecting to MySQL database...");
    let pool = MySqlPoolOptions::new()
        .max_connections(10)
        .connect(&config.database_url)
        .await?;

    tracing::info!("Running database migrations...");
    sqlx::migrate!("./migrations").run(&pool).await?;

    let state = AppState { db: pool };

    let allowed_origins = [
        HeaderValue::from_static("http://localhost:5173"),
        HeaderValue::from_static("http://127.0.0.1:5173"),
        HeaderValue::from_static("tauri://localhost"),
        HeaderValue::from_static("http://tauri.localhost"),
        HeaderValue::from_static("https://tauri.localhost"),
    ];

    let cors = CorsLayer::new()
        .allow_origin(allowed_origins)
        .allow_methods([
            Method::GET,
            Method::POST,
            Method::PUT,
            Method::PATCH,
            Method::DELETE,
            Method::OPTIONS,
        ])
        .allow_headers([CONTENT_TYPE, AUTHORIZATION, ACCEPT]);

    let app = Router::new()
        .route("/health", get(routes::health::health_check))
        .route("/api/auth/register", post(routes::auth::register))
        .route("/api/auth/login", post(routes::auth::login))
        .route("/api/auth/logout", post(routes::auth::logout))
        .route(
            "/api/profile",
            get(routes::auth::get_profile).put(routes::auth::update_profile),
        )
        .route("/api/today", get(routes::today::get_today))
        .route(
            "/api/today/examination",
            post(routes::today::save_examination),
        )
        .route("/api/journal", get(routes::today::get_journal_history))
        .route("/api/library", get(routes::library::get_library))
        .route(
            "/api/library/progress",
            put(routes::library::update_reading_progress),
        )
        .route(
            "/api/library/random-fragment",
            get(routes::library::get_random_fragment),
        )
        .route("/api/works/:slug", get(routes::library::get_work_reader))
        .route(
            "/api/anthologies/:slug",
            get(routes::library::get_anthology_reader),
        )
        .route("/api/quotes", get(routes::quotes::get_quotes))
        .route(
            "/api/quotes/:id/bookmark",
            post(routes::quotes::toggle_quote_bookmark),
        )
        .route("/api/figures", get(routes::figures::get_figures))
        .route("/api/figures/:slug", get(routes::figures::get_figure_detail))
        .layer(cors)
        .layer(TraceLayer::new_for_http())
        .with_state(state);

    let addr: SocketAddr = format!("{}:{}", config.api_host, config.api_port).parse()?;
    tracing::info!(%addr, "STOA API server listening");

    let listener = tokio::net::TcpListener::bind(addr).await?;
    axum::serve(listener, app).await?;

    Ok(())
}
