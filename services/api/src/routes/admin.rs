use std::collections::{HashMap, HashSet};

use axum::{
    extract::{Extension, Path, State},
    Json,
};
use chrono::{Duration, NaiveDate, Utc};
use sqlx::MySqlPool;

use crate::{
    audit::{record_audit_log, AdminActor},
    error::{map_db_error, AppError},
    models::{
        admin::{
            AdminDashboardResponseDto, AdminMetricsDto, AdminTagDto, AuditLogEntryDto,
            CreateTagRequest, DailyCurationDto, DeleteResponseDto, PublishStagedResponseDto,
            StageChangeRequest, StagedChangeDto, UpsertAnthologyRequest, UpsertCurationRequest,
            UpsertPassageRequest, UpsertPhilosopherRequest, UpsertQuoteRequest, UpsertWorkRequest,
        },
        common::{PassageDetailDto, QuoteDto, TagDto},
        figures::PhilosopherProfileDto,
        library::{AnthologyCardDto, WorkCardDto},
    },
    state::AppState,
};

fn validate_virtue(virtue: &str) -> Result<String, AppError> {
    let upper = virtue.trim().to_uppercase();
    if !matches!(
        upper.as_str(),
        "WISDOM" | "COURAGE" | "JUSTICE" | "TEMPERANCE"
    ) {
        return Err(AppError::BadRequest(
            "virtue must be WISDOM, COURAGE, JUSTICE, or TEMPERANCE".to_string(),
        ));
    }
    Ok(upper)
}

fn validate_status(status: &str) -> Result<String, AppError> {
    let upper = status.trim().to_uppercase();
    if !matches!(upper.as_str(), "PUBLISHED" | "SCHEDULED" | "DRAFT") {
        return Err(AppError::BadRequest(
            "status must be PUBLISHED, SCHEDULED, or DRAFT".to_string(),
        ));
    }
    Ok(upper)
}

fn validate_work_category(category: &str) -> Result<String, AppError> {
    let upper = category.trim().to_uppercase();
    if !matches!(
        upper.as_str(),
        "RESILIENCE" | "MEMENTO MORI" | "CONTROL" | "EQUANIMITY" | "DUTY" | "MINDFULNESS"
    ) {
        return Err(AppError::BadRequest(
            "category must be RESILIENCE, MEMENTO MORI, CONTROL, EQUANIMITY, DUTY, or MINDFULNESS"
                .to_string(),
        ));
    }
    Ok(upper)
}

fn default_greek_for_virtue(virtue: &str) -> &'static str {
    match virtue {
        "WISDOM" => "Phronesis",
        "COURAGE" => "Andreia",
        "JUSTICE" => "Dikaiosyne",
        _ => "Sophrosyne",
    }
}

fn require_trimmed(value: &str, field: &str, max_chars: usize) -> Result<String, AppError> {
    let trimmed = value.trim().to_string();
    if trimmed.is_empty() {
        return Err(AppError::BadRequest(format!("{field} is required")));
    }
    if trimmed.chars().count() > max_chars {
        return Err(AppError::BadRequest(format!(
            "{field} must be at most {max_chars} characters"
        )));
    }
    Ok(trimmed)
}

fn optional_trimmed(
    value: Option<&str>,
    field: &str,
    max_chars: usize,
) -> Result<Option<String>, AppError> {
    let Some(raw) = value else {
        return Ok(None);
    };
    let trimmed = raw.trim().to_string();
    if trimmed.is_empty() {
        return Ok(None);
    }
    if trimmed.chars().count() > max_chars {
        return Err(AppError::BadRequest(format!(
            "{field} must be at most {max_chars} characters"
        )));
    }
    Ok(Some(trimmed))
}

fn slugify(input: &str) -> String {
    let mut out = String::new();
    let mut prev_dash = false;
    for ch in input.trim().to_lowercase().chars() {
        if ch.is_ascii_alphanumeric() {
            out.push(ch);
            prev_dash = false;
        } else if !prev_dash && !out.is_empty() {
            out.push('-');
            prev_dash = true;
        }
    }
    out.trim_end_matches('-').to_string()
}

fn require_slug(raw_slug: &str, fallback_title: &str, max_len: usize) -> Result<String, AppError> {
    let candidate = if raw_slug.trim().is_empty() {
        slugify(fallback_title)
    } else {
        slugify(raw_slug)
    };
    if candidate.is_empty() {
        return Err(AppError::BadRequest(
            "Slug must contain ASCII letters or digits".to_string(),
        ));
    }
    Ok(candidate.chars().take(max_len).collect())
}

