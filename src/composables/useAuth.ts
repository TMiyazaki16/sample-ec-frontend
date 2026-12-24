import axios from 'axios'
import { authService } from '@/services/authService'
import { useAuthStore } from '@/stores/auth'
import type { LoginFormValues } from '@/validation/schemas/loginSchema'

// なぜ store が既にあるのに composable を設けるか:
// store はグローバル状態（user, token）を管理する。
// composable はその操作に伴うローカル状態（loading, error）を管理する。
// view は store を直接 import せず composable 経由で使うことで、
// 将来認証方式が変わっても view の変更ゼロになる。
export function useAuth() {
  const authStore = useAuthStore()
  const router = useRouter()
  // なぜ setup の先頭で取得するか:
  // useI18n() はコンポーネントの setup 中でしか呼べない。login() の await の後
  // （catch の中など）で呼ぶと例外になり、エラーメッセージが表示されない。
  const { t } = useI18n()
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function login(credentials: LoginFormValues) {
    loading.value = true
    error.value = null
    try {
      await authService.login(credentials)
      const redirect = (router.currentRoute.value.query['redirect'] as string) || '/'
      await router.push(redirect)
    } catch (e) {
      error.value = toLoginErrorMessage(e)
    } finally {
      loading.value = false
    }
  }

  // なぜ 400 を 401 と分けるか:
  // 400 は入力の形式違反（例: パスワードが UTF-8 で 72 バイトを超える）で、資格情報の誤りではない。
  // 401 と同じ「メールアドレスまたはパスワードが正しくありません」を出すと、
  // 正しいパスワードを入れても通らない理由が利用者に伝わらない。
  // バックエンドは 400 の理由を { message } で返すので、あればそれを表示する。
  function toLoginErrorMessage(e: unknown): string {
    if (axios.isAxiosError(e) && e.response?.status === 400) {
      const data: unknown = e.response.data
      const message = typeof data === 'object' && data !== null && 'message' in data ? data.message : undefined
      return typeof message === 'string' && message !== '' ? message : t('auth.invalidRequest')
    }
    return t('auth.loginError')
  }

  async function logout() {
    await authService.logout()
    await router.push({ name: 'Login' })
  }

  return {
    user: computed(() => authStore.user),
    isAuthenticated: computed(() => authStore.isAuthenticated),
    loading: readonly(loading),
    error: readonly(error),
    login,
    logout,
  }
}
