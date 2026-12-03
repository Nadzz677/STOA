use axum::{
    extract::{Query, State},
    http::HeaderMap,
    Json,
};
use chrono::Local;
use serde::Deserialize;

use crate::{
    auth::{resolve_user_id, stoic_rank_for_streak},
    error::AppError,
    models::{
        common::{fetch_user_header, PassageDetailDto, QuoteDto, TagDto, UserHeaderDto},
        today::{
            DailyVirtueDto, EveningExaminationDto, JournalHistoryResponseDto,
            MementoMoriBannerDto, SaveExaminationRequest, SaveExaminationResponseDto,
            TodayResponseDto,
        },
    },
    state::AppState,
};

#[derive(Debug, Deserialize)]
pub struct TodayQuery {
    pub user_id: Option<u64>,
}

pub async fn get_today(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(params): Query<TodayQuery>,
) -> Result<Json<TodayResponseDto>, AppError> {
    let user_id = resolve_user_id(&state.db, &headers, params.user_id).await?;
    let user = fetch_user_header(&state.db, user_id).await?;

    let axiom_row = sqlx::query!(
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
            q.is_editors_axiom AS "is_editors_axiom: bool",
            ufq.is_bookmarked AS "is_bookmarked?: bool"
        FROM quotes q
        INNER JOIN philosophers p ON p.id = q.philosopher_id
        LEFT JOIN user_favorite_quotes ufq ON ufq.quote_id = q.id AND ufq.user_id = ?
        ORDER BY q.is_daily_axiom DESC, q.id ASC
        LIMIT 1
        "#,
        user_id
    )
    .fetch_optional(&state.db)
    .await?
    .ok_or_else(|| AppError::NotFound("Daily axiom not found".to_string()))?;

    let axiom_tags = sqlx::query!(
        r#"
        SELECT t.id, t.slug, t.name, t.category
        FROM quote_tags qt
        INNER JOIN tags t ON t.id = qt.tag_id
        WHERE qt.quote_id = ?
        ORDER BY t.id ASC
        "#,
        axiom_row.id
    )
    .fetch_all(&state.db)
    .await?
    .into_iter()
    .map(|t| TagDto {
        id: t.id,
        slug: t.slug,
        name: t.name,
        category: t.category,
    })
    .collect();

    let mut virtue_name = axiom_row.virtue.clone();
    let mut virtue_greek = axiom_row.virtue_greek.clone();

    let mut axiom_of_the_day = QuoteDto {
        id: axiom_row.id,
        philosopher_id: axiom_row.philosopher_id,
        philosopher_slug: axiom_row.philosopher_slug,
        philosopher_name: axiom_row.philosopher_name,
        philosopher_short_name: axiom_row.philosopher_short_name,
        citation: axiom_row.citation,
        source_subtitle: axiom_row.source_subtitle,
        body: axiom_row.body,
        virtue: axiom_row.virtue,
        virtue_greek: axiom_row.virtue_greek,
        audio_duration_seconds: axiom_row.audio_duration_seconds,
        favorites_count: axiom_row.favorites_count,
        is_editors_axiom: axiom_row.is_editors_axiom,
        is_bookmarked: axiom_row.is_bookmarked.unwrap_or(false),
        tags: axiom_tags,
    };

    let discourse_row = sqlx::query!(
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
        ORDER BY pa.is_daily_discourse DESC, pa.id ASC
        LIMIT 1
        "#
    )
    .fetch_optional(&state.db)
    .await?
    .ok_or_else(|| AppError::NotFound("Daily discourse not found".to_string()))?;

    let mut daily_discourse = PassageDetailDto {
        id: discourse_row.id,
        work_id: discourse_row.work_id,
        work_title: discourse_row.work_title,
        philosopher_name: discourse_row.philosopher_name,
        section_ref: discourse_row.section_ref,
        title: discourse_row.title,
        excerpt: discourse_row.excerpt,
        body_text: discourse_row.body_text,
        estimated_read_minutes: discourse_row.estimated_read_minutes,
        audio_duration_seconds: discourse_row.audio_duration_seconds,
        category: discourse_row.category,
    };

    let published_curation = sqlx::query!(
        r#"
        SELECT
            dc.virtue,
            dc.virtue_greek,
            dc.philosopher_id,
            p.slug AS philosopher_slug,
            p.name AS philosopher_name,
            p.short_name AS philosopher_short_name,
            dc.work_id,
            dc.source_citation,
            dc.axiom_text,
            dc.discourse_title,
            dc.discourse_body,
            dc.estimated_read_minutes
        FROM daily_curations dc
        INNER JOIN philosophers p ON p.id = dc.philosopher_id
        WHERE dc.status = 'PUBLISHED'
          AND dc.publish_date <= CURRENT_DATE()
        ORDER BY dc.publish_date DESC, dc.id DESC
        LIMIT 1
        "#
    )
    .fetch_optional(&state.db)
    .await?;

    if let Some(cur) = published_curation {
        virtue_name = cur.virtue.clone();
        virtue_greek = cur.virtue_greek.clone();
        axiom_of_the_day.philosopher_id = cur.philosopher_id;
        axiom_of_the_day.philosopher_slug = cur.philosopher_slug;
        axiom_of_the_day.philosopher_name = cur.philosopher_name.clone();
        axiom_of_the_day.philosopher_short_name = cur.philosopher_short_name;
        axiom_of_the_day.citation = cur.source_citation.clone();
        axiom_of_the_day.body = cur.axiom_text;
        axiom_of_the_day.virtue = cur.virtue;
        axiom_of_the_day.virtue_greek = cur.virtue_greek;

        daily_discourse.philosopher_name = cur.philosopher_name;
        daily_discourse.section_ref = cur.source_citation;
        daily_discourse.title = cur.discourse_title;
        let first_line = cur
            .discourse_body
            .lines()
            .next()
            .unwrap_or(&cur.discourse_body);
        daily_discourse.excerpt = first_line.chars().take(180).collect();
        daily_discourse.body_text = cur.discourse_body;
        daily_discourse.estimated_read_minutes = cur.estimated_read_minutes;
        if let Some(wid) = cur.work_id {
            daily_discourse.work_id = wid;
        }
    }

    let journal_row = sqlx::query!(
        r#"
        SELECT
            entry_date,
            routine_type,
            prompt_text,
            controlled_reactions AS "controlled_reactions: bool",
            controlled_intentions AS "controlled_intentions: bool",
            controlled_efforts AS "controlled_efforts: bool",
            reactions_note,
            intentions_note,
            efforts_note,
            general_reflection
        FROM journal_entries
        WHERE user_id = ?
        ORDER BY entry_date DESC, id DESC
        LIMIT 1
        "#,
        user_id
    )
    .fetch_optional(&state.db)
    .await?;

    let evening_examination = match journal_row {
        Some(j) => EveningExaminationDto {
            entry_date: j.entry_date.format("%Y-%m-%d").to_string(),
            routine_type: j.routine_type,
            prompt_text: j.prompt_text,
            controlled_reactions: j.controlled_reactions,
            controlled_intentions: j.controlled_intentions,
            controlled_efforts: j.controlled_efforts,
            reactions_note: j.reactions_note,
            intentions_note: j.intentions_note,
            efforts_note: j.efforts_note,
            general_reflection: j.general_reflection,
        },
        None => EveningExaminationDto {
            entry_date: Local::now().format("%Y-%m-%d").to_string(),
            routine_type: "EVENING".to_string(),
            prompt_text: "What was truly within your control today?".to_string(),
            controlled_reactions: true,
            controlled_intentions: true,
            controlled_efforts: true,
            reactions_note: None,
            intentions_note: None,
            efforts_note: None,
            general_reflection: None,
        },
    };

    let date_label = Local::now().format("%A, %B %-d").to_string().to_uppercase();

    Ok(Json(TodayResponseDto {
        user,
        date_label,
        routine_label: "Sunrise Routine".to_string(),
        daily_virtue: DailyVirtueDto {
            name: virtue_name,
            greek_term: virtue_greek,
            description: "Self-mastery, deliberate restraint, and clarity of judgment in the face of impulse.".to_string(),
        },
        axiom_of_the_day,
        daily_discourse,
        evening_examination,
        memento_mori: MementoMoriBannerDto {
            eyebrow: "MEMENTO MORI".to_string(),
            message: "Live this day as if it were both your first and your last.".to_string(),
        },
    }))
}

