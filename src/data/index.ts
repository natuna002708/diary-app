// 保存の窓口。画面はこのフォルダ（src/data）だけを通して保存・読み込みする。
import { liveQuery, type Observable } from 'dexie'
import { DiaryDB } from './db'
import { buildBackup, parseBackup, type ParsedBackup } from './backup'
import { defaultOptions } from './defaults'
import { resizePhoto } from './image'
import {
  DEFAULT_SETTINGS,
  type DateKey,
  type DayRecord,
  type OptionItem,
  type OptionKind,
  type Photo,
  type SettingRow,
  type Settings,
  type StorageInfo,
} from './types'

export type * from './types'
export { SCHEMA_VERSION, DEFAULT_SETTINGS } from './types'
export { BACKUP_FORMAT_VERSION, backupFileName } from './backup'
export { readErrors, logError, clearErrors, onErrorsChanged } from './errorLog'

let db = new DiaryDB()
let ready: Promise<void> | null = null

/** テスト用：別名の DB に切り替える */
export function useDatabase(name: string): void {
  db.close()
  db = new DiaryDB(name)
  ready = null
}

/** 起動時に1回：選択肢がなければ初期の候補を入れる（試作から上がってきた DB 向け） */
export function init(): Promise<void> {
  ready ??= (async () => {
    if ((await db.options.count()) === 0) await db.options.bulkPut(defaultOptions())
  })()
  return ready
}

const nowIso = () => new Date().toISOString()

function emptyDay(date: DateKey, t: string): DayRecord {
  return { date, emotions: [], activities: [], goodThings: '', text: '', createdAt: t, updatedAt: t, deleted: false }
}

/** 中身が何もない日か（カレンダーなどで「記録なし」と扱う） */
export function isEmptyDay(d: DayRecord | undefined): boolean {
  return (
    !d ||
    d.deleted ||
    (d.mood == null &&
      d.emotions.length === 0 &&
      d.activities.length === 0 &&
      !d.sleep?.bed &&
      !d.sleep?.wake &&
      !d.period &&
      !d.goodThings.trim() &&
      !d.text.trim())
  )
}

// ---- 1日分の記録 ----
export async function getDay(date: DateKey): Promise<DayRecord | undefined> {
  const d = await db.days.get(date)
  return d && !d.deleted ? d : undefined
}

/** その日の記録を一部だけ書きかえる（なければ作る）。押すたびの自動保存に使う */
export async function saveDay(date: DateKey, patch: Partial<Omit<DayRecord, 'date' | 'createdAt' | 'updatedAt' | 'deleted'>>): Promise<DayRecord> {
  return db.transaction('rw', db.days, async () => {
    const t = nowIso()
    const cur = await db.days.get(date)
    const base = cur && !cur.deleted ? cur : emptyDay(date, t)
    const next: DayRecord = { ...base, ...patch, date, updatedAt: t, deleted: false }
    // undefined のキーは消す（IndexedDB に undefined を残さない）
    for (const k of Object.keys(next) as (keyof DayRecord)[]) if (next[k] === undefined) delete next[k]
    await db.days.put(next)
    return next
  })
}

/** その日の記録と写真を消す（削除の印をつける） */
export async function deleteDay(date: DateKey): Promise<void> {
  await db.transaction('rw', db.days, db.photos, async () => {
    const t = nowIso()
    const cur = await db.days.get(date)
    if (cur) await db.days.put({ ...emptyDay(date, cur.createdAt), updatedAt: t, deleted: true })
    await db.photos.where('date').equals(date).modify({ deleted: true, updatedAt: t })
  })
}

export async function listDays(from: DateKey, to: DateKey): Promise<DayRecord[]> {
  const all = await db.days.where('date').between(from, to, true, true).toArray()
  return all.filter((d) => !isEmptyDay(d))
}

export async function listAllDays(): Promise<DayRecord[]> {
  return (await db.days.orderBy('date').toArray()).filter((d) => !isEmptyDay(d))
}

// ---- 選択肢（感情・行動・症状） ----
export async function listOptions(kind?: OptionKind): Promise<OptionItem[]> {
  const all = kind ? await db.options.where('kind').equals(kind).toArray() : await db.options.toArray()
  return all.sort((a, b) => a.order - b.order)
}

export async function addOption(kind: OptionKind, label: string, valence?: -1 | 0 | 1): Promise<OptionItem> {
  const list = await listOptions(kind)
  const item: OptionItem = {
    id: `${kind}-${crypto.randomUUID()}`,
    kind,
    label: label.trim(),
    ...(kind === 'emotion' ? { valence: valence ?? 0 } : {}),
    order: list.length ? Math.max(...list.map((o) => o.order)) + 1 : 0,
    hidden: false,
    builtin: false,
    updatedAt: nowIso(),
  }
  await db.options.add(item)
  return item
}

export async function updateOption(id: string, patch: Partial<Pick<OptionItem, 'label' | 'hidden' | 'valence'>>): Promise<void> {
  await db.options.update(id, { ...patch, updatedAt: nowIso() })
}

