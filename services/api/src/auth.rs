use std::sync::OnceLock;

use argon2::{
    password_hash::{
        rand_core::OsRng as ArgonOsRng, PasswordHash, PasswordHasher, PasswordVerifier, SaltString,
    },
    Argon2,
};
use axum::{
    extract::{Request, State},
    http::{header::AUTHORIZATION, HeaderMap},
    middleware::Next,
    response::Response,
};
use chrono::{Duration, Utc};
use rand::{rngs::OsRng, RngCore};
use sha2::{Digest, Sha256};
use sqlx::MySqlPool;

use crate::{
    audit::{extract_client_meta, record_audit_log, AdminActor},
    config::Config,
    error::AppError,
    state::AppState,
};

static DUMMY_PASSWORD_HASH: OnceLock<String> = OnceLock::new();

pub fn hash_password(password: &str) -> Result<String, AppError> {
    let salt = SaltString::generate(&mut ArgonOsRng);
    Argon2::default()
        .hash_password(password.as_bytes(), &salt)
        .map(|hash| hash.to_string())
        .map_err(|_| AppError::BadRequest("Failed to hash password".to_string()))
}

pub fn verify_password(password: &str, hash: &str) -> bool {
    let Ok(parsed) = PasswordHash::new(hash) else {
        return false;
    };
    Argon2::default()
        .verify_password(password.as_bytes(), &parsed)
        .is_ok()
}

pub async fn hash_password_async(password: String) -> Result<String, AppError> {
    tokio::task::spawn_blocking(move || hash_password(&password))
        .await
        .map_err(|_| AppError::BadRequest("Password processing failed".to_string()))?
}

pub async fn verify_password_async(password: String, hash: String) -> bool {
    tokio::task::spawn_blocking(move || verify_password(&password, &hash))
        .await
        .unwrap_or(false)
}

pub async fn verify_dummy_password_async(password: String) {
    let dummy = DUMMY_PASSWORD_HASH
        .get_or_init(|| {
            hash_password("stoa_constant_time_dummy_key")
                .unwrap_or_else(|_| "$argon2id$v=19$m=19456,t=2,p=1$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA".to_string())
        })
        .clone();
    let _ = verify_password_async(password, dummy).await;
}

pub fn hash_token(raw_token: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(raw_token.as_bytes());
    hex::encode(hasher.finalize())
}

pub fn generate_session_token() -> (String, String) {
    let mut bytes = [0u8; 32];
    OsRng.fill_bytes(&mut bytes);
    let raw_token = hex::encode(bytes);
    let token_hash = hash_token(&raw_token);
    (raw_token, token_hash)
}

pub fn has_auth_header(headers: &HeaderMap) -> bool {
    headers.contains_key(AUTHORIZATION)
}

pub fn extract_bearer_token(headers: &HeaderMap) -> Option<&str> {
    let value = headers.get(AUTHORIZATION)?.to_str().ok()?;
    let trimmed = value.trim();
    trimmed
        .strip_prefix("Bearer ")
        .or_else(|| trimmed.strip_prefix("bearer "))
        .map(str::trim)
        .filter(|token| !token.is_empty())
}

async fn lookup_session_user(db: &MySqlPool, raw_token: &str) -> Result<u64, AppError> {
    let token_hash = hash_token(raw_token);
    let session = sqlx::query!(
        r#"
        SELECT user_id
        FROM user_sessions
        WHERE token_hash = ?
          AND expires_at > UTC_TIMESTAMP()
        LIMIT 1
        "#,
        token_hash
    )
    .fetch_optional(db)
    .await?;

    match session {
        Some(row) => Ok(row.user_id),
        None => Err(AppError::Unauthorized(
            "Invalid or expired session token".to_string(),
        )),
    }
}

pub async fn require_authenticated_user(
    db: &MySqlPool,
    headers: &HeaderMap,
) -> Result<u64, AppError> {
    let raw_token = extract_bearer_token(headers)
        .ok_or_else(|| AppError::Unauthorized("Authentication required".to_string()))?;
    lookup_session_user(db, raw_token).await
}

pub async fn resolve_optional_user_or_guest(
    db: &MySqlPool,
    headers: &HeaderMap,
) -> Result<(u64, bool), AppError> {
    if has_auth_header(headers) {
        let user_id = require_authenticated_user(db, headers).await?;
        return Ok((user_id, false));
    }
    Ok((1, true))
}

