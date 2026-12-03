use std::collections::HashMap;

use axum::{
    extract::{Path, State},
    Json,
};
use chrono::{Duration, Local, NaiveDate};

use crate::{
    error::AppError,
    models::{
        admin::{
            AdminDashboardResponseDto, AdminMetricsDto, AdminTagDto, CreateTagRequest,
            DailyCurationDto, DeleteResponseDto, UpsertAnthologyRequest, UpsertCurationRequest,
            UpsertPassageRequest, UpsertPhilosopherRequest, UpsertQuoteRequest,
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

fn default_greek_for_virtue(virtue: &str) -> &'static str {
    match virtue {
        "WISDOM" => "Phronesis",
        "COURAGE" => "Andreia",
        "JUSTICE" => "Dikaiosyne",
        _ => "Sophrosyne",
    }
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

pub async fn get_admin_overview(
    State(state): State<AppState>,
) -> Result<Json<AdminDashboardResponseDto>, AppError> {
    let scheduled_count = sqlx::query!(
        r#"
        SELECT COUNT(*) AS "count!: i64"
        FROM daily_curations
        WHERE status IN ('PUBLISHED', 'SCHEDULED')
          AND publish_date >= CURRENT_DATE()
        "#
    )
    .fetch_one(&state.db)
    .await?;

    let max_date_row = sqlx::query!(r#"SELECT MAX(publish_date) AS max_date FROM daily_curations"#)
        .fetch_one(&state.db)
        .await?;

    let next_empty = max_date_row
        .max_date
        .unwrap_or_else(|| Local::now().date_naive())
        + Duration::days(1);

    let curation_rows = sqlx::query!(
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
    .await?;

    let curations: Vec<DailyCurationDto> = curation_rows
        .into_iter()
        .map(|row| DailyCurationDto {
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
        .collect();

    let philosopher_rows = sqlx::query!(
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
    .await?;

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

    let work_rows = sqlx::query!(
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
    .await?;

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
            pa.category
        FROM passages pa
        INNER JOIN works w ON w.id = pa.work_id
        INNER JOIN philosophers ph ON ph.id = w.philosopher_id
        ORDER BY pa.work_id ASC, pa.sequence_order ASC, pa.id ASC
        "#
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
        })
        .collect();

    let quote_tag_rows = sqlx::query!(
        r#"
        SELECT qt.quote_id, t.id, t.slug, t.name, t.category
        FROM quote_tags qt
        INNER JOIN tags t ON t.id = qt.tag_id
        ORDER BY t.id ASC
        "#
    )
    .fetch_all(&state.db)
    .await?;

    let mut tags_by_quote: HashMap<u64, Vec<TagDto>> = HashMap::new();
    for row in quote_tag_rows {
        tags_by_quote.entry(row.quote_id).or_default().push(TagDto {
            id: row.id,
            slug: row.slug,
            name: row.name,
            category: row.category,
        });
    }

    let quote_rows = sqlx::query!(
        r#"
        SELECT
            q.id,
            q.philosopher_id,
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
    .await?;

    let quotes: Vec<QuoteDto> = quote_rows
        .into_iter()
        .map(|q| {
            let q_tags = tags_by_quote.remove(&q.id).unwrap_or_default();
            QuoteDto {
                id: q.id,
                philosopher_id: q.philosopher_id,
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

    let anthology_rows = sqlx::query!(
        r#"
        SELECT id, slug, title, subtitle_meta, description, icon_key, curated_count
        FROM anthologies
        ORDER BY sort_order ASC, id ASC
        "#
    )
    .fetch_all(&state.db)
    .await?;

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
        })
        .collect();

    let tag_rows = sqlx::query!(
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
    .await?;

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
        scheduled_days_ahead: scheduled_count.count.max(0) as u32,
        next_empty_date: next_empty.format("%b %-d").to_string(),
        total_quotes: quotes.len() as u32,
        total_philosophers: philosophers.len() as u32,
        total_passages: passages.len() as u32,
        total_works: works.len() as u32,
        active_anthologies: anthologies.len() as u32,
        total_tags: tags.len() as u32,
    };

    Ok(Json(AdminDashboardResponseDto {
        metrics,
        curations,
        philosophers,
        works,
        passages,
        quotes,
        anthologies,
        tags,
    }))
}

async fn fetch_curation_by_id(
    db: &sqlx::MySqlPool,
    id: u64,
) -> Result<DailyCurationDto, AppError> {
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
    Json(payload): Json<UpsertCurationRequest>,
) -> Result<Json<DailyCurationDto>, AppError> {
    let publish_date = NaiveDate::parse_from_str(payload.publish_date.trim(), "%Y-%m-%d")
        .map_err(|_| AppError::BadRequest("publishDate must be YYYY-MM-DD".to_string()))?;
    let virtue = validate_virtue(&payload.virtue)?;
    let status = validate_status(&payload.status)?;
    let virtue_greek = if payload.virtue_greek.trim().is_empty() {
        default_greek_for_virtue(&virtue).to_string()
    } else {
        payload.virtue_greek.trim().to_string()
    };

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
        payload.source_citation.trim(),
        payload.axiom_text.trim(),
        payload.discourse_title.trim(),
        payload.discourse_body.trim(),
        payload.estimated_read_minutes.max(1),
        status
    )
    .execute(&state.db)
    .await
    .map_err(|err| {
        if let sqlx::Error::Database(ref db_err) = err {
            if db_err.code().as_deref() == Some("23000") {
                return AppError::Conflict(
                    "A curation for that publish date already exists".to_string(),
                );
            }
        }
        AppError::Database(err)
    })?;

    Ok(Json(
        fetch_curation_by_id(&state.db, res.last_insert_id()).await?,
    ))
}

pub async fn update_curation(
    State(state): State<AppState>,
    Path(id): Path<u64>,
    Json(payload): Json<UpsertCurationRequest>,
) -> Result<Json<DailyCurationDto>, AppError> {
    let publish_date = NaiveDate::parse_from_str(payload.publish_date.trim(), "%Y-%m-%d")
        .map_err(|_| AppError::BadRequest("publishDate must be YYYY-MM-DD".to_string()))?;
    let virtue = validate_virtue(&payload.virtue)?;
    let status = validate_status(&payload.status)?;
    let virtue_greek = if payload.virtue_greek.trim().is_empty() {
        default_greek_for_virtue(&virtue).to_string()
    } else {
        payload.virtue_greek.trim().to_string()
    };

    let res = sqlx::query!(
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
        payload.source_citation.trim(),
        payload.axiom_text.trim(),
        payload.discourse_title.trim(),
        payload.discourse_body.trim(),
        payload.estimated_read_minutes.max(1),
        status,
        id
    )
    .execute(&state.db)
    .await?;

    if res.rows_affected() == 0 {
        return Err(AppError::NotFound(format!("Curation {id} not found")));
    }

    Ok(Json(fetch_curation_by_id(&state.db, id).await?))
}

pub async fn delete_curation(
    State(state): State<AppState>,
    Path(id): Path<u64>,
) -> Result<Json<DeleteResponseDto>, AppError> {
    let res = sqlx::query!(r#"DELETE FROM daily_curations WHERE id = ?"#, id)
        .execute(&state.db)
        .await?;
    if res.rows_affected() == 0 {
        return Err(AppError::NotFound(format!("Curation {id} not found")));
    }
    Ok(Json(DeleteResponseDto { ok: true }))
}

pub async fn create_quote(
    State(state): State<AppState>,
    Json(payload): Json<UpsertQuoteRequest>,
) -> Result<Json<QuoteDto>, AppError> {
    let virtue = validate_virtue(&payload.virtue)?;
    let virtue_greek = if payload.virtue_greek.trim().is_empty() {
        default_greek_for_virtue(&virtue).to_string()
    } else {
        payload.virtue_greek.trim().to_string()
    };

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
        payload.citation.trim(),
        payload.source_subtitle,
        payload.body.trim(),
        virtue,
        virtue_greek,
        payload.is_editors_axiom
    )
    .execute(&mut *tx)
    .await?;

    let quote_id = res.last_insert_id();
    for tag_id in payload.tag_ids {
        sqlx::query!(
            r#"INSERT IGNORE INTO quote_tags (quote_id, tag_id) VALUES (?, ?)"#,
            quote_id,
            tag_id
        )
        .execute(&mut *tx)
        .await?;
    }
    tx.commit().await?;

    fetch_quote_by_id(&state.db, quote_id).await.map(Json)
}

pub async fn update_quote(
    State(state): State<AppState>,
    Path(id): Path<u64>,
    Json(payload): Json<UpsertQuoteRequest>,
) -> Result<Json<QuoteDto>, AppError> {
    let virtue = validate_virtue(&payload.virtue)?;
    let virtue_greek = if payload.virtue_greek.trim().is_empty() {
        default_greek_for_virtue(&virtue).to_string()
    } else {
        payload.virtue_greek.trim().to_string()
    };

    let mut tx = state.db.begin().await?;
    let res = sqlx::query!(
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
        payload.citation.trim(),
        payload.source_subtitle,
        payload.body.trim(),
        virtue,
        virtue_greek,
        payload.is_editors_axiom,
        id
    )
    .execute(&mut *tx)
    .await?;

    if res.rows_affected() == 0 {
        return Err(AppError::NotFound(format!("Quote {id} not found")));
    }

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
        .await?;
    }
    tx.commit().await?;

    fetch_quote_by_id(&state.db, id).await.map(Json)
}

async fn fetch_quote_by_id(db: &sqlx::MySqlPool, id: u64) -> Result<QuoteDto, AppError> {
    let q = sqlx::query!(
        r#"
        SELECT
            q.id,
            q.philosopher_id,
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
    Path(id): Path<u64>,
) -> Result<Json<DeleteResponseDto>, AppError> {
    let res = sqlx::query!(r#"DELETE FROM quotes WHERE id = ?"#, id)
        .execute(&state.db)
        .await?;
    if res.rows_affected() == 0 {
        return Err(AppError::NotFound(format!("Quote {id} not found")));
    }
    Ok(Json(DeleteResponseDto { ok: true }))
}

pub async fn create_passage(
    State(state): State<AppState>,
    Json(payload): Json<UpsertPassageRequest>,
) -> Result<Json<PassageDetailDto>, AppError> {
    let res = sqlx::query!(
        r#"
        INSERT INTO passages (
            work_id, section_ref, title, excerpt, body_text,
            estimated_read_minutes, category, sequence_order, is_daily_discourse
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        "#,
        payload.work_id,
        payload.section_ref.trim(),
        payload.title.trim(),
        payload.excerpt.trim(),
        payload.body_text.trim(),
        payload.estimated_read_minutes.max(1),
        payload.category.trim().to_uppercase(),
        payload.sequence_order,
        payload.is_daily_discourse
    )
    .execute(&state.db)
    .await?;

    fetch_passage_by_id(&state.db, res.last_insert_id())
        .await
        .map(Json)
}

pub async fn update_passage(
    State(state): State<AppState>,
    Path(id): Path<u64>,
    Json(payload): Json<UpsertPassageRequest>,
) -> Result<Json<PassageDetailDto>, AppError> {
    let res = sqlx::query!(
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
        payload.section_ref.trim(),
        payload.title.trim(),
        payload.excerpt.trim(),
        payload.body_text.trim(),
        payload.estimated_read_minutes.max(1),
        payload.category.trim().to_uppercase(),
        payload.sequence_order,
        payload.is_daily_discourse,
        id
    )
    .execute(&state.db)
    .await?;

    if res.rows_affected() == 0 {
        return Err(AppError::NotFound(format!("Passage {id} not found")));
    }

    fetch_passage_by_id(&state.db, id).await.map(Json)
}

async fn fetch_passage_by_id(
    db: &sqlx::MySqlPool,
    id: u64,
) -> Result<PassageDetailDto, AppError> {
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
            pa.category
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
    })
}

pub async fn delete_passage(
    State(state): State<AppState>,
    Path(id): Path<u64>,
) -> Result<Json<DeleteResponseDto>, AppError> {
    let res = sqlx::query!(r#"DELETE FROM passages WHERE id = ?"#, id)
        .execute(&state.db)
        .await?;
    if res.rows_affected() == 0 {
        return Err(AppError::NotFound(format!("Passage {id} not found")));
    }
    Ok(Json(DeleteResponseDto { ok: true }))
}

pub async fn create_philosopher(
    State(state): State<AppState>,
    Json(payload): Json<UpsertPhilosopherRequest>,
) -> Result<Json<PhilosopherProfileDto>, AppError> {
    let era = payload.era.trim().to_uppercase();
    if !matches!(era.as_str(), "EARLY_STOA" | "MIDDLE_STOA" | "LATE_ROMAN") {
        return Err(AppError::BadRequest(
            "era must be EARLY_STOA, MIDDLE_STOA, or LATE_ROMAN".to_string(),
        ));
    }

    let slug = if payload.slug.trim().is_empty() {
        slugify(&payload.name)
    } else {
        slugify(&payload.slug)
    };

    let mut tx = state.db.begin().await?;
    if payload.is_spotlight {
        sqlx::query!(r#"UPDATE philosophers SET is_spotlight = FALSE"#)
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
        payload.name.trim(),
        payload.short_name.trim(),
        payload.role_epithet.trim(),
        era,
        payload.era_label.trim(),
        payload.origin_city,
        payload.lifespan.trim(),
        payload.sort_year,
        payload.bio.trim(),
        payload.core_focus.trim(),
        payload.spotlight_quote,
        payload.spotlight_quote_ref,
        payload.masterpiece_label,
        payload.masterpiece_title,
        payload.masterpiece_meta,
        payload.is_spotlight
    )
    .execute(&mut *tx)
    .await?;
    tx.commit().await?;

    fetch_philosopher_by_id(&state.db, res.last_insert_id())
        .await
        .map(Json)
}

pub async fn update_philosopher(
    State(state): State<AppState>,
    Path(id): Path<u64>,
    Json(payload): Json<UpsertPhilosopherRequest>,
) -> Result<Json<PhilosopherProfileDto>, AppError> {
    let era = payload.era.trim().to_uppercase();
    if !matches!(era.as_str(), "EARLY_STOA" | "MIDDLE_STOA" | "LATE_ROMAN") {
        return Err(AppError::BadRequest(
            "era must be EARLY_STOA, MIDDLE_STOA, or LATE_ROMAN".to_string(),
        ));
    }

    let mut tx = state.db.begin().await?;
    if payload.is_spotlight {
        sqlx::query!(r#"UPDATE philosophers SET is_spotlight = FALSE"#)
            .execute(&mut *tx)
            .await?;
    }

    let res = sqlx::query!(
        r#"
        UPDATE philosophers
        SET name = ?,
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
        payload.name.trim(),
        payload.short_name.trim(),
        payload.role_epithet.trim(),
        era,
        payload.era_label.trim(),
        payload.origin_city,
        payload.lifespan.trim(),
        payload.sort_year,
        payload.bio.trim(),
        payload.core_focus.trim(),
        payload.spotlight_quote,
        payload.spotlight_quote_ref,
        payload.masterpiece_label,
        payload.masterpiece_title,
        payload.masterpiece_meta,
        payload.is_spotlight,
        id
    )
    .execute(&mut *tx)
    .await?;

    if res.rows_affected() == 0 {
        return Err(AppError::NotFound(format!("Philosopher {id} not found")));
    }
    tx.commit().await?;

    fetch_philosopher_by_id(&state.db, id).await.map(Json)
}

async fn fetch_philosopher_by_id(
    db: &sqlx::MySqlPool,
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
    Path(id): Path<u64>,
) -> Result<Json<DeleteResponseDto>, AppError> {
    let res = sqlx::query!(r#"DELETE FROM philosophers WHERE id = ?"#, id)
        .execute(&state.db)
        .await?;
    if res.rows_affected() == 0 {
        return Err(AppError::NotFound(format!("Philosopher {id} not found")));
    }
    Ok(Json(DeleteResponseDto { ok: true }))
}

pub async fn create_anthology(
    State(state): State<AppState>,
    Json(payload): Json<UpsertAnthologyRequest>,
) -> Result<Json<AnthologyCardDto>, AppError> {
    let slug = if payload.slug.trim().is_empty() {
        slugify(&payload.title)
    } else {
        slugify(&payload.slug)
    };

    let res = sqlx::query!(
        r#"
        INSERT INTO anthologies (
            slug, title, subtitle_meta, description, icon_key, curated_count, sort_order
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
        "#,
        slug,
        payload.title.trim(),
        payload.subtitle_meta.trim(),
        payload.description,
        payload.icon_key.trim(),
        payload.curated_count,
        payload.sort_order
    )
    .execute(&state.db)
    .await?;

    let row = sqlx::query!(
        r#"
        SELECT id, slug, title, subtitle_meta, description, icon_key, curated_count
        FROM anthologies
        WHERE id = ?
        LIMIT 1
        "#,
        res.last_insert_id()
    )
    .fetch_one(&state.db)
    .await?;

    Ok(Json(AnthologyCardDto {
        id: row.id,
        slug: row.slug,
        title: row.title,
        subtitle_meta: row.subtitle_meta,
        description: row.description,
        icon_key: row.icon_key,
        curated_count: row.curated_count,
    }))
}

pub async fn update_anthology(
    State(state): State<AppState>,
    Path(id): Path<u64>,
    Json(payload): Json<UpsertAnthologyRequest>,
) -> Result<Json<AnthologyCardDto>, AppError> {
    let res = sqlx::query!(
        r#"
        UPDATE anthologies
        SET title = ?,
            subtitle_meta = ?,
            description = ?,
            icon_key = ?,
            curated_count = ?,
            sort_order = ?
        WHERE id = ?
        "#,
        payload.title.trim(),
        payload.subtitle_meta.trim(),
        payload.description,
        payload.icon_key.trim(),
        payload.curated_count,
        payload.sort_order,
        id
    )
    .execute(&state.db)
    .await?;

    if res.rows_affected() == 0 {
        return Err(AppError::NotFound(format!("Anthology {id} not found")));
    }

    let row = sqlx::query!(
        r#"
        SELECT id, slug, title, subtitle_meta, description, icon_key, curated_count
        FROM anthologies
        WHERE id = ?
        LIMIT 1
        "#,
        id
    )
    .fetch_one(&state.db)
    .await?;

    Ok(Json(AnthologyCardDto {
        id: row.id,
        slug: row.slug,
        title: row.title,
        subtitle_meta: row.subtitle_meta,
        description: row.description,
        icon_key: row.icon_key,
        curated_count: row.curated_count,
    }))
}

pub async fn delete_anthology(
    State(state): State<AppState>,
    Path(id): Path<u64>,
) -> Result<Json<DeleteResponseDto>, AppError> {
    let res = sqlx::query!(r#"DELETE FROM anthologies WHERE id = ?"#, id)
        .execute(&state.db)
        .await?;
    if res.rows_affected() == 0 {
        return Err(AppError::NotFound(format!("Anthology {id} not found")));
    }
    Ok(Json(DeleteResponseDto { ok: true }))
}

pub async fn create_tag(
    State(state): State<AppState>,
    Json(payload): Json<CreateTagRequest>,
) -> Result<Json<AdminTagDto>, AppError> {
    let name = payload.name.trim().trim_start_matches('#').to_string();
    if name.is_empty() {
        return Err(AppError::BadRequest("Tag name is required".to_string()));
    }
    let slug = slugify(&name);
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
    .map_err(|err| {
        if let sqlx::Error::Database(ref db_err) = err {
            if db_err.code().as_deref() == Some("23000") {
                return AppError::Conflict("Tag already exists".to_string());
            }
        }
        AppError::Database(err)
    })?;

    Ok(Json(AdminTagDto {
        id: res.last_insert_id(),
        slug,
        name,
        category,
        usage_count: 0,
    }))
}

pub async fn delete_tag(
    State(state): State<AppState>,
    Path(id): Path<u64>,
) -> Result<Json<DeleteResponseDto>, AppError> {
    let res = sqlx::query!(r#"DELETE FROM tags WHERE id = ?"#, id)
        .execute(&state.db)
        .await?;
    if res.rows_affected() == 0 {
        return Err(AppError::NotFound(format!("Tag {id} not found")));
    }
    Ok(Json(DeleteResponseDto { ok: true }))
}
