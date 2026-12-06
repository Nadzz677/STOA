use serde::{Deserialize, Serialize};

use super::common::{PassageDetailDto, UserHeaderDto};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ReadingProgressDto {
    pub work_id: u64,
    pub work_slug: String,
    pub work_title: String,
    pub philosopher_name: String,
    pub current_passage_id: u64,
    pub section_ref: String,
    pub excerpt: String,
    pub progress_percent: u8,
    pub minutes_remaining: u16,
    pub status: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkCardDto {
    pub id: u64,
    pub slug: String,
    pub title: String,
    pub philosopher_id: u64,
    pub philosopher_name: String,
    pub work_type_badge: String,
    pub synopsis: String,
    pub category: String,
    pub cover_theme: String,
    pub total_passages: u32,
    pub is_canonical: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AnthologyCardDto {
    pub id: u64,
    pub slug: String,
    pub title: String,
    pub subtitle_meta: String,
    pub description: Option<String>,
    pub icon_key: String,
    pub curated_count: u16,
    pub sort_order: u16,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LibraryResponseDto {
    pub user: UserHeaderDto,
    pub categories: Vec<String>,
    pub active_progress: Option<ReadingProgressDto>,
    pub canonical_works: Vec<WorkCardDto>,
    pub completed_works: Vec<WorkCardDto>,
    pub anthologies: Vec<AnthologyCardDto>,
    pub random_fragment: Option<PassageDetailDto>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkReaderResponseDto {
    pub work: WorkCardDto,
    pub passages: Vec<PassageDetailDto>,
    pub active_progress: Option<ReadingProgressDto>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AnthologyReaderResponseDto {
    pub anthology: AnthologyCardDto,
    pub passages: Vec<PassageDetailDto>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateReadingProgressRequest {
    pub work_id: u64,
    pub current_passage_id: u64,
    pub progress_percent: u8,
    pub minutes_remaining: u16,
}