pub async fn require_admin_middleware(
    State(state): State<AppState>,
    mut req: Request,
    next: Next,
) -> Result<Response, AppError> {
    let raw_token = extract_bearer_token(req.headers())
        .ok_or_else(|| AppError::Unauthorized("Admin authentication required".to_string()))?;
    let token_hash = hash_token(raw_token);

    let row: Option<(u64, String, String, String)> = sqlx::query_as(
        r#"
        SELECT u.id, u.role, u.display_name, u.username
        FROM user_sessions us
        INNER JOIN users u ON u.id = us.user_id
        WHERE us.token_hash = ?
          AND us.expires_at > UTC_TIMESTAMP()
        LIMIT 1
        "#,
    )
    .bind(&token_hash)
    .fetch_optional(&state.db)
    .await?;

    let Some((user_id, role, display_name, username)) = row else {
        return Err(AppError::Unauthorized(
            "Invalid or expired session token".to_string(),
        ));
    };

    if !role.eq_ignore_ascii_case("ADMIN") {
        let meta = extract_client_meta(req.headers());
        record_audit_log(
            &state.db,
            Some(user_id),
            &format!("{display_name} ({username})"),
            "AUTH_LOGIN_FAILED",
            "SECURITY",
            Some("AUTH"),
            Some(user_id),
            "Non-admin access denied on admin API",
            Some(&meta),
        )
        .await;
        return Err(AppError::Forbidden(
            "Administrator privileges required".to_string(),
        ));
    }

    req.extensions_mut().insert(AdminActor {
        user_id,
        label: format!("{display_name} ({username})"),
    });

    Ok(next.run(req).await)
}

