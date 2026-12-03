use serde::{Deserialize, Serialize};

use super::common::{PassageDetailDto, QuoteDto, UserHeaderDto};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DailyVirtueDto {
    pub name: String,
    pub greek_term: String,
    pub description: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EveningExaminationDto {
    pub entry_date: String,
    pub routine_type: String,
    pub prompt_text: String,
    pub controlled_reactions: bool,
    pub controlled_intentions: bool,
    pub controlled_efforts: bool,
    pub reactions_note: Option<String>,
    pub intentions_note: Option<String>,
    pub efforts_note: Option<String>,
    pub general_reflection: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MementoMoriBannerDto {
    pub eyebrow: String,
    pub message: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TodayResponseDto {
    pub user: UserHeaderDto,
    pub date_label: String,
    pub routine_label: String,
    pub daily_virtue: DailyVirtueDto,
    pub axiom_of_the_day: QuoteDto,
    pub daily_discourse: PassageDetailDto,
    pub evening_examination: EveningExaminationDto,
    pub memento_mori: MementoMoriBannerDto,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SaveExaminationRequest {
    pub user_id: Option<u64>,
    pub routine_type: Option<String>,
    pub controlled_reactions: bool,
    pub controlled_intentions: bool,
    pub controlled_efforts: bool,
    pub reactions_note: Option<String>,
    pub intentions_note: Option<String>,
    pub efforts_note: Option<String>,
    pub general_reflection: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SaveExaminationResponseDto {
    pub user: UserHeaderDto,
    pub examination: EveningExaminationDto,
    pub streak_incremented: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct JournalHistoryResponseDto {
    pub entries: Vec<EveningExaminationDto>,
}
