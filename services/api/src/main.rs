mod audit;
mod auth;
mod config;
mod error;
mod models;
mod routes;
mod state;

use std::net::SocketAddr;

use axum::{
    extract::{DefaultBodyLimit, Request},
    http::{
        header::{ACCEPT, AUTHORIZATION, CONTENT_TYPE},
        HeaderName, HeaderValue, Method,
    },
    middleware::{self, Next},
    response::Response,
    routing::{delete, get, post, put},
    Router,
};
use sqlx::mysql::MySqlPoolOptions;
use tower_http::{compression::CompressionLayer, cors::CorsLayer, trace::TraceLayer};
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

use crate::{config::Config, state::AppState};

async fn security_headers_middleware(req: Request, next: Next) -> Response {
    let mut res = next.run(req).await;
    let headers = res.headers_mut();
    headers.insert(
        HeaderName::from_static("x-content-type-options"),
        HeaderValue::from_static("nosniff"),
    );
    headers.insert(
        HeaderName::from_static("x-frame-options"),
        HeaderValue::from_static("DENY"),
    );
    headers.insert(
        HeaderName::from_static("referrer-policy"),
        HeaderValue::from_static("no-referrer"),
    );
    res
}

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
        .min_connections(2)
        .max_connections(16)
        .acquire_timeout(std::time::Duration::from_secs(10))
        .idle_timeout(std::time::Duration::from_secs(300))
        .test_before_acquire(false)
        .after_connect(|conn, _meta| {
            Box::pin(async move {
                sqlx::query("SET time_zone = '+00:00'").execute(conn).await?;
                Ok(())
            })
        })
        .connect(&config.database_url)
        .await?;

    tracing::info!("Running database migrations...");
    sqlx::migrate!("./migrations").run(&pool).await?;

    auth::bootstrap_admin_user(&pool, &config).await?;

    let state = AppState::new(pool);

    let allowed_origins: Vec<HeaderValue> = config
        .cors_allowed_origins
        .iter()
        .filter_map(|origin| HeaderValue::from_str(origin).ok())
        .collect();

    let cors = CorsLayer::new()
        .allow_origin(allowed_origins)
        .allow_methods([
            Method::GET,
            Method::POST,
            Method::PUT,
            Method::DELETE,
            Method::OPTIONS,
        ])
        .allow_headers([CONTENT_TYPE, AUTHORIZATION, ACCEPT]);

    let admin_routes = Router::new()
        .route("/me", get(routes::auth::get_admin_me))
        .route("/overview", get(routes::admin::get_admin_overview))
        .route("/curations", post(routes::admin::create_curation))
        .route(
            "/curations/:id",
            put(routes::admin::update_curation).delete(routes::admin::delete_curation),
        )
        .route("/works", post(routes::admin::create_work))
        .route(
            "/works/:id",
            put(routes::admin::update_work).delete(routes::admin::delete_work),
        )
        .route("/quotes", post(routes::admin::create_quote))
        .route(
            "/quotes/:id",
            put(routes::admin::update_quote).delete(routes::admin::delete_quote),
        )
        .route("/passages", post(routes::admin::create_passage))
        .route(
            "/passages/:id",
            put(routes::admin::update_passage).delete(routes::admin::delete_passage),
        )
        .route("/philosophers", post(routes::admin::create_philosopher))
        .route(
            "/philosophers/:id",
            put(routes::admin::update_philosopher).delete(routes::admin::delete_philosopher),
        )
        .route("/anthologies", post(routes::admin::create_anthology))
        .route(
            "/anthologies/:id",
            put(routes::admin::update_anthology).delete(routes::admin::delete_anthology),
        )
        .route("/tags", post(routes::admin::create_tag))
        .route("/tags/:id", delete(routes::admin::delete_tag))
        .route("/audit-logs", get(routes::admin::get_audit_logs))
        .route(
            "/staged",
            get(routes::admin::get_staged_changes)
                .post(routes::admin::create_staged_change)
                .delete(routes::admin::discard_all_staged_changes),
        )
        .route("/staged/publish", post(routes::admin::publish_staged_changes))
        .route("/staged/:id", delete(routes::admin::discard_staged_change))
        .layer(middleware::from_fn_with_state(
            state.clone(),
            auth::require_admin_middleware,
        ));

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
        .nest("/api/admin", admin_routes)
        .layer(DefaultBodyLimit::max(2 * 1024 * 1024))
        .layer(middleware::from_fn(security_headers_middleware))
        .layer(cors)
        .layer(CompressionLayer::new())
        .layer(TraceLayer::new_for_http())
        .with_state(state);

    let addr: SocketAddr = format!("{}:{}", config.api_host, config.api_port).parse()?;
    tracing::info!(%addr, "STOA API server listening");

    let listener = tokio::net::TcpListener::bind(addr).await?;
    axum::serve(listener, app).await?;

    Ok(())
}