pub async fn bootstrap_admin_user(db: &MySqlPool, config: &Config) -> Result<(), AppError> {
    // Run expired session cleanup asynchronously so startup binds immediately
    let cleanup_db = db.clone();
    tokio::spawn(async move {
        if let Err(err) = sqlx::query!(r#"DELETE FROM user_sessions WHERE expires_at <= UTC_TIMESTAMP()"#)
            .execute(&cleanup_db)
            .await
        {
            tracing::warn!(?err, "Background expired session cleanup failed");
        }
    });

    let (Some(admin_email), Some(admin_password)) =
        (config.admin_email.as_ref(), config.admin_password.as_ref())
    else {
        tracing::info!("ADMIN_EMAIL / ADMIN_PASSWORD not configured; skipping admin bootstrap");
        return Ok(());
    };

    if admin_password.len() < 8 {
        tracing::warn!("ADMIN_PASSWORD is shorter than 8 characters; skipping admin bootstrap");
        return Ok(());
    }

    let existing = sqlx::query!(
        r#"
        SELECT id
        FROM users
        WHERE email = ? OR username = ?
        LIMIT 1
        "#,
        admin_email,
        config.admin_username
    )
    .fetch_optional(db)
    .await?;

    if let Some(row) = existing {
        // Admin already exists: synchronize password/display name in background
        // so cold starts don't block binding port 8080 on Argon2id hashing.
        let sync_db = db.clone();
        let sync_email = admin_email.clone();
        let sync_password = admin_password.clone();
        let sync_display_name = config.admin_display_name.clone();
        let admin_id = row.id;
        tokio::spawn(async move {
            let Ok(password_hash) = hash_password_async(sync_password).await else {
                tracing::warn!(admin_user_id = admin_id, "Failed to hash admin password in background");
                return;
            };
            if let Err(err) = sqlx::query!(
                r#"
            UPDATE users
            SET email = ?,
                password_hash = ?,
                role = 'ADMIN',
                display_name = ?
            WHERE id = ?
            "#,
                sync_email,
                password_hash,
                sync_display_name,
                admin_id
            )
            .execute(&sync_db)
            .await
            {
                tracing::warn!(?err, admin_user_id = admin_id, "Background admin sync failed");
            } else {
                tracing::info!(admin_user_id = admin_id, "Synchronized bootstrapped ADMIN user");
            }
        });
    } else {
        let password_hash = hash_password_async(admin_password.clone()).await?;
        let today = Utc::now().date_naive();
        sqlx::query!(
            r#"
            INSERT INTO users (
                username, email, password_hash, role, display_name,
                stoic_state_badge, current_streak_days, longest_streak_days, last_active_date
            )
            VALUES (?, ?, ?, 'ADMIN', ?, 'Eudaimonia', 0, 0, ?)
            "#,
            config.admin_username,
            admin_email,
            password_hash,
            config.admin_display_name,
            today
        )
        .execute(db)
        .await?;
        tracing::info!("Created bootstrapped ADMIN user from environment configuration");
    }

    Ok(())
}

pub fn escape_like(input: &str) -> String {
    let mut escaped = String::with_capacity(input.len());
    for ch in input.chars() {
        match ch {
            '\\' => escaped.push_str("\\\\"),
            '%' => escaped.push_str("\\%"),
            '_' => escaped.push_str("\\_"),
            _ => escaped.push(ch),
        }
    }
    escaped
}

pub fn session_expiry_utc() -> chrono::NaiveDateTime {
    (Utc::now() + Duration::days(30)).naive_utc()
}

pub fn stoic_rank_for_streak(streak: u32) -> &'static str {
    match streak {
        180.. => "Eudaimonia",
        100..=179 => "Sophos",
        60..=99 => "Apatheia",
        30..=59 => "Ataraxia",
        14..=29 => "Enkrateia",
        7..=13 => "Prokopton",
        3..=6 => "Disciple",
        _ => "Novice",
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::http::HeaderValue;

    #[test]
    fn password_hashing_and_verification_round_trip() {
        let hash = hash_password("stoic_discipline_42").expect("hash should succeed");
        assert!(verify_password("stoic_discipline_42", &hash));
        assert!(!verify_password("wrong_password", &hash));
        assert!(!verify_password("stoic_discipline_42", "invalid_hash_format"));
    }

    #[test]
    fn session_token_generation_and_hashing() {
        let (raw_a, hash_a) = generate_session_token();
        let (raw_b, hash_b) = generate_session_token();
        assert_eq!(raw_a.len(), 64);
        assert_eq!(hash_a.len(), 64);
        assert_ne!(raw_a, raw_b);
        assert_ne!(hash_a, hash_b);
        assert_eq!(hash_token(&raw_a), hash_a);
    }

    #[test]
    fn bearer_token_extraction_handles_valid_and_invalid_headers() {
        let mut headers = HeaderMap::new();
        assert_eq!(extract_bearer_token(&headers), None);
        assert!(!has_auth_header(&headers));

        headers.insert(AUTHORIZATION, HeaderValue::from_static("Basic abc123"));
        assert!(has_auth_header(&headers));
        assert_eq!(extract_bearer_token(&headers), None);

        headers.insert(AUTHORIZATION, HeaderValue::from_static("Bearer   tok_123  "));
        assert_eq!(extract_bearer_token(&headers), Some("tok_123"));

        headers.insert(AUTHORIZATION, HeaderValue::from_static("bearer lowercase_tok"));
        assert_eq!(extract_bearer_token(&headers), Some("lowercase_tok"));
    }

    #[test]
    fn like_escaping_prevents_wildcards() {
        assert_eq!(escape_like("100%_test\\a"), "100\\%\\_test\\\\a");
    }

    #[test]
    fn stoic_rank_tiers_match_milestones() {
        assert_eq!(stoic_rank_for_streak(0), "Novice");
        assert_eq!(stoic_rank_for_streak(2), "Novice");
        assert_eq!(stoic_rank_for_streak(3), "Disciple");
        assert_eq!(stoic_rank_for_streak(6), "Disciple");
        assert_eq!(stoic_rank_for_streak(7), "Prokopton");
        assert_eq!(stoic_rank_for_streak(13), "Prokopton");
        assert_eq!(stoic_rank_for_streak(14), "Enkrateia");
        assert_eq!(stoic_rank_for_streak(29), "Enkrateia");
        assert_eq!(stoic_rank_for_streak(30), "Ataraxia");
        assert_eq!(stoic_rank_for_streak(59), "Ataraxia");
        assert_eq!(stoic_rank_for_streak(60), "Apatheia");
        assert_eq!(stoic_rank_for_streak(99), "Apatheia");
        assert_eq!(stoic_rank_for_streak(100), "Sophos");
        assert_eq!(stoic_rank_for_streak(179), "Sophos");
        assert_eq!(stoic_rank_for_streak(180), "Eudaimonia");
        assert_eq!(stoic_rank_for_streak(250), "Eudaimonia");
    }
}
