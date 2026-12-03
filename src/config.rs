use serde::Deserialize;

#[derive(Debug, Clone, Deserialize)]
pub struct Config {
    #[serde(default = "default_bind")]
    pub bind: String,
    #[serde(default = "default_database_url")]
    pub database_url: String,
    pub telegram_bot_token: Option<String>,
    pub telegram_chat_id: Option<i64>,
    pub auth_token: Option<String>,
    #[serde(default = "default_summary_time")]
    pub summary_time: String,
}

fn default_bind() -> String {
    "0.0.0.0:8080".to_string()
}

fn default_database_url() -> String {
    "sqlite://taskflow.db".to_string()
}

fn default_summary_time() -> String {
    "07:00".to_string()
}

impl Config {
    pub fn from_env() -> anyhow::Result<Self> {
        dotenvy::dotenv().ok();
        let cfg = config_from_env();
        Ok(cfg)
    }
}

fn config_from_env() -> Config {
    let bind = std::env::var("TASKFLOW_BIND").unwrap_or_else(|_| default_bind());
    let database_url =
        std::env::var("DATABASE_URL").unwrap_or_else(|_| default_database_url());
    let telegram_bot_token = std::env::var("TELEGRAM_BOT_TOKEN")
        .ok()
        .filter(|s| !s.trim().is_empty());
    let telegram_chat_id = std::env::var("TELEGRAM_CHAT_ID")
        .ok()
        .and_then(|s| s.parse::<i64>().ok());
    let auth_token = std::env::var("TASKFLOW_AUTH_TOKEN")
        .ok()
        .filter(|s| !s.trim().is_empty());
    let summary_time =
        std::env::var("SUMMARY_TIME").unwrap_or_else(|_| default_summary_time());

    Config {
        bind,
        database_url,
        telegram_bot_token,
        telegram_chat_id,
        auth_token,
        summary_time,
    }
}
