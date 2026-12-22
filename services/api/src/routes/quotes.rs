use std::collections::HashMap;

use axum::{
    extract::{Path, Query, State},
    http::HeaderMap,
    Json,
};
use serde::Deserialize;

use crate::{
    auth::{escape_like, require_authenticated_user, resolve_optional_user_or_guest},
    error::AppError,
    models::{
        common::{fetch_user_header, QuoteDto, TagDto},
        quotes::{
            BookmarkToggleRequest, BookmarkToggleResponseDto, PhilosopherChipDto,
            QuotesResponseDto,
        },
    },
    state::AppState,
};

#[derive(Debug, Deserialize)]
pub struct QuotesQuery {
    pub philosopher: Option<String>,
    pub tag: Option<String>,
    pub mode: Option<String>,
    pub q: Option<String>,
}

pub async fn get_quotes(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(params): Query<QuotesQuery>,
) -> Result<Json<QuotesResponseDto>, AppError> {
    let (user_id, _) = resolve_optional_user_or_guest(&state.db, &headers).await?;

    let philosopher_slug = params
        .philosopher
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty() && !s.eq_ignore_ascii_case("all"))
        .map(str::to_lowercase);

    let tag_slug = params
        .tag
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_lowercase);

    let search_like = params
        .q
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(|s| format!("%{}%", escape_like(s)));

    let saved_only = params
        .mode
        .as_deref()
        .map(|m| m.eq_ignore_ascii_case("saved"))
        .unwrap_or(false);

    let user_fut = fetch_user_header(&state.db, user_id);

    let total_fut = async {
        sqlx::query!(r#"SELECT COUNT(*) AS "count!: i64" FROM quotes"#)
            .fetch_one(&state.db)
            .await
            .map_err(AppError::from)
    };

    let philosophers_fut = async {
        sqlx::query!(
            r#"
        SELECT id, slug, short_name
        FROM philosophers
        ORDER BY sort_year ASC, id ASC
        "#
        )
        .fetch_all(&state.db)
        .await
        .map_err(AppError::from)
    };

    let tags_fut = async {
        sqlx::query!(
            r#"
        SELECT id, slug, name, category
        FROM tags
        ORDER BY id ASC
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
            q.is_editors_axiom AS "is_editors_axiom: bool",
            ufq.is_bookmarked AS "is_bookmarked?: bool"
        FROM quotes q
        INNER JOIN philosophers p ON p.id = q.philosopher_id
        LEFT JOIN user_favorite_quotes ufq ON ufq.quote_id = q.id AND ufq.user_id = ?
        WHERE (? IS NULL OR p.slug = ?)
          AND (? = FALSE OR ufq.is_bookmarked = TRUE)
          AND (
              ? IS NULL OR EXISTS (
                  SELECT 1
                  FROM quote_tags qt2
                  INNER JOIN tags t2 ON t2.id = qt2.tag_id
                  WHERE qt2.quote_id = q.id AND t2.slug = ?
              )
          )
          AND (? IS NULL OR q.body LIKE ? ESCAPE '\\' OR q.citation LIKE ? ESCAPE '\\' OR p.name LIKE ? ESCAPE '\\')
        ORDER BY q.favorites_count DESC, q.id ASC
        "#,
            user_id,
            philosopher_slug,
            philosopher_slug,
            saved_only,
            tag_slug,
            tag_slug,
            search_like,
            search_like,
            search_like,
            search_like
        )
        .fetch_all(&state.db)
        .await
        .map_err(AppError::from)
    };

    let (user, total_row, philosopher_rows, tag_rows, quote_tag_rows, quote_rows) =
        tokio::try_join!(
            user_fut,
            total_fut,
            philosophers_fut,
            tags_fut,
            quote_tags_fut,
            quotes_fut
        )?;

    let philosophers = philosopher_rows
        .into_iter()
        .map(|p| PhilosopherChipDto {
            id: p.id,
            slug: p.slug,
            short_name: p.short_name,
        })
        .collect();

    let tags = tag_rows
        .into_iter()
        .map(|t| TagDto {
            id: t.id,
            slug: t.slug,
            name: t.name,
            category: t.category,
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

    Ok(Json(QuotesResponseDto {
        user,
        total_contemplations: total_row.count.max(0) as u32,
        philosophers,
        tags,
        quotes,
    }))
}

pub async fn toggle_quote_bookmark(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(quote_id): Path<u64>,
    _payload: Option<Json<BookmarkToggleRequest>>,
) -> Result<Json<BookmarkToggleResponseDto>, AppError> {
    let user_id = require_authenticated_user(&state.db, &headers).await?;

    let mut tx = state.db.begin().await?;

    let quote_row = sqlx::query!(
        r#"
        SELECT id
        FROM quotes
        WHERE id = ?
        FOR UPDATE
        "#,
        quote_id
    )
    .fetch_optional(&mut *tx)
    .await?
    .ok_or_else(|| AppError::NotFound(format!("Quote {quote_id} not found")))?;

    let existing = sqlx::query!(
        r#"
        SELECT is_bookmarked AS "is_bookmarked: bool"
        FROM user_favorite_quotes
        WHERE user_id = ? AND quote_id = ?
        LIMIT 1
        "#,
        user_id,
        quote_row.id
    )
    .fetch_optional(&mut *tx)
    .await?;

    let currently_bookmarked = existing.map(|row| row.is_bookmarked).unwrap_or(false);
    let new_bookmarked = !currently_bookmarked;

    if new_bookmarked {
        sqlx::query!(
            r#"
            INSERT INTO user_favorite_quotes (user_id, quote_id, is_bookmarked)
            VALUES (?, ?, TRUE)
            ON DUPLICATE KEY UPDATE is_bookmarked = TRUE
            "#,
            user_id,
            quote_row.id
        )
        .execute(&mut *tx)
        .await?;

        sqlx::query!(
            r#"
            UPDATE quotes
            SET favorites_count = favorites_count + 1
            WHERE id = ?
            "#,
            quote_row.id
        )
        .execute(&mut *tx)
        .await?;
    } else {
        sqlx::query!(
            r#"
            DELETE FROM user_favorite_quotes
            WHERE user_id = ? AND quote_id = ?
            "#,
            user_id,
            quote_row.id
        )
        .execute(&mut *tx)
        .await?;

        sqlx::query!(
            r#"
            UPDATE quotes
            SET favorites_count = CASE
                WHEN favorites_count > 0 THEN favorites_count - 1
                ELSE 0
            END
            WHERE id = ?
            "#,
            quote_row.id
        )
        .execute(&mut *tx)
        .await?;
    }

    let updated = sqlx::query!(
        r#"
        SELECT favorites_count
        FROM quotes
        WHERE id = ?
        "#,
        quote_row.id
    )
    .fetch_one(&mut *tx)
    .await?;

    tx.commit().await?;

    Ok(Json(BookmarkToggleResponseDto {
        quote_id: quote_row.id,
        is_bookmarked: new_bookmarked,
        favorites_count: updated.favorites_count,
    }))
}
