import { describe, it, expect } from 'vitest'
import ja from '@/locales/ja.json'
import en from '@/locales/en.json'

// JSON の型にまだ無いキーも参照できるよう、unknown として辿る
function lookup(messages: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>(
    (node, key) => (node !== null && typeof node === 'object' ? (node as Record<string, unknown>)[key] : undefined),
    messages,
  )
}

describe('locale messages for #7', () => {
  it.each([
    ['ja', ja],
    ['en', en],
  ])('%s defines validation.passwordMaxBytes and auth.invalidRequest', (_locale, messages) => {
    const maxBytes = lookup(messages, 'validation.passwordMaxBytes')
    const invalidRequest = lookup(messages, 'auth.invalidRequest')
    expect(typeof maxBytes).toBe('string')
    expect(maxBytes).not.toBe('')
    expect(maxBytes).toContain('72')
    expect(typeof invalidRequest).toBe('string')
    expect(invalidRequest).not.toBe('')
  })

  it('ja message says the limit is 72 bytes', () => {
    expect(lookup(ja, 'validation.passwordMaxBytes')).toContain('72バイト')
  })
})
