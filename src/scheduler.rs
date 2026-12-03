use chrono::{Datelike, NaiveTime};

use crate::telegram::TelegramClient;
use crate::AppState;

pub async fn spawn_scheduler(state: AppState) -> anyhow::Result<()> {
    let summary_time = NaiveTime::parse_from_str(&state.config.summary_time, "%H:%M")
        .unwrap_or_else(|_| NaiveTime::from_hms_opt(7, 0, 0).unwrap());

    tokio::spawn(async move {
        let mut last_rollover = chrono::Local::now().date_naive();
        let mut last_summary = chrono::Local::now().date_naive();

        loop {
            let now = chrono::Local::now();
            let today = now.date_naive();

            if today != last_rollover {
                if let Err(e) = rollover_recurring(&state.pool).await {
                    tracing::warn!("rollover failed: {e}");
                }
                last_rollover = today;
            }

            if today != last_summary && now.time() >= summary_time {
                if let Err(e) = send_daily_summary(&state).await {
                    tracing::warn!("daily summary failed: {e}");
                }
                last_summary = today;
            }

            tokio::time::sleep(std::time::Duration::from_secs(30)).await;
        }
    });

    Ok(())
}

async fn rollover_recurring(pool: &sqlx::SqlitePool) -> anyhow::Result<()> {
    // Move daily tasks currently in a "done" column back to the project's first column.
    sqlx::query(
        r#"
        UPDATE tasks
        SET column_id = (
                SELECT c2.id FROM board_columns c2
                WHERE c2.project_id = tasks.project_id
                ORDER BY c2.position, c2.id LIMIT 1
            ),
            last_completed_at = NULL,
            updated_at = datetime('now')
        WHERE recurrence = 'daily'
          AND column_id IN (SELECT id FROM board_columns WHERE is_done = 1)
        "#,
    )
    .execute(pool)
    .await?;

    let today = chrono::Local::now().weekday().num_days_from_monday() + 1;

    let weekly: Vec<(i64, Option<String>)> = sqlx::query_as(
        r#"
        SELECT t.id, t.recurrence_days
        FROM tasks t
        JOIN board_columns c ON t.column_id = c.id
        WHERE t.recurrence = 'weekly' AND c.is_done = 1
        "#,
    )
    .fetch_all(pool)
    .await?;

    for (id, days) in weekly {
        let matches = days.as_deref().is_some_and(|d| {
            d.split(',')
                .any(|x| x.trim().parse::<u32>().ok() == Some(today))
        });
        if matches {
            sqlx::query(
                r#"
                UPDATE tasks
                SET column_id = (
                        SELECT c2.id FROM board_columns c2
                        WHERE c2.project_id = tasks.project_id
                        ORDER BY c2.position, c2.id LIMIT 1
                    ),
                    last_completed_at = NULL,
                    updated_at = datetime('now')
                WHERE id = ?
                "#,
            )
            .bind(id)
            .execute(pool)
            .await?;
        }
    }

    tracing::info!("rollover completed");
    Ok(())
}

async fn send_daily_summary(state: &AppState) -> anyhow::Result<()> {
    let (Some(token), Some(chat_id)) = (
        &state.config.telegram_bot_token,
        state.config.telegram_chat_id,
    ) else {
        return Ok(());
    };

    let s = crate::db::fetch_summary(&state.pool).await?;
    let text = crate::db::format_summary(&s);

    let client = TelegramClient::new(token.clone(), chat_id);
    client.send_message(&text).await?;
    tracing::info!("daily summary sent");
    Ok(())
}
