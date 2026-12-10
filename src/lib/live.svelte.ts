import type { Observable } from 'dexie'
import { logError } from '../data'

/** 保存の変化を見張って、画面の値を自動で更新する */
export function live<T>(get: () => Observable<T>, initial: T): { readonly value: T } {
  let value = $state(initial) as T
  $effect(() => {
    const sub = get().subscribe({
      next: (v) => (value = v),
      error: (e) => logError('読み込み', e),
    })
    return () => sub.unsubscribe()
  })
  return {
    get value() {
      return value
    },
  }
}
