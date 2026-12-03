use sqlx::SqlitePool;

use crate::telegram::{TelegramClient, Update};

const HELP: &str = r#"🤖 *Ordo*

Comandos:
• `/projetos` — lista projetos
• `/tarefas [projeto]` — tarefas em aberto (todas ou de um projeto)
• `/resumo` — resumo do dia (por projeto)
• `/nova <projeto> <título> [--daily | --weekly <dias>]` — cria tarefa
• `/done <id>` — mover para a coluna "concluído"
• `/abrir <id>` — mover de volta para a primeira coluna
• `/help` — esta ajuda"#;

pub async fn spawn_bot(token: String, chat_id: i64, pool: SqlitePool) {
    tokio::spawn(async move {
        let client = TelegramClient::new(token, chat_id);
        let bot = Bot { client, pool };
        tracing::info!("telegram bot started (chat_id={chat_id})");
        bot.run().await;
    });
}

struct Bot {
    client: TelegramClient,
    pool: SqlitePool,
}

impl Bot {
    async fn run(&self) {
        let mut offset: i64 = 0;
        loop {
            match self.client.get_updates(offset).await {
                Ok(updates) => {
                    for update in updates {
                        offset = update.update_id + 1;
                        if let Err(e) = self.handle_update(&update).await {
                            tracing::warn!("error handling update: {e}");
                        }
                    }
                }
                Err(e) => {
                    tracing::warn!("getUpdates failed: {e}");
                    tokio::time::sleep(std::time::Duration::from_secs(5)).await;
                }
            }
        }
    }

    async fn handle_update(&self, update: &Update) -> anyhow::Result<()> {
        let Some(message) = &update.message else {
            return Ok(());
        };
        if message.chat.id != self.client.chat_id() {
            return Ok(());
        }
        let Some(text) = &message.text else {
            return Ok(());
        };

        let reply = match self.dispatch(text.trim()).await {
            Ok(Some(r)) => r,
            Ok(None) => return Ok(()),
            Err(e) => format!("Erro: {e}"),
        };
        self.client.send_message(&reply).await?;
        Ok(())
    }

    async fn dispatch(&self, text: &str) -> anyhow::Result<Option<String>> {
        if text == "/start" || text == "/help" {
            return Ok(Some(HELP.to_string()));
        }
        if text == "/projetos" {
            return Ok(Some(self.list_projects().await?));
        }
        if text == "/resumo" {
            return Ok(Some(self.summary_text().await?));
        }
        if let Some(rest) = text.strip_prefix("/tarefas ") {
            return Ok(Some(self.list_tasks(rest.trim()).await?));
        }
        if text == "/tarefas" {
            return Ok(Some(self.list_tasks("").await?));
        }
        if let Some(rest) = text.strip_prefix("/nova ") {
            return Ok(Some(self.create(rest).await?));
        }
        if let Some(rest) = text.strip_prefix("/done ") {
            return Ok(Some(self.move_to_done(rest.trim().parse()?).await?));
        }
        if let Some(rest) = text.strip_prefix("/abrir ") {
            return Ok(Some(self.move_to_backlog(rest.trim().parse()?).await?));
        }
        Ok(None)
    }

    async fn list_projects(&self) -> anyhow::Result<String> {
        let rows: Vec<(i64, String)> =
            sqlx::query_as("SELECT id, name FROM projects ORDER BY name")
                .fetch_all(&self.pool)
                .await?;

        if rows.is_empty() {
            return Ok("Nenhum projeto ainda.".to_string());
        }
        let mut lines = vec!["*Projetos:*".to_string()];
        for (id, name) in rows {
            lines.push(format!("{id}. {name}"));
        }
        Ok(lines.join("\n"))
    }

