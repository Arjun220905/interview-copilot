import { createHash, timingSafeEqual } from 'node:crypto'
import type { RequestHandler } from 'express'
import jwt from 'jsonwebtoken'
import type { Server } from 'socket.io'

function signingKey() {
  const key = process.env.JWT_SECRET
  if (!key?.trim()) throw new Error('Configure JWT_SECRET')
  return key
}

export function issueToken(userId: string) {
  return jwt.sign({ userId }, signingKey(), { algorithm: 'HS256', expiresIn: '7d' })
}

export function verifyToken(token: unknown) {
  if (typeof token !== 'string') throw new Error('Invalid session')
  const claims = jwt.verify(token, signingKey(), { algorithms: ['HS256'], maxAge: '7d' })
  if (typeof claims === 'string' || typeof claims.userId !== 'string' ||
      !/^[a-f0-9]{24}$/i.test(claims.userId) || typeof claims.exp !== 'number' ||
      typeof claims.iat !== 'number' || claims.iat > Date.now() / 1000) throw new Error('Invalid session')
  return { userId: claims.userId.toLowerCase(), expiresAt: Math.min(claims.exp, claims.iat + 7 * 86400) * 1000 }
}

export const requireUser: RequestHandler = (req, res, next) => {
  try {
    const token = /^Bearer (\S+)$/i.exec(req.get('Authorization') ?? '')?.[1]
    res.locals.userId = verifyToken(token).userId
  } catch {
    res.status(401).json({ error: 'Authentication required' })
    return
  }
  next()
}

export function userRoom(userId: string) {
  return 'user:' + userId
}

export function authorizeSockets(io: Server) {
  io.use((socket, next) => {
    try {
      socket.data.session = verifyToken(socket.handshake.auth.token)
      next()
    } catch {
      next(new Error('Authentication required'))
    }
  })

  io.on('connection', socket => {
    const { userId, expiresAt } = socket.data.session
    socket.join(userRoom(userId))
    const expiry = setTimeout(() => socket.disconnect(true), expiresAt - Date.now())
    socket.once('disconnect', () => clearTimeout(expiry))
  })
}

function webhookSecret() {
  const value = process.env.MEETSTREAM_WEBHOOK_SECRET
  if (!value?.trim() || value === process.env.JWT_SECRET) throw new Error('Configure a separate MEETSTREAM_WEBHOOK_SECRET')
  return value
}

export function callbackURL() {
  const url = new URL(process.env.PUBLIC_WEBHOOK_URL ?? '')
  url.pathname = url.pathname.replace(/\/$/, '') + '/webhook'
  if (url.protocol !== 'https:') throw new Error('Configure an HTTPS PUBLIC_WEBHOOK_URL')
  url.searchParams.set('token', webhookSecret())
  return url.href
}

export const requireProvider: RequestHandler = (req, res, next) => {
  const candidate = req.query.token
  const digest = (value: string) => createHash('sha256').update(value).digest()
  if (typeof candidate !== 'string' || !timingSafeEqual(digest(candidate), digest(webhookSecret()))) {
    res.sendStatus(401)
    return
  }
  next()
}
