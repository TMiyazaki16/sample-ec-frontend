import { beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

// テスト間で状態が漏れないよう、毎回 Pinia と localStorage を初期化する
beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
})
