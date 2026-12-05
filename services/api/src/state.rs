use std::{
    collections::HashMap,
    sync::{Arc, Mutex},
    time::{Duration, Instant},
};

use sqlx::MySqlPool;

use crate::error::AppError;

#[derive(Clone)]
pub struct AppState {
    pub db: MySqlPool,
    pub auth_rate_limiter: Arc<Mutex<HashMap<String, Vec<Instant>>>>,
}

impl AppState {
    pub fn new(db: MySqlPool) -> Self {
        Self {
            db,
            auth_rate_limiter: Arc::new(Mutex::new(HashMap::new())),
        }
    }

    pub fn check_auth_rate_limit(
        &self,
        key: &str,
        max_attempts: usize,
        window: Duration,
    ) -> Result<(), AppError> {
        let now = Instant::now();
        let mut guard = self
            .auth_rate_limiter
            .lock()
            .unwrap_or_else(|poisoned| poisoned.into_inner());

        // Prevent unbounded memory growth if many distinct keys accumulate
        if guard.len() > 2048 {
            guard.retain(|_, timestamps| {
                timestamps.retain(|t| now.duration_since(*t) < window);
                !timestamps.is_empty()
            });
        }

        let entries = guard.entry(key.to_string()).or_default();
        entries.retain(|t| now.duration_since(*t) < window);

        if entries.len() >= max_attempts {
            return Err(AppError::TooManyRequests(
                "Too many authentication attempts. Please wait a minute and try again.".to_string(),
            ));
        }

        entries.push(now);
        Ok(())
    }
}
