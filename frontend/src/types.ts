export interface Project {
  id: number;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface Rule {
  id: number;
  project_id: number;
  text: string;
  position: number;
}

export interface Column {
  id: number;
  project_id: number;
  name: string;
  position: number;
  is_done: boolean;
}

export interface Sprint {
  id: number;
  project_id: number;
  name: string;
  start_date: string | null;
  end_date: string | null;
  is_active: boolean;
}

export interface Task {
  id: number;
  project_id: number;
  column_id: number | null;
  sprint_id: number | null;
  title: string;
  description: string | null;
  recurrence: string;
  recurrence_days: string | null;
  priority: string;
  due_date: string | null;
  position: number;
  created_at: string;
  updated_at: string;
  last_completed_at: string | null;
}

export interface TaskListItem {
  id: number;
  project_id: number;
  project_name: string;
  column_id: number | null;
  column_name: string | null;
  sprint_id: number | null;
  sprint_name: string | null;
  is_done: boolean;
  title: string;
  description: string | null;
  recurrence: string;
  recurrence_days: string | null;
  priority: string;
  due_date: string | null;
  position: number;
  created_at: string;
  updated_at: string;
  last_completed_at: string | null;
}

export interface Summary {
  open: number;
  done: number;
  by_project: { project_id: number; project_name: string; open: number; done: number }[];
}

export interface Diagram {
  id: number;
  name: string;
  data: string;
  created_at: string;
  updated_at: string;
}

export interface Label {
  id: number;
  project_id: number;
  name: string;
  color: string | null;
}

export interface TaskLabel {
  task_id: number;
  label_id: number;
}

export interface Comment {
  id: number;
  task_id: number;
  text: string;
  created_at: string;
}

export type View = 'home' | 'tickets' | 'diagrams' | 'project';
