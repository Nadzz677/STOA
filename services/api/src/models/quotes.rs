use serde::{Deserialize, Serialize};

use super::common::{QuoteDto, TagDto, UserHeaderDto};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PhilosopherChipDto {
    pub id: u64,
    pub slug: String,
    pub short_name: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct QuotesResponseDto {
    pub user: UserHeaderDto,
    pub total_contemplations: u32,
    pub philosophers: Vec<PhilosopherChipDto>,
    pub tags: Vec<TagDto>,
    pub quotes: Vec<QuoteDto>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BookmarkToggleRequest {
    pub user_id: Option<u64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BookmarkToggleResponseDto {
    pub quote_id: u64,
    pub is_bookmarked: bool,
    pub favorites_count: u32,
}
