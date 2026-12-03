use axum::{extract::State, Json};
use serde::Serialize;

use crate::{error::AppError, state::AppState};

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HealthResponse {
    pub status: &'static str,
    pub db_connected: bool,
    pub service: &'static str,
    pub version: &'static str,
}

pub async fn health_check(State(state): State<AppState>) -> Result<Json<HealthResponse>, AppError> {
    let ping = sqlx::query!(r#"SELECT 1 AS "ok!: i64""#)
        .fetch_one(&state.db)
        .await?;

    Ok(Json(HealthResponse {
        status: "ok",
        db_connected: ping.ok == 1,
        service: "stoa-api",
        version: env!("CARGO_PKG_VERSION"),
    }))
}
