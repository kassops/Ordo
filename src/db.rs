use sqlx::sqlite::{SqliteConnectOptions, SqlitePool, SqlitePoolOptions};
use std::str::FromStr;

use crate::models::{ProjectSummary, Summary};

pub async fn init_pool(database_url: &str) -> anyhow::Result<SqlitePool> {
    let options = SqliteConnectOptions::from_str(database_url)?
        .create_if_missing(true)
        .foreign_keys(true);

    let pool = SqlitePoolOptions::new()
        .max_connections(5)
        .connect_with(options)
        .await?;

    init_schema(&pool).await?;
    Ok(pool)
}

async fn init_schema(pool: &SqlitePool) -> anyhow::Result<()> {
    sqlx::query(
        r#"
        CREATE TABLE IF NOT EXISTS projects (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            description TEXT,
            created_at TEXT NOT NULL DEFAULT (datetime('now')),
            updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS project_rules (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
            text TEXT NOT NULL,
            position INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS board_columns (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
            name TEXT NOT NULL,
            position INTEGER NOT NULL DEFAULT 0,
            is_done INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS sprints (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
            name TEXT NOT NULL,
            start_date TEXT,
            end_date TEXT,
            is_active INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
            column_id INTEGER REFERENCES board_columns(id) ON DELETE SET NULL,
            sprint_id INTEGER REFERENCES sprints(id) ON DELETE SET NULL,
            title TEXT NOT NULL,
            description TEXT,
            recurrence TEXT NOT NULL DEFAULT 'none',
            recurrence_days TEXT,
            priority TEXT NOT NULL DEFAULT 'none',
            due_date TEXT,
            position INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL DEFAULT (datetime('now')),
            updated_at TEXT NOT NULL DEFAULT (datetime('now')),
            last_completed_at TEXT
        );

        CREATE TABLE IF NOT EXISTS diagrams (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            data TEXT NOT NULL DEFAULT '{}',
            created_at TEXT NOT NULL DEFAULT (datetime('now')),
            updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS labels (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
            name TEXT NOT NULL,
            color TEXT
        );

        CREATE TABLE IF NOT EXISTS task_labels (
            task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
            label_id INTEGER NOT NULL REFERENCES labels(id) ON DELETE CASCADE,
            PRIMARY KEY (task_id, label_id)
        );

        CREATE TABLE IF NOT EXISTS comments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
            text TEXT NOT NULL,
            created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        "#,
    )
    .execute(pool)
    .await?;

    migrate(pool).await?;

    Ok(())
}

async fn migrate(pool: &SqlitePool) -> anyhow::Result<()> {
    let existing: Vec<String> = sqlx::query_scalar("SELECT name FROM pragma_table_info('tasks')")
        .fetch_all(pool)
        .await?;

    if !existing.iter().any(|c| c == "priority") {
        sqlx::query("ALTER TABLE tasks ADD COLUMN priority TEXT NOT NULL DEFAULT 'none'")
            .execute(pool)
            .await?;
    }
    if !existing.iter().any(|c| c == "due_date") {
        sqlx::query("ALTER TABLE tasks ADD COLUMN due_date TEXT")
            .execute(pool)
            .await?;
    }
    Ok(())
}

pub async fn create_default_columns(pool: &SqlitePool, project_id: i64) -> sqlx::Result<()> {
    let defaults = [
        ("A fazer", false, 0i64),
        ("Em andamento", false, 1),
        ("Concluído", true, 2),
    ];
    for (name, is_done, position) in defaults {
        sqlx::query(
            "INSERT INTO board_columns (project_id, name, position, is_done) VALUES (?, ?, ?, ?)",
        )
        .bind(project_id)
        .bind(name)
        .bind(position)
        .bind(is_done)
        .execute(pool)
        .await?;
    }
    Ok(())
}

pub async fn fetch_summary(pool: &SqlitePool) -> sqlx::Result<Summary> {
    let open: i64 = sqlx::query_scalar(
        r#"
        SELECT COUNT(*) FROM tasks t
        LEFT JOIN board_columns c ON t.column_id = c.id
        WHERE c.id IS NULL OR c.is_done = 0
        "#,
    )
    .fetch_one(pool)
    .await?;

    let done: i64 = sqlx::query_scalar(
        r#"
        SELECT COUNT(*) FROM tasks t
        JOIN board_columns c ON t.column_id = c.id
        WHERE c.is_done = 1
        "#,
    )
    .fetch_one(pool)
    .await?;

    let by_project: Vec<(i64, String, i64, i64)> = sqlx::query_as(
        r#"
        SELECT p.id, p.name,
               COALESCE(SUM(CASE WHEN c.id IS NULL OR c.is_done = 0 THEN 1 ELSE 0 END), 0) AS open,
               COALESCE(SUM(CASE WHEN c.is_done = 1 THEN 1 ELSE 0 END), 0) AS done
        FROM projects p
        LEFT JOIN tasks t ON t.project_id = p.id
        LEFT JOIN board_columns c ON t.column_id = c.id
        GROUP BY p.id, p.name
        ORDER BY p.name
        "#,
    )
    .fetch_all(pool)
    .await?;

    let by_project = by_project
        .into_iter()
        .map(|(project_id, project_name, open, done)| ProjectSummary {
            project_id,
            project_name,
            open,
            done,
        })
        .collect();

    Ok(Summary {
        open,
        done,
        by_project,
    })
}

pub fn format_summary(s: &Summary) -> String {
    let mut lines = vec![format!(
        "📋 *Resumo de hoje*\n• {} em aberto\n• {} concluída(s)",
        s.open, s.done
    )];
    if !s.by_project.is_empty() {
        lines.push(String::new());
        for p in &s.by_project {
            lines.push(format!(
                "• {name}: {open} aberta(s)",
                name = p.project_name,
                open = p.open
            ));
        }
    }
    lines.join("\n")
}
