use axum::{
    extract::{Path, Query, State},
    http::HeaderMap,
    Json,
};
use serde::Deserialize;

use crate::{
    auth::{
        escape_like, require_authenticated_user, resolve_optional_user_or_guest,
        stoic_rank_for_streak,
    },
    error::AppError,
    models::{
        common::{fetch_user_header, PassageDetailDto},
        library::{
            AnthologyCardDto, AnthologyReaderResponseDto, LibraryResponseDto, ReadingProgressDto,
            UpdateReadingProgressRequest, WorkCardDto, WorkReaderResponseDto,
        },
    },
    state::AppState,
};

#[derive(Debug, Deserialize)]
pub struct LibraryQuery {
    pub category: Option<String>,
    pub q: Option<String>,
}

#[derive(sqlx::FromRow)]
struct CompletedWorkRow {
    id: u64,
    slug: String,
    title: String,
    philosopher_id: u64,
    philosopher_name: String,
    work_type_badge: String,
    synopsis: String,
    category: String,
    cover_theme: String,
    total_passages: u32,
    is_canonical: bool,
}

pub async fn get_library(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(params): Query<LibraryQuery>,
) -> Result<Json<LibraryResponseDto>, AppError> {
    let (user_id, _) = resolve_optional_user_or_guest(&state.db, &headers).await?;
    let category_filter = params
        .category
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty() && !s.eq_ignore_ascii_case("ALL"))
        .map(|s| s.to_uppercase());

    let search_like = params
        .q
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(|s| format!("%{}%", escape_like(s)));

    let user_fut = fetch_user_header(&state.db, user_id);

    let progress_fut = async {
        sqlx::query!(
            r#"
        SELECT
            urp.work_id,
            w.slug AS work_slug,
            w.title AS work_title,
            ph.name AS philosopher_name,
            urp.current_passage_id,
            pa.section_ref,
            pa.excerpt,
            urp.progress_percent,
            urp.minutes_remaining,
            urp.status
        FROM user_reading_progress urp
        INNER JOIN works w ON w.id = urp.work_id
        INNER JOIN philosophers ph ON ph.id = w.philosopher_id
        INNER JOIN passages pa ON pa.id = urp.current_passage_id
        WHERE urp.user_id = ?
        ORDER BY urp.updated_at DESC
        LIMIT 1
        "#,
            user_id
        )
        .fetch_optional(&state.db)
        .await
        .map_err(AppError::from)
    };

    let works_fut = async {
        sqlx::query!(
            r#"
        SELECT
            w.id,
            w.slug,
            w.title,
            w.philosopher_id,
            ph.name AS philosopher_name,
            w.work_type_badge,
            w.synopsis,
            w.category,
            w.cover_theme,
            w.total_passages,
            w.is_canonical AS "is_canonical: bool"
        FROM works w
        INNER JOIN philosophers ph ON ph.id = w.philosopher_id
        WHERE w.is_canonical = TRUE
          AND (? IS NULL OR w.category = ?)
          AND (? IS NULL OR w.title LIKE ? ESCAPE '\\' OR w.synopsis LIKE ? ESCAPE '\\' OR ph.name LIKE ? ESCAPE '\\')
        ORDER BY w.id ASC
        "#,
            category_filter,
            category_filter,
            search_like,
            search_like,
            search_like,
            search_like
        )
        .fetch_all(&state.db)
        .await
        .map_err(AppError::from)
    };

    let anthology_fut = async {
        sqlx::query!(
            r#"
        SELECT
            id,
            slug,
            title,
            subtitle_meta,
            description,
            icon_key,
            curated_count,
            sort_order
        FROM anthologies
        WHERE (? IS NULL OR title LIKE ? ESCAPE '\\' OR subtitle_meta LIKE ? ESCAPE '\\')
        ORDER BY sort_order ASC, id ASC
        "#,
            search_like,
            search_like,
            search_like
        )
        .fetch_all(&state.db)
        .await
        .map_err(AppError::from)
    };

    let completed_fut = async {
        sqlx::query_as::<_, CompletedWorkRow>(
            r#"
            SELECT
                w.id,
                w.slug,
                w.title,
                w.philosopher_id,
                ph.name AS philosopher_name,
                w.work_type_badge,
                w.synopsis,
                w.category,
                w.cover_theme,
                w.total_passages,
                w.is_canonical
            FROM user_reading_progress urp
            INNER JOIN works w ON w.id = urp.work_id
            INNER JOIN philosophers ph ON ph.id = w.philosopher_id
            WHERE urp.user_id = ? AND urp.status = 'COMPLETED'
            ORDER BY urp.updated_at DESC, w.id ASC
            "#,
        )
        .bind(user_id)
        .fetch_all(&state.db)
        .await
        .map_err(AppError::from)
    };

    let (user, progress_row, works_rows, anthology_rows, completed_rows) = tokio::try_join!(
        user_fut,
        progress_fut,
        works_fut,
        anthology_fut,
        completed_fut
    )?;

    let active_progress = progress_row.map(|p| ReadingProgressDto {
        work_id: p.work_id,
        work_slug: p.work_slug,
        work_title: p.work_title,
        philosopher_name: p.philosopher_name,
        current_passage_id: p.current_passage_id,
        section_ref: p.section_ref,
        excerpt: p.excerpt,
        progress_percent: p.progress_percent,
        minutes_remaining: p.minutes_remaining,
        status: p.status,
    });

    let canonical_works = works_rows
        .into_iter()
        .map(|w| WorkCardDto {
            id: w.id,
            slug: w.slug,
            title: w.title,
            philosopher_id: w.philosopher_id,
            philosopher_name: w.philosopher_name,
            work_type_badge: w.work_type_badge,
            synopsis: w.synopsis,
            category: w.category,
            cover_theme: w.cover_theme,
            total_passages: w.total_passages,
            is_canonical: w.is_canonical,
        })
        .collect();

    let anthologies = anthology_rows
        .into_iter()
        .map(|a| AnthologyCardDto {
            id: a.id,
            slug: a.slug,
            title: a.title,
            subtitle_meta: a.subtitle_meta,
            description: a.description,
            icon_key: a.icon_key,
            curated_count: a.curated_count,
            sort_order: a.sort_order,
        })
        .collect();

    let completed_works = completed_rows
        .into_iter()
        .map(|w| WorkCardDto {
            id: w.id,
            slug: w.slug,
            title: w.title,
            philosopher_id: w.philosopher_id,
            philosopher_name: w.philosopher_name,
            work_type_badge: w.work_type_badge,
            synopsis: w.synopsis,
            category: w.category,
            cover_theme: w.cover_theme,
            total_passages: w.total_passages,
            is_canonical: w.is_canonical,
        })
        .collect();

    Ok(Json(LibraryResponseDto {
        user,
        categories: vec![
            "ALL".to_string(),
            "RESILIENCE".to_string(),
            "MEMENTO MORI".to_string(),
            "CONTROL".to_string(),
            "EQUANIMITY".to_string(),
            "DUTY".to_string(),
            "MINDFULNESS".to_string(),
        ],
        active_progress,
        canonical_works,
        completed_works,
        anthologies,
        random_fragment: None,
    }))
}