async fn verify_work_matches_philosopher(
    db: &MySqlPool,
    work_id: Option<u64>,
    philosopher_id: u64,
) -> Result<(), AppError> {
    let Some(wid) = work_id else {
        return Ok(());
    };
    let row = sqlx::query!(r#"SELECT philosopher_id FROM works WHERE id = ? LIMIT 1"#, wid)
        .fetch_optional(db)
        .await?
        .ok_or_else(|| AppError::BadRequest(format!("Work {wid} does not exist")))?;

    if row.philosopher_id != philosopher_id {
        return Err(AppError::BadRequest(
            "Selected work does not belong to the selected philosopher".to_string(),
        ));
    }
    Ok(())
}

async fn sync_archive_display_counts(db: &MySqlPool) -> Result<(), AppError> {
    sqlx::query!(
        r#"
        UPDATE works w
        SET w.total_passages = (
            SELECT COUNT(*) FROM passages pa WHERE pa.work_id = w.id
        )
        "#
    )
    .execute(db)
    .await?;

    sqlx::query!(
        r#"
        UPDATE philosophers ph
        SET
            ph.books_display_count = (SELECT COUNT(*) FROM works w WHERE w.philosopher_id = ph.id),
            ph.passages_display_count = (
                SELECT COUNT(*) FROM passages pa
                INNER JOIN works w ON w.id = pa.work_id
                WHERE w.philosopher_id = ph.id
            ),
            ph.quotes_display_count = (SELECT COUNT(*) FROM quotes q WHERE q.philosopher_id = ph.id)
        "#
    )
    .execute(db)
    .await?;

    Ok(())
}

pub async fn get_admin_overview(
    State(state): State<AppState>,
) -> Result<Json<AdminDashboardResponseDto>, AppError> {
    if let Some(cached) = state.get_cached_admin_overview() {
        return Ok(Json(cached));
    }

    let today = Utc::now().date_naive();

    let curations_fut = async {
        sqlx::query!(
            r#"
        SELECT
            dc.id,
            dc.day_number,
            dc.publish_date,
            dc.virtue,
            dc.virtue_greek,
            dc.philosopher_id,
            p.name AS philosopher_name,
            dc.work_id,
            dc.source_citation,
            dc.axiom_text,
            dc.discourse_title,
            dc.discourse_body,
            dc.estimated_read_minutes,
            dc.status
        FROM daily_curations dc
        INNER JOIN philosophers p ON p.id = dc.philosopher_id
        ORDER BY dc.publish_date ASC, dc.day_number ASC
        "#
        )
        .fetch_all(&state.db)
        .await
        .map_err(AppError::from)
    };

    let philosophers_fut = async {
        sqlx::query!(
            r#"
        SELECT
            id,
            slug,
            name,
            short_name,
            role_epithet,
            era,
            era_label,
            origin_city,
            lifespan,
            sort_year,
            bio,
            core_focus,
            spotlight_quote,
            spotlight_quote_ref,
            masterpiece_label,
            masterpiece_title,
            masterpiece_meta,
            avatar_url,
            books_display_count,
            passages_display_count,
            quotes_display_count,
            is_spotlight AS "is_spotlight: bool"
        FROM philosophers
        ORDER BY sort_year ASC, id ASC
        "#
        )
        .fetch_all(&state.db)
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
        ORDER BY w.id ASC
        "#
        )
        .fetch_all(&state.db)
        .await
        .map_err(AppError::from)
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
        ORDER BY pa.work_id ASC, pa.sequence_order ASC, pa.id ASC
        "#
        )
        .fetch_all(&state.db)
        .await
        .map_err(AppError::from)
    };

    let quote_tags_fut = async {
        sqlx::query!(
            r#"
        SELECT qt.quote_id, t.id, t.slug, t.name, t.category
        FROM quote_tags qt
        INNER JOIN tags t ON t.id = qt.tag_id
        ORDER BY t.id ASC
        "#
        )
        .fetch_all(&state.db)
        .await
        .map_err(AppError::from)
    };

    let quotes_fut = async {
        sqlx::query!(
            r#"
        SELECT
            q.id,
            q.philosopher_id,
            q.work_id,
            p.slug AS philosopher_slug,
            p.name AS philosopher_name,
            p.short_name AS philosopher_short_name,
            q.citation,
            q.source_subtitle,
            q.body,
            q.virtue,
            q.virtue_greek,
            q.audio_duration_seconds,
            q.favorites_count,
            q.is_editors_axiom AS "is_editors_axiom: bool"
        FROM quotes q
        INNER JOIN philosophers p ON p.id = q.philosopher_id
        ORDER BY q.id DESC
        "#
        )
        .fetch_all(&state.db)
        .await
        .map_err(AppError::from)
    };

    let anthologies_fut = async {
        sqlx::query!(
            r#"
        SELECT id, slug, title, subtitle_meta, description, icon_key, curated_count, sort_order
        FROM anthologies
        ORDER BY sort_order ASC, id ASC
        "#
        )
        .fetch_all(&state.db)
        .await
        .map_err(AppError::from)
    };

    let tags_fut = async {
        sqlx::query!(
            r#"
        SELECT
            t.id,
            t.slug,
            t.name,
            t.category,
            COUNT(qt.quote_id) AS "usage_count!: i64"
        FROM tags t
        LEFT JOIN quote_tags qt ON qt.tag_id = t.id
        GROUP BY t.id, t.slug, t.name, t.category
        ORDER BY t.id ASC
        "#
        )
        .fetch_all(&state.db)
        .await
        .map_err(AppError::from)
    };

    let (
        curation_rows,
        philosopher_rows,
        work_rows,
        passage_rows,
        quote_tag_rows,
        quote_rows,
        anthology_rows,
        tag_rows,
    ) = tokio::try_join!(
        curations_fut,
        philosophers_fut,
        works_fut,
        passages_fut,
        quote_tags_fut,
        quotes_fut,
        anthologies_fut,
        tags_fut
    )?;

    let mut scheduled_days_ahead = 0u32;
    let mut occupied_dates: HashSet<NaiveDate> = HashSet::new();

    let curations: Vec<DailyCurationDto> = curation_rows
        .into_iter()
        .map(|row| {
            occupied_dates.insert(row.publish_date);
            if (row.status == "PUBLISHED" || row.status == "SCHEDULED") && row.publish_date >= today {
                scheduled_days_ahead += 1;
            }
            DailyCurationDto {
                id: row.id,
                day_number: row.day_number,
                publish_date: row.publish_date.format("%Y-%m-%d").to_string(),
                virtue: row.virtue,
                virtue_greek: row.virtue_greek,
                philosopher_id: row.philosopher_id,
                philosopher_name: row.philosopher_name,
                work_id: row.work_id,
                source_citation: row.source_citation,
                axiom_text: row.axiom_text,
                discourse_title: row.discourse_title,
                discourse_body: row.discourse_body,
                estimated_read_minutes: row.estimated_read_minutes,
                status: row.status,
            }
        })
        .collect();

    let mut next_empty = today;
    while occupied_dates.contains(&next_empty) {
        next_empty += Duration::days(1);
    }

    let philosophers: Vec<PhilosopherProfileDto> = philosopher_rows
        .into_iter()
        .map(|p| PhilosopherProfileDto {
            id: p.id,
            slug: p.slug,
            name: p.name,
            short_name: p.short_name,
            role_epithet: p.role_epithet,
            era: p.era,
            era_label: p.era_label,
            origin_city: p.origin_city,
            lifespan: p.lifespan,
            sort_year: p.sort_year,
            bio: p.bio,
            core_focus: p.core_focus,
            spotlight_quote: p.spotlight_quote,
            spotlight_quote_ref: p.spotlight_quote_ref,
            masterpiece_label: p.masterpiece_label,
            masterpiece_title: p.masterpiece_title,
            masterpiece_meta: p.masterpiece_meta,
            avatar_url: p.avatar_url,
            books_display_count: p.books_display_count,
            passages_display_count: p.passages_display_count,
            quotes_display_count: p.quotes_display_count,
            is_spotlight: p.is_spotlight,
        })
        .collect();

    let works: Vec<WorkCardDto> = work_rows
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

    let mut tags_by_quote: HashMap<u64, Vec<TagDto>> = HashMap::new();
    for row in quote_tag_rows {
        tags_by_quote.entry(row.quote_id).or_default().push(TagDto {
            id: row.id,
            slug: row.slug,
            name: row.name,
            category: row.category,
        });
    }

    let quotes: Vec<QuoteDto> = quote_rows
        .into_iter()
        .map(|q| {
            let q_tags = tags_by_quote.remove(&q.id).unwrap_or_default();
            QuoteDto {
                id: q.id,
                philosopher_id: q.philosopher_id,
                work_id: q.work_id,
                philosopher_slug: q.philosopher_slug,
                philosopher_name: q.philosopher_name,
                philosopher_short_name: q.philosopher_short_name,
                citation: q.citation,
                source_subtitle: q.source_subtitle,
                body: q.body,
                virtue: q.virtue,
                virtue_greek: q.virtue_greek,
                audio_duration_seconds: q.audio_duration_seconds,
                favorites_count: q.favorites_count,
                is_editors_axiom: q.is_editors_axiom,
                is_bookmarked: false,
                tags: q_tags,
            }
        })
        .collect();

    let anthologies: Vec<AnthologyCardDto> = anthology_rows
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

    let tags: Vec<AdminTagDto> = tag_rows
        .into_iter()
        .map(|t| AdminTagDto {
            id: t.id,
            slug: t.slug,
            name: t.name,
            category: t.category,
            usage_count: t.usage_count.max(0) as u32,
        })
        .collect();

    let metrics = AdminMetricsDto {
        scheduled_days_ahead,
        next_empty_date: next_empty.format("%Y-%m-%d").to_string(),
        total_quotes: quotes.len() as u32,
        total_philosophers: philosophers.len() as u32,
        total_passages: passages.len() as u32,
        total_works: works.len() as u32,
        active_anthologies: anthologies.len() as u32,
        total_tags: tags.len() as u32,
    };

    let response = AdminDashboardResponseDto {
        metrics,
        curations,
        philosophers,
        works,
        passages,
        quotes,
        anthologies,
        tags,
    };
    state.set_cached_admin_overview(response.clone());
    Ok(Json(response))
}

async fn fetch_curation_by_id(db: &MySqlPool, id: u64) -> Result<DailyCurationDto, AppError> {
    let row = sqlx::query!(
        r#"
        SELECT
            dc.id,
            dc.day_number,
            dc.publish_date,
            dc.virtue,
            dc.virtue_greek,
            dc.philosopher_id,
            p.name AS philosopher_name,
            dc.work_id,
            dc.source_citation,
            dc.axiom_text,
            dc.discourse_title,
            dc.discourse_body,
            dc.estimated_read_minutes,
            dc.status
        FROM daily_curations dc
        INNER JOIN philosophers p ON p.id = dc.philosopher_id
        WHERE dc.id = ?
        LIMIT 1
        "#,
        id
    )
    .fetch_optional(db)
    .await?
    .ok_or_else(|| AppError::NotFound(format!("Curation {id} not found")))?;

    Ok(DailyCurationDto {
        id: row.id,
        day_number: row.day_number,
        publish_date: row.publish_date.format("%Y-%m-%d").to_string(),
        virtue: row.virtue,
        virtue_greek: row.virtue_greek,
        philosopher_id: row.philosopher_id,
        philosopher_name: row.philosopher_name,
        work_id: row.work_id,
        source_citation: row.source_citation,
        axiom_text: row.axiom_text,
        discourse_title: row.discourse_title,
        discourse_body: row.discourse_body,
        estimated_read_minutes: row.estimated_read_minutes,
        status: row.status,
    })
}

