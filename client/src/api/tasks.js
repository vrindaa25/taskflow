const BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, status, fieldErrors = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function request(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      ...options,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the TaskFlow API. Make sure the server is running on port 5001.', 0);
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new ApiError(
      data.message || `Request failed (${res.status})`,
      res.status,
      Array.isArray(data.errors) ? data.errors : []
    );
  }

  return data;
}

export function checkHealth() {
  return request('/health');
}

export function fetchStats(assigneeEmail = '') {
  const params = new URLSearchParams();
  if (assigneeEmail) params.set('assigneeEmail', assigneeEmail);
  const qs = params.toString();
  return request(`/tasks/stats${qs ? `?${qs}` : ''}`);
}

export function fetchTasks(query = {}, signal) {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      params.set(key, String(value));
    }
  });
  const qs = params.toString();
  return request(`/tasks${qs ? `?${qs}` : ''}`, { signal });
}

export function createTask(payload) {
  return request('/tasks', { method: 'POST', body: payload });
}

export function updateTask(id, payload) {
  return request(`/tasks/${id}`, { method: 'PATCH', body: payload });
}

export function deleteTask(id) {
  return request(`/tasks/${id}`, { method: 'DELETE' });
}
