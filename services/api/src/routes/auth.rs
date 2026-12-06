use std::time::Duration;

use axum::{extract::State, http::HeaderMap, Json};
use sqlx::MySqlPool;

use crate::{
    audit::{extract_client_meta, record_audit_log},
    auth::{
        extract_bearer_token, generate_session_token, hash_password_async, hash_token,
        require_authenticated_user, resolve_optional_user_or_guest, session_expiry_utc,
        stoic_rank_for_streak, verify_dummy_password_async, verify_password_async,
    },
    error::{map_db_error, AppError},
    models::auth::{
        AuthResponseDto, LoginRequest, LogoutResponseDto, PracticeStatsDto,
        PractitionerProfileDto, PractitionerUserDto, RankMilestoneDto, RankProgressDto,
        RegisterRequest, UpdateProfileRequest,
    },
    state::AppState,
};

fn build_rank_progress(streak: u32) -> RankProgressDto {
    let tiers: [(&str, u32); 8] = [
        ("Novice", 0),
        ("Disciple", 3),
        ("Prokopton", 7),
        ("Enkrateia", 14),
        ("Ataraxia", 30),
        ("Apatheia", 60),
        ("Sophos", 100),
        ("Eudaimonia", 180),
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

fn is_valid_email(value: &str) -> bool {
    if value.len() < 5 || value.len() > 190 || value.contains(char::is_whitespace) {
        return false;
    }
    let Some((local, domain)) = value.split_once('@') else {
        return false;
    };
    !local.is_empty() && !domain.is_empty() && domain.contains('.') && !domain.contains('@')
}

pub async fn fetch_practitioner_user(
    db: &MySqlPool,
    user_id: u64,
    is_guest: bool,
) -> Result<PractitionerUserDto, AppError> {
    let user_row = sqlx::query!(
        r#"
        SELECT
            id,
            username,
            email,
            role,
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

    Ok(PractitionerUserDto {
        id: user_row.id,
        username: user_row.username,
        email: if is_guest { None } else { user_row.email },
        role: user_row.role,
        display_name: user_row.display_name,
        stoic_state_badge: user_row.stoic_state_badge,
        current_streak_days: user_row.current_streak_days,
        longest_streak_days: user_row.longest_streak_days,
        avatar_url: user_row.avatar_url,
        morning_reminder_time: user_row.morning_reminder_time,
        evening_reminder_time: user_row.evening_reminder_time,
        preferred_virtue: user_row.preferred_virtue,
        is_guest,
    })
}

pub async fn load_practitioner_profile(
    db: &MySqlPool,
    user_id: u64,
    is_guest: bool,
) -> Result<PractitionerProfileDto, AppError> {
    let user_fut = fetch_practitioner_user(db, user_id, is_guest);

    let journal_fut = async {
        sqlx::query!(
            r#"SELECT COUNT(*) AS "count!: i64" FROM journal_entries WHERE user_id = ?"#,
            user_id
        )
        .fetch_one(db)
        .await
        .map_err(AppError::from)
    };

    let saved_quotes_fut = async {
        sqlx::query!(
            r#"
        SELECT COUNT(*) AS "count!: i64"
        FROM user_favorite_quotes
        WHERE user_id = ? AND is_bookmarked = TRUE
        "#,
            user_id
        )
        .fetch_one(db)
        .await
        .map_err(AppError::from)
    };

    let in_progress_fut = async {
        sqlx::query!(
            r#"
        SELECT COUNT(*) AS "count!: i64"
        FROM user_reading_progress
        WHERE user_id = ? AND status = 'IN_PROGRESS'
        "#,
            user_id
        )
        .fetch_one(db)
        .await
        .map_err(AppError::from)
    };

    let completed_fut = async {
        sqlx::query!(
            r#"
        SELECT COUNT(*) AS "count!: i64"
        FROM user_reading_progress
        WHERE user_id = ? AND status = 'COMPLETED'
        "#,
            user_id
        )
        .fetch_one(db)
        .await
        .map_err(AppError::from)
    };

    let dates_fut = async {
        sqlx::query!(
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
        .await
        .map_err(AppError::from)
    };

    let (
        user,
        journal_count,
        saved_quotes_count,
        in_progress_count,
        completed_count,
        date_rows,
    ) = tokio::try_join!(
        user_fut,
        journal_fut,
        saved_quotes_fut,
        in_progress_fut,
        completed_fut,
        dates_fut
    )?;

    let recent_activity_dates = date_rows
        .into_iter()
        .map(|row| row.entry_date.format("%Y-%m-%d").to_string())
        .collect();

    let rank_progress = build_rank_progress(user.current_streak_days);

    Ok(PractitionerProfileDto {
        user,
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

    if username.len() < 3
        || username.len() > 48
        || !username
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '_')
    {
        return Err(AppError::BadRequest(
            "Username must be 3-48 characters using letters, numbers, or underscores".to_string(),
        ));
    }
    if !is_valid_email(&email) {
        return Err(AppError::BadRequest(
            "Please provide a valid email address (5-190 characters)".to_string(),
        ));
    }
    if display_name.is_empty() || display_name.len() > 120 {
        return Err(AppError::BadRequest(
            "Display name must be between 1 and 120 characters".to_string(),
        ));
    }
    if payload.password.len() < 8 || payload.password.len() > 128 {
        return Err(AppError::BadRequest(
            "Password must be between 8 and 128 characters".to_string(),
        ));
    }

    state.check_auth_rate_limit(
        &format!("register:{email}"),
        8,
        Duration::from_secs(60),
    )?;

    let password_hash = hash_password_async(payload.password).await?;

    let insert_res = sqlx::query(
        r#"
        INSERT INTO users (
            username,
            email,
            password_hash,
            role,
            display_name,
            stoic_state_badge,
            current_streak_days,
            longest_streak_days,
            last_active_date
        )
        VALUES (?, ?, ?, 'USER', ?, 'Novice', 0, 0, NULL)
        "#,
    )
    .bind(&username)
    .bind(&email)
    .bind(&password_hash)
    .bind(&display_name)
    .execute(&state.db)
    .await
    .map_err(|err| {
        map_db_error(
            err,
            "An account with that username or email already exists",
        )
    })?;

    let user_id = insert_res.last_insert_id();
    let (raw_token, token_hash) = generate_session_token();
    let expires_at = session_expiry_utc();
    let device_label = payload
        .device_label
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(|s| s.chars().take(120).collect::<String>());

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
    headers: HeaderMap,
    Json(payload): Json<LoginRequest>,
) -> Result<Json<AuthResponseDto>, AppError> {
    let client_meta = extract_client_meta(&headers);
    let identifier = payload.identifier.trim().to_lowercase();
    if identifier.is_empty() || identifier.len() > 190 || payload.password.is_empty() {
        return Err(AppError::BadRequest(
            "Identifier and password are required".to_string(),
        ));
    }
    if payload.password.len() > 128 {
        record_audit_log(
            &state.db,
            None,
            &identifier,
            "AUTH_LOGIN_FAILED",
            "SECURITY",
            Some("AUTH"),
            None,
            &format!("Failed sign-in attempt for '{identifier}'"),
            Some(&format!("Password exceeds maximum length · {client_meta}")),
        )
        .await;
        return Err(AppError::Unauthorized("Invalid credentials".to_string()));
    }

    if let Err(err) =
        state.check_auth_rate_limit(&format!("login:{identifier}"), 12, Duration::from_secs(60))
    {
        record_audit_log(
            &state.db,
            None,
            &identifier,
            "AUTH_LOGIN_FAILED",
            "SECURITY",
            Some("AUTH"),
            None,
            &format!("Rate-limited sign-in attempts for '{identifier}'"),
            Some(&format!("Too many requests · {client_meta}")),
        )
        .await;
        return Err(err);
    }

    let user_row = sqlx::query!(
        r#"
        SELECT id, password_hash
        FROM users
        WHERE username = ? OR email = ?
        LIMIT 1
        "#,
        identifier,
        identifier
    )
    .fetch_optional(&state.db)
    .await?;

    let Some(user_row) = user_row else {
        verify_dummy_password_async(payload.password).await;
        record_audit_log(
            &state.db,
            None,
            &identifier,
            "AUTH_LOGIN_FAILED",
            "SECURITY",
            Some("AUTH"),
            None,
            &format!("Failed sign-in attempt for '{identifier}'"),
            Some(&format!("Invalid credentials (unknown account) · {client_meta}")),
        )
        .await;
        return Err(AppError::Unauthorized("Invalid credentials".to_string()));
    };

    let Some(stored_hash) = user_row.password_hash else {
        verify_dummy_password_async(payload.password).await;
        record_audit_log(
            &state.db,
            Some(user_row.id),
            &identifier,
            "AUTH_LOGIN_FAILED",
            "SECURITY",
            Some("AUTH"),
            Some(user_row.id),
            &format!("Failed sign-in attempt for '{identifier}'"),
            Some(&format!("Invalid credentials · {client_meta}")),
        )
        .await;
        return Err(AppError::Unauthorized("Invalid credentials".to_string()));
    };

    if !verify_password_async(payload.password, stored_hash).await {
        record_audit_log(
            &state.db,
            Some(user_row.id),
            &identifier,
            "AUTH_LOGIN_FAILED",
            "SECURITY",
            Some("AUTH"),
            Some(user_row.id),
            &format!("Failed sign-in attempt for '{identifier}'"),
            Some(&format!("Invalid password · {client_meta}")),
        )
        .await;
        return Err(AppError::Unauthorized("Invalid credentials".to_string()));
    }

    let (raw_token, token_hash) = generate_session_token();
    let expires_at = session_expiry_utc();
    let device_label = payload
        .device_label
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(|s| s.chars().take(120).collect::<String>());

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
    let actor_label = format!("{} ({})", profile.user.display_name, profile.user.username);
    if profile.user.role.eq_ignore_ascii_case("ADMIN") {
        let context = match device_label.as_deref() {
            Some(dev) => format!("{dev} · {client_meta}"),
            None => client_meta,
        };
        record_audit_log(
            &state.db,
            Some(user_row.id),
            &actor_label,
            "AUTH_LOGIN_SUCCESS",
            "SECURITY",
            Some("AUTH"),
            Some(user_row.id),
            &format!("{} signed in", profile.user.display_name),
            Some(&context),
        )
        .await;
    } else if device_label
        .as_deref()
        .is_some_and(|d| d.to_ascii_lowercase().contains("admin"))
    {
        record_audit_log(
            &state.db,
            Some(user_row.id),
            &actor_label,
            "AUTH_LOGIN_FAILED",
            "SECURITY",
            Some("AUTH"),
            Some(user_row.id),
            "Non-admin account attempted Curator sign-in",
            Some(&client_meta),
        )
        .await;
    }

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
        let session_user: Option<(u64, String, String, String)> = sqlx::query_as(
            r#"
            SELECT u.id, u.role, u.display_name, u.username
            FROM user_sessions us
            INNER JOIN users u ON u.id = us.user_id
            WHERE us.token_hash = ?
            LIMIT 1
            "#,
        )
        .bind(&token_hash)
        .fetch_optional(&state.db)
        .await?;

        sqlx::query!(
            r#"DELETE FROM user_sessions WHERE token_hash = ?"#,
            token_hash
        )
        .execute(&state.db)
        .await?;

        if let Some((user_id, role, display_name, username)) = session_user {
            if role.eq_ignore_ascii_case("ADMIN") {
                let meta = extract_client_meta(&headers);
                record_audit_log(
                    &state.db,
                    Some(user_id),
                    &format!("{display_name} ({username})"),
                    "AUTH_LOGOUT",
                    "SECURITY",
                    Some("AUTH"),
                    Some(user_id),
                    &format!("{display_name} signed out"),
                    Some(&meta),
                )
                .await;
            }
        }
    }

    Ok(Json(LogoutResponseDto { ok: true }))
}

pub async fn get_profile(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<PractitionerProfileDto>, AppError> {
    let (user_id, is_guest) = resolve_optional_user_or_guest(&state.db, &headers).await?;
    let profile = load_practitioner_profile(&state.db, user_id, is_guest).await?;
    Ok(Json(profile))
}

pub async fn update_profile(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<UpdateProfileRequest>,
) -> Result<Json<PractitionerProfileDto>, AppError> {
    let user_id = require_authenticated_user(&state.db, &headers).await?;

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

    let profile = load_practitioner_profile(&state.db, user_id, false).await?;
    Ok(Json(profile))
}

pub async fn get_admin_me(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<PractitionerUserDto>, AppError> {
    let user_id = require_authenticated_user(&state.db, &headers).await?;
    let user = fetch_practitioner_user(&state.db, user_id, false).await?;
    if !user.role.eq_ignore_ascii_case("ADMIN") {
        return Err(AppError::Forbidden(
            "Administrator privileges required".to_string(),
        ));
    }
    Ok(Json(user))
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
    fn validates_email_format() {
        assert!(is_valid_email("marcus@stoa.app"));
        assert!(!is_valid_email("bad-email"));
        assert!(!is_valid_email("a@b"));
        assert!(!is_valid_email("mar cus@stoa.app"));
    }

    #[test]
    fn builds_rank_progress_across_all_tiers() {
        let novice = build_rank_progress(0);
        assert_eq!(novice.current_rank, "Novice");
        assert_eq!(novice.next_rank.as_deref(), Some("Disciple"));
        assert_eq!(novice.days_to_next_rank, 3);
        assert_eq!(novice.milestones.len(), 8);
        assert!(novice.milestones[0].reached);
        assert!(!novice.milestones[1].reached);

        let early = build_rank_progress(3);
        assert_eq!(early.current_rank, "Disciple");
        assert_eq!(early.next_rank.as_deref(), Some("Prokopton"));
        assert_eq!(early.days_to_next_rank, 4);
        assert!(early.milestones[1].reached);
        assert!(!early.milestones[2].reached);

        let mid = build_rank_progress(30);
        assert_eq!(mid.current_rank, "Ataraxia");
        assert_eq!(mid.next_rank.as_deref(), Some("Apatheia"));
        assert_eq!(mid.days_to_next_rank, 30);

        let apex = build_rank_progress(180);
        assert_eq!(apex.current_rank, "Eudaimonia");
        assert_eq!(apex.next_rank, None);
        assert_eq!(apex.days_to_next_rank, 0);
        assert!(apex.milestones.iter().all(|m| m.reached));
    }
}
