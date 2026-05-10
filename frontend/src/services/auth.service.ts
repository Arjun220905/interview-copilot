import axios from 'axios'

const API = 'http://localhost:5000/api/auth'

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
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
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
  } catch (error) {
    return true
  }
}

export function getTokenExpirationTime(token: string): number | null {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]))
    return payload.exp * 1000
  } catch (error) {
    return null
  }
}