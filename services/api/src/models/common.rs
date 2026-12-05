use serde::{Deserialize, Serialize};
use sqlx::MySqlPool;

use crate::error::AppError;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UserHeaderDto {
    pub id: u64,
    pub display_name: String,
    pub stoic_state_badge: String,
    pub current_streak_days: u32,
    pub longest_streak_days: u32,
    pub avatar_url: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TagDto {
    pub id: u64,
    pub slug: String,
    pub name: String,
    pub category: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct QuoteDto {
    pub id: u64,
    pub philosopher_id: u64,
    pub work_id: Option<u64>,
    pub philosopher_slug: String,
    pub philosopher_name: String,
    pub philosopher_short_name: String,
    pub citation: String,
    pub source_subtitle: Option<String>,
    pub body: String,
    pub virtue: String,
    pub virtue_greek: String,
    pub audio_duration_seconds: Option<u32>,
    pub favorites_count: u32,
    pub is_editors_axiom: bool,
    pub is_bookmarked: bool,
    pub tags: Vec<TagDto>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PassageDetailDto {
    pub id: u64,
    pub work_id: u64,
    pub work_title: String,
    pub philosopher_name: String,
    pub section_ref: String,
    pub title: String,
    pub excerpt: String,
    pub body_text: String,
    pub estimated_read_minutes: u16,
    pub audio_duration_seconds: Option<u32>,
    pub category: String,
    pub sequence_order: u32,
    pub is_daily_discourse: bool,
}

pub async fn fetch_user_header(db: &MySqlPool, user_id: u64) -> Result<UserHeaderDto, AppError> {
    let row = sqlx::query!(
        r#"
        SELECT
            id,
            display_name,
            stoic_state_badge,
            current_streak_days,
            longest_streak_days,
            avatar_url
        FROM users
        WHERE id = ?
        LIMIT 1
        "#,
        user_id
    )
    .fetch_optional(db)
    .await?;

    match row {
        Some(u) => Ok(UserHeaderDto {
            id: u.id,
            display_name: u.display_name,
            stoic_state_badge: u.stoic_state_badge,
            current_streak_days: u.current_streak_days,
            longest_streak_days: u.longest_streak_days,
            avatar_url: u.avatar_url,
        }),
        None => Err(AppError::NotFound(format!("User {user_id} not found"))),
    }
}
