use axum::extract::{Path, Query, State};
use axum::Json;
use serde::Deserialize;

use crate::error::AppError;
use crate::models::{NewTask, Task, TaskWithMeta, UpdateTask};
use crate::AppState;

#[derive(Debug, Deserialize)]
pub struct ListParams {
    pub sprint_id: Option<i64>,
    pub column_id: Option<i64>,
}

#[derive(Debug, Deserialize)]
pub struct ListAllParams {
    pub project_id: Option<i64>,
    pub q: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct ReorderColumn {
    pub column_id: i64,
    pub task_ids: Vec<i64>,
}

#[derive(Debug, Deserialize)]
pub struct ReorderBody {
    pub columns: Vec<ReorderColumn>,
}

pub async fn list_all(
    State(state): State<AppState>,
    Query(params): Query<ListAllParams>,
) -> Result<Json<Vec<TaskWithMeta>>, AppError> {
    let mut query = String::from(
        "SELECT t.id, t.project_id, p.name AS project_name,
                t.column_id, c.name AS column_name,
                t.sprint_id, s.name AS sprint_name,
                COALESCE(c.is_done, 0) AS is_done,
                t.title, t.description, t.recurrence, t.recurrence_days,
                t.priority, t.due_date,
                t.position, t.created_at, t.updated_at, t.last_completed_at
         FROM tasks t
         LEFT JOIN projects p ON p.id = t.project_id
         LEFT JOIN board_columns c ON c.id = t.column_id
         LEFT JOIN sprints s ON s.id = t.sprint_id
         WHERE 1 = 1",
    );
    let mut binds: Vec<String> = Vec::new();

    if let Some(pid) = params.project_id {
        query.push_str(" AND t.project_id = ?");
        binds.push(pid.to_string());
    }
    if let Some(q) = params.q.filter(|s| !s.trim().is_empty()) {
        query.push_str(" AND (t.title LIKE ? OR t.description LIKE ?)");
        let like = format!("%{}%", q.trim());
        binds.push(like.clone());
        binds.push(like);
    }
    query.push_str(" ORDER BY t.created_at DESC, t.id DESC");

    let mut q = sqlx::query_as::<_, TaskWithMeta>(&query);
    for b in &binds {
        q = q.bind(b);
    }
    let tasks = q.fetch_all(&state.pool).await?;
    Ok(Json(tasks))
}

pub async fn list(
    State(state): State<AppState>,
    Path(project_id): Path<i64>,
    Query(params): Query<ListParams>,
) -> Result<Json<Vec<Task>>, AppError> {
    let mut query = String::from("SELECT * FROM tasks WHERE project_id = ?");
    let mut binds: Vec<String> = vec![project_id.to_string()];

    if let Some(sprint_id) = params.sprint_id {
        query.push_str(" AND sprint_id = ?");
        binds.push(sprint_id.to_string());
    }
    if let Some(column_id) = params.column_id {
        query.push_str(" AND column_id = ?");
        binds.push(column_id.to_string());
    }
    query.push_str(" ORDER BY position, id");

    let mut q = sqlx::query_as::<_, Task>(&query);
    for b in &binds {
        q = q.bind(b);
    }
    let tasks = q.fetch_all(&state.pool).await?;
    Ok(Json(tasks))
}

pub async fn create(
    State(state): State<AppState>,
    Path(project_id): Path<i64>,
    Json(body): Json<NewTask>,
) -> Result<Json<Task>, AppError> {
    if body.title.trim().is_empty() {
        return Err(AppError::BadRequest("title is required".into()));
    }

    let column_id = match body.column_id {
        Some(id) => id,
        None => first_column(&state.pool, project_id).await?,
    };

    let position: i64 = sqlx::query_scalar(
        "SELECT COALESCE(MAX(position), 0) + 1 FROM tasks WHERE column_id = ?",
    )
    .bind(column_id)
    .fetch_one(&state.pool)
    .await?;

    let result = sqlx::query(
        r#"
        INSERT INTO tasks (project_id, column_id, sprint_id, title, description, recurrence, recurrence_days, priority, due_date, position)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        "#,
    )
    .bind(project_id)
    .bind(column_id)
    .bind(body.sprint_id)
    .bind(&body.title)
    .bind(&body.description)
    .bind(&body.recurrence)
    .bind(&body.recurrence_days)
    .bind(&body.priority)
    .bind(&body.due_date)
    .bind(position)
    .execute(&state.pool)
    .await?;

    get_task(&state.pool, result.last_insert_rowid()).await.map(Json)
}

pub async fn get(
    State(state): State<AppState>,
    Path(id): Path<i64>,
) -> Result<Json<Task>, AppError> {
    get_task(&state.pool, id).await.map(Json)
}

pub async fn update(
    State(state): State<AppState>,
    Path(id): Path<i64>,
    Json(body): Json<UpdateTask>,
) -> Result<Json<Task>, AppError> {
    let existing = get_task(&state.pool, id).await?;

    let title = body.title.unwrap_or(existing.title);
    let description = match body.description {
        Some(v) => v,
        None => existing.description,
    };
    let column_id = match body.column_id {
        Some(v) => v,
        None => existing.column_id,
    };
    let sprint_id = match body.sprint_id {
        Some(v) => v,
        None => existing.sprint_id,
    };
    let recurrence = body.recurrence.unwrap_or(existing.recurrence);
    let recurrence_days = body.recurrence_days.or(existing.recurrence_days);
    let priority = body.priority.unwrap_or(existing.priority);
    let due_date = match body.due_date {
        Some(v) => v,
        None => existing.due_date,
    };

    sqlx::query(
        r#"
        UPDATE tasks
        SET title = ?, description = ?, column_id = ?, sprint_id = ?, recurrence = ?, recurrence_days = ?,
            priority = ?, due_date = ?, updated_at = datetime('now')
        WHERE id = ?
        "#,
    )
    .bind(&title)
    .bind(&description)
    .bind(column_id)
    .bind(sprint_id)
    .bind(&recurrence)
    .bind(&recurrence_days)
    .bind(&priority)
    .bind(&due_date)
    .bind(id)
    .execute(&state.pool)
    .await?;

    sync_last_completed(&state.pool, id, column_id).await?;

    get_task(&state.pool, id).await.map(Json)
}

pub async fn delete(
    State(state): State<AppState>,
    Path(id): Path<i64>,
) -> Result<Json<serde_json::Value>, AppError> {
    let result = sqlx::query("DELETE FROM tasks WHERE id = ?")
        .bind(id)
        .execute(&state.pool)
        .await?;
    if result.rows_affected() == 0 {
        return Err(AppError::NotFound);
    }
    Ok(Json(serde_json::json!({ "deleted": id })))
}

pub async fn reorder(
    State(state): State<AppState>,
    Path(project_id): Path<i64>,
    Json(body): Json<ReorderBody>,
) -> Result<Json<serde_json::Value>, AppError> {
    let mut tx = state.pool.begin().await?;
    for col in &body.columns {
        for (idx, task_id) in col.task_ids.iter().enumerate() {
            let old_col: Option<i64> =
                sqlx::query_scalar("SELECT column_id FROM tasks WHERE id = ? AND project_id = ?")
                    .bind(task_id)
                    .bind(project_id)
                    .fetch_optional(&mut *tx)
                    .await?;

            sqlx::query(
                "UPDATE tasks SET column_id = ?, position = ? WHERE id = ? AND project_id = ?",
            )
            .bind(col.column_id)
            .bind(idx as i64)
            .bind(task_id)
            .bind(project_id)
            .execute(&mut *tx)
            .await?;

            if old_col != Some(col.column_id) {
                let is_done: bool =
                    sqlx::query_scalar("SELECT is_done FROM board_columns WHERE id = ?")
                        .bind(col.column_id)
                        .fetch_optional(&mut *tx)
                        .await?
                        .unwrap_or(false);
                if is_done {
                    sqlx::query("UPDATE tasks SET last_completed_at = datetime('now') WHERE id = ?")
                        .bind(task_id)
                        .execute(&mut *tx)
                        .await?;
                } else {
                    sqlx::query("UPDATE tasks SET last_completed_at = NULL WHERE id = ?")
                        .bind(task_id)
                        .execute(&mut *tx)
                        .await?;
                }
            }
        }
    }
    tx.commit().await?;
    Ok(Json(serde_json::json!({ "ok": true })))
}

async fn get_task(pool: &sqlx::SqlitePool, id: i64) -> Result<Task, AppError> {
    sqlx::query_as::<_, Task>("SELECT * FROM tasks WHERE id = ?")
        .bind(id)
        .fetch_optional(pool)
        .await?
        .ok_or(AppError::NotFound)
}

async fn first_column(pool: &sqlx::SqlitePool, project_id: i64) -> Result<i64, AppError> {
    sqlx::query_scalar::<_, i64>(
        "SELECT id FROM board_columns WHERE project_id = ? ORDER BY position, id LIMIT 1",
    )
    .bind(project_id)
    .fetch_optional(pool)
    .await?
    .ok_or_else(|| AppError::BadRequest("project has no columns".into()))
}

async fn sync_last_completed(
    pool: &sqlx::SqlitePool,
    task_id: i64,
    column_id: Option<i64>,
) -> Result<(), AppError> {
    let is_done = match column_id {
        Some(cid) => {
            sqlx::query_scalar::<_, bool>("SELECT is_done FROM board_columns WHERE id = ?")
                .bind(cid)
                .fetch_optional(pool)
                .await?
                .unwrap_or(false)
        }
        None => false,
    };

    if is_done {
        sqlx::query("UPDATE tasks SET last_completed_at = datetime('now') WHERE id = ?")
            .bind(task_id)
            .execute(pool)
            .await?;
    } else {
        sqlx::query("UPDATE tasks SET last_completed_at = NULL WHERE id = ?")
            .bind(task_id)
            .execute(pool)
            .await?;
    }
    Ok(())
}