/** 並べ替え：dir=-1 で上へ、+1 で下へ */
export async function moveOption(id: string, dir: -1 | 1): Promise<void> {
  await db.transaction('rw', db.options, async () => {
    const item = await db.options.get(id)
    if (!item) return
    const list = await listOptions(item.kind)
    const i = list.findIndex((o) => o.id === id)
    const j = i + dir
    if (j < 0 || j >= list.length) return
    const t = nowIso()
    const other = list[j]
    await db.options.update(item.id, { order: other.order, updatedAt: t })
    await db.options.update(other.id, { order: item.order, updatedAt: t })
  })
}

// ---- 設定 ----
async function readSettings(): Promise<Settings> {
  const rows = await db.settings.toArray()
  const s: Settings = { ...DEFAULT_SETTINGS }
  for (const r of rows) (s as unknown as Record<string, unknown>)[r.key] = r.value
  return s
}

export const getSettings = readSettings

export async function setSetting<K extends keyof Settings>(key: K, value: Settings[K]): Promise<void> {
  if (value === undefined) await db.settings.delete(key)
  else await db.settings.put({ key, value, updatedAt: nowIso() })
}

// ---- 写真 ----
export async function addPhoto(file: File, date: DateKey, now = new Date()): Promise<Photo> {
  const r = await resizePhoto(file)
  const t = now.toISOString()
  const photo: Photo = {
    id: crypto.randomUUID(),
    date,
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

export async function listPhotos(from: DateKey, to: DateKey = from): Promise<Photo[]> {
  const all = await db.photos.where('date').between(from, to, true, true).toArray()
  return all.filter((p) => !p.deleted).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

export async function deletePhoto(id: string): Promise<void> {
  await db.photos.update(id, { deleted: true, updatedAt: nowIso() })
}

// ---- 変化を見張る（画面の自動更新用。Svelte の $ で使える） ----
export const watchDay = (date: DateKey): Observable<DayRecord | undefined> => liveQuery(() => getDay(date))
export const watchDays = (from: DateKey, to: DateKey): Observable<DayRecord[]> => liveQuery(() => listDays(from, to))
export const watchAllDays = (): Observable<DayRecord[]> => liveQuery(() => listAllDays())
export const watchPhotos = (from: DateKey, to: DateKey = from): Observable<Photo[]> => liveQuery(() => listPhotos(from, to))
export const watchOptions = (): Observable<OptionItem[]> => liveQuery(() => listOptions())
export const watchSettings = (): Observable<Settings> => liveQuery(() => readSettings())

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
/** 端末ごとの設定はバックアップに入れない */
const LOCAL_ONLY_SETTINGS = new Set<string>(['pendingBed', 'lastExportAt', 'lateNightAsked'])

export async function exportBackup(now = new Date()): Promise<Uint8Array> {
  // 削除の印がついた記録も含める（将来の同期・移行で「消した」ことを伝えるため）
  const [days, photos, options, settings] = await Promise.all([
    db.days.toArray(),
    db.photos.toArray(),
    db.options.toArray(),
    db.settings.toArray(),
  ])
  return buildBackup({ days, photos, options, settings: settings.filter((s) => !LOCAL_ONLY_SETTINGS.has(s.key)) }, now)
}

/** 書き出したことを覚える（設定画面の「○日前」用） */
export async function markExported(now = new Date()): Promise<void> {
  await setSetting('lastExportAt', now.toISOString())
}

export interface ImportResult {
  manifest: ParsedBackup['manifest']
  added: number
  updated: number
  skipped: number
}

/**
 * バックアップを読み込む。同じ記録（同じ日付・同じ id）があれば、更新日時が新しい方を残す。
 */
export async function importBackup(bytes: Uint8Array): Promise<ImportResult> {
  const parsed = parseBackup(bytes)
  let added = 0
  let updated = 0
  let skipped = 0
  const merge = async <T extends { updatedAt: string }>(
    items: T[],
    keyOf: (v: T) => string,
    get: (key: string) => Promise<T | undefined>,
    put: (v: T) => Promise<unknown>,
    count = true,
  ) => {
    for (const item of items) {
      const cur = await get(keyOf(item))
      if (!cur) {
        await put(item)
        if (count) added++
      } else if (item.updatedAt > cur.updatedAt) {
        await put(item)
        if (count) updated++
      } else if (count) {
        skipped++
      }
    }
  }
  await db.transaction('rw', [db.days, db.photos, db.options, db.settings], async () => {
    await merge(parsed.days, (d) => d.date, (k) => db.days.get(k), (v) => db.days.put(v))
    await merge(parsed.photos, (p) => p.id, (k) => db.photos.get(k), (v) => db.photos.put(v))
    await merge(parsed.options, (o) => o.id, (k) => db.options.get(k), (v) => db.options.put(v), false)
    const settings = parsed.settings.filter((s) => !LOCAL_ONLY_SETTINGS.has(s.key))
    await merge<SettingRow>(settings, (s) => s.key, (k) => db.settings.get(k), (v) => db.settings.put(v), false)
  })
  return { manifest: parsed.manifest, added, updated, skipped }
}