#[derive(Debug, Deserialize)]
pub struct JournalHistoryQuery {
    pub user_id: Option<u64>,
    pub limit: Option<u32>,
}

pub async fn get_journal_history(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(params): Query<JournalHistoryQuery>,
) -> Result<Json<JournalHistoryResponseDto>, AppError> {
    let user_id = resolve_user_id(&state.db, &headers, params.user_id).await?;
    let limit = params.limit.unwrap_or(14).clamp(1, 50) as i64;

    let rows = sqlx::query!(
        r#"
        SELECT
            entry_date,
            routine_type,
            prompt_text,
            controlled_reactions AS "controlled_reactions: bool",
            controlled_intentions AS "controlled_intentions: bool",
            controlled_efforts AS "controlled_efforts: bool",
            reactions_note,
            intentions_note,
            efforts_note,
            general_reflection
        FROM journal_entries
        WHERE user_id = ?
        ORDER BY entry_date DESC, id DESC
        LIMIT ?
        "#,
        user_id,
        limit
    )
    .fetch_all(&state.db)
    .await?;

    let entries = rows
        .into_iter()
        .map(|j| EveningExaminationDto {
            entry_date: j.entry_date.format("%Y-%m-%d").to_string(),
            routine_type: j.routine_type,
            prompt_text: j.prompt_text,
            controlled_reactions: j.controlled_reactions,
            controlled_intentions: j.controlled_intentions,
            controlled_efforts: j.controlled_efforts,
            reactions_note: j.reactions_note,
            intentions_note: j.intentions_note,
            efforts_note: j.efforts_note,
            general_reflection: j.general_reflection,
        })
        .collect();

    Ok(Json(JournalHistoryResponseDto { entries }))
}

