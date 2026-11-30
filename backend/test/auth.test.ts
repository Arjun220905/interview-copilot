import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import test from 'node:test'
import jwt from 'jsonwebtoken'
import { issueToken, verifyToken } from '../src/middleware/auth.js'

test('sessions require the current key, HS256, an owner and a bounded lifetime', () => {
  const userId = '0123456789abcdef01234567'
  const previous = process.env.JWT_SECRET
  const oldKey = randomBytes(32).toString('hex')
  const newKey = randomBytes(32).toString('hex')
  try {
    process.env.JWT_SECRET = oldKey
    const oldSession = issueToken(userId)
    process.env.JWT_SECRET = newKey
    assert.equal(verifyToken(issueToken(userId)).userId, userId)
    for (const rejected of [
      undefined, 'invalid', oldSession,
      jwt.sign({ userId }, newKey, { expiresIn: -1 }),
      jwt.sign({ userId }, newKey, { expiresIn: 60, algorithm: 'HS384' }),
      jwt.sign({ userId }, newKey),
      jwt.sign({}, newKey, { expiresIn: 60 }),
    ]) assert.throws(() => verifyToken(rejected))
  } finally {
    if (previous === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = previous
  }
})

test('mounted routes reject unauthenticated sessions and accept only the active key', { timeout: 15000 }, async t => {
  const { spawn } = await import('node:child_process')
  const { createInterface } = await import('node:readline')
  const { fileURLToPath } = await import('node:url')
  const { tmpdir } = await import('node:os')
  const activeKey = randomBytes(32).toString('hex')
  const child = spawn(process.execPath, [
    '--import', import.meta.resolve('tsx'),
    fileURLToPath(new URL('../src/server.ts', import.meta.url)),
  ], {
    cwd: tmpdir(),
    env: {
      PATH: process.env.PATH, PORT: '0', JWT_SECRET: activeKey,
      MONGODB_URI: 'mongodb://127.0.0.1:1/test?serverSelectionTimeoutMS=100',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  t.after(() => { child.kill() })
  const lines = createInterface({ input: child.stdout })
  let base = ''
  for await (const line of lines) {
    const port = /Server running on port (\d+)/.exec(line)?.[1]
    if (port) {
      base = 'http://127.0.0.1:' + port
      break
    }
  }
  assert.ok(base, 'server must start')
  for (const [method, path] of [
    ['GET', '/api/interviews'], ['GET', '/api/interviews/example'],
    ['POST', '/api/report/example'], ['POST', '/api/start-session'],
    ['POST', '/api/resume/upload'], ['POST', '/api/resume/next-question'],
    ['GET', '/socket-test'], ['GET', '/transcript-stats'], ['GET', '/test-bot'],
    ['POST', '/webhook'],
  ]) {
    assert.equal((await fetch(base + path, { method })).status, 401, path)
  }
  const user = { userId: '0123456789abcdef01234567' }
  const protectedStatus = async (token: string) =>
    (await fetch(base + '/transcript-stats', { headers: { Authorization: 'Bearer ' + token } })).status
  for (const token of [
    'invalid', jwt.sign(user, activeKey, { expiresIn: -1 }),
    jwt.sign(user, activeKey, { algorithm: 'HS384', expiresIn: 60 }),
    jwt.sign(user, randomBytes(32), { expiresIn: 60 }),
  ]) assert.equal(await protectedStatus(token), 401)
  assert.equal(await protectedStatus(jwt.sign(user, activeKey, { expiresIn: 60 })), 200)
  assert.equal((await fetch(base)).status, 200)
})
