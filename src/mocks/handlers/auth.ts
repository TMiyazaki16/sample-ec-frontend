import { http, HttpResponse } from 'msw'
import { mockUsers, VALID_PASSWORD } from '@/mocks/fixtures/users'

export const authHandlers = [
  // POST /api/auth/login
  // なぜ 401 をシミュレートするか:
  // axios インターセプターの認証エラーハンドリングを開発中に検証するため。
  http.post('/api/auth/login', async ({ request }) => {
    const body = await request.json() as { email: string; password: string }

    // バックエンドの LoginRequest（@MaxUtf8Bytes(72)）に合わせ、認証より前に入力形式で 400 を返す。
    // なぜ画面側の passwordField の判定を使わないか:
    // モックはバックエンドの仕様を写すもの。画面側の判定を流用すると、画面側の不具合をモックも再現してしまい、
    // テストで食い違いに気づけない。
    if (typeof body.password === 'string' && new TextEncoder().encode(body.password).length > 72) {
      return HttpResponse.json(
        { message: 'パスワードは72バイト以内で入力してください' },
        { status: 400 }
      )
    }

    const user = mockUsers.find(u => u.email === body.email)

    if (!user || body.password !== VALID_PASSWORD) {
      return HttpResponse.json(
        { message: 'メールアドレスまたはパスワードが正しくありません' },
        { status: 401 }
      )
    }

    return HttpResponse.json({
      data: {
        user,
        token: `mock-token-${user.id}-${Date.now()}`,
      },
    })
  }),

  // POST /api/auth/logout
  http.post('/api/auth/logout', () => {
    return HttpResponse.json({ data: { success: true } })
  }),

  // GET /api/auth/me
  http.get('/api/auth/me', ({ request }) => {
    const auth = request.headers.get('Authorization')
    if (!auth || !auth.startsWith('Bearer mock-token-')) {
      return HttpResponse.json({ message: 'Unauthorized' }, { status: 401 })
    }
    // トークンから user-id を取り出す（mock 用の簡易実装）
    // トークン形式は `mock-token-<user.id>-<発行時刻>`。
    // user.id 自体が 'user-1' のようにハイフンを含むため、
    // 末尾の発行時刻だけを取り除く。
    const userId = auth.replace('Bearer mock-token-', '').replace(/-\d+$/, '')
    const user = mockUsers.find(u => u.id === userId)
    if (!user) {
      return HttpResponse.json({ message: 'Unauthorized' }, { status: 401 })
    }
    return HttpResponse.json({ data: { user } })
  }),
]