pub async fn save_examination(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<SaveExaminationRequest>,
) -> Result<Json<SaveExaminationResponseDto>, AppError> {
    let user_id = resolve_user_id(&state.db, &headers, payload.user_id).await?;
    let routine_type = payload
        .routine_type
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_uppercase)
        .unwrap_or_else(|| "EVENING".to_string());

    if routine_type != "MORNING" && routine_type != "EVENING" {
        return Err(AppError::BadRequest(
            "routineType must be MORNING or EVENING".to_string(),
        ));
    }

    let today = Local::now().date_naive();
    let prompt_text = "What was truly within your control today?".to_string();

    let mut tx = state.db.begin().await?;

    sqlx::query!(
        r#"
        INSERT INTO journal_entries (
            user_id,
            entry_date,
            routine_type,
            prompt_text,
            controlled_reactions,
            controlled_intentions,
            controlled_efforts,
            reactions_note,
            intentions_note,
            efforts_note,
            general_reflection
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
            controlled_reactions = ?,
            controlled_intentions = ?,
            controlled_efforts = ?,
            reactions_note = ?,
            intentions_note = ?,
            efforts_note = ?,
            general_reflection = ?
        "#,
        user_id,
        today,
        routine_type,
        prompt_text,
        payload.controlled_reactions,
        payload.controlled_intentions,
        payload.controlled_efforts,
        payload.reactions_note,
        payload.intentions_note,
        payload.efforts_note,
        payload.general_reflection,
        payload.controlled_reactions,
        payload.controlled_intentions,
        payload.controlled_efforts,
        payload.reactions_note,
        payload.intentions_note,
        payload.efforts_note,
        payload.general_reflection
    )
    .execute(&mut *tx)
    .await?;

    let user_row = sqlx::query!(
        r#"
        SELECT
            id,
            display_name,
            stoic_state_badge,
            current_streak_days,
            longest_streak_days,
            avatar_url,
            last_active_date
        FROM users
        WHERE id = ?
        FOR UPDATE
        "#,
        user_id
    )
    .fetch_optional(&mut *tx)
    .await?
    .ok_or_else(|| AppError::NotFound(format!("User {user_id} not found")))?;

    let yesterday = today - chrono::Duration::days(1);
    let (new_streak, streak_incremented) = match user_row.last_active_date {
        Some(last_date) if last_date == today => (user_row.current_streak_days, false),
        Some(last_date) if last_date == yesterday => (user_row.current_streak_days + 1, true),
        None => (user_row.current_streak_days.max(1), true),
        Some(_) => (1, true),
    };

    let new_longest = user_row.longest_streak_days.max(new_streak);
    let new_badge = stoic_rank_for_streak(new_streak).to_string();

    sqlx::query!(
        r#"
        UPDATE users
        SET current_streak_days = ?,
            longest_streak_days = ?,
            last_active_date = ?,
            stoic_state_badge = ?
        WHERE id = ?
        "#,
        new_streak,
        new_longest,
        today,
        new_badge,
        user_id
    )
    .execute(&mut *tx)
    .await?;

    tx.commit().await?;

    Ok(Json(SaveExaminationResponseDto {
        user: UserHeaderDto {
            id: user_row.id,
            display_name: user_row.display_name,
            stoic_state_badge: new_badge,
            current_streak_days: new_streak,
            longest_streak_days: new_longest,
            avatar_url: user_row.avatar_url,
        },
        examination: EveningExaminationDto {
            entry_date: today.format("%Y-%m-%d").to_string(),
            routine_type,
            prompt_text,
            controlled_reactions: payload.controlled_reactions,
            controlled_intentions: payload.controlled_intentions,
            controlled_efforts: payload.controlled_efforts,
            reactions_note: payload.reactions_note,
            intentions_note: payload.intentions_note,
            efforts_note: payload.efforts_note,
            general_reflection: payload.general_reflection,
        },
        streak_incremented,
    }))
}
