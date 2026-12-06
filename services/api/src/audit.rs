use axum::http::HeaderMap;
use sqlx::MySqlPool;

#[derive(Debug, Clone)]
pub struct AdminActor {
    pub user_id: u64,
    pub label: String,
}

pub fn extract_client_meta(headers: &HeaderMap) -> String {
    let ip = headers
        .get("x-forwarded-for")
        .or_else(|| headers.get("cf-connecting-ip"))
        .and_then(|v| v.to_str().ok())
        .and_then(|s| s.split(',').next())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or("unknown-ip");

    let ua = headers
        .get("user-agent")
        .and_then(|v| v.to_str().ok())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or("unknown-client");

    format!("{ip} · {ua}").chars().take(180).collect()
}

pub async fn record_audit_log(
    db: &MySqlPool,
    actor_user_id: Option<u64>,
    actor_label: &str,
    action: &str,
    category: &str,
    entity_type: Option<&str>,
    entity_id: Option<u64>,
    summary: &str,
    details: Option<&str>,
) {
    let safe_actor: String = actor_label.trim().chars().take(190).collect();
    let safe_action: String = action.trim().chars().take(48).collect();
    let safe_category: String = category.trim().chars().take(24).collect();
    let safe_entity: Option<String> = entity_type.map(|v| v.trim().chars().take(32).collect());
    let safe_summary: String = summary.trim().chars().take(255).collect();
    let safe_details: Option<String> = details
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(|s| s.chars().take(500).collect());

    let res = sqlx::query(
        r#"
        INSERT INTO admin_audit_logs (
            actor_user_id, actor_label, action, category,
            entity_type, entity_id, summary, details
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        "#,
    )
    .bind(actor_user_id)
    .bind(safe_actor)
    .bind(safe_action)
    .bind(safe_category)
    .bind(safe_entity)
    .bind(entity_id)
    .bind(safe_summary)
    .bind(safe_details)
    .execute(db)
    .await;

    if let Err(err) = res {
        tracing::warn!(?err, "Failed to persist admin_audit_logs entry");
    }
}
