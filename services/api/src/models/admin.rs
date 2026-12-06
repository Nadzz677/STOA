use serde::{Deserialize, Serialize};

use super::{
    common::{PassageDetailDto, QuoteDto},
    figures::PhilosopherProfileDto,
    library::{AnthologyCardDto, WorkCardDto},
};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AdminMetricsDto {
    pub scheduled_days_ahead: u32,
    pub next_empty_date: String,
    pub total_quotes: u32,
    pub total_philosophers: u32,
    pub total_passages: u32,
    pub total_works: u32,
    pub active_anthologies: u32,
    pub total_tags: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DailyCurationDto {
    pub id: u64,
    pub day_number: u32,
    pub publish_date: String,
    pub virtue: String,
    pub virtue_greek: String,
    pub philosopher_id: u64,
    pub philosopher_name: String,
    pub work_id: Option<u64>,
    pub source_citation: String,
    pub axiom_text: String,
    pub discourse_title: String,
    pub discourse_body: String,
    pub estimated_read_minutes: u16,
    pub status: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AdminTagDto {
    pub id: u64,
    pub slug: String,
    pub name: String,
    pub category: String,
    pub usage_count: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AdminDashboardResponseDto {
    pub metrics: AdminMetricsDto,
    pub curations: Vec<DailyCurationDto>,
    pub philosophers: Vec<PhilosopherProfileDto>,
    pub works: Vec<WorkCardDto>,
    pub passages: Vec<PassageDetailDto>,
    pub quotes: Vec<QuoteDto>,
    pub anthologies: Vec<AnthologyCardDto>,
    pub tags: Vec<AdminTagDto>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpsertCurationRequest {
    pub day_number: u32,
    pub publish_date: String,
    pub virtue: String,
    pub virtue_greek: String,
    pub philosopher_id: u64,
    pub work_id: Option<u64>,
    pub source_citation: String,
    pub axiom_text: String,
    pub discourse_title: String,
    pub discourse_body: String,
    pub estimated_read_minutes: u16,
    pub status: String,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpsertQuoteRequest {
    pub philosopher_id: u64,
    pub work_id: Option<u64>,
    pub citation: String,
    pub source_subtitle: Option<String>,
    pub body: String,
    pub virtue: String,
    pub virtue_greek: String,
    pub is_editors_axiom: bool,
    pub tag_ids: Vec<u64>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpsertWorkRequest {
    pub philosopher_id: u64,
    pub slug: String,
    pub title: String,
    pub work_type_badge: String,
    pub synopsis: String,
    pub category: String,
    pub cover_theme: String,
    pub is_canonical: bool,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpsertPassageRequest {
    pub work_id: u64,
    pub section_ref: String,
    pub title: String,
    pub excerpt: String,
    pub body_text: String,
    pub estimated_read_minutes: u16,
    pub category: String,
    pub sequence_order: u32,
    pub is_daily_discourse: bool,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpsertPhilosopherRequest {
    pub slug: String,
    pub name: String,
    pub short_name: String,
    pub role_epithet: String,
    pub era: String,
    pub era_label: String,
    pub origin_city: Option<String>,
    pub lifespan: String,
    pub sort_year: i16,
    pub bio: String,
    pub core_focus: String,
    pub spotlight_quote: Option<String>,
    pub spotlight_quote_ref: Option<String>,
    pub masterpiece_label: Option<String>,
    pub masterpiece_title: Option<String>,
    pub masterpiece_meta: Option<String>,
    pub is_spotlight: bool,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpsertAnthologyRequest {
    pub slug: String,
    pub title: String,
    pub subtitle_meta: String,
    pub description: Option<String>,
    pub icon_key: String,
    pub curated_count: u16,
    pub sort_order: u16,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateTagRequest {
    pub name: String,
    pub category: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DeleteResponseDto {
    pub ok: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AuditLogEntryDto {
    pub id: u64,
    pub actor_user_id: Option<u64>,
    pub actor_label: String,
    pub action: String,
    pub category: String,
    pub entity_type: Option<String>,
    pub entity_id: Option<u64>,
    pub summary: String,
    pub details: Option<String>,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StagedChangeDto {
    pub id: u64,
    pub actor_user_id: Option<u64>,
    pub actor_label: String,
    pub entity_type: String,
    pub action: String,
    pub target_id: Option<u64>,
    pub summary: String,
    pub payload: serde_json::Value,
    pub status: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StageChangeRequest {
    pub entity_type: String,
    pub action: String,
    pub target_id: Option<u64>,
    pub summary: String,
    pub payload: Option<serde_json::Value>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PublishStagedResponseDto {
    pub published_count: u32,
}
