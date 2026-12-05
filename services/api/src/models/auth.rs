use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RegisterRequest {
    pub username: String,
    pub email: String,
    pub display_name: String,
    pub password: String,
    pub device_label: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LoginRequest {
    pub identifier: String,
    pub password: String,
    pub device_label: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateProfileRequest {
    pub display_name: Option<String>,
    pub morning_reminder_time: Option<String>,
    pub evening_reminder_time: Option<String>,
    pub preferred_virtue: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PractitionerUserDto {
    pub id: u64,
    pub username: String,
    pub email: Option<String>,
    pub role: String,
    pub display_name: String,
    pub stoic_state_badge: String,
    pub current_streak_days: u32,
    pub longest_streak_days: u32,
    pub avatar_url: Option<String>,
    pub morning_reminder_time: String,
    pub evening_reminder_time: String,
    pub preferred_virtue: String,
    pub is_guest: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PracticeStatsDto {
    pub total_journal_entries: u32,
    pub saved_quotes_count: u32,
    pub works_in_progress_count: u32,
    pub completed_works_count: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RankMilestoneDto {
    pub name: String,
    pub min_days: u32,
    pub reached: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RankProgressDto {
    pub current_rank: String,
    pub next_rank: Option<String>,
    pub days_to_next_rank: u32,
    pub milestones: Vec<RankMilestoneDto>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PractitionerProfileDto {
    pub user: PractitionerUserDto,
    pub stats: PracticeStatsDto,
    pub recent_activity_dates: Vec<String>,
    pub rank_progress: RankProgressDto,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AuthResponseDto {
    pub token: String,
    pub profile: PractitionerProfileDto,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LogoutResponseDto {
    pub ok: bool,
}
