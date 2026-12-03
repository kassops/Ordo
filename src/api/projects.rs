use axum::extract::{Path, State};
use axum::Json;

use crate::error::AppError;
use crate::models::{
    BoardColumn, NewColumn, NewProject, NewRule, NewSprint, Project, ProjectRule, ReorderColumnsBody,
    Sprint, UpdateColumn, UpdateProject, UpdateSprint,
};
use crate::AppState;

// ---- Projects ----

pub async fn list(State(state): State<AppState>) -> Result<Json<Vec<Project>>, AppError> {
    let projects = sqlx::query_as::<_, Project>("SELECT * FROM projects ORDER BY name")
        .fetch_all(&state.pool)
        .await?;
    Ok(Json(projects))
}

pub async fn create(
    State(state): State<AppState>,
    Json(body): Json<NewProject>,
) -> Result<Json<Project>, AppError> {
    if body.name.trim().is_empty() {
        return Err(AppError::BadRequest("name is required".into()));
    }
    let result = sqlx::query("INSERT INTO projects (name, description) VALUES (?, ?)")
        .bind(&body.name)
        .bind(&body.description)
        .execute(&state.pool)
        .await?;

    let id = result.last_insert_rowid();
    crate::db::create_default_columns(&state.pool, id).await?;
    get_project(&state.pool, id).await.map(Json)
}

pub async fn get(
    State(state): State<AppState>,
    Path(id): Path<i64>,
) -> Result<Json<Project>, AppError> {
    get_project(&state.pool, id).await.map(Json)
}

pub async fn update(
    State(state): State<AppState>,
    Path(id): Path<i64>,
    Json(body): Json<UpdateProject>,
) -> Result<Json<Project>, AppError> {
    let existing = get_project(&state.pool, id).await?;
    let name = body.name.unwrap_or(existing.name);
    let description = body.description.or(existing.description);

    sqlx::query("UPDATE projects SET name = ?, description = ?, updated_at = datetime('now') WHERE id = ?")
        .bind(&name)
        .bind(&description)
        .bind(id)
        .execute(&state.pool)
        .await?;

    get_project(&state.pool, id).await.map(Json)
}

pub async fn delete(
    State(state): State<AppState>,
    Path(id): Path<i64>,
) -> Result<Json<serde_json::Value>, AppError> {
    let result = sqlx::query("DELETE FROM projects WHERE id = ?")
        .bind(id)
        .execute(&state.pool)
        .await?;
    if result.rows_affected() == 0 {
        return Err(AppError::NotFound);
    }
    Ok(Json(serde_json::json!({ "deleted": id })))
}

async fn get_project(pool: &sqlx::SqlitePool, id: i64) -> Result<Project, AppError> {
    sqlx::query_as::<_, Project>("SELECT * FROM projects WHERE id = ?")
        .bind(id)
        .fetch_optional(pool)
        .await?
        .ok_or(AppError::NotFound)
}

// ---- Rules ----

pub async fn list_rules(
    State(state): State<AppState>,
    Path(project_id): Path<i64>,
) -> Result<Json<Vec<ProjectRule>>, AppError> {
    let rules = sqlx::query_as::<_, ProjectRule>(
        "SELECT * FROM project_rules WHERE project_id = ? ORDER BY position, id",
    )
    .bind(project_id)
    .fetch_all(&state.pool)
    .await?;
    Ok(Json(rules))
}

pub async fn create_rule(
    State(state): State<AppState>,
    Path(project_id): Path<i64>,
    Json(body): Json<NewRule>,
) -> Result<Json<ProjectRule>, AppError> {
    if body.text.trim().is_empty() {
        return Err(AppError::BadRequest("rule text is required".into()));
    }
    let result = sqlx::query(
        "INSERT INTO project_rules (project_id, text, position) \
         VALUES (?, ?, COALESCE((SELECT MAX(position) FROM project_rules WHERE project_id = ?), 0) + 1)",
    )
    .bind(project_id)
    .bind(&body.text)
    .bind(project_id)
    .execute(&state.pool)
    .await?;

    get_rule(&state.pool, result.last_insert_rowid()).await.map(Json)
}

