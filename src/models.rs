use serde::{Deserialize, Deserializer, Serialize};
use sqlx::FromRow;

fn deserialize_null_as_some_none<'de, D, T>(deserializer: D) -> Result<Option<Option<T>>, D::Error>
where
    D: Deserializer<'de>,
    T: Deserialize<'de>,
{
    Option::<T>::deserialize(deserializer).map(Some)
}

// ---- Project ----

#[derive(Debug, Clone, Serialize, FromRow)]
pub struct Project {
    pub id: i64,
    pub name: String,
    pub description: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct NewProject {
    pub name: String,
    #[serde(default)]
    pub description: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct UpdateProject {
    pub name: Option<String>,
    pub description: Option<String>,
}

// ---- Project rule ----

#[derive(Debug, Clone, Serialize, FromRow)]
pub struct ProjectRule {
    pub id: i64,
    pub project_id: i64,
    pub text: String,
    pub position: i64,
}

#[derive(Debug, Clone, Deserialize)]
pub struct NewRule {
    pub text: String,
}

// ---- Board column ----

#[derive(Debug, Clone, Serialize, FromRow)]
pub struct BoardColumn {
    pub id: i64,
    pub project_id: i64,
    pub name: String,
    pub position: i64,
    pub is_done: bool,
}

#[derive(Debug, Clone, Deserialize)]
pub struct NewColumn {
    pub name: String,
    #[serde(default)]
    pub is_done: bool,
}

#[derive(Debug, Clone, Deserialize)]
pub struct UpdateColumn {
    pub name: Option<String>,
    pub position: Option<i64>,
    pub is_done: Option<bool>,
}

// ---- Sprint ----

#[derive(Debug, Clone, Serialize, FromRow)]
pub struct Sprint {
    pub id: i64,
    pub project_id: i64,
    pub name: String,
    pub start_date: Option<String>,
    pub end_date: Option<String>,
    pub is_active: bool,
}

#[derive(Debug, Clone, Deserialize)]
pub struct NewSprint {
    pub name: String,
    #[serde(default)]
    pub start_date: Option<String>,
    #[serde(default)]
    pub end_date: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct UpdateSprint {
    pub name: Option<String>,
    pub start_date: Option<String>,
    pub end_date: Option<String>,
    pub is_active: Option<bool>,
}

// ---- Task ----

#[derive(Debug, Clone, Serialize, FromRow)]
pub struct Task {
    pub id: i64,
    pub project_id: i64,
    pub column_id: Option<i64>,
    pub sprint_id: Option<i64>,
    pub title: String,
    pub description: Option<String>,
    pub recurrence: String,
    pub recurrence_days: Option<String>,
    pub priority: String,
    pub due_date: Option<String>,
    pub position: i64,
    pub created_at: String,
    pub updated_at: String,
    pub last_completed_at: Option<String>,
}

#[derive(Debug, Clone, Serialize, FromRow)]
pub struct TaskWithMeta {
    pub id: i64,
    pub project_id: i64,
    pub project_name: String,
    pub column_id: Option<i64>,
    pub column_name: Option<String>,
    pub sprint_id: Option<i64>,
    pub sprint_name: Option<String>,
    pub is_done: bool,
    pub title: String,
    pub description: Option<String>,
    pub recurrence: String,
    pub recurrence_days: Option<String>,
    pub priority: String,
    pub due_date: Option<String>,
    pub position: i64,
    pub created_at: String,
    pub updated_at: String,
    pub last_completed_at: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct NewTask {
    pub title: String,
    #[serde(default)]
    pub description: Option<String>,
    #[serde(default)]
    pub column_id: Option<i64>,
    #[serde(default)]
    pub sprint_id: Option<i64>,
    #[serde(default = "default_recurrence")]
    pub recurrence: String,
    #[serde(default)]
    pub recurrence_days: Option<String>,
    #[serde(default = "default_priority")]
    pub priority: String,
    #[serde(default)]
    pub due_date: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct UpdateTask {
    pub title: Option<String>,
    #[serde(default, deserialize_with = "deserialize_null_as_some_none")]
    pub description: Option<Option<String>>,
    #[serde(default, deserialize_with = "deserialize_null_as_some_none")]
    pub column_id: Option<Option<i64>>,
    #[serde(default, deserialize_with = "deserialize_null_as_some_none")]
    pub sprint_id: Option<Option<i64>>,
    pub recurrence: Option<String>,
    pub recurrence_days: Option<String>,
    pub priority: Option<String>,
    #[serde(default, deserialize_with = "deserialize_null_as_some_none")]
    pub due_date: Option<Option<String>>,
}

fn default_recurrence() -> String {
    "none".to_string()
}

fn default_priority() -> String {
    "none".to_string()
}

// ---- Summary ----

#[derive(Debug, Clone, Serialize)]
pub struct Summary {
    pub open: i64,
    pub done: i64,
    pub by_project: Vec<ProjectSummary>,
}

#[derive(Debug, Clone, Serialize)]
pub struct ProjectSummary {
    pub project_id: i64,
    pub project_name: String,
    pub open: i64,
    pub done: i64,
}

// ---- Diagram ----

#[derive(Debug, Clone, Serialize, FromRow)]
pub struct Diagram {
    pub id: i64,
    pub name: String,
    pub data: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct NewDiagram {
    pub name: String,
    #[serde(default)]
    pub data: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct UpdateDiagram {
    pub name: Option<String>,
    pub data: Option<String>,
}

// ---- Label ----

#[derive(Debug, Clone, Serialize, FromRow)]
pub struct Label {
    pub id: i64,
    pub project_id: i64,
    pub name: String,
    pub color: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct NewLabel {
    pub name: String,
    #[serde(default)]
    pub color: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct UpdateLabel {
    pub name: Option<String>,
    pub color: Option<String>,
}

#[derive(Debug, Clone, Serialize, FromRow)]
pub struct TaskLabel {
    pub task_id: i64,
    pub label_id: i64,
}

#[derive(Debug, Clone, Deserialize)]
pub struct SetTaskLabels {
    pub label_ids: Vec<i64>,
}

// ---- Comment ----

#[derive(Debug, Clone, Serialize, FromRow)]
pub struct Comment {
    pub id: i64,
    pub task_id: i64,
    pub text: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct NewComment {
    pub text: String,
}

// ---- Column reorder ----

#[derive(Debug, Clone, Deserialize)]
pub struct ReorderColumnsBody {
    pub column_ids: Vec<i64>,
}
