import * as yup from 'yup'

// なぜ文字数ではなく UTF-8 のバイト数で上限を見るか:
// バックエンドはパスワードを BCrypt でハッシュ化しており、BCrypt が扱えるのは先頭 72 バイトまで。
// そのためログイン API は UTF-8 で 72 バイトを超えるパスワードを 400 で弾く（@MaxUtf8Bytes(72)）。
// 日本語は 1 文字 3 バイト程度、絵文字は 4 バイトになるため、文字数（max）では同じ判定にならない。
const PASSWORD_MAX_BYTES = 72

// 対になっていないサロゲートは TextEncoder では U+FFFD（3 バイト）、Java の getBytes(UTF_8) では '?'（1 バイト）に
// 置き換わるため、その場合だけ画面側がわずかに厳しくなる。入力欄から普通に打てる文字ではないので許容する。
const utf8Encoder = new TextEncoder()

function utf8ByteLength(value: string): number {
  return utf8Encoder.encode(value).length
}

// バックエンドの MaxUtf8BytesValidator と同じく、文字数（UTF-16 のコード単位数）が上限を超えれば
// バイト数も必ず超えるので、巨大な入力ではエンコードせずに弾く。
function exceedsPasswordMaxBytes(value: string): boolean {
  return value.length > PASSWORD_MAX_BYTES || utf8ByteLength(value) > PASSWORD_MAX_BYTES
}

export const passwordField = yup
  .string()
  .min(8, 'validation.passwordMinLength')
  .test('max-utf8-bytes', 'validation.passwordMaxBytes', (value) => value == null || !exceedsPasswordMaxBytes(value))
  .required('validation.required')
