// 保存の窓口。画面はこのファイル（src/data）だけを通して保存・読み込みする。
import { DiaryDB } from './db'
import { buildBackup, parseBackup, type ParsedBackup } from './backup'
import { resizePhoto } from './image'
import type { Note, Photo, StorageInfo } from './types'

export type { Note, Photo, StorageInfo, ErrorRecord } from './types'
export { SCHEMA_VERSION } from './types'
export { BACKUP_FORMAT_VERSION, backupFileName } from './backup'
export { readErrors, logError, clearErrors, onErrorsChanged } from './errorLog'

let db = new DiaryDB()

/** テスト用：別名の DB に切り替える */
export function useDatabase(name: string): void {
  db.close()
  db = new DiaryDB(name)
}

function newId(): string {
  return crypto.randomUUID()
}

// ---- テキストの記録 ----
export async function addNote(text: string, now = new Date()): Promise<Note> {
  const t = now.toISOString()
  const note: Note = { id: newId(), text, createdAt: t, updatedAt: t, deleted: false }
  await db.notes.add(note)
  return note
}

export async function listNotes(): Promise<Note[]> {
  const all = await db.notes.orderBy('createdAt').reverse().toArray()
  return all.filter((n) => !n.deleted)
}

export async function deleteNote(id: string): Promise<void> {
  await db.notes.update(id, { deleted: true, updatedAt: new Date().toISOString() })
}

// ---- 写真 ----
export async function addPhoto(file: File, now = new Date()): Promise<Photo> {
  const r = await resizePhoto(file)
  const t = now.toISOString()
  const photo: Photo = {
    id: newId(),
    createdAt: t,
    updatedAt: t,
    deleted: false,
    originalName: file.name,
    originalType: file.type,
    originalSize: file.size,
    width: r.width,
    height: r.height,
    type: r.type,
    data: r.data,
    thumbData: r.thumbData,
  }
  await db.photos.add(photo)
  return photo
}

export async function listPhotos(): Promise<Photo[]> {
  const all = await db.photos.orderBy('createdAt').reverse().toArray()
  return all.filter((p) => !p.deleted)
}

export async function deletePhoto(id: string): Promise<void> {
  await db.photos.update(id, { deleted: true, updatedAt: new Date().toISOString() })
}

// ---- 端末の保存領域 ----
export async function getStorageInfo(): Promise<StorageInfo> {
  const s = navigator.storage
  if (!s) return { supported: false, persisted: null, usage: null, quota: null }
  const persisted = s.persisted ? await s.persisted() : null
  const est = s.estimate ? await s.estimate() : {}
  return { supported: true, persisted, usage: est.usage ?? null, quota: est.quota ?? null }
}

/** 「消さないで」と端末にお願いする。保証ではない。 */
export async function requestPersist(): Promise<boolean | null> {
  if (!navigator.storage?.persist) return null
  return navigator.storage.persist()
}

// ---- バックアップ ----
export async function exportBackup(now = new Date()): Promise<Uint8Array> {
  // 削除の印がついた記録も含める（将来の同期・移行で「消した」ことを伝えるため）
  const [notes, photos] = await Promise.all([db.notes.toArray(), db.photos.toArray()])
  return buildBackup({ notes, photos }, now)
}

export interface ImportResult {
  manifest: ParsedBackup['manifest']
  added: number
  updated: number
  skipped: number
}

/**
 * バックアップを読み込む。同じ記録（同じ id）があれば、更新日時が新しい方を残す。
 * （「置き換える／新しい方を残す／やめる」の選択画面は初期版で作る）
 */
export async function importBackup(bytes: Uint8Array): Promise<ImportResult> {
  const parsed = parseBackup(bytes)
  let added = 0
  let updated = 0
  let skipped = 0
  const merge = async <T extends { id: string; updatedAt: string }>(
    items: T[],
    get: (id: string) => Promise<T | undefined>,
    put: (v: T) => Promise<unknown>,
  ) => {
    for (const item of items) {
      const cur = await get(item.id)
      if (!cur) {
        await put(item)
        added++
      } else if (item.updatedAt > cur.updatedAt) {
        await put(item)
        updated++
      } else {
        skipped++
      }
    }
  }
  await db.transaction('rw', db.notes, db.photos, async () => {
    await merge(parsed.notes, (id) => db.notes.get(id), (v) => db.notes.put(v))
    await merge(parsed.photos, (id) => db.photos.get(id), (v) => db.photos.put(v))
  })
  return { manifest: parsed.manifest, added, updated, skipped }
}
