import { describe, it, expect } from 'vitest'
import { ValidationError } from 'yup'
import { loginSchema } from '@/validation/schemas/loginSchema'
import { passwordField } from '@/validation/fields/passwordField'

// バックエンドの BCrypt は先頭 72 バイト（UTF-8）までしか扱えないため、
// フロントでも「文字数」ではなく「UTF-8 のバイト数」で上限を判定する（#7）。
const EMAIL = 'test@example.com'

function utf8Bytes(value: string): number {
  return new TextEncoder().encode(value).length
}

async function passwordErrors(password: string): Promise<string[]> {
  try {
    await loginSchema.validate({ email: EMAIL, password }, { abortEarly: false })
    return []
  } catch (e) {
    if (e instanceof ValidationError) return e.errors
    throw e
  }
}

describe('loginSchema password', () => {
  it('accepts exactly 72 bytes of ASCII', async () => {
    const password = 'a'.repeat(72)
    expect(utf8Bytes(password)).toBe(72)
    expect(await passwordErrors(password)).toEqual([])
  })

  it('accepts exactly 72 bytes of Japanese (24 chars x 3 bytes)', async () => {
    const password = 'あ'.repeat(24)
    expect(utf8Bytes(password)).toBe(72)
    expect(await passwordErrors(password)).toEqual([])
  })

  it('rejects 73 bytes of ASCII with validation.passwordMaxBytes', async () => {
    const password = 'a'.repeat(73)
    expect(utf8Bytes(password)).toBe(73)
    expect(await passwordErrors(password)).toEqual(['validation.passwordMaxBytes'])
  })

  it('rejects 73 bytes mixing Japanese and ASCII', async () => {
    const password = 'あ'.repeat(24) + 'a'
    expect(utf8Bytes(password)).toBe(73)
    expect(await passwordErrors(password)).toEqual(['validation.passwordMaxBytes'])
  })

  it('counts UTF-8 bytes, not characters (25 Japanese chars = 75 bytes)', async () => {
    const password = 'あ'.repeat(25)
    expect(password.length).toBe(25)
    expect(utf8Bytes(password)).toBe(75)
    expect(await passwordErrors(password)).toEqual(['validation.passwordMaxBytes'])
  })

  it('counts surrogate pairs as 4 bytes (18 emoji = 72 bytes ok, +1 byte ng)', async () => {
    const ok = '😀'.repeat(18)
    expect(utf8Bytes(ok)).toBe(72)
    expect(await passwordErrors(ok)).toEqual([])
    expect(await passwordErrors(ok + 'a')).toEqual(['validation.passwordMaxBytes'])
  })

  it('keeps the existing required and min length rules', async () => {
    expect(await passwordErrors('')).toContain('validation.required')
    expect(await passwordErrors('a'.repeat(7))).toEqual(['validation.passwordMinLength'])
    expect(await passwordErrors('a'.repeat(8))).toEqual([])
  })
})

describe('passwordField', () => {
  it('applies the byte limit on the shared field definition', async () => {
    expect(await passwordField.isValid('あ'.repeat(24))).toBe(true)
    expect(await passwordField.isValid('あ'.repeat(25))).toBe(false)
    await expect(passwordField.validate('a'.repeat(73))).rejects.toThrow('validation.passwordMaxBytes')
  })
})