pub async fn update_rule(
    State(state): State<AppState>,
    Path(id): Path<i64>,
    Json(body): Json<NewRule>,
) -> Result<Json<ProjectRule>, AppError> {
    let result = sqlx::query("UPDATE project_rules SET text = ? WHERE id = ?")
        .bind(&body.text)
        .bind(id)
        .execute(&state.pool)
        .await?;
    if result.rows_affected() == 0 {
        return Err(AppError::NotFound);
    }
    get_rule(&state.pool, id).await.map(Json)
}

pub async fn delete_rule(
    State(state): State<AppState>,
    Path(id): Path<i64>,
) -> Result<Json<serde_json::Value>, AppError> {
    let result = sqlx::query("DELETE FROM project_rules WHERE id = ?")
        .bind(id)
        .execute(&state.pool)
        .await?;
    if result.rows_affected() == 0 {
        return Err(AppError::NotFound);
    }
    Ok(Json(serde_json::json!({ "deleted": id })))
}

async fn get_rule(pool: &sqlx::SqlitePool, id: i64) -> Result<ProjectRule, AppError> {
    sqlx::query_as::<_, ProjectRule>("SELECT * FROM project_rules WHERE id = ?")
        .bind(id)
        .fetch_optional(pool)
        .await?
        .ok_or(AppError::NotFound)
}

// ---- Columns ----

pub async fn list_columns(
    State(state): State<AppState>,
    Path(project_id): Path<i64>,
) -> Result<Json<Vec<BoardColumn>>, AppError> {
    let columns = sqlx::query_as::<_, BoardColumn>(
        "SELECT * FROM board_columns WHERE project_id = ? ORDER BY position, id",
    )
    .bind(project_id)
    .fetch_all(&state.pool)
    .await?;
    Ok(Json(columns))
}

pub async fn create_column(
    State(state): State<AppState>,
    Path(project_id): Path<i64>,
    Json(body): Json<NewColumn>,
) -> Result<Json<BoardColumn>, AppError> {
    if body.name.trim().is_empty() {
        return Err(AppError::BadRequest("column name is required".into()));
    }
    let result = sqlx::query(
        "INSERT INTO board_columns (project_id, name, position, is_done) \
         VALUES (?, ?, COALESCE((SELECT MAX(position) FROM board_columns WHERE project_id = ?), 0) + 1, ?)",
    )
    .bind(project_id)
    .bind(&body.name)
    .bind(project_id)
    .bind(body.is_done)
    .execute(&state.pool)
    .await?;

    get_column(&state.pool, result.last_insert_rowid()).await.map(Json)
}

pub async fn update_column(
    State(state): State<AppState>,
    Path(id): Path<i64>,
    Json(body): Json<UpdateColumn>,
) -> Result<Json<BoardColumn>, AppError> {
    let existing = get_column(&state.pool, id).await?;
    let name = body.name.unwrap_or(existing.name);
    let position = body.position.unwrap_or(existing.position);
    let is_done = body.is_done.unwrap_or(existing.is_done);

    sqlx::query("UPDATE board_columns SET name = ?, position = ?, is_done = ? WHERE id = ?")
        .bind(&name)
        .bind(position)
        .bind(is_done)
        .bind(id)
        .execute(&state.pool)
        .await?;

    get_column(&state.pool, id).await.map(Json)
}

pub async fn delete_column(
    State(state): State<AppState>,
    Path(id): Path<i64>,
) -> Result<Json<serde_json::Value>, AppError> {
    let result = sqlx::query("DELETE FROM board_columns WHERE id = ?")
        .bind(id)
        .execute(&state.pool)
        .await?;
    if result.rows_affected() == 0 {
        return Err(AppError::NotFound);
    }
    Ok(Json(serde_json::json!({ "deleted": id })))
}

pub async fn reorder_columns(
    State(state): State<AppState>,
    Path(project_id): Path<i64>,
    Json(body): Json<ReorderColumnsBody>,
) -> Result<Json<serde_json::Value>, AppError> {
    let mut tx = state.pool.begin().await?;
    for (idx, column_id) in body.column_ids.iter().enumerate() {
        sqlx::query("UPDATE board_columns SET position = ? WHERE id = ? AND project_id = ?")
            .bind(idx as i64)
            .bind(column_id)
            .bind(project_id)
            .execute(&mut *tx)
            .await?;
    }
    tx.commit().await?;
    Ok(Json(serde_json::json!({ "ok": true })))
}

