const BASE = '/api';
const TOKEN_KEY = 'taskflow_auth_token';

let authToken = localStorage.getItem(TOKEN_KEY) || '';
let onUnauthorized: (() => void) | null = null;

export function setAuthToken(token: string) {
  authToken = token;
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export function getAuthToken() {
  return authToken;
}

export function setOnUnauthorized(cb: () => void) {
  onUnauthorized = cb;
}

async function request<T>(url: string, opts: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (authToken) headers['X-Auth-Token'] = authToken;
  const res = await fetch(`${BASE}${url}`, {
    ...opts,
    headers,
  });
  if (res.status === 401) {
    onUnauthorized?.();
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || res.statusText);
  }
  return res.json() as Promise<T>;
}

export interface NewTaskInput {
  title: string;
  description?: string | null;
  column_id?: number | null;
  sprint_id?: number | null;
  recurrence?: string;
  recurrence_days?: string | null;
  priority?: string;
  due_date?: string | null;
}

export const api = {
  listProjects: () => request<import('./types').Project[]>('/projects'),
  getProject: (id: number) => request<import('./types').Project>(`/projects/${id}`),
  createProject: (name: string, description?: string) =>
    request<import('./types').Project>('/projects', {
      method: 'POST',
      body: JSON.stringify({ name, description }),
    }),
  updateProject: (id: number, name: string) =>
    request<import('./types').Project>(`/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ name }),
    }),
  deleteProject: (id: number) =>
    request<{ deleted: number }>(`/projects/${id}`, { method: 'DELETE' }),

  listRules: (projectId: number) =>
    request<import('./types').Rule[]>(`/projects/${projectId}/rules`),
  createRule: (projectId: number, text: string) =>
    request<import('./types').Rule>(`/projects/${projectId}/rules`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    }),
  deleteRule: (id: number) =>
    request<{ deleted: number }>(`/rules/${id}`, { method: 'DELETE' }),

  listColumns: (projectId: number) =>
    request<import('./types').Column[]>(`/projects/${projectId}/columns`),
  createColumn: (projectId: number, name: string, isDone: boolean) =>
    request<import('./types').Column>(`/projects/${projectId}/columns`, {
      method: 'POST',
      body: JSON.stringify({ name, is_done: isDone }),
    }),
  deleteColumn: (id: number) =>
    request<{ deleted: number }>(`/columns/${id}`, { method: 'DELETE' }),
  updateColumn: (id: number, name: string) =>
    request<import('./types').Column>(`/columns/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ name }),
    }),
  reorderColumns: (projectId: number, columnIds: number[]) =>
    request<{ ok: boolean }>(`/projects/${projectId}/columns/reorder`, {
      method: 'POST',
      body: JSON.stringify({ column_ids: columnIds }),
    }),

  listSprints: (projectId: number) =>
    request<import('./types').Sprint[]>(`/projects/${projectId}/sprints`),
  createSprint: (projectId: number, name: string, start?: string, end?: string) =>
    request<import('./types').Sprint>(`/projects/${projectId}/sprints`, {
      method: 'POST',
      body: JSON.stringify({ name, start_date: start, end_date: end }),
    }),
  activateSprint: (id: number) =>
    request<import('./types').Sprint>(`/sprints/${id}/activate`, { method: 'POST' }),
  deleteSprint: (id: number) =>
    request<{ deleted: number }>(`/sprints/${id}`, { method: 'DELETE' }),
  updateSprint: (id: number, name: string) =>
    request<import('./types').Sprint>(`/sprints/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ name }),
    }),

  listTasks: (projectId: number) =>
    request<import('./types').Task[]>(`/projects/${projectId}/tasks`),
  listAllTasks: (projectId?: number) =>
    request<import('./types').TaskListItem[]>(
      `/tasks${projectId != null ? `?project_id=${projectId}` : ''}`,
    ),
  getTask: (id: number) => request<import('./types').Task>(`/tasks/${id}`),
  reorderTasks: (projectId: number, columns: { column_id: number; task_ids: number[] }[]) =>
    request<{ ok: boolean }>(`/projects/${projectId}/tasks/reorder`, {
      method: 'POST',
      body: JSON.stringify({ columns }),
    }),
  createTask: (projectId: number, input: NewTaskInput) =>
    request<import('./types').Task>(`/projects/${projectId}/tasks`, {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  updateTask: (id: number, body: Partial<import('./types').Task>) =>
    request<import('./types').Task>(`/tasks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  deleteTask: (id: number) =>
    request<{ deleted: number }>(`/tasks/${id}`, { method: 'DELETE' }),

  summary: () => request<import('./types').Summary>('/summary'),

  listDiagrams: () => request<import('./types').Diagram[]>('/diagrams'),
  createDiagram: (name: string) =>
    request<import('./types').Diagram>('/diagrams', {
      method: 'POST',
      body: JSON.stringify({ name, data: '{}' }),
    }),
  updateDiagram: (id: number, body: { name?: string; data?: string }) =>
    request<import('./types').Diagram>(`/diagrams/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  deleteDiagram: (id: number) =>
    request<{ deleted: number }>(`/diagrams/${id}`, { method: 'DELETE' }),

  listLabels: (projectId: number) =>
    request<import('./types').Label[]>(`/projects/${projectId}/labels`),
  createLabel: (projectId: number, name: string, color?: string | null) =>
    request<import('./types').Label>(`/projects/${projectId}/labels`, {
      method: 'POST',
      body: JSON.stringify({ name, color }),
    }),
  updateLabel: (id: number, body: { name?: string; color?: string | null }) =>
    request<import('./types').Label>(`/labels/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  deleteLabel: (id: number) =>
    request<{ deleted: number }>(`/labels/${id}`, { method: 'DELETE' }),
  listTaskLabels: (taskId: number) =>
    request<import('./types').Label[]>(`/tasks/${taskId}/labels`),
  listProjectTaskLabels: (projectId: number) =>
    request<import('./types').TaskLabel[]>(`/projects/${projectId}/task-labels`),
  setTaskLabels: (taskId: number, labelIds: number[]) =>
    request<import('./types').Label[]>(`/tasks/${taskId}/labels`, {
      method: 'PUT',
      body: JSON.stringify({ label_ids: labelIds }),
    }),

  listComments: (taskId: number) =>
    request<import('./types').Comment[]>(`/tasks/${taskId}/comments`),
  createComment: (taskId: number, text: string) =>
    request<import('./types').Comment>(`/tasks/${taskId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    }),
  deleteComment: (id: number) =>
    request<{ deleted: number }>(`/comments/${id}`, { method: 'DELETE' }),
};
