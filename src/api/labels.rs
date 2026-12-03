use axum::extract::{Path, State};
use axum::Json;

use crate::error::AppError;
use crate::models::{Label, NewLabel, SetTaskLabels, TaskLabel, UpdateLabel};
use crate::AppState;

// ---- Labels (project-scoped) ----

pub async fn list(
    State(state): State<AppState>,
    Path(project_id): Path<i64>,
) -> Result<Json<Vec<Label>>, AppError> {
    let labels = sqlx::query_as::<_, Label>(
        "SELECT * FROM labels WHERE project_id = ? ORDER BY name, id",
    )
    .bind(project_id)
    .fetch_all(&state.pool)
    .await?;
    Ok(Json(labels))
}

pub async fn create(
    State(state): State<AppState>,
    Path(project_id): Path<i64>,
    Json(body): Json<NewLabel>,
) -> Result<Json<Label>, AppError> {
    if body.name.trim().is_empty() {
        return Err(AppError::BadRequest("label name is required".into()));
    }
    let result = sqlx::query("INSERT INTO labels (project_id, name, color) VALUES (?, ?, ?)")
        .bind(project_id)
        .bind(body.name.trim())
        .bind(&body.color)
        .execute(&state.pool)
        .await?;

    get_label(&state.pool, result.last_insert_rowid()).await.map(Json)
}

pub async fn update(
    State(state): State<AppState>,
    Path(id): Path<i64>,
    Json(body): Json<UpdateLabel>,
) -> Result<Json<Label>, AppError> {
    let existing = get_label(&state.pool, id).await?;
    let name = body.name.unwrap_or(existing.name);
    let color = body.color.or(existing.color);

    sqlx::query("UPDATE labels SET name = ?, color = ? WHERE id = ?")
        .bind(&name)
        .bind(&color)
        .bind(id)
        .execute(&state.pool)
        .await?;

    get_label(&state.pool, id).await.map(Json)
}

pub async fn delete(
    State(state): State<AppState>,
    Path(id): Path<i64>,
) -> Result<Json<serde_json::Value>, AppError> {
    let result = sqlx::query("DELETE FROM labels WHERE id = ?")
        .bind(id)
        .execute(&state.pool)
        .await?;
    if result.rows_affected() == 0 {
        return Err(AppError::NotFound);
    }
    Ok(Json(serde_json::json!({ "deleted": id })))
}

async fn get_label(pool: &sqlx::SqlitePool, id: i64) -> Result<Label, AppError> {
    sqlx::query_as::<_, Label>("SELECT * FROM labels WHERE id = ?")
        .bind(id)
        .fetch_optional(pool)
        .await?
        .ok_or(AppError::NotFound)
}

// ---- Task label associations ----

pub async fn list_task_labels(
    State(state): State<AppState>,
    Path(project_id): Path<i64>,
) -> Result<Json<Vec<TaskLabel>>, AppError> {
    let rows = sqlx::query_as::<_, TaskLabel>(
        "SELECT tl.task_id, tl.label_id FROM task_labels tl \
         JOIN tasks t ON t.id = tl.task_id WHERE t.project_id = ?",
    )
    .bind(project_id)
    .fetch_all(&state.pool)
    .await?;
    Ok(Json(rows))
}

pub async fn list_for_task(
    State(state): State<AppState>,
    Path(task_id): Path<i64>,
) -> Result<Json<Vec<Label>>, AppError> {
    let labels = sqlx::query_as::<_, Label>(
        "SELECT l.* FROM labels l JOIN task_labels tl ON tl.label_id = l.id WHERE tl.task_id = ? \
         ORDER BY l.name, l.id",
    )
    .bind(task_id)
    .fetch_all(&state.pool)
    .await?;
    Ok(Json(labels))
}

pub async fn set_for_task(
    State(state): State<AppState>,
    Path(task_id): Path<i64>,
    Json(body): Json<SetTaskLabels>,
) -> Result<Json<Vec<Label>>, AppError> {
    let mut tx = state.pool.begin().await?;

    sqlx::query("DELETE FROM task_labels WHERE task_id = ?")
        .bind(task_id)
        .execute(&mut *tx)
        .await?;

    for label_id in &body.label_ids {
        sqlx::query("INSERT OR IGNORE INTO task_labels (task_id, label_id) VALUES (?, ?)")
            .bind(task_id)
            .bind(label_id)
            .execute(&mut *tx)
            .await?;
    }

    tx.commit().await?;

    let labels = sqlx::query_as::<_, Label>(
        "SELECT l.* FROM labels l JOIN task_labels tl ON tl.label_id = l.id WHERE tl.task_id = ? \
         ORDER BY l.name, l.id",
    )
    .bind(task_id)
    .fetch_all(&state.pool)
    .await?;

    Ok(Json(labels))
}