async fn get_column(pool: &sqlx::SqlitePool, id: i64) -> Result<BoardColumn, AppError> {
    sqlx::query_as::<_, BoardColumn>("SELECT * FROM board_columns WHERE id = ?")
        .bind(id)
        .fetch_optional(pool)
        .await?
        .ok_or(AppError::NotFound)
}

// ---- Sprints ----

pub async fn list_sprints(
    State(state): State<AppState>,
    Path(project_id): Path<i64>,
) -> Result<Json<Vec<Sprint>>, AppError> {
    let sprints = sqlx::query_as::<_, Sprint>(
        "SELECT * FROM sprints WHERE project_id = ? ORDER BY is_active DESC, id DESC",
    )
    .bind(project_id)
    .fetch_all(&state.pool)
    .await?;
    Ok(Json(sprints))
}

pub async fn create_sprint(
    State(state): State<AppState>,
    Path(project_id): Path<i64>,
    Json(body): Json<NewSprint>,
) -> Result<Json<Sprint>, AppError> {
    if body.name.trim().is_empty() {
        return Err(AppError::BadRequest("sprint name is required".into()));
    }
    let result = sqlx::query(
        "INSERT INTO sprints (project_id, name, start_date, end_date) VALUES (?, ?, ?, ?)",
    )
    .bind(project_id)
    .bind(&body.name)
    .bind(&body.start_date)
    .bind(&body.end_date)
    .execute(&state.pool)
    .await?;

    get_sprint(&state.pool, result.last_insert_rowid()).await.map(Json)
}

pub async fn update_sprint(
    State(state): State<AppState>,
    Path(id): Path<i64>,
    Json(body): Json<UpdateSprint>,
) -> Result<Json<Sprint>, AppError> {
    let existing = get_sprint(&state.pool, id).await?;
    let name = body.name.unwrap_or(existing.name);
    let start_date = body.start_date.or(existing.start_date);
    let end_date = body.end_date.or(existing.end_date);
    let is_active = body.is_active.unwrap_or(existing.is_active);

    if is_active {
        sqlx::query("UPDATE sprints SET is_active = 0 WHERE project_id = ?")
            .bind(existing.project_id)
            .execute(&state.pool)
            .await?;
    }

    sqlx::query(
        "UPDATE sprints SET name = ?, start_date = ?, end_date = ?, is_active = ? WHERE id = ?",
    )
    .bind(&name)
    .bind(&start_date)
    .bind(&end_date)
    .bind(is_active)
    .bind(id)
    .execute(&state.pool)
    .await?;

    get_sprint(&state.pool, id).await.map(Json)
}

pub async fn activate_sprint(
    State(state): State<AppState>,
    Path(id): Path<i64>,
) -> Result<Json<Sprint>, AppError> {
    let sprint = get_sprint(&state.pool, id).await?;
    sqlx::query("UPDATE sprints SET is_active = 0 WHERE project_id = ?")
        .bind(sprint.project_id)
        .execute(&state.pool)
        .await?;
    sqlx::query("UPDATE sprints SET is_active = 1 WHERE id = ?")
        .bind(id)
        .execute(&state.pool)
        .await?;

    get_sprint(&state.pool, id).await.map(Json)
}

pub async fn delete_sprint(
    State(state): State<AppState>,
    Path(id): Path<i64>,
) -> Result<Json<serde_json::Value>, AppError> {
    let result = sqlx::query("DELETE FROM sprints WHERE id = ?")
        .bind(id)
        .execute(&state.pool)
        .await?;
    if result.rows_affected() == 0 {
        return Err(AppError::NotFound);
    }
    Ok(Json(serde_json::json!({ "deleted": id })))
}

async fn get_sprint(pool: &sqlx::SqlitePool, id: i64) -> Result<Sprint, AppError> {
    sqlx::query_as::<_, Sprint>("SELECT * FROM sprints WHERE id = ?")
        .bind(id)
        .fetch_optional(pool)
        .await?
        .ok_or(AppError::NotFound)
}