pub async fn get_work_reader(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(slug): Path<String>,
) -> Result<Json<WorkReaderResponseDto>, AppError> {
    if let Some((work, passages)) = state.get_cached_work_static(&slug) {
        let (user_id, _) = resolve_optional_user_or_guest(&state.db, &headers).await?;
        #[derive(sqlx::FromRow)]
        struct ProgressRow {
            work_id: u64,
            work_slug: String,
            work_title: String,
            philosopher_name: String,
            current_passage_id: u64,
            section_ref: String,
            excerpt: String,
            progress_percent: u8,
            minutes_remaining: u16,
            status: String,
        }
        let progress_row: Option<ProgressRow> = sqlx::query_as(
            r#"
            SELECT
                urp.work_id,
                w.slug AS work_slug,
                w.title AS work_title,
                ph.name AS philosopher_name,
                urp.current_passage_id,
                pa.section_ref,
                pa.excerpt,
                urp.progress_percent,
                urp.minutes_remaining,
                urp.status
            FROM user_reading_progress urp
            INNER JOIN works w ON w.id = urp.work_id
            INNER JOIN philosophers ph ON ph.id = w.philosopher_id
            INNER JOIN passages pa ON pa.id = urp.current_passage_id
            WHERE urp.user_id = ? AND urp.work_id = ?
            LIMIT 1
            "#,
        )
        .bind(user_id)
        .bind(work.id)
        .fetch_optional(&state.db)
        .await?;

        let active_progress = progress_row.map(|p| ReadingProgressDto {
            work_id: p.work_id,
            work_slug: p.work_slug,
            work_title: p.work_title,
            philosopher_name: p.philosopher_name,
            current_passage_id: p.current_passage_id,
            section_ref: p.section_ref,
            excerpt: p.excerpt,
            progress_percent: p.progress_percent,
            minutes_remaining: p.minutes_remaining,
            status: p.status,
        });

        return Ok(Json(WorkReaderResponseDto {
            work,
            passages,
            active_progress,
        }));
    }

    let user_fut = resolve_optional_user_or_guest(&state.db, &headers);
    let work_fut = async {
        sqlx::query!(
            r#"
        SELECT
            w.id,
            w.slug,
            w.title,
            w.philosopher_id,
            ph.name AS philosopher_name,
            w.work_type_badge,
            w.synopsis,
            w.category,
            w.cover_theme,
            w.total_passages,
            w.is_canonical AS "is_canonical: bool"
        FROM works w
        INNER JOIN philosophers ph ON ph.id = w.philosopher_id
        WHERE w.slug = ?
        LIMIT 1
        "#,
            slug
        )
        .fetch_optional(&state.db)
        .await
        .map_err(AppError::from)
    };

    let ((user_id, _), maybe_work) = tokio::try_join!(user_fut, work_fut)?;

    let work_row = maybe_work
        .ok_or_else(|| AppError::NotFound(format!("Work '{slug}' not found")))?;

    let work = WorkCardDto {
        id: work_row.id,
        slug: work_row.slug,
        title: work_row.title,
        philosopher_id: work_row.philosopher_id,
        philosopher_name: work_row.philosopher_name,
        work_type_badge: work_row.work_type_badge,
        synopsis: work_row.synopsis,
        category: work_row.category,
        cover_theme: work_row.cover_theme,
        total_passages: work_row.total_passages,
        is_canonical: work_row.is_canonical,
    };

    let passages_fut = async {
        sqlx::query!(
            r#"
        SELECT
            pa.id,
            pa.work_id,
            w.title AS work_title,
            ph.name AS philosopher_name,
            pa.section_ref,
            pa.title,
            pa.excerpt,
            pa.body_text,
            pa.estimated_read_minutes,
            pa.audio_duration_seconds,
            pa.category,
            pa.sequence_order,
            pa.is_daily_discourse AS "is_daily_discourse: bool"
        FROM passages pa
        INNER JOIN works w ON w.id = pa.work_id
        INNER JOIN philosophers ph ON ph.id = w.philosopher_id
        WHERE pa.work_id = ?
        ORDER BY pa.sequence_order ASC, pa.id ASC
        "#,
            work.id
        )
        .fetch_all(&state.db)
        .await
        .map_err(AppError::from)
    };

    let progress_fut = async {
        sqlx::query!(
            r#"
        SELECT
            urp.work_id,
            w.slug AS work_slug,
            w.title AS work_title,
            ph.name AS philosopher_name,
            urp.current_passage_id,
            pa.section_ref,
            pa.excerpt,
            urp.progress_percent,
            urp.minutes_remaining,
            urp.status
        FROM user_reading_progress urp
        INNER JOIN works w ON w.id = urp.work_id
        INNER JOIN philosophers ph ON ph.id = w.philosopher_id
        INNER JOIN passages pa ON pa.id = urp.current_passage_id
        WHERE urp.user_id = ? AND urp.work_id = ?
        LIMIT 1
        "#,
            user_id,
            work.id
        )
        .fetch_optional(&state.db)
        .await
        .map_err(AppError::from)
    };

    let (passage_rows, progress_row) = tokio::try_join!(passages_fut, progress_fut)?;

    let passages: Vec<PassageDetailDto> = passage_rows
        .into_iter()
        .map(|pa| PassageDetailDto {
            id: pa.id,
            work_id: pa.work_id,
            work_title: pa.work_title,
            philosopher_name: pa.philosopher_name,
            section_ref: pa.section_ref,
            title: pa.title,
            excerpt: pa.excerpt,
            body_text: pa.body_text,
            estimated_read_minutes: pa.estimated_read_minutes,
            audio_duration_seconds: pa.audio_duration_seconds,
            category: pa.category,
            sequence_order: pa.sequence_order,
            is_daily_discourse: pa.is_daily_discourse,
        })
        .collect();

    let active_progress = progress_row.map(|p| ReadingProgressDto {
        work_id: p.work_id,
        work_slug: p.work_slug,
        work_title: p.work_title,
        philosopher_name: p.philosopher_name,
        current_passage_id: p.current_passage_id,
        section_ref: p.section_ref,
        excerpt: p.excerpt,
        progress_percent: p.progress_percent,
        minutes_remaining: p.minutes_remaining,
        status: p.status,
    });

    state.set_cached_work_static(slug, work.clone(), passages.clone());

    Ok(Json(WorkReaderResponseDto {
        work,
        passages,
        active_progress,
    }))
}