    async fn list_tasks(&self, project_filter: &str) -> anyhow::Result<String> {
        let project_id = if project_filter.is_empty() {
            None
        } else {
            Some(find_project_id(&self.pool, project_filter).await?)
        };

        let mut query = String::from(
            "SELECT t.id, t.title, p.name FROM tasks t \
             JOIN projects p ON t.project_id = p.id \
             LEFT JOIN board_columns c ON t.column_id = c.id \
             WHERE (c.id IS NULL OR c.is_done = 0)",
        );
        let mut binds: Vec<String> = Vec::new();
        if let Some(pid) = project_id {
            query.push_str(" AND t.project_id = ?");
            binds.push(pid.to_string());
        }
        query.push_str(" ORDER BY p.name, t.id");

        let mut q = sqlx::query_as::<_, (i64, String, String)>(&query);
        for b in &binds {
            q = q.bind(b);
        }
        let rows = q.fetch_all(&self.pool).await?;

        if rows.is_empty() {
            return Ok("Nenhuma tarefa em aberto. 🎉".to_string());
        }

        let mut lines = vec!["*Tarefas em aberto:*".to_string()];
        for (id, title, project) in rows {
            lines.push(format!("{id}. [{project}] {title}"));
        }
        Ok(lines.join("\n"))
    }

    async fn summary_text(&self) -> anyhow::Result<String> {
        let s = crate::db::fetch_summary(&self.pool).await?;
        Ok(crate::db::format_summary(&s))
    }

    async fn create(&self, args: &str) -> anyhow::Result<String> {
        let mut parts = args.split_whitespace().peekable();
        let Some(project_name) = parts.next() else {
            return Ok("Uso: /nova <projeto> <título> [--daily | --weekly <dias>]".to_string());
        };

        let mut title = String::new();
        let mut recurrence = "none".to_string();
        let mut recurrence_days: Option<String> = None;

        while let Some(word) = parts.next() {
            match word {
                "--daily" => recurrence = "daily".to_string(),
                "--weekly" => {
                    recurrence = "weekly".to_string();
                    if let Some(days) = parts.next() {
                        recurrence_days = Some(days.to_string());
                    }
                }
                _ => {
                    if !title.is_empty() {
                        title.push(' ');
                    }
                    title.push_str(word);
                }
            }
        }

        if title.is_empty() {
            return Ok("Uso: /nova <projeto> <título> [--daily | --weekly <dias>]".to_string());
        }

        let project_id = find_project_id(&self.pool, project_name).await?;
        let column_id: i64 = sqlx::query_scalar(
            "SELECT id FROM board_columns WHERE project_id = ? ORDER BY position, id LIMIT 1",
        )
        .bind(project_id)
        .fetch_one(&self.pool)
        .await?;

        let result = sqlx::query(
            "INSERT INTO tasks (project_id, column_id, title, recurrence, recurrence_days) \
             VALUES (?, ?, ?, ?, ?)",
        )
        .bind(project_id)
        .bind(column_id)
        .bind(&title)
        .bind(&recurrence)
        .bind(&recurrence_days)
        .execute(&self.pool)
        .await?;

        Ok(format!("✅ Tarefa criada (id {})", result.last_insert_rowid()))
    }

    async fn move_to_done(&self, id: i64) -> anyhow::Result<String> {
        let result = sqlx::query(
            "UPDATE tasks SET column_id = (SELECT id FROM board_columns c \
             WHERE c.project_id = tasks.project_id AND c.is_done = 1 \
             ORDER BY c.position, c.id LIMIT 1), updated_at = datetime('now') WHERE id = ?",
        )
        .bind(id)
        .execute(&self.pool)
        .await?;

        if result.rows_affected() == 0 {
            return Ok(format!("Tarefa {id} não encontrada."));
        }
        Ok(format!("✅ Tarefa {id} movida para concluído."))
    }

    async fn move_to_backlog(&self, id: i64) -> anyhow::Result<String> {
        let result = sqlx::query(
            "UPDATE tasks SET column_id = (SELECT id FROM board_columns c \
             WHERE c.project_id = tasks.project_id ORDER BY c.position, c.id LIMIT 1), \
             updated_at = datetime('now') WHERE id = ?",
        )
        .bind(id)
        .execute(&self.pool)
        .await?;

        if result.rows_affected() == 0 {
            return Ok(format!("Tarefa {id} não encontrada."));
        }
        Ok(format!("↩️ Tarefa {id} movida para a primeira coluna."))
    }
}

async fn find_project_id(pool: &SqlitePool, name: &str) -> anyhow::Result<i64> {
    let id = sqlx::query_scalar::<_, i64>(
        "SELECT id FROM projects WHERE lower(name) = lower(?) LIMIT 1",
    )
    .bind(name)
    .fetch_optional(pool)
    .await?;

    id.ok_or_else(|| anyhow::anyhow!("projeto '{name}' não encontrado"))
}
