use axum::extract::{Path, State};
use axum::Json;

use crate::error::AppError;
use crate::models::{Comment, NewComment};
use crate::AppState;

pub async fn list(
    State(state): State<AppState>,
    Path(task_id): Path<i64>,
) -> Result<Json<Vec<Comment>>, AppError> {
    let comments = sqlx::query_as::<_, Comment>(
        "SELECT * FROM comments WHERE task_id = ? ORDER BY created_at, id",
    )
    .bind(task_id)
    .fetch_all(&state.pool)
    .await?;
    Ok(Json(comments))
}

pub async fn create(
    State(state): State<AppState>,
    Path(task_id): Path<i64>,
    Json(body): Json<NewComment>,
) -> Result<Json<Comment>, AppError> {
    if body.text.trim().is_empty() {
        return Err(AppError::BadRequest("comment text is required".into()));
    }
    let result = sqlx::query("INSERT INTO comments (task_id, text) VALUES (?, ?)")
        .bind(task_id)
        .bind(body.text.trim())
        .execute(&state.pool)
        .await?;

    get_comment(&state.pool, result.last_insert_rowid()).await.map(Json)
}

pub async fn delete(
    State(state): State<AppState>,
    Path(id): Path<i64>,
) -> Result<Json<serde_json::Value>, AppError> {
    let result = sqlx::query("DELETE FROM comments WHERE id = ?")
        .bind(id)
        .execute(&state.pool)
        .await?;
    if result.rows_affected() == 0 {
        return Err(AppError::NotFound);
    }
    Ok(Json(serde_json::json!({ "deleted": id })))
}

async fn get_comment(pool: &sqlx::SqlitePool, id: i64) -> Result<Comment, AppError> {
    sqlx::query_as::<_, Comment>("SELECT * FROM comments WHERE id = ?")
        .bind(id)
        .fetch_optional(pool)
        .await?
        .ok_or(AppError::NotFound)
}
