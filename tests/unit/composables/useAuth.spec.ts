import { describe, it, expect, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { createVuetify } from 'vuetify'
import { createRouter, createMemoryHistory } from 'vue-router'
import { createPinia, getActivePinia } from 'pinia'
import { AxiosError, AxiosHeaders } from 'axios'
import { useAuth } from '@/composables/useAuth'
import { authService } from '@/services/authService'
import { i18n } from '@/config/i18n'

// テストモードには .env が無く、env.ts が VITE_API_BASE_URL 未設定で import 時に落ちる。
// authService は spy で差し替えるので、接続先は使われない。
vi.mock('@/config/env', () => ({
  config: { apiBaseUrl: '/api', isDev: false },
}))

const CREDENTIALS = { email: 'test@example.com', password: 'a'.repeat(73) }
const SERVER_MESSAGE = 'パスワードは72バイト以内で入力してください'

function axiosErrorWith(status: number, data: unknown): AxiosError {
  const config = { headers: new AxiosHeaders() }
  return new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, undefined, {
    status,
    statusText: '',
    headers: {},
    config,
    data,
  })
}

// useAuth は useRouter / useI18n を使うため、セットアップ内で呼ぶホストを用意する
function setupAuth(): ReturnType<typeof useAuth> {
  let auth: ReturnType<typeof useAuth> | undefined
  const Host = defineComponent({
    setup() {
      auth = useAuth()
      return () => h('div')
    },
  })
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { render: () => null } },
      { path: '/login', name: 'Login', component: { render: () => null } },
    ],
  })
  mount(Host, {
    global: { plugins: [createVuetify(), i18n, router, getActivePinia() ?? createPinia()] },
  })
  if (!auth) throw new Error('useAuth was not initialized')
  return auth
}

describe('useAuth login error handling', () => {
  it('shows the server message for 400 with a message body', async () => {
    vi.spyOn(authService, 'login').mockRejectedValue(axiosErrorWith(400, { message: SERVER_MESSAGE }))
    const auth = setupAuth()

    await expect(auth.login(CREDENTIALS)).resolves.toBeUndefined()

    expect(auth.error.value).toBe(SERVER_MESSAGE)
    expect(auth.loading.value).toBe(false)
  })

  it('falls back to auth.invalidRequest for 400 without a usable message', async () => {
    const expected = i18n.global.t('auth.invalidRequest')
    expect(expected).not.toBe('auth.invalidRequest')

    for (const data of [{}, { message: '' }, undefined]) {
      vi.spyOn(authService, 'login').mockRejectedValue(axiosErrorWith(400, data))
      const auth = setupAuth()
      await expect(auth.login(CREDENTIALS)).resolves.toBeUndefined()
      expect(auth.error.value).toBe(expected)
    }
  })

  it('keeps the generic login error for 401', async () => {
    vi.spyOn(authService, 'login').mockRejectedValue(
      axiosErrorWith(401, { message: 'メールアドレスまたはパスワードが正しくありません' }),
    )
    const auth = setupAuth()

    await expect(auth.login({ email: 'test@example.com', password: 'wrongpass' })).resolves.toBeUndefined()

    expect(auth.error.value).toBe(i18n.global.t('auth.loginError'))
  })
})
