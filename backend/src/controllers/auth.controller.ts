import bcrypt from 'bcryptjs'
import { issueToken } from '../middleware/auth.js'

import User from '../models/user.model.js'

/*
========================================
REGISTER
========================================
*/

export async function register(
  req: any,
  res: any
) {
  try {
    const {
      name,
      email,
      password,
    } = req.body ?? {}

    if (typeof email !== 'string' || typeof password !== 'string' || typeof name !== 'string') {
      return res.status(400).json({ error: 'Name, email and password are required' })
    }

    /*
    ========================================
    CHECK EXISTING USER
    ========================================
    */

    const existingUser =
      await User.findOne({
        email,
      })

    if (existingUser) {
      return res.status(400).json({
        error:
          'User already exists',
      })
    }

    /*
    ========================================
    HASH PASSWORD
    ========================================
    */

    const hashedPassword =
      await bcrypt.hash(
        password,
        10
      )

    /*
    ========================================
    CREATE USER
    ========================================
    */

    const user = await User.create({
      name,
      email,
      password:
        hashedPassword,
    })

    /*
    ========================================
    GENERATE JWT
    ========================================
    */

    const token = issueToken(String(user._id))

    /*
    ========================================
    RESPONSE
    ========================================
    */

    res.json({
      token,
      user: { _id: user._id, name: user.name, email: user.email },
    })
  } catch (error) {
    console.log(error)

    res.status(500).json({
      error:
        'Registration failed',
    })
  }
}

/*
========================================
LOGIN
========================================
*/

export async function login(
  req: any,
  res: any
) {
  try {
    const {
      email,
      password,
    } = req.body ?? {}

    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ error: 'Invalid credentials' })
    }

    /*
    ========================================
    FIND USER
    ========================================
    */

    const user =
      await User.findOne({
        email,
      })

    if (!user) {
      return res.status(400).json({
        error:
          'Invalid credentials',
      })
    }

    /*
    ========================================
    CHECK PASSWORD
    ========================================
    */

    const isMatch =
      await bcrypt.compare(
        password,
        user.password
      )

    if (!isMatch) {
      return res.status(400).json({
        error:
          'Invalid credentials',
      })
    }

    /*
    ========================================
    GENERATE TOKEN
    ========================================
    */

    const token = issueToken(String(user._id))

    /*
    ========================================
    RESPONSE
    ========================================
    */

    res.json({
      token,
      user: { _id: user._id, name: user.name, email: user.email },
    })
  } catch (error) {
    console.log(error)

    res.status(500).json({
      error: 'Login failed',
    })
  }
}