pub async fn get_anthology_reader(
    State(state): State<AppState>,
    Path(slug): Path<String>,
) -> Result<Json<AnthologyReaderResponseDto>, AppError> {
    if let Some((anthology, passages)) = state.get_cached_anthology_static(&slug) {
        return Ok(Json(AnthologyReaderResponseDto {
            anthology,
            passages,
        }));
    }

    let anthology_row = sqlx::query!(
        r#"
        SELECT
            id,
            slug,
            title,
            subtitle_meta,
            description,
            icon_key,
            curated_count,
            sort_order
        FROM anthologies
        WHERE slug = ?
        LIMIT 1
        "#,
        slug
    )
    .fetch_optional(&state.db)
    .await?
    .ok_or_else(|| AppError::NotFound(format!("Anthology '{slug}' not found")))?;

    let anthology = AnthologyCardDto {
        id: anthology_row.id,
        slug: anthology_row.slug,
        title: anthology_row.title,
        subtitle_meta: anthology_row.subtitle_meta,
        description: anthology_row.description,
        icon_key: anthology_row.icon_key,
        curated_count: anthology_row.curated_count,
        sort_order: anthology_row.sort_order,
    };

    let passage_rows = sqlx::query!(
        r#"
        SELECT
            pa.id,
            pa.work_id,
            w.title AS work_title,
            ph.name AS philosopher_name,
            pa.section_ref,
            pa.title,
            pa.excerpt,
            pa.body_text,
            pa.estimated_read_minutes,
            pa.audio_duration_seconds,
            pa.category,
            pa.sequence_order,
            pa.is_daily_discourse AS "is_daily_discourse: bool"
        FROM anthology_passages ap
        INNER JOIN passages pa ON pa.id = ap.passage_id
        INNER JOIN works w ON w.id = pa.work_id
        INNER JOIN philosophers ph ON ph.id = w.philosopher_id
        WHERE ap.anthology_id = ?
        ORDER BY ap.step_order ASC, pa.id ASC
        "#,
        anthology.id
    )
    .fetch_all(&state.db)
    .await?;

    let passages: Vec<PassageDetailDto> = passage_rows
        .into_iter()
        .map(|pa| PassageDetailDto {
            id: pa.id,
            work_id: pa.work_id,
            work_title: pa.work_title,
            philosopher_name: pa.philosopher_name,
            section_ref: pa.section_ref,
            title: pa.title,
            excerpt: pa.excerpt,
            body_text: pa.body_text,
            estimated_read_minutes: pa.estimated_read_minutes,
            audio_duration_seconds: pa.audio_duration_seconds,
            category: pa.category,
            sequence_order: pa.sequence_order,
            is_daily_discourse: pa.is_daily_discourse,
        })
        .collect();

    state.set_cached_anthology_static(slug, anthology.clone(), passages.clone());

    Ok(Json(AnthologyReaderResponseDto {
        anthology,
        passages,
    }))
}

