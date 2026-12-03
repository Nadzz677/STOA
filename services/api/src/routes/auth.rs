use axum::{
    extract::{Query, State},
    http::HeaderMap,
    Json,
};
use chrono::{Duration, Local, Utc};
use serde::Deserialize;
use sqlx::MySqlPool;

use crate::{
    auth::{
        extract_bearer_token, generate_session_token, hash_password, hash_token, resolve_user_id,
        stoic_rank_for_streak, verify_password,
    },
    error::AppError,
    models::auth::{
        AuthResponseDto, LoginRequest, LogoutResponseDto, PracticeStatsDto,
        PractitionerProfileDto, PractitionerUserDto, RankMilestoneDto, RankProgressDto,
        RegisterRequest, UpdateProfileRequest,
    },
    state::AppState,
};

#[derive(Debug, Deserialize)]
pub struct ProfileQuery {
    pub user_id: Option<u64>,
}

fn build_rank_progress(streak: u32) -> RankProgressDto {
    let tiers: [(&str, u32); 4] = [
        ("Prokopton", 1),
        ("Ataraxia", 14),
        ("Apatheia", 50),
        ("Eudaimonia", 100),
    ];

    let current_rank = stoic_rank_for_streak(streak).to_string();
    let next_tier = tiers.iter().find(|(_, min_days)| streak < *min_days);

    let (next_rank, days_to_next_rank) = match next_tier {
        Some((name, min_days)) => (Some((*name).to_string()), min_days.saturating_sub(streak)),
        None => (None, 0),
    };

    let milestones = tiers
        .iter()
        .map(|(name, min_days)| RankMilestoneDto {
            name: (*name).to_string(),
            min_days: *min_days,
            reached: streak >= *min_days,
        })
        .collect();

    RankProgressDto {
        current_rank,
        next_rank,
        days_to_next_rank,
        milestones,
    }
}

fn is_valid_hhmm(value: &str) -> bool {
    if value.len() != 5 || value.as_bytes()[2] != b':' {
        return false;
    }
    let Ok(hour) = value[0..2].parse::<u8>() else {
        return false;
    };
    let Ok(minute) = value[3..5].parse::<u8>() else {
        return false;
    };
    hour < 24 && minute < 60
}

pub async fn load_practitioner_profile(
    db: &MySqlPool,
    user_id: u64,
    is_guest: bool,
) -> Result<PractitionerProfileDto, AppError> {
    let user_row = sqlx::query!(
        r#"
        SELECT
            id,
            username,
            email,
            display_name,
            stoic_state_badge,
            current_streak_days,
            longest_streak_days,
            avatar_url,
            morning_reminder_time,
            evening_reminder_time,
            preferred_virtue
        FROM users
        WHERE id = ?
        LIMIT 1
        "#,
        user_id
    )
    .fetch_optional(db)
    .await?
    .ok_or_else(|| AppError::NotFound(format!("User {user_id} not found")))?;

    let journal_count = sqlx::query!(
        r#"SELECT COUNT(*) AS "count!: i64" FROM journal_entries WHERE user_id = ?"#,
        user_id
    )
    .fetch_one(db)
    .await?;

    let saved_quotes_count = sqlx::query!(
        r#"
        SELECT COUNT(*) AS "count!: i64"
        FROM user_favorite_quotes
        WHERE user_id = ? AND is_bookmarked = TRUE
        "#,
        user_id
    )
    .fetch_one(db)
    .await?;

    let in_progress_count = sqlx::query!(
        r#"
        SELECT COUNT(*) AS "count!: i64"
        FROM user_reading_progress
        WHERE user_id = ? AND status = 'IN_PROGRESS'
        "#,
        user_id
    )
    .fetch_one(db)
    .await?;

    let completed_count = sqlx::query!(
        r#"
        SELECT COUNT(*) AS "count!: i64"
        FROM user_reading_progress
        WHERE user_id = ? AND status = 'COMPLETED'
        "#,
        user_id
    )
    .fetch_one(db)
    .await?;

    let date_rows = sqlx::query!(
        r#"
        SELECT DISTINCT entry_date
        FROM journal_entries
        WHERE user_id = ?
        ORDER BY entry_date DESC
        LIMIT 14
        "#,
        user_id
    )
    .fetch_all(db)
    .await?;

    let recent_activity_dates = date_rows
        .into_iter()
        .map(|row| row.entry_date.format("%Y-%m-%d").to_string())
        .collect();

    let rank_progress = build_rank_progress(user_row.current_streak_days);

    Ok(PractitionerProfileDto {
        user: PractitionerUserDto {
            id: user_row.id,
            username: user_row.username,
            email: user_row.email,
            display_name: user_row.display_name,
            stoic_state_badge: user_row.stoic_state_badge,
            current_streak_days: user_row.current_streak_days,
            longest_streak_days: user_row.longest_streak_days,
            avatar_url: user_row.avatar_url,
            morning_reminder_time: user_row.morning_reminder_time,
            evening_reminder_time: user_row.evening_reminder_time,
            preferred_virtue: user_row.preferred_virtue,
            is_guest,
        },
        stats: PracticeStatsDto {
            total_journal_entries: journal_count.count.max(0) as u32,
            saved_quotes_count: saved_quotes_count.count.max(0) as u32,
            works_in_progress_count: in_progress_count.count.max(0) as u32,
            completed_works_count: completed_count.count.max(0) as u32,
        },
        recent_activity_dates,
        rank_progress,
    })
}

