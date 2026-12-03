use axum::extract::{Path, State};
use axum::Json;

use crate::error::AppError;
use crate::models::{Diagram, NewDiagram, UpdateDiagram};
use crate::AppState;

pub async fn list(State(state): State<AppState>) -> Result<Json<Vec<Diagram>>, AppError> {
    let diagrams = sqlx::query_as::<_, Diagram>(
        "SELECT * FROM diagrams ORDER BY updated_at DESC, id DESC",
    )
    .fetch_all(&state.pool)
    .await?;
    Ok(Json(diagrams))
}

pub async fn get(
    State(state): State<AppState>,
    Path(id): Path<i64>,
) -> Result<Json<Diagram>, AppError> {
    sqlx::query_as::<_, Diagram>("SELECT * FROM diagrams WHERE id = ?")
        .bind(id)
        .fetch_optional(&state.pool)
        .await?
        .map(Json)
        .ok_or(AppError::NotFound)
}

pub async fn create(
    State(state): State<AppState>,
    Json(body): Json<NewDiagram>,
) -> Result<Json<Diagram>, AppError> {
    if body.name.trim().is_empty() {
        return Err(AppError::BadRequest("name is required".into()));
    }
    let result = sqlx::query("INSERT INTO diagrams (name, data) VALUES (?, ?)")
        .bind(&body.name)
        .bind(&body.data)
        .execute(&state.pool)
        .await?;
    sqlx::query_as::<_, Diagram>("SELECT * FROM diagrams WHERE id = ?")
        .bind(result.last_insert_rowid())
        .fetch_one(&state.pool)
        .await
        .map(Json)
        .map_err(AppError::from)
}

pub async fn update(
    State(state): State<AppState>,
    Path(id): Path<i64>,
    Json(body): Json<UpdateDiagram>,
) -> Result<Json<Diagram>, AppError> {
    let existing = sqlx::query_as::<_, Diagram>("SELECT * FROM diagrams WHERE id = ?")
        .bind(id)
        .fetch_optional(&state.pool)
        .await?
        .ok_or(AppError::NotFound)?;

    let name = body.name.unwrap_or(existing.name);
    let data = body.data.unwrap_or(existing.data);

    sqlx::query("UPDATE diagrams SET name = ?, data = ?, updated_at = datetime('now') WHERE id = ?")
        .bind(&name)
        .bind(&data)
        .bind(id)
        .execute(&state.pool)
        .await?;

    sqlx::query_as::<_, Diagram>("SELECT * FROM diagrams WHERE id = ?")
        .bind(id)
        .fetch_one(&state.pool)
        .await
        .map(Json)
        .map_err(AppError::from)
}

pub async fn delete(
    State(state): State<AppState>,
    Path(id): Path<i64>,
) -> Result<Json<serde_json::Value>, AppError> {
    let result = sqlx::query("DELETE FROM diagrams WHERE id = ?")
        .bind(id)
        .execute(&state.pool)
        .await?;
    if result.rows_affected() == 0 {
        return Err(AppError::NotFound);
    }
    Ok(Json(serde_json::json!({ "deleted": id })))
}
