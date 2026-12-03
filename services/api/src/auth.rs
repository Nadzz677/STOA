use argon2::{
    password_hash::{rand_core::OsRng, PasswordHash, PasswordHasher, PasswordVerifier, SaltString},
    Argon2,
};
use axum::http::{header::AUTHORIZATION, HeaderMap};
use rand::RngCore;
use sha2::{Digest, Sha256};
use sqlx::MySqlPool;

use crate::error::AppError;

pub fn hash_password(password: &str) -> Result<String, AppError> {
    let salt = SaltString::generate(&mut OsRng);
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

pub fn hash_token(raw_token: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(raw_token.as_bytes());
    hex::encode(hasher.finalize())
}

pub fn generate_session_token() -> (String, String) {
    let mut bytes = [0u8; 32];
    rand::thread_rng().fill_bytes(&mut bytes);
    let raw_token = hex::encode(bytes);
    let token_hash = hash_token(&raw_token);
    (raw_token, token_hash)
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

pub async fn resolve_user_id(
    db: &MySqlPool,
    headers: &HeaderMap,
    fallback_user_id: Option<u64>,
) -> Result<u64, AppError> {
    if let Some(raw_token) = extract_bearer_token(headers) {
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

        return match session {
            Some(row) => Ok(row.user_id),
            None => Err(AppError::Unauthorized(
                "Invalid or expired session token".to_string(),
            )),
        };
    }

    Ok(fallback_user_id.unwrap_or(1))
}

pub fn stoic_rank_for_streak(streak: u32) -> &'static str {
    match streak {
        100.. => "Eudaimonia",
        50..=99 => "Apatheia",
        14..=49 => "Ataraxia",
        _ => "Prokopton",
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

        headers.insert(AUTHORIZATION, HeaderValue::from_static("Basic abc123"));
        assert_eq!(extract_bearer_token(&headers), None);

        headers.insert(AUTHORIZATION, HeaderValue::from_static("Bearer   tok_123  "));
        assert_eq!(extract_bearer_token(&headers), Some("tok_123"));

        headers.insert(AUTHORIZATION, HeaderValue::from_static("bearer lowercase_tok"));
        assert_eq!(extract_bearer_token(&headers), Some("lowercase_tok"));
    }

    #[test]
    fn stoic_rank_tiers_match_milestones() {
        assert_eq!(stoic_rank_for_streak(0), "Prokopton");
        assert_eq!(stoic_rank_for_streak(1), "Prokopton");
        assert_eq!(stoic_rank_for_streak(13), "Prokopton");
        assert_eq!(stoic_rank_for_streak(14), "Ataraxia");
        assert_eq!(stoic_rank_for_streak(49), "Ataraxia");
        assert_eq!(stoic_rank_for_streak(50), "Apatheia");
        assert_eq!(stoic_rank_for_streak(99), "Apatheia");
        assert_eq!(stoic_rank_for_streak(100), "Eudaimonia");
        assert_eq!(stoic_rank_for_streak(250), "Eudaimonia");
    }
}
