pub mod projects;
pub mod tasks;
pub mod diagrams;
pub mod labels;
pub mod comments;

use axum::Json;

use crate::models::Summary;
use crate::AppState;

pub async fn health() -> Json<serde_json::Value> {
    Json(serde_json::json!({ "status": "ok" }))
}

pub async fn summary(
    axum::extract::State(state): axum::extract::State<AppState>,
) -> Result<Json<Summary>, crate::error::AppError> {
    let summary = crate::db::fetch_summary(&state.pool).await?;
    Ok(Json(summary))
}
