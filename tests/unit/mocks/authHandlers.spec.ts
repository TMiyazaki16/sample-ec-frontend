import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest'
import { setupServer } from 'msw/node'
import { authHandlers } from '@/mocks/handlers/auth'
import { VALID_PASSWORD } from '@/mocks/fixtures/users'

// ハンドラは相対パス（/api/auth/login）で定義されている。
// MSW は相対パスを location（jsdom の http://localhost:3000）基準で解決するため、
// 同じオリジンの絶対 URL に fetch する。
const server = setupServer(...authHandlers)
const LOGIN_URL = `${location.origin}/api/auth/login`

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

async function postLogin(password: string) {
  const res = await fetch(LOGIN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'test@example.com', password }),
  })
  return { status: res.status, body: (await res.json()) as { message?: string } }
}

describe('auth mock handlers: POST /api/auth/login', () => {
  it.each([
    ['73 ASCII bytes', 'a'.repeat(73)],
    ['73 bytes mixed', 'あ'.repeat(24) + 'a'],
    ['25 Japanese chars (75 bytes)', 'あ'.repeat(25)],
  ])('returns 400 with the byte-limit message for %s', async (_label, password) => {
    const { status, body } = await postLogin(password)
    expect(status).toBe(400)
    expect(body).toEqual({ message: 'パスワードは72バイト以内で入力してください' })
  })

  it.each([
    ['72 ASCII bytes', 'a'.repeat(72)],
    ['24 Japanese chars (72 bytes)', 'あ'.repeat(24)],
  ])('still returns 401 for a wrong password of exactly %s', async (_label, password) => {
    const { status, body } = await postLogin(password)
    expect(status).toBe(401)
    expect(body).toEqual({ message: 'メールアドレスまたはパスワードが正しくありません' })
  })

  it('still logs in with the valid password', async () => {
    const res = await fetch(LOGIN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'test@example.com', password: VALID_PASSWORD }),
    })
    expect(res.status).toBe(200)
  })
})
