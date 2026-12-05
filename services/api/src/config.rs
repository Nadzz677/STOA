use std::env;

#[derive(Debug, Clone)]
pub struct Config {
    pub database_url: String,
    pub api_host: String,
    pub api_port: u16,
    pub cors_allowed_origins: Vec<String>,
    pub admin_email: Option<String>,
    pub admin_password: Option<String>,
    pub admin_username: String,
    pub admin_display_name: String,
}

impl Config {
    pub fn from_env() -> Self {
        let database_url =
            env::var("DATABASE_URL").expect("DATABASE_URL environment variable must be set");

        let port_env = env::var("PORT")
            .ok()
            .and_then(|v| v.parse::<u16>().ok());
        let api_port = port_env
            .or_else(|| {
                env::var("API_PORT")
                    .ok()
                    .and_then(|v| v.parse::<u16>().ok())
            })
            .unwrap_or(8080);

        let api_host = env::var("API_HOST").unwrap_or_else(|_| {
            if port_env.is_some() {
                "0.0.0.0".to_string()
            } else {
                "127.0.0.1".to_string()
            }
        });

        let mut cors_allowed_origins: Vec<String> = env::var("CORS_ALLOWED_ORIGINS")
            .unwrap_or_default()
            .split(',')
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .map(str::to_string)
            .collect();

        if cors_allowed_origins.is_empty() {
            for origin in [
                "http://localhost:5173",
                "http://127.0.0.1:5173",
                "http://localhost:5174",
                "http://127.0.0.1:5174",
            ] {
                cors_allowed_origins.push(origin.to_string());
            }
        }

        for tauri_origin in [
            "tauri://localhost",
            "http://tauri.localhost",
            "https://tauri.localhost",
        ] {
            if !cors_allowed_origins.iter().any(|o| o == tauri_origin) {
                cors_allowed_origins.push(tauri_origin.to_string());
            }
        }

        let admin_email = env::var("ADMIN_EMAIL")
            .ok()
            .map(|v| v.trim().to_lowercase())
            .filter(|v| !v.is_empty());
        let admin_password = env::var("ADMIN_PASSWORD")
            .ok()
            .filter(|v| !v.trim().is_empty());
        let admin_username = env::var("ADMIN_USERNAME")
            .ok()
            .map(|v| v.trim().to_lowercase())
            .filter(|v| !v.is_empty())
            .unwrap_or_else(|| "stoa_admin".to_string());
        let admin_display_name = env::var("ADMIN_DISPLAY_NAME")
            .ok()
            .map(|v| v.trim().to_string())
            .filter(|v| !v.is_empty())
            .unwrap_or_else(|| "Stoa Curator".to_string());

        Self {
            database_url,
            api_host,
            api_port,
            cors_allowed_origins,
            admin_email,
            admin_password,
            admin_username,
            admin_display_name,
        }
    }
}