pub async fn update_reading_progress(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<UpdateReadingProgressRequest>,
) -> Result<Json<ReadingProgressDto>, AppError> {
    if payload.progress_percent > 100 {
        return Err(AppError::BadRequest(
            "progressPercent must be between 0 and 100".to_string(),
        ));
    }

    let user_id = require_authenticated_user(&state.db, &headers).await?;
    let status = if payload.progress_percent >= 100 {
        "COMPLETED".to_string()
    } else {
        "IN_PROGRESS".to_string()
    };
    let minutes_remaining = if payload.progress_percent >= 100 {
        0
    } else {
        payload.minutes_remaining
    };

    let mut tx = state.db.begin().await?;

    let passage_check = sqlx::query!(
        r#"
        SELECT id
        FROM passages
        WHERE id = ? AND work_id = ?
        LIMIT 1
        "#,
        payload.current_passage_id,
        payload.work_id
    )
    .fetch_optional(&mut *tx)
    .await?;

    if passage_check.is_none() {
        return Err(AppError::NotFound(format!(
            "Passage {} for work {} not found",
            payload.current_passage_id, payload.work_id
        )));
    }

    sqlx::query!(
        r#"
        INSERT INTO user_reading_progress (
            user_id,
            work_id,
            current_passage_id,
            progress_percent,
            minutes_remaining,
            status
        )
        VALUES (?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
            current_passage_id = ?,
            progress_percent = ?,
            minutes_remaining = ?,
            status = ?
        "#,
        user_id,
        payload.work_id,
        payload.current_passage_id,
        payload.progress_percent,
        minutes_remaining,
        status,
        payload.current_passage_id,
        payload.progress_percent,
        minutes_remaining,
        status
    )
    .execute(&mut *tx)
    .await?;

    let updated = sqlx::query!(
        r#"
        SELECT
            urp.work_id,
            w.slug AS work_slug,
            w.title AS work_title,
            ph.name AS philosopher_name,
            urp.current_passage_id,
            pa.section_ref,
            pa.excerpt,
            urp.progress_percent,
            urp.minutes_remaining,
            urp.status
        FROM user_reading_progress urp
        INNER JOIN works w ON w.id = urp.work_id
        INNER JOIN philosophers ph ON ph.id = w.philosopher_id
        INNER JOIN passages pa ON pa.id = urp.current_passage_id
        WHERE urp.user_id = ? AND urp.work_id = ?
        LIMIT 1
        "#,
        user_id,
        payload.work_id
    )
    .fetch_one(&mut *tx)
    .await?;

    if status == "COMPLETED" {
        let user_streak: Option<(u32, u32, Option<chrono::NaiveDate>)> = sqlx::query_as(
            "SELECT current_streak_days, longest_streak_days, last_active_date FROM users WHERE id = ? FOR UPDATE",
        )
        .bind(user_id)
        .fetch_optional(&mut *tx)
        .await?;

        if let Some((current_streak, longest_streak, last_active_date)) = user_streak {
            let today = chrono::Utc::now().date_naive();
            let yesterday = today.pred_opt().unwrap_or(today);
            let new_streak = match last_active_date {
                Some(d) if d >= today => current_streak.max(1),
                Some(d) if d == yesterday => current_streak.saturating_add(1),
                _ => 1,
            };
            let new_longest = longest_streak.max(new_streak);
            let new_badge = stoic_rank_for_streak(new_streak);

            sqlx::query(
                "UPDATE users SET current_streak_days = ?, longest_streak_days = ?, last_active_date = ?, stoic_state_badge = ? WHERE id = ?",
            )
            .bind(new_streak)
            .bind(new_longest)
            .bind(today)
            .bind(new_badge)
            .bind(user_id)
            .execute(&mut *tx)
            .await?;
        }
    }

    tx.commit().await?;

    Ok(Json(ReadingProgressDto {
        work_id: updated.work_id,
        work_slug: updated.work_slug,
        work_title: updated.work_title,
        philosopher_name: updated.philosopher_name,
        current_passage_id: updated.current_passage_id,
        section_ref: updated.section_ref,
        excerpt: updated.excerpt,
        progress_percent: updated.progress_percent,
        minutes_remaining: updated.minutes_remaining,
        status: updated.status,
    }))
}

pub async fn get_random_fragment(
    State(state): State<AppState>,
) -> Result<Json<PassageDetailDto>, AppError> {
    let fragment = sqlx::query!(
        r#"
        SELECT
            pa.id,
            pa.work_id,
            w.title AS work_title,
            ph.name AS philosopher_name,
            pa.section_ref,
            pa.title,
            pa.excerpt,
            pa.body_text,
            pa.estimated_read_minutes,
            pa.audio_duration_seconds,
            pa.category,
            pa.sequence_order,
            pa.is_daily_discourse AS "is_daily_discourse: bool"
        FROM passages pa
        INNER JOIN works w ON w.id = pa.work_id
        INNER JOIN philosophers ph ON ph.id = w.philosopher_id
        ORDER BY RAND()
        LIMIT 1
        "#
    )
    .fetch_optional(&state.db)
    .await?
    .ok_or_else(|| AppError::NotFound("No passages found".to_string()))?;

    Ok(Json(PassageDetailDto {
        id: fragment.id,
        work_id: fragment.work_id,
        work_title: fragment.work_title,
        philosopher_name: fragment.philosopher_name,
        section_ref: fragment.section_ref,
        title: fragment.title,
        excerpt: fragment.excerpt,
        body_text: fragment.body_text,
        estimated_read_minutes: fragment.estimated_read_minutes,
        audio_duration_seconds: fragment.audio_duration_seconds,
        category: fragment.category,
        sequence_order: fragment.sequence_order,
        is_daily_discourse: fragment.is_daily_discourse,
    }))
}
