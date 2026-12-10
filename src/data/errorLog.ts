import type { ErrorRecord } from './types'

// エラーの記録。IndexedDB 自体の不調も記録できるよう localStorage に置く。
// Windows から iPhone の Safari を調べられないため、アプリ内で見られるようにする。
const KEY = 'diary-app:error-log'
const MAX = 100

export function readErrors(): ErrorRecord[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]') as ErrorRecord[]
  } catch {
    return []
  }
}

export function logError(where: string, err: unknown): ErrorRecord {
  const rec: ErrorRecord = {
    at: new Date().toISOString(),
    where,
    message: err instanceof Error ? `${err.name}: ${err.message}` : String(err),
    stack: err instanceof Error ? err.stack : undefined,
  }
  try {
    const list = [rec, ...readErrors()].slice(0, MAX)
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    // 記録できなくても画面は止めない
  }
  console.error(where, err)
  for (const fn of listeners) fn()
  return rec
}

export function clearErrors(): void {
  localStorage.removeItem(KEY)
  for (const fn of listeners) fn()
}

const listeners = new Set<() => void>()
export function onErrorsChanged(fn: () => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
