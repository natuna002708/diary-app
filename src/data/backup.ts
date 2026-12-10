import { strFromU8, strToU8, unzipSync, zipSync, type Zippable } from 'fflate'
import { SCHEMA_VERSION, type Note, type Photo } from './types'

// バックアップファイル（zip 1つ）の形。decisions/0004。
// 形を変えたら BACKUP_FORMAT_VERSION を上げ、parseBackup で古い版を変換する。
export const BACKUP_FORMAT = 'diary-app-backup'
export const BACKUP_FORMAT_VERSION = 1

export interface BackupManifest {
  format: typeof BACKUP_FORMAT
  formatVersion: number
  schemaVersion: number
  createdAt: string
  counts: { notes: number; photos: number }
  app: string
}

type PhotoMeta = Omit<Photo, 'data' | 'thumbData'>

export interface BackupData {
  notes: Note[]
  photos: Photo[]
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
    counts: { notes: data.notes.length, photos: data.photos.length },
    app,
  }
  const files: Zippable = {
    'manifest.json': json(manifest),
    'entries.json': json(data.notes),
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

export function parseBackup(bytes: Uint8Array): ParsedBackup {
  let files: Record<string, Uint8Array>
  try {
    files = unzipSync(bytes)
  } catch {
    throw new Error('zip ファイルとして読めませんでした。このアプリのバックアップファイルか確かめてください。')
  }
  const read = (name: string) => {
    const f = files[name]
    if (!f) throw new Error(`バックアップの中に ${name} がありません。`)
    return JSON.parse(strFromU8(f))
  }
  const manifest = read('manifest.json') as BackupManifest
  if (manifest.format !== BACKUP_FORMAT) throw new Error('このアプリのバックアップファイルではありません。')
  if (typeof manifest.formatVersion !== 'number' || manifest.formatVersion > BACKUP_FORMAT_VERSION) {
    throw new Error(`新しい版（${manifest.formatVersion}）のバックアップです。アプリを最新にしてから読み込んでください。`)
  }
  // 版 1 しかないので変換はまだない。版 2 ができたらここで古い版を変換する。
  const notes = read('entries.json') as Note[]
  const metas = read('photos.json') as PhotoMeta[]
  const photos: Photo[] = metas.map((m) => {
    const data = files[`photos/${m.id}.jpg`]
    const thumb = files[`photos/${m.id}-thumb.jpg`]
    if (!data || !thumb) throw new Error(`写真 ${m.originalName} の画像がバックアップにありません。`)
    return { ...m, data: toArrayBuffer(data), thumbData: toArrayBuffer(thumb) }
  })
  return { manifest, notes, photos }
}

export function backupFileName(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  const stamp = `${now.getFullYear()}${p(now.getMonth() + 1)}${p(now.getDate())}-${p(now.getHours())}${p(now.getMinutes())}`
  return `diary-backup-${stamp}.zip`
}