pub async fn create_curation(
    State(state): State<AppState>,
    Extension(actor): Extension<AdminActor>,
    Json(payload): Json<UpsertCurationRequest>,
) -> Result<Json<DailyCurationDto>, AppError> {
    let publish_date = NaiveDate::parse_from_str(payload.publish_date.trim(), "%Y-%m-%d")
        .map_err(|_| AppError::BadRequest("publishDate must be YYYY-MM-DD".to_string()))?;
    let virtue = validate_virtue(&payload.virtue)?;
    let status = validate_status(&payload.status)?;
    let source_citation = require_trimmed(&payload.source_citation, "sourceCitation", 160)?;
    let axiom_text = require_trimmed(&payload.axiom_text, "axiomText", 4000)?;
    let discourse_title = require_trimmed(&payload.discourse_title, "discourseTitle", 200)?;
    let discourse_body = require_trimmed(&payload.discourse_body, "discourseBody", 65000)?;
    let virtue_greek = if payload.virtue_greek.trim().is_empty() {
        default_greek_for_virtue(&virtue).to_string()
    } else {
        require_trimmed(&payload.virtue_greek, "virtueGreek", 64)?
    };

    verify_work_matches_philosopher(&state.db, payload.work_id, payload.philosopher_id).await?;

    let res = sqlx::query!(
        r#"
        INSERT INTO daily_curations (
            day_number, publish_date, virtue, virtue_greek,
            philosopher_id, work_id, source_citation, axiom_text,
            discourse_title, discourse_body, estimated_read_minutes, status
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        "#,
        payload.day_number,
        publish_date,
        virtue,
        virtue_greek,
        payload.philosopher_id,
        payload.work_id,
        source_citation,
        axiom_text,
        discourse_title,
        discourse_body,
        payload.estimated_read_minutes.clamp(1, 240),
        status
    )
    .execute(&state.db)
    .await
    .map_err(|err| map_db_error(err, "A curation for that publish date already exists"))?;

    let created = fetch_curation_by_id(&state.db, res.last_insert_id()).await?;
    record_audit_log(
        &state.db,
        Some(actor.user_id),
        &actor.label,
        "CREATE",
        "CONTENT",
        Some("CURATION"),
        Some(created.id),
        &format!("Created Day {} curation ({})", created.day_number, created.publish_date),
        Some(&created.discourse_title),
    )
    .await;
    state.invalidate_catalog_cache();
    Ok(Json(created))
}

pub async fn update_curation(
    State(state): State<AppState>,
    Extension(actor): Extension<AdminActor>,
    Path(id): Path<u64>,
    Json(payload): Json<UpsertCurationRequest>,
) -> Result<Json<DailyCurationDto>, AppError> {
    let publish_date = NaiveDate::parse_from_str(payload.publish_date.trim(), "%Y-%m-%d")
        .map_err(|_| AppError::BadRequest("publishDate must be YYYY-MM-DD".to_string()))?;
    let virtue = validate_virtue(&payload.virtue)?;
    let status = validate_status(&payload.status)?;
    let source_citation = require_trimmed(&payload.source_citation, "sourceCitation", 160)?;
    let axiom_text = require_trimmed(&payload.axiom_text, "axiomText", 4000)?;
    let discourse_title = require_trimmed(&payload.discourse_title, "discourseTitle", 200)?;
    let discourse_body = require_trimmed(&payload.discourse_body, "discourseBody", 65000)?;
    let virtue_greek = if payload.virtue_greek.trim().is_empty() {
        default_greek_for_virtue(&virtue).to_string()
    } else {
        require_trimmed(&payload.virtue_greek, "virtueGreek", 64)?
    };

    verify_work_matches_philosopher(&state.db, payload.work_id, payload.philosopher_id).await?;

    let exists = sqlx::query!(r#"SELECT id FROM daily_curations WHERE id = ? LIMIT 1"#, id)
        .fetch_optional(&state.db)
        .await?;
    if exists.is_none() {
        return Err(AppError::NotFound(format!("Curation {id} not found")));
    }

    sqlx::query!(
        r#"
        UPDATE daily_curations
        SET day_number = ?,
            publish_date = ?,
            virtue = ?,
            virtue_greek = ?,
            philosopher_id = ?,
            work_id = ?,
            source_citation = ?,
            axiom_text = ?,
            discourse_title = ?,
            discourse_body = ?,
            estimated_read_minutes = ?,
            status = ?
        WHERE id = ?
        "#,
        payload.day_number,
        publish_date,
        virtue,
        virtue_greek,
        payload.philosopher_id,
        payload.work_id,
        source_citation,
        axiom_text,
        discourse_title,
        discourse_body,
        payload.estimated_read_minutes.clamp(1, 240),
        status,
        id
    )
    .execute(&state.db)
    .await
    .map_err(|err| map_db_error(err, "A curation for that publish date already exists"))?;

    let updated = fetch_curation_by_id(&state.db, id).await?;
    record_audit_log(
        &state.db,
        Some(actor.user_id),
        &actor.label,
        "UPDATE",
        "CONTENT",
        Some("CURATION"),
        Some(id),
        &format!("Updated Day {} curation ({})", updated.day_number, updated.status),
        Some(&updated.discourse_title),
    )
    .await;
    state.invalidate_catalog_cache();
    Ok(Json(updated))
}

pub async fn delete_curation(
    State(state): State<AppState>,
    Extension(actor): Extension<AdminActor>,
    Path(id): Path<u64>,
) -> Result<Json<DeleteResponseDto>, AppError> {
    let res = sqlx::query!(r#"DELETE FROM daily_curations WHERE id = ?"#, id)
        .execute(&state.db)
        .await?;
    if res.rows_affected() == 0 {
        return Err(AppError::NotFound(format!("Curation {id} not found")));
    }
    record_audit_log(
        &state.db,
        Some(actor.user_id),
        &actor.label,
        "DELETE",
        "CONTENT",
        Some("CURATION"),
        Some(id),
        &format!("Deleted curation #{id}"),
        None,
    )
    .await;
    state.invalidate_catalog_cache();
    Ok(Json(DeleteResponseDto { ok: true }))
}

async fn fetch_work_by_id(db: &MySqlPool, id: u64) -> Result<WorkCardDto, AppError> {
    let w = sqlx::query!(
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
        WHERE w.id = ?
        LIMIT 1
        "#,
        id
    )
    .fetch_optional(db)
    .await?
    .ok_or_else(|| AppError::NotFound(format!("Work {id} not found")))?;

    Ok(WorkCardDto {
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
}

pub async fn create_work(
    State(state): State<AppState>,
    Extension(actor): Extension<AdminActor>,
    Json(payload): Json<UpsertWorkRequest>,
) -> Result<Json<WorkCardDto>, AppError> {
    let title = require_trimmed(&payload.title, "title", 180)?;
    let slug = require_slug(&payload.slug, &title, 100)?;
    let work_type_badge = require_trimmed(&payload.work_type_badge, "workTypeBadge", 48)?;
    let synopsis = require_trimmed(&payload.synopsis, "synopsis", 4000)?;
    let category = validate_work_category(&payload.category)?;
    let cover_theme = require_trimmed(&payload.cover_theme, "coverTheme", 48)?;

    let res = sqlx::query!(
        r#"
        INSERT INTO works (
            philosopher_id, slug, title, work_type_badge,
            synopsis, category, cover_theme, total_passages, is_canonical
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)
        "#,
        payload.philosopher_id,
        slug,
        title,
        work_type_badge,
        synopsis,
        category,
        cover_theme,
        payload.is_canonical
    )
    .execute(&state.db)
    .await
    .map_err(|err| map_db_error(err, "A work with that slug already exists"))?;

    sync_archive_display_counts(&state.db).await?;
    let created = fetch_work_by_id(&state.db, res.last_insert_id()).await?;
    record_audit_log(
        &state.db,
        Some(actor.user_id),
        &actor.label,
        "CREATE",
        "CONTENT",
        Some("WORK"),
        Some(created.id),
        &format!("Created work '{}'", created.title),
        None,
    )
    .await;
    state.invalidate_catalog_cache();
    Ok(Json(created))
}

pub async fn update_work(
    State(state): State<AppState>,
    Extension(actor): Extension<AdminActor>,
    Path(id): Path<u64>,
    Json(payload): Json<UpsertWorkRequest>,
) -> Result<Json<WorkCardDto>, AppError> {
    let title = require_trimmed(&payload.title, "title", 180)?;
    let slug = require_slug(&payload.slug, &title, 100)?;
    let work_type_badge = require_trimmed(&payload.work_type_badge, "workTypeBadge", 48)?;
    let synopsis = require_trimmed(&payload.synopsis, "synopsis", 4000)?;
    let category = validate_work_category(&payload.category)?;
    let cover_theme = require_trimmed(&payload.cover_theme, "coverTheme", 48)?;

    let exists = sqlx::query!(r#"SELECT id FROM works WHERE id = ? LIMIT 1"#, id)
        .fetch_optional(&state.db)
        .await?;
    if exists.is_none() {
        return Err(AppError::NotFound(format!("Work {id} not found")));
    }

    sqlx::query!(
        r#"
        UPDATE works
        SET philosopher_id = ?,
            slug = ?,
            title = ?,
            work_type_badge = ?,
            synopsis = ?,
            category = ?,
            cover_theme = ?,
            is_canonical = ?
        WHERE id = ?
        "#,
        payload.philosopher_id,
        slug,
        title,
        work_type_badge,
        synopsis,
        category,
        cover_theme,
        payload.is_canonical,
        id
    )
    .execute(&state.db)
    .await
    .map_err(|err| map_db_error(err, "A work with that slug already exists"))?;

    sync_archive_display_counts(&state.db).await?;
    let updated = fetch_work_by_id(&state.db, id).await?;
    record_audit_log(
        &state.db,
        Some(actor.user_id),
        &actor.label,
        "UPDATE",
        "CONTENT",
        Some("WORK"),
        Some(id),
        &format!("Updated work '{}'", updated.title),
        None,
    )
    .await;
    state.invalidate_catalog_cache();
    Ok(Json(updated))
}

pub async fn delete_work(
    State(state): State<AppState>,
    Extension(actor): Extension<AdminActor>,
    Path(id): Path<u64>,
) -> Result<Json<DeleteResponseDto>, AppError> {
    let res = sqlx::query!(r#"DELETE FROM works WHERE id = ?"#, id)
        .execute(&state.db)
        .await?;
    if res.rows_affected() == 0 {
        return Err(AppError::NotFound(format!("Work {id} not found")));
    }
    sync_archive_display_counts(&state.db).await?;
    record_audit_log(
        &state.db,
        Some(actor.user_id),
        &actor.label,
        "DELETE",
        "CONTENT",
        Some("WORK"),
        Some(id),
        &format!("Deleted work #{id}"),
        None,
    )
    .await;
    state.invalidate_catalog_cache();
    Ok(Json(DeleteResponseDto { ok: true }))
}

pub async fn create_quote(
    State(state): State<AppState>,
    Extension(actor): Extension<AdminActor>,
    Json(payload): Json<UpsertQuoteRequest>,
) -> Result<Json<QuoteDto>, AppError> {
    let virtue = validate_virtue(&payload.virtue)?;
    let citation = require_trimmed(&payload.citation, "citation", 120)?;
    let source_subtitle =
        optional_trimmed(payload.source_subtitle.as_deref(), "sourceSubtitle", 120)?;
    let body = require_trimmed(&payload.body, "body", 4000)?;
    let virtue_greek = if payload.virtue_greek.trim().is_empty() {
        default_greek_for_virtue(&virtue).to_string()
    } else {
        require_trimmed(&payload.virtue_greek, "virtueGreek", 64)?
    };
    if payload.tag_ids.len() > 20 {
        return Err(AppError::BadRequest(
            "A quote may have at most 20 tags".to_string(),
        ));
    }

    verify_work_matches_philosopher(&state.db, payload.work_id, payload.philosopher_id).await?;

    let mut tx = state.db.begin().await?;
    let res = sqlx::query!(
        r#"
        INSERT INTO quotes (
            philosopher_id, work_id, citation, source_subtitle,
            body, virtue, virtue_greek, is_editors_axiom
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        "#,
        payload.philosopher_id,
        payload.work_id,
        citation,
        source_subtitle,
        body,
        virtue,
        virtue_greek,
        payload.is_editors_axiom
    )
    .execute(&mut *tx)
    .await
    .map_err(|err| map_db_error(err, "Duplicate quote"))?;

    let quote_id = res.last_insert_id();
    for tag_id in payload.tag_ids {
        sqlx::query!(
            r#"INSERT IGNORE INTO quote_tags (quote_id, tag_id) VALUES (?, ?)"#,
            quote_id,
            tag_id
        )
        .execute(&mut *tx)
        .await
        .map_err(|err| map_db_error(err, "Invalid tag reference"))?;
    }
    tx.commit().await?;

    sync_archive_display_counts(&state.db).await?;
    let created = fetch_quote_by_id(&state.db, quote_id).await?;
    record_audit_log(
        &state.db,
        Some(actor.user_id),
        &actor.label,
        "CREATE",
        "CONTENT",
        Some("QUOTE"),
        Some(created.id),
        &format!("Created quote ({})", created.citation),
        None,
    )
    .await;
    state.invalidate_catalog_cache();
    Ok(Json(created))
}

pub async fn update_quote(
    State(state): State<AppState>,
    Extension(actor): Extension<AdminActor>,
    Path(id): Path<u64>,
    Json(payload): Json<UpsertQuoteRequest>,
) -> Result<Json<QuoteDto>, AppError> {
    let virtue = validate_virtue(&payload.virtue)?;
    let citation = require_trimmed(&payload.citation, "citation", 120)?;
    let source_subtitle =
        optional_trimmed(payload.source_subtitle.as_deref(), "sourceSubtitle", 120)?;
    let body = require_trimmed(&payload.body, "body", 4000)?;
    let virtue_greek = if payload.virtue_greek.trim().is_empty() {
        default_greek_for_virtue(&virtue).to_string()
    } else {
        require_trimmed(&payload.virtue_greek, "virtueGreek", 64)?
    };
    if payload.tag_ids.len() > 20 {
        return Err(AppError::BadRequest(
            "A quote may have at most 20 tags".to_string(),
        ));
    }

    verify_work_matches_philosopher(&state.db, payload.work_id, payload.philosopher_id).await?;

    let mut tx = state.db.begin().await?;
    let exists = sqlx::query!(r#"SELECT id FROM quotes WHERE id = ? FOR UPDATE"#, id)
        .fetch_optional(&mut *tx)
        .await?;
    if exists.is_none() {
        return Err(AppError::NotFound(format!("Quote {id} not found")));
    }

    sqlx::query!(
        r#"
        UPDATE quotes
        SET philosopher_id = ?,
            work_id = ?,
            citation = ?,
            source_subtitle = ?,
            body = ?,
            virtue = ?,
            virtue_greek = ?,
            is_editors_axiom = ?
        WHERE id = ?
        "#,
        payload.philosopher_id,
        payload.work_id,
        citation,
        source_subtitle,
        body,
        virtue,
        virtue_greek,
        payload.is_editors_axiom,
        id
    )
    .execute(&mut *tx)
    .await
    .map_err(|err| map_db_error(err, "Duplicate quote"))?;

    sqlx::query!(r#"DELETE FROM quote_tags WHERE quote_id = ?"#, id)
        .execute(&mut *tx)
        .await?;

    for tag_id in payload.tag_ids {
        sqlx::query!(
            r#"INSERT IGNORE INTO quote_tags (quote_id, tag_id) VALUES (?, ?)"#,
            id,
            tag_id
        )
        .execute(&mut *tx)
        .await
        .map_err(|err| map_db_error(err, "Invalid tag reference"))?;
    }
    tx.commit().await?;

    sync_archive_display_counts(&state.db).await?;
    let updated = fetch_quote_by_id(&state.db, id).await?;
    record_audit_log(
        &state.db,
        Some(actor.user_id),
        &actor.label,
        "UPDATE",
        "CONTENT",
        Some("QUOTE"),
        Some(id),
        &format!("Updated quote ({})", updated.citation),
        None,
    )
    .await;
    state.invalidate_catalog_cache();
    Ok(Json(updated))
}

async fn fetch_quote_by_id(db: &MySqlPool, id: u64) -> Result<QuoteDto, AppError> {
    let q = sqlx::query!(
        r#"
        SELECT
            q.id,
            q.philosopher_id,
            q.work_id,
            p.slug AS philosopher_slug,
            p.name AS philosopher_name,
            p.short_name AS philosopher_short_name,
            q.citation,
            q.source_subtitle,
            q.body,
            q.virtue,
            q.virtue_greek,
            q.audio_duration_seconds,
            q.favorites_count,
            q.is_editors_axiom AS "is_editors_axiom: bool"
        FROM quotes q
        INNER JOIN philosophers p ON p.id = q.philosopher_id
        WHERE q.id = ?
        LIMIT 1
        "#,
        id
    )
    .fetch_optional(db)
    .await?
    .ok_or_else(|| AppError::NotFound(format!("Quote {id} not found")))?;

    let tags = sqlx::query!(
        r#"
        SELECT t.id, t.slug, t.name, t.category
        FROM quote_tags qt
        INNER JOIN tags t ON t.id = qt.tag_id
        WHERE qt.quote_id = ?
        ORDER BY t.id ASC
        "#,
        id
    )
    .fetch_all(db)
    .await?
    .into_iter()
    .map(|t| TagDto {
        id: t.id,
        slug: t.slug,
        name: t.name,
        category: t.category,
    })
    .collect();

    Ok(QuoteDto {
        id: q.id,
        philosopher_id: q.philosopher_id,
        work_id: q.work_id,
        philosopher_slug: q.philosopher_slug,
        philosopher_name: q.philosopher_name,
        philosopher_short_name: q.philosopher_short_name,
        citation: q.citation,
        source_subtitle: q.source_subtitle,
        body: q.body,
        virtue: q.virtue,
        virtue_greek: q.virtue_greek,
        audio_duration_seconds: q.audio_duration_seconds,
        favorites_count: q.favorites_count,
        is_editors_axiom: q.is_editors_axiom,
        is_bookmarked: false,
        tags,
    })
}

pub async fn delete_quote(
    State(state): State<AppState>,
    Extension(actor): Extension<AdminActor>,
    Path(id): Path<u64>,
) -> Result<Json<DeleteResponseDto>, AppError> {
    let res = sqlx::query!(r#"DELETE FROM quotes WHERE id = ?"#, id)
        .execute(&state.db)
        .await?;
    if res.rows_affected() == 0 {
        return Err(AppError::NotFound(format!("Quote {id} not found")));
    }
    sync_archive_display_counts(&state.db).await?;
    record_audit_log(
        &state.db,
        Some(actor.user_id),
        &actor.label,
        "DELETE",
        "CONTENT",
        Some("QUOTE"),
        Some(id),
        &format!("Deleted quote #{id}"),
        None,
    )
    .await;
    state.invalidate_catalog_cache();
    Ok(Json(DeleteResponseDto { ok: true }))
}

pub async fn create_passage(
    State(state): State<AppState>,
    Extension(actor): Extension<AdminActor>,
    Json(payload): Json<UpsertPassageRequest>,
) -> Result<Json<PassageDetailDto>, AppError> {
    let section_ref = require_trimmed(&payload.section_ref, "sectionRef", 120)?;
    let title = require_trimmed(&payload.title, "title", 200)?;
    let excerpt = require_trimmed(&payload.excerpt, "excerpt", 4000)?;
    let body_text = require_trimmed(&payload.body_text, "bodyText", 65000)?;
    let category = validate_work_category(&payload.category)?;

    let res = sqlx::query!(
        r#"
        INSERT INTO passages (
            work_id, section_ref, title, excerpt, body_text,
            estimated_read_minutes, category, sequence_order, is_daily_discourse
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        "#,
        payload.work_id,
        section_ref,
        title,
        excerpt,
        body_text,
        payload.estimated_read_minutes.clamp(1, 240),
        category,
        payload.sequence_order.max(1),
        payload.is_daily_discourse
    )
    .execute(&state.db)
    .await
    .map_err(|err| map_db_error(err, "Duplicate passage"))?;

    sync_archive_display_counts(&state.db).await?;
    let created = fetch_passage_by_id(&state.db, res.last_insert_id()).await?;
    record_audit_log(
        &state.db,
        Some(actor.user_id),
        &actor.label,
        "CREATE",
        "CONTENT",
        Some("PASSAGE"),
        Some(created.id),
        &format!("Created passage '{}'", created.title),
        None,
    )
    .await;
    state.invalidate_catalog_cache();
    Ok(Json(created))
}

pub async fn update_passage(
    State(state): State<AppState>,
    Extension(actor): Extension<AdminActor>,
    Path(id): Path<u64>,
    Json(payload): Json<UpsertPassageRequest>,
) -> Result<Json<PassageDetailDto>, AppError> {
    let section_ref = require_trimmed(&payload.section_ref, "sectionRef", 120)?;
    let title = require_trimmed(&payload.title, "title", 200)?;
    let excerpt = require_trimmed(&payload.excerpt, "excerpt", 4000)?;
    let body_text = require_trimmed(&payload.body_text, "bodyText", 65000)?;
    let category = validate_work_category(&payload.category)?;

    let exists = sqlx::query!(r#"SELECT id FROM passages WHERE id = ? LIMIT 1"#, id)
        .fetch_optional(&state.db)
        .await?;
    if exists.is_none() {
        return Err(AppError::NotFound(format!("Passage {id} not found")));
    }

    sqlx::query!(
        r#"
        UPDATE passages
        SET work_id = ?,
            section_ref = ?,
            title = ?,
            excerpt = ?,
            body_text = ?,
            estimated_read_minutes = ?,
            category = ?,
            sequence_order = ?,
            is_daily_discourse = ?
        WHERE id = ?
        "#,
        payload.work_id,
        section_ref,
        title,
        excerpt,
        body_text,
        payload.estimated_read_minutes.clamp(1, 240),
        category,
        payload.sequence_order.max(1),
        payload.is_daily_discourse,
        id
    )
    .execute(&state.db)
    .await
    .map_err(|err| map_db_error(err, "Duplicate passage"))?;

    sync_archive_display_counts(&state.db).await?;
    let updated = fetch_passage_by_id(&state.db, id).await?;
    record_audit_log(
        &state.db,
        Some(actor.user_id),
        &actor.label,
        "UPDATE",
        "CONTENT",
        Some("PASSAGE"),
        Some(id),
        &format!("Updated passage '{}'", updated.title),
        None,
    )
    .await;
    state.invalidate_catalog_cache();
    Ok(Json(updated))
}

async fn fetch_passage_by_id(db: &MySqlPool, id: u64) -> Result<PassageDetailDto, AppError> {
    let pa = sqlx::query!(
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
        WHERE pa.id = ?
        LIMIT 1
        "#,
        id
    )
    .fetch_optional(db)
    .await?
    .ok_or_else(|| AppError::NotFound(format!("Passage {id} not found")))?;

    Ok(PassageDetailDto {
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
}

pub async fn delete_passage(
    State(state): State<AppState>,
    Extension(actor): Extension<AdminActor>,
    Path(id): Path<u64>,
) -> Result<Json<DeleteResponseDto>, AppError> {
    let res = sqlx::query!(r#"DELETE FROM passages WHERE id = ?"#, id)
        .execute(&state.db)
        .await?;
    if res.rows_affected() == 0 {
        return Err(AppError::NotFound(format!("Passage {id} not found")));
    }
    sync_archive_display_counts(&state.db).await?;
    record_audit_log(
        &state.db,
        Some(actor.user_id),
        &actor.label,
        "DELETE",
        "CONTENT",
        Some("PASSAGE"),
        Some(id),
        &format!("Deleted passage #{id}"),
        None,
    )
    .await;
    state.invalidate_catalog_cache();
    Ok(Json(DeleteResponseDto { ok: true }))
}

pub async fn create_philosopher(
    State(state): State<AppState>,
    Extension(actor): Extension<AdminActor>,
    Json(payload): Json<UpsertPhilosopherRequest>,
) -> Result<Json<PhilosopherProfileDto>, AppError> {
    let era = payload.era.trim().to_uppercase();
    if !matches!(era.as_str(), "EARLY_STOA" | "MIDDLE_STOA" | "LATE_ROMAN") {
        return Err(AppError::BadRequest(
            "era must be EARLY_STOA, MIDDLE_STOA, or LATE_ROMAN".to_string(),
        ));
    }

    let name = require_trimmed(&payload.name, "name", 120)?;
    let short_name = require_trimmed(&payload.short_name, "shortName", 64)?;
    let role_epithet = require_trimmed(&payload.role_epithet, "roleEpithet", 100)?;
    let era_label = require_trimmed(&payload.era_label, "eraLabel", 64)?;
    let origin_city = optional_trimmed(payload.origin_city.as_deref(), "originCity", 100)?;
    let lifespan = require_trimmed(&payload.lifespan, "lifespan", 64)?;
    let bio = require_trimmed(&payload.bio, "bio", 8000)?;
    let core_focus = require_trimmed(&payload.core_focus, "coreFocus", 4000)?;
    let spotlight_quote =
        optional_trimmed(payload.spotlight_quote.as_deref(), "spotlightQuote", 2000)?;
    let spotlight_quote_ref = optional_trimmed(
        payload.spotlight_quote_ref.as_deref(),
        "spotlightQuoteRef",
        100,
    )?;
    let masterpiece_label =
        optional_trimmed(payload.masterpiece_label.as_deref(), "masterpieceLabel", 64)?;
    let masterpiece_title = optional_trimmed(
        payload.masterpiece_title.as_deref(),
        "masterpieceTitle",
        160,
    )?;
    let masterpiece_meta =
        optional_trimmed(payload.masterpiece_meta.as_deref(), "masterpieceMeta", 64)?;
    let slug = require_slug(&payload.slug, &name, 64)?;

    let mut tx = state.db.begin().await?;
    if payload.is_spotlight {
        sqlx::query!(r#"UPDATE philosophers SET is_spotlight = FALSE WHERE is_spotlight = TRUE"#)
            .execute(&mut *tx)
            .await?;
    }

    let res = sqlx::query!(
        r#"
        INSERT INTO philosophers (
            slug, name, short_name, role_epithet, era, era_label,
            origin_city, lifespan, sort_year, bio, core_focus,
            spotlight_quote, spotlight_quote_ref, masterpiece_label,
            masterpiece_title, masterpiece_meta, is_spotlight
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        "#,
        slug,
        name,
        short_name,
        role_epithet,
        era,
        era_label,
        origin_city,
        lifespan,
        payload.sort_year,
        bio,
        core_focus,
        spotlight_quote,
        spotlight_quote_ref,
        masterpiece_label,
        masterpiece_title,
        masterpiece_meta,
        payload.is_spotlight
    )
    .execute(&mut *tx)
    .await
    .map_err(|err| map_db_error(err, "A philosopher with that slug already exists"))?;
    tx.commit().await?;

    let created = fetch_philosopher_by_id(&state.db, res.last_insert_id()).await?;
    record_audit_log(
        &state.db,
        Some(actor.user_id),
        &actor.label,
        "CREATE",
        "CONTENT",
        Some("PHILOSOPHER"),
        Some(created.id),
        &format!("Created sage '{}'", created.name),
        None,
    )
    .await;
    state.invalidate_catalog_cache();
    Ok(Json(created))
}

pub async fn update_philosopher(
    State(state): State<AppState>,
    Extension(actor): Extension<AdminActor>,
    Path(id): Path<u64>,
    Json(payload): Json<UpsertPhilosopherRequest>,
) -> Result<Json<PhilosopherProfileDto>, AppError> {
    let era = payload.era.trim().to_uppercase();
    if !matches!(era.as_str(), "EARLY_STOA" | "MIDDLE_STOA" | "LATE_ROMAN") {
        return Err(AppError::BadRequest(
            "era must be EARLY_STOA, MIDDLE_STOA, or LATE_ROMAN".to_string(),
        ));
    }

    let name = require_trimmed(&payload.name, "name", 120)?;
    let short_name = require_trimmed(&payload.short_name, "shortName", 64)?;
    let role_epithet = require_trimmed(&payload.role_epithet, "roleEpithet", 100)?;
    let era_label = require_trimmed(&payload.era_label, "eraLabel", 64)?;
    let origin_city = optional_trimmed(payload.origin_city.as_deref(), "originCity", 100)?;
    let lifespan = require_trimmed(&payload.lifespan, "lifespan", 64)?;
    let bio = require_trimmed(&payload.bio, "bio", 8000)?;
    let core_focus = require_trimmed(&payload.core_focus, "coreFocus", 4000)?;
    let spotlight_quote =
        optional_trimmed(payload.spotlight_quote.as_deref(), "spotlightQuote", 2000)?;
    let spotlight_quote_ref = optional_trimmed(
        payload.spotlight_quote_ref.as_deref(),
        "spotlightQuoteRef",
        100,
    )?;
    let masterpiece_label =
        optional_trimmed(payload.masterpiece_label.as_deref(), "masterpieceLabel", 64)?;
    let masterpiece_title = optional_trimmed(
        payload.masterpiece_title.as_deref(),
        "masterpieceTitle",
        160,
    )?;
    let masterpiece_meta =
        optional_trimmed(payload.masterpiece_meta.as_deref(), "masterpieceMeta", 64)?;
    let slug = require_slug(&payload.slug, &name, 64)?;

    let mut tx = state.db.begin().await?;
    let exists = sqlx::query!(r#"SELECT id FROM philosophers WHERE id = ? FOR UPDATE"#, id)
        .fetch_optional(&mut *tx)
        .await?;
    if exists.is_none() {
        return Err(AppError::NotFound(format!("Philosopher {id} not found")));
    }

    if payload.is_spotlight {
        sqlx::query!(
            r#"UPDATE philosophers SET is_spotlight = FALSE WHERE is_spotlight = TRUE AND id <> ?"#,
            id
        )
        .execute(&mut *tx)
        .await?;
    }

    sqlx::query!(
        r#"
        UPDATE philosophers
        SET slug = ?,
            name = ?,
            short_name = ?,
            role_epithet = ?,
            era = ?,
            era_label = ?,
            origin_city = ?,
            lifespan = ?,
            sort_year = ?,
            bio = ?,
            core_focus = ?,
            spotlight_quote = ?,
            spotlight_quote_ref = ?,
            masterpiece_label = ?,
            masterpiece_title = ?,
            masterpiece_meta = ?,
            is_spotlight = ?
        WHERE id = ?
        "#,
        slug,
        name,
        short_name,
        role_epithet,
        era,
        era_label,
        origin_city,
        lifespan,
        payload.sort_year,
        bio,
        core_focus,
        spotlight_quote,
        spotlight_quote_ref,
        masterpiece_label,
        masterpiece_title,
        masterpiece_meta,
        payload.is_spotlight,
        id
    )
    .execute(&mut *tx)
    .await
    .map_err(|err| map_db_error(err, "A philosopher with that slug already exists"))?;

    tx.commit().await?;
    let updated = fetch_philosopher_by_id(&state.db, id).await?;
    record_audit_log(
        &state.db,
        Some(actor.user_id),
        &actor.label,
        "UPDATE",
        "CONTENT",
        Some("PHILOSOPHER"),
        Some(id),
        &format!("Updated sage '{}'", updated.name),
        None,
    )
    .await;
    state.invalidate_catalog_cache();
    Ok(Json(updated))
}

async fn fetch_philosopher_by_id(
    db: &MySqlPool,
    id: u64,
) -> Result<PhilosopherProfileDto, AppError> {
    let p = sqlx::query!(
        r#"
        SELECT
            id, slug, name, short_name, role_epithet, era, era_label,
            origin_city, lifespan, sort_year, bio, core_focus,
            spotlight_quote, spotlight_quote_ref, masterpiece_label,
            masterpiece_title, masterpiece_meta, avatar_url,
            books_display_count, passages_display_count, quotes_display_count,
            is_spotlight AS "is_spotlight: bool"
        FROM philosophers
        WHERE id = ?
        LIMIT 1
        "#,
        id
    )
    .fetch_optional(db)
    .await?
    .ok_or_else(|| AppError::NotFound(format!("Philosopher {id} not found")))?;

    Ok(PhilosopherProfileDto {
        id: p.id,
        slug: p.slug,
        name: p.name,
        short_name: p.short_name,
        role_epithet: p.role_epithet,
        era: p.era,
        era_label: p.era_label,
        origin_city: p.origin_city,
        lifespan: p.lifespan,
        sort_year: p.sort_year,
        bio: p.bio,
        core_focus: p.core_focus,
        spotlight_quote: p.spotlight_quote,
        spotlight_quote_ref: p.spotlight_quote_ref,
        masterpiece_label: p.masterpiece_label,
        masterpiece_title: p.masterpiece_title,
        masterpiece_meta: p.masterpiece_meta,
        avatar_url: p.avatar_url,
        books_display_count: p.books_display_count,
        passages_display_count: p.passages_display_count,
        quotes_display_count: p.quotes_display_count,
        is_spotlight: p.is_spotlight,
    })
}

pub async fn delete_philosopher(
    State(state): State<AppState>,
    Extension(actor): Extension<AdminActor>,
    Path(id): Path<u64>,
) -> Result<Json<DeleteResponseDto>, AppError> {
    let res = sqlx::query!(r#"DELETE FROM philosophers WHERE id = ?"#, id)
        .execute(&state.db)
        .await?;
    if res.rows_affected() == 0 {
        return Err(AppError::NotFound(format!("Philosopher {id} not found")));
    }
    record_audit_log(
        &state.db,
        Some(actor.user_id),
        &actor.label,
        "DELETE",
        "CONTENT",
        Some("PHILOSOPHER"),
        Some(id),
        &format!("Deleted sage #{id}"),
        None,
    )
    .await;
    state.invalidate_catalog_cache();
    Ok(Json(DeleteResponseDto { ok: true }))
}

pub async fn create_anthology(
    State(state): State<AppState>,
    Extension(actor): Extension<AdminActor>,
    Json(payload): Json<UpsertAnthologyRequest>,
) -> Result<Json<AnthologyCardDto>, AppError> {
    let title = require_trimmed(&payload.title, "title", 160)?;
    let subtitle_meta = require_trimmed(&payload.subtitle_meta, "subtitleMeta", 180)?;
    let description = optional_trimmed(payload.description.as_deref(), "description", 4000)?;
    let icon_key = require_trimmed(&payload.icon_key, "iconKey", 48)?;
    let slug = require_slug(&payload.slug, &title, 100)?;

    let res = sqlx::query!(
        r#"
        INSERT INTO anthologies (
            slug, title, subtitle_meta, description, icon_key, curated_count, sort_order
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
        "#,
        slug,
        title,
        subtitle_meta,
        description,
        icon_key,
        payload.curated_count.max(1),
        payload.sort_order.max(1)
    )
    .execute(&state.db)
    .await
    .map_err(|err| map_db_error(err, "An anthology with that slug already exists"))?;

    let row = sqlx::query!(
        r#"
        SELECT id, slug, title, subtitle_meta, description, icon_key, curated_count, sort_order
        FROM anthologies
        WHERE id = ?
        LIMIT 1
        "#,
        res.last_insert_id()
    )
    .fetch_one(&state.db)
    .await?;

    let created = AnthologyCardDto {
        id: row.id,
        slug: row.slug,
        title: row.title,
        subtitle_meta: row.subtitle_meta,
        description: row.description,
        icon_key: row.icon_key,
        curated_count: row.curated_count,
        sort_order: row.sort_order,
    };
    record_audit_log(
        &state.db,
        Some(actor.user_id),
        &actor.label,
        "CREATE",
        "CONTENT",
        Some("ANTHOLOGY"),
        Some(created.id),
        &format!("Created anthology '{}'", created.title),
        None,
    )
    .await;
    state.invalidate_catalog_cache();
    Ok(Json(created))
}

pub async fn update_anthology(
    State(state): State<AppState>,
    Extension(actor): Extension<AdminActor>,
    Path(id): Path<u64>,
    Json(payload): Json<UpsertAnthologyRequest>,
) -> Result<Json<AnthologyCardDto>, AppError> {
    let title = require_trimmed(&payload.title, "title", 160)?;
    let subtitle_meta = require_trimmed(&payload.subtitle_meta, "subtitleMeta", 180)?;
    let description = optional_trimmed(payload.description.as_deref(), "description", 4000)?;
    let icon_key = require_trimmed(&payload.icon_key, "iconKey", 48)?;
    let slug = require_slug(&payload.slug, &title, 100)?;

    let exists = sqlx::query!(r#"SELECT id FROM anthologies WHERE id = ? LIMIT 1"#, id)
        .fetch_optional(&state.db)
        .await?;
    if exists.is_none() {
        return Err(AppError::NotFound(format!("Anthology {id} not found")));
    }

    sqlx::query!(
        r#"
        UPDATE anthologies
        SET slug = ?,
            title = ?,
            subtitle_meta = ?,
            description = ?,
            icon_key = ?,
            curated_count = ?,
            sort_order = ?
        WHERE id = ?
        "#,
        slug,
        title,
        subtitle_meta,
        description,
        icon_key,
        payload.curated_count.max(1),
        payload.sort_order.max(1),
        id
    )
    .execute(&state.db)
    .await
    .map_err(|err| map_db_error(err, "An anthology with that slug already exists"))?;

    let row = sqlx::query!(
        r#"
        SELECT id, slug, title, subtitle_meta, description, icon_key, curated_count, sort_order
        FROM anthologies
        WHERE id = ?
        LIMIT 1
        "#,
        id
    )
    .fetch_one(&state.db)
    .await?;

    let updated = AnthologyCardDto {
        id: row.id,
        slug: row.slug,
        title: row.title,
        subtitle_meta: row.subtitle_meta,
        description: row.description,
        icon_key: row.icon_key,
        curated_count: row.curated_count,
        sort_order: row.sort_order,
    };
    record_audit_log(
        &state.db,
        Some(actor.user_id),
        &actor.label,
        "UPDATE",
        "CONTENT",
        Some("ANTHOLOGY"),
        Some(id),
        &format!("Updated anthology '{}'", updated.title),
        None,
    )
    .await;
    state.invalidate_catalog_cache();
    Ok(Json(updated))
}

pub async fn delete_anthology(
    State(state): State<AppState>,
    Extension(actor): Extension<AdminActor>,
    Path(id): Path<u64>,
) -> Result<Json<DeleteResponseDto>, AppError> {
    let res = sqlx::query!(r#"DELETE FROM anthologies WHERE id = ?"#, id)
        .execute(&state.db)
        .await?;
    if res.rows_affected() == 0 {
        return Err(AppError::NotFound(format!("Anthology {id} not found")));
    }
    record_audit_log(
        &state.db,
        Some(actor.user_id),
        &actor.label,
        "DELETE",
        "CONTENT",
        Some("ANTHOLOGY"),
        Some(id),
        &format!("Deleted anthology #{id}"),
        None,
    )
    .await;
    state.invalidate_catalog_cache();
    Ok(Json(DeleteResponseDto { ok: true }))
}

pub async fn create_tag(
    State(state): State<AppState>,
    Extension(actor): Extension<AdminActor>,
    Json(payload): Json<CreateTagRequest>,
) -> Result<Json<AdminTagDto>, AppError> {
    let raw_name = payload.name.trim().trim_start_matches('#');
    let name = require_trimmed(raw_name, "name", 64)?;
    let slug = require_slug("", &name, 64)?;
    let category = payload.category.trim().to_uppercase();
    if !matches!(category.as_str(), "VIRTUE" | "THEME" | "DISCIPLINE") {
        return Err(AppError::BadRequest(
            "category must be VIRTUE, THEME, or DISCIPLINE".to_string(),
        ));
    }

    let res = sqlx::query!(
        r#"INSERT INTO tags (slug, name, category) VALUES (?, ?, ?)"#,
        slug,
        name,
        category
    )
    .execute(&state.db)
    .await
    .map_err(|err| map_db_error(err, "Tag already exists"))?;

    let created = AdminTagDto {
        id: res.last_insert_id(),
        slug,
        name,
        category,
        usage_count: 0,
    };
    record_audit_log(
        &state.db,
        Some(actor.user_id),
        &actor.label,
        "CREATE",
        "CONTENT",
        Some("TAG"),
        Some(created.id),
        &format!("Created tag '#{}'", created.name),
        None,
    )
    .await;
    state.invalidate_catalog_cache();
    Ok(Json(created))
}

pub async fn delete_tag(
    State(state): State<AppState>,
    Extension(actor): Extension<AdminActor>,
    Path(id): Path<u64>,
) -> Result<Json<DeleteResponseDto>, AppError> {
    let res = sqlx::query!(r#"DELETE FROM tags WHERE id = ?"#, id)
        .execute(&state.db)
        .await?;
    if res.rows_affected() == 0 {
        return Err(AppError::NotFound(format!("Tag {id} not found")));
    }
    record_audit_log(
        &state.db,
        Some(actor.user_id),
        &actor.label,
        "DELETE",
        "CONTENT",
        Some("TAG"),
        Some(id),
        &format!("Deleted tag #{id}"),
        None,
    )
    .await;
    state.invalidate_catalog_cache();
    Ok(Json(DeleteResponseDto { ok: true }))
}

pub async fn get_audit_logs(
    State(state): State<AppState>,
) -> Result<Json<Vec<AuditLogEntryDto>>, AppError> {
    type AuditRow = (
        u64,
        Option<u64>,
        String,
        String,
        String,
        Option<String>,
        Option<u64>,
        String,
        Option<String>,
        String,
    );

    let rows: Vec<AuditRow> = sqlx::query_as(
        r#"
        SELECT
            id,
            actor_user_id,
            actor_label,
            action,
            category,
            entity_type,
            entity_id,
            summary,
            details,
            DATE_FORMAT(created_at, '%Y-%m-%dT%H:%i:%sZ') AS created_at
        FROM admin_audit_logs
        ORDER BY id DESC
        LIMIT 200
        "#,
    )
    .fetch_all(&state.db)
    .await?;

    let entries = rows
        .into_iter()
        .map(
            |(
                id,
                actor_user_id,
                actor_label,
                action,
                category,
                entity_type,
                entity_id,
                summary,
                details,
                created_at,
            )| AuditLogEntryDto {
                id,
                actor_user_id,
                actor_label,
                action,
                category,
                entity_type,
                entity_id,
                summary,
                details,
                created_at,
            },
        )
        .collect();

    Ok(Json(entries))
}

pub async fn get_staged_changes(
    State(state): State<AppState>,
) -> Result<Json<Vec<StagedChangeDto>>, AppError> {
    type StagedRow = (
        u64,
        Option<u64>,
        String,
        String,
        String,
        Option<u64>,
        String,
        Option<String>,
        String,
        String,
    );

    let rows: Vec<StagedRow> = sqlx::query_as(
        r#"
        SELECT
            id,
            actor_user_id,
            actor_label,
            entity_type,
            action,
            target_id,
            summary,
            payload_json,
            status,
            DATE_FORMAT(created_at, '%Y-%m-%dT%H:%i:%sZ') AS created_at
        FROM admin_staged_changes
        WHERE status = 'PENDING'
        ORDER BY id ASC
        "#,
    )
    .fetch_all(&state.db)
    .await?;

    let items = rows
        .into_iter()
        .map(
            |(
                id,
                actor_user_id,
                actor_label,
                entity_type,
                action,
                target_id,
                summary,
                payload_json,
                status,
                created_at,
            )| StagedChangeDto {
                id,
                actor_user_id,
                actor_label,
                entity_type,
                action,
                target_id,
                summary,
                payload: payload_json
                    .as_deref()
                    .and_then(|s| serde_json::from_str(s).ok())
                    .unwrap_or(serde_json::Value::Null),
                status,
                created_at,
            },
        )
        .collect();

    Ok(Json(items))
}

pub async fn create_staged_change(
    State(state): State<AppState>,
    Extension(actor): Extension<AdminActor>,
    Json(payload): Json<StageChangeRequest>,
) -> Result<Json<StagedChangeDto>, AppError> {
    let entity_type = payload.entity_type.trim().to_uppercase();
    if !matches!(
        entity_type.as_str(),
        "CURATION" | "WORK" | "PASSAGE" | "QUOTE" | "PHILOSOPHER" | "ANTHOLOGY" | "TAG"
    ) {
        return Err(AppError::BadRequest(
            "entityType must be CURATION, WORK, PASSAGE, QUOTE, PHILOSOPHER, ANTHOLOGY, or TAG"
                .to_string(),
        ));
    }

    let action = payload.action.trim().to_uppercase();
    if !matches!(action.as_str(), "CREATE" | "UPDATE" | "DELETE") {
        return Err(AppError::BadRequest(
            "action must be CREATE, UPDATE, or DELETE".to_string(),
        ));
    }

    let summary = require_trimmed(&payload.summary, "summary", 255)?;
    let payload_value = payload.payload.unwrap_or(serde_json::Value::Null);
    let payload_json = if payload_value.is_null() {
        None
    } else {
        Some(serde_json::to_string(&payload_value).map_err(|_| {
            AppError::BadRequest("Failed to serialize staged change payload".to_string())
        })?)
    };

    let res = sqlx::query(
        r#"
        INSERT INTO admin_staged_changes (
            actor_user_id, actor_label, entity_type, action,
            target_id, summary, payload_json, status
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDING')
        "#,
    )
    .bind(actor.user_id)
    .bind(&actor.label)
    .bind(&entity_type)
    .bind(&action)
    .bind(payload.target_id)
    .bind(&summary)
    .bind(payload_json)
    .execute(&state.db)
    .await?;

    let staged_id = res.last_insert_id();

    record_audit_log(
        &state.db,
        Some(actor.user_id),
        &actor.label,
        "STAGE_CHANGE",
        "PUBLISHING",
        Some(&entity_type),
        payload.target_id,
        &format!("Staged {action}: {summary}"),
        None,
    )
    .await;

    let row: (
        u64,
        Option<u64>,
        String,
        String,
        String,
        Option<u64>,
        String,
        Option<String>,
        String,
        String,
    ) = sqlx::query_as(
        r#"
        SELECT
            id,
            actor_user_id,
            actor_label,
            entity_type,
            action,
            target_id,
            summary,
            payload_json,
            status,
            DATE_FORMAT(created_at, '%Y-%m-%dT%H:%i:%sZ') AS created_at
        FROM admin_staged_changes
        WHERE id = ?
        LIMIT 1
        "#,
    )
    .bind(staged_id)
    .fetch_one(&state.db)
    .await?;

    Ok(Json(StagedChangeDto {
        id: row.0,
        actor_user_id: row.1,
        actor_label: row.2,
        entity_type: row.3,
        action: row.4,
        target_id: row.5,
        summary: row.6,
        payload: row
            .7
            .as_deref()
            .and_then(|s| serde_json::from_str(s).ok())
            .unwrap_or(serde_json::Value::Null),
        status: row.8,
        created_at: row.9,
    }))
}

pub async fn discard_staged_change(
    State(state): State<AppState>,
    Extension(actor): Extension<AdminActor>,
    Path(id): Path<u64>,
) -> Result<Json<DeleteResponseDto>, AppError> {
    let existing: Option<(String, String)> = sqlx::query_as(
        r#"
        SELECT entity_type, summary
        FROM admin_staged_changes
        WHERE id = ? AND status = 'PENDING'
        LIMIT 1
        "#,
    )
    .bind(id)
    .fetch_optional(&state.db)
    .await?;

    let Some((entity_type, summary)) = existing else {
        return Err(AppError::NotFound(format!("Pending staged change {id} not found")));
    };

    sqlx::query(
        r#"
        UPDATE admin_staged_changes
        SET status = 'DISCARDED'
        WHERE id = ? AND status = 'PENDING'
        "#,
    )
    .bind(id)
    .execute(&state.db)
    .await?;

    record_audit_log(
        &state.db,
        Some(actor.user_id),
        &actor.label,
        "DISCARD_STAGED",
        "PUBLISHING",
        Some(&entity_type),
        Some(id),
        &format!("Discarded staged change: {summary}"),
        None,
    )
    .await;

    state.invalidate_catalog_cache();
    Ok(Json(DeleteResponseDto { ok: true }))
}

pub async fn discard_all_staged_changes(
    State(state): State<AppState>,
    Extension(actor): Extension<AdminActor>,
) -> Result<Json<DeleteResponseDto>, AppError> {
    let res = sqlx::query(
        r#"
        UPDATE admin_staged_changes
        SET status = 'DISCARDED'
        WHERE status = 'PENDING'
        "#,
    )
    .execute(&state.db)
    .await?;

    if res.rows_affected() > 0 {
        record_audit_log(
            &state.db,
            Some(actor.user_id),
            &actor.label,
            "DISCARD_STAGED",
            "PUBLISHING",
            None,
            None,
            &format!("Discarded {} pending staged change(s)", res.rows_affected()),
            None,
        )
        .await;
    }

    state.invalidate_catalog_cache();
    Ok(Json(DeleteResponseDto { ok: true }))
}

fn parse_staged_payload<T: serde::de::DeserializeOwned>(
    payload_json: Option<&str>,
    entity_type: &str,
) -> Result<T, AppError> {
    let raw = payload_json.ok_or_else(|| {
        AppError::BadRequest(format!("Missing payload for staged {entity_type} change"))
    })?;
    serde_json::from_str::<T>(raw).map_err(|err| {
        AppError::BadRequest(format!(
            "Invalid payload for staged {entity_type} change: {err}"
        ))
    })
}

pub async fn publish_staged_changes(
    State(state): State<AppState>,
    Extension(actor): Extension<AdminActor>,
) -> Result<Json<PublishStagedResponseDto>, AppError> {
    let pending: Vec<(u64, String, String, Option<u64>, String, Option<String>)> = sqlx::query_as(
        r#"
        SELECT id, entity_type, action, target_id, summary, payload_json
        FROM admin_staged_changes
        WHERE status = 'PENDING'
        ORDER BY id ASC
        "#,
    )
    .fetch_all(&state.db)
    .await?;

    if pending.is_empty() {
        return Ok(Json(PublishStagedResponseDto { published_count: 0 }));
    }

    let mut published_count: u32 = 0;

    for (staged_id, entity_type, action, target_id, _summary, payload_json) in pending {
        let payload_ref = payload_json.as_deref();
        match (entity_type.as_str(), action.as_str()) {
            ("CURATION", "CREATE") => {
                let req: UpsertCurationRequest = parse_staged_payload(payload_ref, "CURATION")?;
                let _ = create_curation(State(state.clone()), Extension(actor.clone()), Json(req)).await?;
            }
            ("CURATION", "UPDATE") => {
                let id = target_id.ok_or_else(|| {
                    AppError::BadRequest("Missing targetId for staged CURATION update".to_string())
                })?;
                let req: UpsertCurationRequest = parse_staged_payload(payload_ref, "CURATION")?;
                let _ = update_curation(
                    State(state.clone()),
                    Extension(actor.clone()),
                    Path(id),
                    Json(req),
                )
                .await?;
            }
            ("CURATION", "DELETE") => {
                let id = target_id.ok_or_else(|| {
                    AppError::BadRequest("Missing targetId for staged CURATION delete".to_string())
                })?;
                let _ = delete_curation(State(state.clone()), Extension(actor.clone()), Path(id)).await?;
            }
            ("WORK", "CREATE") => {
                let req: UpsertWorkRequest = parse_staged_payload(payload_ref, "WORK")?;
                let _ = create_work(State(state.clone()), Extension(actor.clone()), Json(req)).await?;
            }
            ("WORK", "UPDATE") => {
                let id = target_id.ok_or_else(|| {
                    AppError::BadRequest("Missing targetId for staged WORK update".to_string())
                })?;
                let req: UpsertWorkRequest = parse_staged_payload(payload_ref, "WORK")?;
                let _ = update_work(
                    State(state.clone()),
                    Extension(actor.clone()),
                    Path(id),
                    Json(req),
                )
                .await?;
            }
            ("WORK", "DELETE") => {
                let id = target_id.ok_or_else(|| {
                    AppError::BadRequest("Missing targetId for staged WORK delete".to_string())
                })?;
                let _ = delete_work(State(state.clone()), Extension(actor.clone()), Path(id)).await?;
            }
            ("PASSAGE", "CREATE") => {
                let req: UpsertPassageRequest = parse_staged_payload(payload_ref, "PASSAGE")?;
                let _ = create_passage(State(state.clone()), Extension(actor.clone()), Json(req)).await?;
            }
            ("PASSAGE", "UPDATE") => {
                let id = target_id.ok_or_else(|| {
                    AppError::BadRequest("Missing targetId for staged PASSAGE update".to_string())
                })?;
                let req: UpsertPassageRequest = parse_staged_payload(payload_ref, "PASSAGE")?;
                let _ = update_passage(
                    State(state.clone()),
                    Extension(actor.clone()),
                    Path(id),
                    Json(req),
                )
                .await?;
            }
            ("PASSAGE", "DELETE") => {
                let id = target_id.ok_or_else(|| {
                    AppError::BadRequest("Missing targetId for staged PASSAGE delete".to_string())
                })?;
                let _ = delete_passage(State(state.clone()), Extension(actor.clone()), Path(id)).await?;
            }
            ("QUOTE", "CREATE") => {
                let req: UpsertQuoteRequest = parse_staged_payload(payload_ref, "QUOTE")?;
                let _ = create_quote(State(state.clone()), Extension(actor.clone()), Json(req)).await?;
            }
            ("QUOTE", "UPDATE") => {
                let id = target_id.ok_or_else(|| {
                    AppError::BadRequest("Missing targetId for staged QUOTE update".to_string())
                })?;
                let req: UpsertQuoteRequest = parse_staged_payload(payload_ref, "QUOTE")?;
                let _ = update_quote(
                    State(state.clone()),
                    Extension(actor.clone()),
                    Path(id),
                    Json(req),
                )
                .await?;
            }
            ("QUOTE", "DELETE") => {
                let id = target_id.ok_or_else(|| {
                    AppError::BadRequest("Missing targetId for staged QUOTE delete".to_string())
                })?;
                let _ = delete_quote(State(state.clone()), Extension(actor.clone()), Path(id)).await?;
            }
            ("PHILOSOPHER", "CREATE") => {
                let req: UpsertPhilosopherRequest =
                    parse_staged_payload(payload_ref, "PHILOSOPHER")?;
                let _ = create_philosopher(State(state.clone()), Extension(actor.clone()), Json(req))
                    .await?;
            }
            ("PHILOSOPHER", "UPDATE") => {
                let id = target_id.ok_or_else(|| {
                    AppError::BadRequest(
                        "Missing targetId for staged PHILOSOPHER update".to_string(),
                    )
                })?;
                let req: UpsertPhilosopherRequest =
                    parse_staged_payload(payload_ref, "PHILOSOPHER")?;
                let _ = update_philosopher(
                    State(state.clone()),
                    Extension(actor.clone()),
                    Path(id),
                    Json(req),
                )
                .await?;
            }
            ("PHILOSOPHER", "DELETE") => {
                let id = target_id.ok_or_else(|| {
                    AppError::BadRequest(
                        "Missing targetId for staged PHILOSOPHER delete".to_string(),
                    )
                })?;
                let _ = delete_philosopher(State(state.clone()), Extension(actor.clone()), Path(id))
                    .await?;
            }
            ("ANTHOLOGY", "CREATE") => {
                let req: UpsertAnthologyRequest = parse_staged_payload(payload_ref, "ANTHOLOGY")?;
                let _ = create_anthology(State(state.clone()), Extension(actor.clone()), Json(req)).await?;
            }
            ("ANTHOLOGY", "UPDATE") => {
                let id = target_id.ok_or_else(|| {
                    AppError::BadRequest(
                        "Missing targetId for staged ANTHOLOGY update".to_string(),
                    )
                })?;
                let req: UpsertAnthologyRequest = parse_staged_payload(payload_ref, "ANTHOLOGY")?;
                let _ = update_anthology(
                    State(state.clone()),
                    Extension(actor.clone()),
                    Path(id),
                    Json(req),
                )
                .await?;
            }
            ("ANTHOLOGY", "DELETE") => {
                let id = target_id.ok_or_else(|| {
                    AppError::BadRequest(
                        "Missing targetId for staged ANTHOLOGY delete".to_string(),
                    )
                })?;
                let _ = delete_anthology(State(state.clone()), Extension(actor.clone()), Path(id)).await?;
            }
            ("TAG", "CREATE") => {
                let req: CreateTagRequest = parse_staged_payload(payload_ref, "TAG")?;
                let _ = create_tag(State(state.clone()), Extension(actor.clone()), Json(req)).await?;
            }
            ("TAG", "DELETE") => {
                let id = target_id.ok_or_else(|| {
                    AppError::BadRequest("Missing targetId for staged TAG delete".to_string())
                })?;
                let _ = delete_tag(State(state.clone()), Extension(actor.clone()), Path(id)).await?;
            }
            _ => {
                return Err(AppError::BadRequest(format!(
                    "Unsupported staged operation: {entity_type} {action}"
                )));
            }
        }

        sqlx::query(
            r#"
            UPDATE admin_staged_changes
            SET status = 'PUBLISHED', published_at = UTC_TIMESTAMP()
            WHERE id = ?
            "#,
        )
        .bind(staged_id)
        .execute(&state.db)
        .await?;

        published_count += 1;
    }

    record_audit_log(
        &state.db,
        Some(actor.user_id),
        &actor.label,
        "PUBLISH_STAGED",
        "PUBLISHING",
        None,
        None,
        &format!("Published {published_count} staged change(s) live"),
        None,
    )
    .await;

    state.invalidate_catalog_cache();
    Ok(Json(PublishStagedResponseDto { published_count }))
}
