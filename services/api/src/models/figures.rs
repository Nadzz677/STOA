use serde::{Deserialize, Serialize};

use super::common::{PassageDetailDto, QuoteDto, UserHeaderDto};
use super::library::WorkCardDto;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EraCountsDto {
    pub total_eras: u32,
    pub total_masters: u32,
    pub early_stoa: u32,
    pub middle_stoa: u32,
    pub late_roman: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PhilosopherProfileDto {
    pub id: u64,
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
    pub avatar_url: Option<String>,
    pub books_display_count: u32,
    pub passages_display_count: u32,
    pub quotes_display_count: u32,
    pub is_spotlight: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FiguresResponseDto {
    pub user: UserHeaderDto,
    pub era_counts: EraCountsDto,
    pub spotlight_sage: Option<PhilosopherProfileDto>,
    pub masters: Vec<PhilosopherProfileDto>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PhilosopherDetailResponseDto {
    pub philosopher: PhilosopherProfileDto,
    pub works: Vec<WorkCardDto>,
    pub passages: Vec<PassageDetailDto>,
    pub quotes: Vec<QuoteDto>,
}
