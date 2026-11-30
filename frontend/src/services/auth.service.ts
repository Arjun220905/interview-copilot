import axios from 'axios'

const API = 'http://localhost:5000/api/auth'

function endSession() {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
  window.location.assign('/login')
}

export async function apiFetch(path: string, options: RequestInit) {
  const headers = new Headers(options.headers)
  const token = localStorage.getItem('token')
  if (token) headers.set('Authorization', `Bearer ${token}`)
  const response = await fetch(`http://localhost:5000/api/${path}`, { ...options, headers })
  if (response.status === 401) endSession()
  return response
}

// Add axios interceptor for token
axios.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Add axios interceptor for handling 401 errors
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      endSession()
    }
    return Promise.reject(error)
  }
)

/*
========================================
REGISTER
========================================
*/

export async function registerUser(
  userData: {
    name: string
    email: string
    password: string
  }
) {
  const response = await axios.post(
    `${API}/register`,
    userData
  )

  return response.data
}

/*
========================================
LOGIN
========================================
*/

export async function loginUser(
  userData: {
    email: string
    password: string
  }
) {
  const response = await axios.post(
    `${API}/login`,
    userData
  )

  return response.data
}

/*
========================================
VERIFY TOKEN
========================================
*/

export function isTokenExpired(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]))
    const exp = payload.exp * 1000 // Convert to milliseconds
    return Date.now() >= exp
  } catch {
    return true
  }
}

export function getTokenExpirationTime(token: string): number | null {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]))
    return payload.exp * 1000
  } catch {
    return null
  }
}