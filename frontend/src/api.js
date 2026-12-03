const API = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.detail || `Request failed (${response.status})`)
  }
  return response.json()
}

export const api = {
  campaigns: () => request('/api/campaigns'),
  createCampaign: (data) => request('/api/campaigns', { method: 'POST', body: JSON.stringify(data) }),
  submissions: (clipper) => request(`/api/submissions${clipper ? `?clipper_name=${encodeURIComponent(clipper)}` : ''}`),
  submitClip: (data) => request('/api/submissions', { method: 'POST', body: JSON.stringify(data) }),
  review: (id, data) => request(`/api/submissions/${id}/review`, { method: 'PATCH', body: JSON.stringify(data) }),
  dashboard: () => request('/api/dashboard'),
}