pub async fn register(
    State(state): State<AppState>,
    Json(payload): Json<RegisterRequest>,
) -> Result<Json<AuthResponseDto>, AppError> {
    let username = payload.username.trim().to_lowercase();
    let email = payload.email.trim().to_lowercase();
    let display_name = payload.display_name.trim().to_string();

    if username.len() < 3 || username.len() > 48 || !username.chars().all(|c| c.is_ascii_alphanumeric() || c == '_') {
        return Err(AppError::BadRequest(
            "Username must be 3-48 characters using letters, numbers, or underscores".to_string(),
        ));
    }
    if !email.contains('@') || email.len() < 5 {
        return Err(AppError::BadRequest("Please provide a valid email address".to_string()));
    }
    if display_name.is_empty() {
        return Err(AppError::BadRequest("Display name cannot be empty".to_string()));
    }
    if payload.password.len() < 6 {
        return Err(AppError::BadRequest(
            "Password must be at least 6 characters".to_string(),
        ));
    }

    let existing = sqlx::query!(
        r#"
        SELECT id
        FROM users
        WHERE LOWER(username) = ? OR LOWER(email) = ?
        LIMIT 1
        "#,
        username,
        email
    )
    .fetch_optional(&state.db)
    .await?;

    if existing.is_some() {
        return Err(AppError::Conflict(
            "An account with that username or email already exists".to_string(),
        ));
    }

    let password_hash = hash_password(&payload.password)?;
    let today = Local::now().date_naive();

    let insert_res = sqlx::query!(
        r#"
        INSERT INTO users (
            username,
            email,
            password_hash,
            display_name,
            stoic_state_badge,
            current_streak_days,
            longest_streak_days,
            last_active_date
        )
        VALUES (?, ?, ?, ?, 'Prokopton', 1, 1, ?)
        "#,
        username,
        email,
        password_hash,
        display_name,
        today
    )
    .execute(&state.db)
    .await?;

    let user_id = insert_res.last_insert_id();
    let (raw_token, token_hash) = generate_session_token();
    let expires_at = (Utc::now() + Duration::days(30)).naive_utc();
    let device_label = payload
        .device_label
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_string);

    sqlx::query!(
        r#"
        INSERT INTO user_sessions (user_id, token_hash, device_label, expires_at)
        VALUES (?, ?, ?, ?)
        "#,
        user_id,
        token_hash,
        device_label,
        expires_at
    )
    .execute(&state.db)
    .await?;

    let profile = load_practitioner_profile(&state.db, user_id, false).await?;

    Ok(Json(AuthResponseDto {
        token: raw_token,
        profile,
    }))
}

pub async fn login(
    State(state): State<AppState>,
    Json(payload): Json<LoginRequest>,
) -> Result<Json<AuthResponseDto>, AppError> {
    let identifier = payload.identifier.trim().to_lowercase();
    if identifier.is_empty() || payload.password.is_empty() {
        return Err(AppError::BadRequest(
            "Identifier and password are required".to_string(),
        ));
    }

    let user_row = sqlx::query!(
        r#"
        SELECT id, password_hash
        FROM users
        WHERE LOWER(username) = ? OR LOWER(email) = ?
        LIMIT 1
        "#,
        identifier,
        identifier
    )
    .fetch_optional(&state.db)
    .await?
    .ok_or_else(|| AppError::Unauthorized("Invalid credentials".to_string()))?;

    let Some(stored_hash) = user_row.password_hash else {
        return Err(AppError::Unauthorized("Invalid credentials".to_string()));
    };

    if !verify_password(&payload.password, &stored_hash) {
        return Err(AppError::Unauthorized("Invalid credentials".to_string()));
    }

    let (raw_token, token_hash) = generate_session_token();
    let expires_at = (Utc::now() + Duration::days(30)).naive_utc();
    let device_label = payload
        .device_label
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_string);

    sqlx::query!(
        r#"
        INSERT INTO user_sessions (user_id, token_hash, device_label, expires_at)
        VALUES (?, ?, ?, ?)
        "#,
        user_row.id,
        token_hash,
        device_label,
        expires_at
    )
    .execute(&state.db)
    .await?;

    let profile = load_practitioner_profile(&state.db, user_row.id, false).await?;

    Ok(Json(AuthResponseDto {
        token: raw_token,
        profile,
    }))
}

