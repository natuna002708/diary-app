import { strFromU8, strToU8, unzipSync, zipSync, type Zippable } from 'fflate'
import { toDateKey } from '../lib/dates'
import { SCHEMA_VERSION, type DayRecord, type LegacyNote, type OptionItem, type Photo, type SettingRow } from './types'

// バックアップファイル（zip 1つ）の形。decisions/0004。
// 形を変えたら BACKUP_FORMAT_VERSION を上げ、parseBackup で古い版を変換する。
//   版1（試作）：manifest.json・entries.json（メモ）・photos.json・photos/
//   版2：manifest.json・days.json・options.json・settings.json・photos.json・photos/
export const BACKUP_FORMAT = 'diary-app-backup'
export const BACKUP_FORMAT_VERSION = 2

export interface BackupManifest {
  format: typeof BACKUP_FORMAT
  formatVersion: number
  schemaVersion: number
  createdAt: string
  counts: { days: number; photos: number }
  app: string
}

type PhotoMeta = Omit<Photo, 'data' | 'thumbData'>

export interface BackupData {
  days: DayRecord[]
  photos: Photo[]
  options: OptionItem[]
  settings: SettingRow[]
}

export interface ParsedBackup extends BackupData {
  manifest: BackupManifest
}

const json = (v: unknown) => strToU8(JSON.stringify(v, null, 2))

export function buildBackup(data: BackupData, now = new Date(), app = 'diary-app'): Uint8Array {
  const manifest: BackupManifest = {
    format: BACKUP_FORMAT,
    formatVersion: BACKUP_FORMAT_VERSION,
    schemaVersion: SCHEMA_VERSION,
    createdAt: now.toISOString(),
    counts: { days: data.days.length, photos: data.photos.length },
    app,
  }
  const files: Zippable = {
    'manifest.json': json(manifest),
    'days.json': json(data.days),
    'options.json': json(data.options),
    'settings.json': json(data.settings),
    'photos.json': json(data.photos.map(({ data: _d, thumbData: _t, ...meta }) => meta)),
  }
  for (const p of data.photos) {
    // JPEG はもう圧縮済みなので zip では圧縮しない（level 0）
    files[`photos/${p.id}.jpg`] = [new Uint8Array(p.data), { level: 0 }]
    files[`photos/${p.id}-thumb.jpg`] = [new Uint8Array(p.thumbData), { level: 0 }]
  }
  return zipSync(files)
}

function toArrayBuffer(u8: Uint8Array): ArrayBuffer {
  return u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength) as ArrayBuffer
}

/** 版1（試作）のメモを、その日の自由記述にまとめる */
export function notesToDays(notes: LegacyNote[]): DayRecord[] {
  const byDate = new Map<string, DayRecord>()
  for (const n of notes.filter((x) => !x.deleted).sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
    const date = toDateKey(new Date(n.createdAt))
    const cur = byDate.get(date)
    if (cur) {
      cur.text += `\n${n.text}`
      if (n.updatedAt > cur.updatedAt) cur.updatedAt = n.updatedAt
    } else {
      byDate.set(date, {
        date,
        emotions: [],
        activities: [],
        goodThings: '',
        text: n.text,
        createdAt: n.createdAt,
        updatedAt: n.updatedAt,
        deleted: false,
      })
    }
  }
  return [...byDate.values()]
}

export function parseBackup(bytes: Uint8Array): ParsedBackup {
  let files: Record<string, Uint8Array>
  try {
    files = unzipSync(bytes)
  } catch {
    throw new Error('zip ファイルとして読めませんでした。このアプリのバックアップファイルか確かめてください。')
  }
  const read = <T>(name: string, fallback?: T): T => {
    const f = files[name]
    if (!f) {
      if (fallback !== undefined) return fallback
      throw new Error(`バックアップの中に ${name} がありません。`)
    }
    return JSON.parse(strFromU8(f)) as T
  }
  const manifest = read<BackupManifest>('manifest.json')
  if (manifest.format !== BACKUP_FORMAT) throw new Error('このアプリのバックアップファイルではありません。')
  if (typeof manifest.formatVersion !== 'number' || manifest.formatVersion > BACKUP_FORMAT_VERSION) {
    throw new Error(`新しい版（${manifest.formatVersion}）のバックアップです。アプリを最新にしてから読み込んでください。`)
  }

  const metas = read<PhotoMeta[]>('photos.json')
  const photos: Photo[] = metas.map((m) => {
    const data = files[`photos/${m.id}.jpg`]
    const thumb = files[`photos/${m.id}-thumb.jpg`]
    if (!data || !thumb) throw new Error(`写真 ${m.originalName} の画像がバックアップにありません。`)
    return { ...m, date: m.date ?? toDateKey(new Date(m.createdAt)), data: toArrayBuffer(data), thumbData: toArrayBuffer(thumb) }
  })

  if (manifest.formatVersion === 1) {
    // 版1 → 版2 の変換
    const notes = read<LegacyNote[]>('entries.json')
    const days = notesToDays(notes)
    return {
      manifest: { ...manifest, counts: { days: days.length, photos: photos.length } },
      days,
      photos,
      options: [],
      settings: [],
    }
  }

  return {
    manifest,
    days: read<DayRecord[]>('days.json'),
    photos,
    options: read<OptionItem[]>('options.json', []),
    settings: read<SettingRow[]>('settings.json', []),
  }
}

export function backupFileName(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  const stamp = `${now.getFullYear()}${p(now.getMonth() + 1)}${p(now.getDate())}-${p(now.getHours())}${p(now.getMinutes())}`
  return `diary-backup-${stamp}.zip`
}
