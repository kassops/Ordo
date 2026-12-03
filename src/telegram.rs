use anyhow::{anyhow, Context};
use serde::Deserialize;

const API_BASE: &str = "https://api.telegram.org/bot";

#[derive(Clone)]
pub struct TelegramClient {
    http: reqwest::Client,
    chat_id: i64,
    base: String,
}

#[derive(Debug, Deserialize)]
pub struct Update {
    pub update_id: i64,
    pub message: Option<Message>,
}

#[derive(Debug, Deserialize)]
pub struct Message {
    pub chat: Chat,
    pub text: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct Chat {
    pub id: i64,
}

#[derive(Debug, Deserialize)]
struct GetUpdatesResponse {
    result: Vec<Update>,
}

#[derive(Debug, Deserialize)]
struct TelegramResponse {
    ok: bool,
    #[serde(default)]
    description: Option<String>,
}

impl TelegramClient {
    pub fn new(token: String, chat_id: i64) -> Self {
        let base = format!("{API_BASE}{token}");
        TelegramClient {
            http: reqwest::Client::new(),
            chat_id,
            base,
        }
    }

    pub fn chat_id(&self) -> i64 {
        self.chat_id
    }

    pub async fn send_message(&self, text: &str) -> anyhow::Result<()> {
        let url = format!("{}/sendMessage", self.base);
        let resp: TelegramResponse = self
            .http
            .post(&url)
            .json(&serde_json::json!({
                "chat_id": self.chat_id,
                "text": text,
            }))
            .send()
            .await
            .context("failed to send telegram message")?
            .json()
            .await
            .context("failed to parse telegram response")?;

        if !resp.ok {
            return Err(anyhow!(
                "telegram error: {}",
                resp.description.unwrap_or_else(|| "unknown".into())
            ));
        }
        Ok(())
    }

    pub async fn get_updates(&self, offset: i64) -> anyhow::Result<Vec<Update>> {
        let url = format!("{}/getUpdates", self.base);
        let resp = self
            .http
            .post(&url)
            .json(&serde_json::json!({
                "timeout": 30,
                "offset": offset,
            }))
            .send()
            .await
            .context("failed to poll telegram updates")?
            .json::<GetUpdatesResponse>()
            .await
            .context("failed to parse updates response")?;

        Ok(resp.result)
    }
}