pub async fn logout(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<LogoutResponseDto>, AppError> {
    if let Some(raw_token) = extract_bearer_token(&headers) {
        let token_hash = hash_token(raw_token);
        sqlx::query!(
            r#"DELETE FROM user_sessions WHERE token_hash = ?"#,
            token_hash
        )
        .execute(&state.db)
        .await?;
    }

    Ok(Json(LogoutResponseDto { ok: true }))
}

pub async fn get_profile(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(params): Query<ProfileQuery>,
) -> Result<Json<PractitionerProfileDto>, AppError> {
    let is_guest = extract_bearer_token(&headers).is_none();
    let user_id = resolve_user_id(&state.db, &headers, params.user_id).await?;
    let profile = load_practitioner_profile(&state.db, user_id, is_guest).await?;
    Ok(Json(profile))
}

pub async fn update_profile(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<UpdateProfileRequest>,
) -> Result<Json<PractitionerProfileDto>, AppError> {
    let is_guest = extract_bearer_token(&headers).is_none();
    let user_id = resolve_user_id(&state.db, &headers, None).await?;

    let current = sqlx::query!(
        r#"
        SELECT
            display_name,
            morning_reminder_time,
            evening_reminder_time,
            preferred_virtue
        FROM users
        WHERE id = ?
        LIMIT 1
        "#,
        user_id
    )
    .fetch_optional(&state.db)
    .await?
    .ok_or_else(|| AppError::NotFound(format!("User {user_id} not found")))?;

    let display_name = match payload.display_name {
        Some(name) => {
            let trimmed = name.trim().to_string();
            if trimmed.is_empty() || trimmed.len() > 120 {
                return Err(AppError::BadRequest(
                    "Display name must be between 1 and 120 characters".to_string(),
                ));
            }
            trimmed
        }
        None => current.display_name,
    };

    let morning_reminder_time = match payload.morning_reminder_time {
        Some(time) => {
            let trimmed = time.trim().to_string();
            if !is_valid_hhmm(&trimmed) {
                return Err(AppError::BadRequest(
                    "morningReminderTime must be in HH:MM 24-hour format".to_string(),
                ));
            }
            trimmed
        }
        None => current.morning_reminder_time,
    };

    let evening_reminder_time = match payload.evening_reminder_time {
        Some(time) => {
            let trimmed = time.trim().to_string();
            if !is_valid_hhmm(&trimmed) {
                return Err(AppError::BadRequest(
                    "eveningReminderTime must be in HH:MM 24-hour format".to_string(),
                ));
            }
            trimmed
        }
        None => current.evening_reminder_time,
    };

    let preferred_virtue = match payload.preferred_virtue {
        Some(virtue) => {
            let upper = virtue.trim().to_uppercase();
            if !matches!(
                upper.as_str(),
                "WISDOM" | "COURAGE" | "JUSTICE" | "TEMPERANCE"
            ) {
                return Err(AppError::BadRequest(
                    "preferredVirtue must be WISDOM, COURAGE, JUSTICE, or TEMPERANCE".to_string(),
                ));
            }
            upper
        }
        None => current.preferred_virtue,
    };

    sqlx::query!(
        r#"
        UPDATE users
        SET display_name = ?,
            morning_reminder_time = ?,
            evening_reminder_time = ?,
            preferred_virtue = ?
        WHERE id = ?
        "#,
        display_name,
        morning_reminder_time,
        evening_reminder_time,
        preferred_virtue,
        user_id
    )
    .execute(&state.db)
    .await?;

    let profile = load_practitioner_profile(&state.db, user_id, is_guest).await?;
    Ok(Json(profile))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_hhmm_clock_strings() {
        assert!(is_valid_hhmm("07:00"));
        assert!(is_valid_hhmm("00:00"));
        assert!(is_valid_hhmm("23:59"));
        assert!(!is_valid_hhmm("24:00"));
        assert!(!is_valid_hhmm("12:60"));
        assert!(!is_valid_hhmm("7:00"));
        assert!(!is_valid_hhmm("ab:cd"));
        assert!(!is_valid_hhmm("07-00"));
    }

    #[test]
    fn builds_rank_progress_across_all_tiers() {
        let early = build_rank_progress(5);
        assert_eq!(early.current_rank, "Prokopton");
        assert_eq!(early.next_rank.as_deref(), Some("Ataraxia"));
        assert_eq!(early.days_to_next_rank, 9);
        assert_eq!(early.milestones.len(), 4);
        assert!(early.milestones[0].reached);
        assert!(!early.milestones[1].reached);

        let mid = build_rank_progress(42);
        assert_eq!(mid.current_rank, "Ataraxia");
        assert_eq!(mid.next_rank.as_deref(), Some("Apatheia"));
        assert_eq!(mid.days_to_next_rank, 8);

        let apex = build_rank_progress(120);
        assert_eq!(apex.current_rank, "Eudaimonia");
        assert_eq!(apex.next_rank, None);
        assert_eq!(apex.days_to_next_rank, 0);
        assert!(apex.milestones.iter().all(|m| m.reached));
    }
}
