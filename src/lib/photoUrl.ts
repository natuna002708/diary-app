import type { Photo } from '../data/types'

// 写真の表示用 URL を使い回す（同じ写真で何度も作らない）
const cache = new Map<string, { thumb?: string; full?: string }>()

export function thumbUrl(p: Photo): string {
  const c = cache.get(p.id) ?? {}
  c.thumb ??= URL.createObjectURL(new Blob([p.thumbData], { type: p.type }))
  cache.set(p.id, c)
  return c.thumb
}

export function fullUrl(p: Photo): string {
  const c = cache.get(p.id) ?? {}
  c.full ??= URL.createObjectURL(new Blob([p.data], { type: p.type }))
  cache.set(p.id, c)
  return c.full
}
