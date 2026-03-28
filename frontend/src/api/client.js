const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

const getAuthHeaders = () => {
  try {
    const token = window.localStorage.getItem('token')
    return token ? { Authorization: `Bearer ${token}` } : {}
  } catch {
    return {}
  }
}

const normalizeResponse = async (response) => {
  let payload = null

  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  if (!response.ok) {
    return {
      success: false,
      message: payload?.message || payload?.detail || 'Something went wrong. Please try again.',
      data: payload?.data ?? null,
    }
  }

  return {
    success: Boolean(payload?.success ?? true),
    message: payload?.message || 'Request completed successfully.',
    data: payload?.data ?? payload ?? null,
    raw: payload,
  }
}

const request = async (path, options = {}) => {
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
        ...(options.headers || {}),
      },
      ...options,
    })

    return await normalizeResponse(response)
  } catch {
    return {
      success: false,
      message: 'Something went wrong. Please try again.',
      data: null,
    }
  }
}

const requestWithFallback = async (paths, options = {}) => {
  for (const path of paths) {
    const result = await request(path, options)
    if (result.success) {
      return result
    }

    if (result.message !== 'Something went wrong. Please try again.') {
      return result
    }
  }

  return {
    success: false,
    message: 'Something went wrong. Please try again.',
    data: null,
  }
}

export const login = (email, password) =>
  request('/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })

export const extractTasks = (inputText) =>
  requestWithFallback(['/extract-tasks', '/process-meeting'], {
    method: 'POST',
    body: JSON.stringify({ text: inputText }),
  })

export const assignTask = (taskId, owner) =>
  request(`/assign-task/${taskId}`, {
    method: 'POST',
    body: JSON.stringify({ owner }),
  })

export const dispatchTasks = () =>
  request('/dispatch-tasks', {
    method: 'POST',
  })

export const getTasks = () => request('/tasks')

export const getLogs = () => request('/logs')

export const deleteTask = (taskId) =>
  request(`/tasks/${taskId}`, {
    method: 'DELETE',
  })

export const uploadMedia = async (file) => {
  try {
    const formData = new FormData()
    formData.append('file', file)

    const response = await fetch(`${API_BASE_URL}/upload-video`, {
      method: 'POST',
      headers: {
        ...getAuthHeaders(),
      },
      body: formData,
    })

    return await normalizeResponse(response)
  } catch {
    return {
      success: false,
      message: 'Something went wrong. Please try again.',
      data: null,
    }
  }
}
