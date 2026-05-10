import axios from 'axios'

const API =
  'http://localhost:5000/api/auth'

/*
========================================
REGISTER
========================================
*/

export async function registerUser(
  name: string,
  email: string,
  password: string
) {
  const response = await axios.post(
    `${API}/register`,
    {
      name,
      email,
      password,
    }
  )

  return response.data
}

/*
========================================
LOGIN
========================================
*/

export async function loginUser(
  email: string,
  password: string
) {
  const response = await axios.post(
    `${API}/login`,
    {
      email,
      password,
    }
  )

  return response.data
}