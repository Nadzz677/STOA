use std::collections::HashMap;

use axum::{
    extract::{Path, Query, State},
    http::HeaderMap,
    Json,
};
use serde::Deserialize;

use crate::{
    auth::resolve_optional_user_or_guest,
    error::AppError,
    models::{
        common::{fetch_user_header, PassageDetailDto, QuoteDto, TagDto},
        figures::{
            EraCountsDto, FiguresResponseDto, PhilosopherDetailResponseDto, PhilosopherProfileDto,
        },
        library::WorkCardDto,
    },
    state::AppState,
};

#[derive(Debug, Deserialize)]
pub struct FiguresQuery {
    pub era: Option<String>,
    pub q: Option<String>,
}

pub async fn get_figures(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(params): Query<FiguresQuery>,
) -> Result<Json<FiguresResponseDto>, AppError> {
    let era_filter = params
        .era
        .as_deref()
        .map(str::trim)
        .filter(|s| {
            !s.is_empty()
                && !s.eq_ignore_ascii_case("ALL")
                && !s.eq_ignore_ascii_case("ALL_ERAS")
        })
        .map(|s| s.to_uppercase());

    let (user, all_profiles) = if let Some(cached) = state.get_cached_figures_all() {
        let (user_id, _) = resolve_optional_user_or_guest(&state.db, &headers).await?;
        let user = fetch_user_header(&state.db, user_id).await?;
        (user, cached)
    } else {
        let user_fut = async {
            let (user_id, _) = resolve_optional_user_or_guest(&state.db, &headers).await?;
            fetch_user_header(&state.db, user_id).await
        };
        let rows_fut = async {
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

        let (user, rows) = tokio::try_join!(user_fut, rows_fut)?;
        let profiles: Vec<PhilosopherProfileDto> = rows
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
        state.set_cached_figures_all(profiles.clone());
        (user, profiles)
    };

    let mut early_stoa = 0u32;
    let mut middle_stoa = 0u32;
    let mut late_roman = 0u32;

    for p in &all_profiles {
        match p.era.as_str() {
            "EARLY_STOA" => early_stoa += 1,
            "MIDDLE_STOA" => middle_stoa += 1,
            "LATE_ROMAN" => late_roman += 1,
            _ => {}
        }
    }

    let spotlight_sage = all_profiles.iter().find(|p| p.is_spotlight).cloned();
    let spotlight_id = spotlight_sage.as_ref().map(|p| p.id);

    let search_lower = params
        .q
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_lowercase);

    let masters: Vec<PhilosopherProfileDto> = all_profiles
        .into_iter()
        .filter(|p| Some(p.id) != spotlight_id)
        .filter(|p| match &era_filter {
            Some(era) => p.era.eq_ignore_ascii_case(era),
            None => true,
        })
        .filter(|p| match &search_lower {
            Some(term) => {
                p.name.to_lowercase().contains(term)
                    || p.core_focus.to_lowercase().contains(term)
                    || p.masterpiece_title
                        .as_deref()
                        .unwrap_or_default()
                        .to_lowercase()
                        .contains(term)
            }
            None => true,
        })
        .collect();

    Ok(Json(FiguresResponseDto {
        user,
        era_counts: EraCountsDto {
            total_eras: 3,
            total_masters: masters.len() as u32,
            early_stoa,
            middle_stoa,
            late_roman,
        },
        spotlight_sage,
        masters,
    }))
}

pub async fn get_figure_detail(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(slug): Path<String>,
) -> Result<Json<PhilosopherDetailResponseDto>, AppError> {
    let user_fut = resolve_optional_user_or_guest(&state.db, &headers);
    let philosopher_fut = async {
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
        WHERE slug = ?
        LIMIT 1
        "#,
            slug
        )
        .fetch_optional(&state.db)
        .await
        .map_err(AppError::from)
    };

    let ((user_id, _), maybe_p) = tokio::try_join!(user_fut, philosopher_fut)?;
    let p = maybe_p.ok_or_else(|| AppError::NotFound(format!("Philosopher '{slug}' not found")))?;

    let philosopher = PhilosopherProfileDto {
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
    };

    let work_rows_fut = async {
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
        WHERE w.philosopher_id = ?
        ORDER BY w.is_canonical DESC, w.id ASC
        "#,
            philosopher.id
        )
        .fetch_all(&state.db)
        .await
        .map_err(AppError::from)
    };

    let passage_rows_fut = async {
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
        WHERE w.philosopher_id = ?
        ORDER BY w.id ASC, pa.sequence_order ASC, pa.id ASC
        "#,
            philosopher.id
        )
        .fetch_all(&state.db)
        .await
        .map_err(AppError::from)
    };

    let quote_tag_rows_fut = async {
        sqlx::query!(
            r#"
        SELECT qt.quote_id, t.id, t.slug, t.name, t.category
        FROM quote_tags qt
        INNER JOIN quotes q ON q.id = qt.quote_id
        INNER JOIN tags t ON t.id = qt.tag_id
        WHERE q.philosopher_id = ?
        ORDER BY t.id ASC
        "#,
            philosopher.id
        )
        .fetch_all(&state.db)
        .await
        .map_err(AppError::from)
    };

    let quote_rows_fut = async {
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
            q.is_editors_axiom AS "is_editors_axiom: bool",
            ufq.is_bookmarked AS "is_bookmarked?: bool"
        FROM quotes q
        INNER JOIN philosophers p ON p.id = q.philosopher_id
        LEFT JOIN user_favorite_quotes ufq ON ufq.quote_id = q.id AND ufq.user_id = ?
        WHERE q.philosopher_id = ?
        ORDER BY q.favorites_count DESC, q.id ASC
        "#,
            user_id,
            philosopher.id
        )
        .fetch_all(&state.db)
        .await
        .map_err(AppError::from)
    };

    let (work_rows, passage_rows, quote_tag_rows, quote_rows) = tokio::try_join!(
        work_rows_fut,
        passage_rows_fut,
        quote_tag_rows_fut,
        quote_rows_fut
    )?;

    let works = work_rows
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

    let passages = passage_rows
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

    let quotes = quote_rows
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
                is_bookmarked: q.is_bookmarked.unwrap_or(false),
                tags: q_tags,
            }
        })
        .collect();

    Ok(Json(PhilosopherDetailResponseDto {
        philosopher,
        works,
        passages,
        quotes,
    }))
}
