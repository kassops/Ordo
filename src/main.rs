mod api;
mod bot;
mod config;
mod db;
mod error;
mod models;
mod scheduler;
mod telegram;

use std::sync::Arc;

use axum::extract::State;
use axum::http::StatusCode;
use axum::middleware::{self, Next};
use axum::response::{IntoResponse, Response};
use axum::routing::{delete, get, post, put};
use axum::{Json, Router};
use sqlx::SqlitePool;
use tower_http::services::ServeDir;

use config::Config;

#[derive(Clone)]
pub struct AppState {
    pub pool: SqlitePool,
    pub config: Arc<Config>,
}

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "taskflow=info,tower_http=info".into()),
        )
        .init();

    let config = Config::from_env()?;
    tracing::info!("starting taskflow on {}", config.bind);

    let pool = db::init_pool(&config.database_url).await?;
    let config = Arc::new(config);
    let state = AppState {
        pool: pool.clone(),
        config: config.clone(),
    };

    if let (Some(token), Some(chat_id)) = (&config.telegram_bot_token, config.telegram_chat_id) {
        bot::spawn_bot(token.clone(), chat_id, pool.clone()).await;
    } else if config.telegram_bot_token.is_some() {
        tracing::warn!("TELEGRAM_BOT_TOKEN set but TELEGRAM_CHAT_ID missing; bot disabled");
    }

    scheduler::spawn_scheduler(state.clone()).await?;

    let app = router(state);

    let listener = tokio::net::TcpListener::bind(&config.bind).await?;
    tracing::info!("listening on {}", config.bind);
    axum::serve(listener, app).await?;

    Ok(())
}

fn router(state: AppState) -> Router {
    let api = Router::new()
        .route("/health", get(api::health))
        .route("/summary", get(api::summary))
        .route(
            "/projects",
            get(api::projects::list).post(api::projects::create),
        )
        .route(
            "/projects/{id}",
            get(api::projects::get)
                .put(api::projects::update)
                .delete(api::projects::delete),
        )
        .route(
            "/projects/{id}/rules",
            get(api::projects::list_rules).post(api::projects::create_rule),
        )
        .route(
            "/rules/{id}",
            put(api::projects::update_rule).delete(api::projects::delete_rule),
        )
        .route(
            "/projects/{id}/columns",
            get(api::projects::list_columns).post(api::projects::create_column),
        )
        .route(
            "/columns/{id}",
            put(api::projects::update_column).delete(api::projects::delete_column),
        )
        .route(
            "/projects/{id}/columns/reorder",
            post(api::projects::reorder_columns),
        )
        .route(
            "/projects/{id}/labels",
            get(api::labels::list).post(api::labels::create),
        )
        .route(
            "/projects/{id}/task-labels",
            get(api::labels::list_task_labels),
        )
        .route(
            "/labels/{id}",
            put(api::labels::update).delete(api::labels::delete),
        )
        .route(
            "/tasks/{id}/labels",
            get(api::labels::list_for_task).put(api::labels::set_for_task),
        )
        .route(
            "/tasks/{id}/comments",
            get(api::comments::list).post(api::comments::create),
        )
        .route("/comments/{id}", delete(api::comments::delete))
        .route(
            "/projects/{id}/sprints",
            get(api::projects::list_sprints).post(api::projects::create_sprint),
        )
        .route(
            "/sprints/{id}",
            put(api::projects::update_sprint).delete(api::projects::delete_sprint),
        )
        .route(
            "/sprints/{id}/activate",
            post(api::projects::activate_sprint),
        )
        .route(
            "/projects/{id}/tasks",
            get(api::tasks::list).post(api::tasks::create),
        )
        .route(
            "/projects/{id}/tasks/reorder",
            post(api::tasks::reorder),
        )
        .route("/tasks", get(api::tasks::list_all))
        .route(
            "/tasks/{id}",
            get(api::tasks::get)
                .put(api::tasks::update)
                .delete(api::tasks::delete),
        )
        .route(
            "/diagrams",
            get(api::diagrams::list).post(api::diagrams::create),
        )
        .route(
            "/diagrams/{id}",
            get(api::diagrams::get)
                .put(api::diagrams::update)
                .delete(api::diagrams::delete),
        );

    Router::new()
        .nest("/api", api)
        .fallback_service(ServeDir::new("web"))
        .with_state(state.clone())
        .layer(middleware::from_fn_with_state(state, auth))
}

async fn auth(
    State(state): State<AppState>,
    req: axum::extract::Request,
    next: Next,
) -> Response {
    if let Some(token) = &state.config.auth_token {
        let path = req.uri().path().to_string();
        let is_api = path.starts_with("/api");
        let is_health = path == "/api/health";

        if is_api && !is_health {
            let authorized = req
                .headers()
                .get("x-auth-token")
                .and_then(|v| v.to_str().ok())
                .map(|v| v == token)
                .unwrap_or(false)
                || req
                    .headers()
                    .get("authorization")
                    .and_then(|v| v.to_str().ok())
                    .map(|v| v == format!("Bearer {token}"))
                    .unwrap_or(false);
            if !authorized {
                return (
                    StatusCode::UNAUTHORIZED,
                    Json(serde_json::json!({ "error": "unauthorized" })),
                )
                    .into_response();
            }
        }
    }
    next.run(req).await
}
