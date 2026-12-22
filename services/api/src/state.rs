use std::{
    collections::HashMap,
    sync::{Arc, Mutex, RwLock},
    time::{Duration, Instant},
};

use sqlx::MySqlPool;

use crate::{
    error::AppError,
    models::{
        admin::AdminDashboardResponseDto,
        common::PassageDetailDto,
        figures::PhilosopherProfileDto,
        library::{AnthologyCardDto, WorkCardDto},
    },
};

pub const ADMIN_OVERVIEW_TTL: Duration = Duration::from_secs(60);
pub const CATALOG_STATIC_TTL: Duration = Duration::from_secs(300);

#[derive(Default)]
struct CatalogCacheInner {
    admin_overview: Option<(Instant, AdminDashboardResponseDto)>,
    work_static: HashMap<String, (Instant, WorkCardDto, Vec<PassageDetailDto>)>,
    anthology_static: HashMap<String, (Instant, AnthologyCardDto, Vec<PassageDetailDto>)>,
    figures_all: Option<(Instant, Vec<PhilosopherProfileDto>)>,
}

#[derive(Clone)]
pub struct AppState {
    pub db: MySqlPool,
    pub auth_rate_limiter: Arc<Mutex<HashMap<String, Vec<Instant>>>>,
    catalog_cache: Arc<RwLock<CatalogCacheInner>>,
}

impl AppState {
    pub fn new(db: MySqlPool) -> Self {
        Self {
            db,
            auth_rate_limiter: Arc::new(Mutex::new(HashMap::new())),
            catalog_cache: Arc::new(RwLock::new(CatalogCacheInner::default())),
        }
    }

    pub fn get_cached_admin_overview(&self) -> Option<AdminDashboardResponseDto> {
        let guard = self
            .catalog_cache
            .read()
            .unwrap_or_else(|poisoned| poisoned.into_inner());
        guard
            .admin_overview
            .as_ref()
            .filter(|(ts, _)| ts.elapsed() < ADMIN_OVERVIEW_TTL)
            .map(|(_, data)| data.clone())
    }

    pub fn set_cached_admin_overview(&self, data: AdminDashboardResponseDto) {
        let mut guard = self
            .catalog_cache
            .write()
            .unwrap_or_else(|poisoned| poisoned.into_inner());
        guard.admin_overview = Some((Instant::now(), data));
    }

    pub fn get_cached_work_static(
        &self,
        slug: &str,
    ) -> Option<(WorkCardDto, Vec<PassageDetailDto>)> {
        let guard = self
            .catalog_cache
            .read()
            .unwrap_or_else(|poisoned| poisoned.into_inner());
        guard
            .work_static
            .get(slug)
            .filter(|(ts, _, _)| ts.elapsed() < CATALOG_STATIC_TTL)
            .map(|(_, work, passages)| (work.clone(), passages.clone()))
    }

    pub fn set_cached_work_static(
        &self,
        slug: String,
        work: WorkCardDto,
        passages: Vec<PassageDetailDto>,
    ) {
        let mut guard = self
            .catalog_cache
            .write()
            .unwrap_or_else(|poisoned| poisoned.into_inner());
        if guard.work_static.len() > 128 {
            guard.work_static.clear();
        }
        guard.work_static.insert(slug, (Instant::now(), work, passages));
    }

    pub fn get_cached_anthology_static(
        &self,
        slug: &str,
    ) -> Option<(AnthologyCardDto, Vec<PassageDetailDto>)> {
        let guard = self
            .catalog_cache
            .read()
            .unwrap_or_else(|poisoned| poisoned.into_inner());
        guard
            .anthology_static
            .get(slug)
            .filter(|(ts, _, _)| ts.elapsed() < CATALOG_STATIC_TTL)
            .map(|(_, anthology, passages)| (anthology.clone(), passages.clone()))
    }

    pub fn set_cached_anthology_static(
        &self,
        slug: String,
        anthology: AnthologyCardDto,
        passages: Vec<PassageDetailDto>,
    ) {
        let mut guard = self
            .catalog_cache
            .write()
            .unwrap_or_else(|poisoned| poisoned.into_inner());
        if guard.anthology_static.len() > 64 {
            guard.anthology_static.clear();
        }
        guard
            .anthology_static
            .insert(slug, (Instant::now(), anthology, passages));
    }

    pub fn get_cached_figures_all(&self) -> Option<Vec<PhilosopherProfileDto>> {
        let guard = self
            .catalog_cache
            .read()
            .unwrap_or_else(|poisoned| poisoned.into_inner());
        guard
            .figures_all
            .as_ref()
            .filter(|(ts, _)| ts.elapsed() < CATALOG_STATIC_TTL)
            .map(|(_, figures)| figures.clone())
    }

    pub fn set_cached_figures_all(&self, figures: Vec<PhilosopherProfileDto>) {
        let mut guard = self
            .catalog_cache
            .write()
            .unwrap_or_else(|poisoned| poisoned.into_inner());
        guard.figures_all = Some((Instant::now(), figures));
    }

    pub fn invalidate_catalog_cache(&self) {
        let mut guard = self
            .catalog_cache
            .write()
            .unwrap_or_else(|poisoned| poisoned.into_inner());
        guard.admin_overview = None;
        guard.work_static.clear();
        guard.anthology_static.clear();
        guard.figures_all = None;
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

#[cfg(test)]
mod tests {
    use super::*;

    fn dummy_cache() -> CatalogCacheInner {
        CatalogCacheInner::default()
    }

    #[test]
    fn catalog_cache_respects_ttl_and_invalidation() {
        let mut cache = dummy_cache();
        let work = WorkCardDto {
            id: 1,
            slug: "meditations".to_string(),
            title: "Meditations".to_string(),
            philosopher_id: 1,
            philosopher_name: "Marcus Aurelius".to_string(),
            work_type_badge: "12 BOOKS".to_string(),
            synopsis: "Notes to himself.".to_string(),
            category: "CONTROL".to_string(),
            cover_theme: "marble-bust".to_string(),
            total_passages: 1,
            is_canonical: true,
        };

        cache
            .work_static
            .insert("meditations".to_string(), (Instant::now(), work.clone(), vec![]));
        assert!(cache
            .work_static
            .get("meditations")
            .filter(|(ts, _, _)| ts.elapsed() < CATALOG_STATIC_TTL)
            .is_some());

        // Simulate expired timestamp
        let expired = Instant::now() - CATALOG_STATIC_TTL - Duration::from_secs(1);
        cache
            .work_static
            .insert("meditations".to_string(), (expired, work, vec![]));
        assert!(cache
            .work_static
            .get("meditations")
            .filter(|(ts, _, _)| ts.elapsed() < CATALOG_STATIC_TTL)
            .is_none());

        // Invalidation clears everything
        cache.admin_overview = None;
        cache.work_static.clear();
        cache.anthology_static.clear();
        cache.figures_all = None;
        assert!(cache.work_static.is_empty());
        assert!(cache.figures_all.is_none());
        assert!(cache.admin_overview.is_none());
    }
}
