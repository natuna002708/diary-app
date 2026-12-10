import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { BACKUP_FORMAT, BACKUP_FORMAT_VERSION, backupFileName, buildBackup, parseBackup } from '../src/data/backup'
import type { DayRecord, Photo } from '../src/data/types'

const day: DayRecord = {
  date: '2026-12-10',
  mood: 4,
  emotions: ['emo-ureshii'],
  activities: ['act-sanpo'],
  sleep: { bed: '23:30', wake: '07:00' },
  period: { flow: 'normal', symptoms: ['sym-zutsuu'] },
  goodThings: '晴れた',
  text: 'きょうは晴れ',
  createdAt: '2026-12-10T01:00:00.000Z',
  updatedAt: '2026-12-10T01:00:00.000Z',
  deleted: false,
}
const photo: Photo = {
  id: 'p1',
  date: '2026-12-10',
  createdAt: '2026-12-10T02:00:00.000Z',
  updatedAt: '2026-12-10T02:00:00.000Z',
  deleted: false,
  originalName: 'IMG_0001.HEIC',
  originalType: 'image/heic',
  originalSize: 3_000_000,
  width: 1600,
  height: 1200,
  type: 'image/jpeg',
  data: new Uint8Array([0xff, 0xd8, 1, 2, 3]).buffer,
  thumbData: new Uint8Array([0xff, 0xd8, 9]).buffer,
}
const setting = { key: 'theme', value: 'soda', updatedAt: '2026-12-10T00:00:00.000Z' }

describe('バックアップ形式（版2）', () => {
  it('manifest に形式名・版番号・件数が入る', () => {
    const zip = buildBackup({ days: [day], photos: [photo], options: [], settings: [setting] }, new Date('2026-12-10T03:00:00Z'))
    const files = unzipSync(zip)
    const manifest = JSON.parse(strFromU8(files['manifest.json']))
    expect(manifest).toMatchObject({
      format: BACKUP_FORMAT,
      formatVersion: 2,
      schemaVersion: 2,
      createdAt: '2026-12-10T03:00:00.000Z',
      counts: { days: 1, photos: 1 },
    })
    expect(Object.keys(files).sort()).toEqual([
      'days.json',
      'manifest.json',
      'options.json',
      'photos.json',
      'photos/p1-thumb.jpg',
      'photos/p1.jpg',
      'settings.json',
    ])
    expect(strFromU8(files['photos.json'])).not.toContain('thumbData')
  })

  it('書き出して読み込むと同じ中身に戻る（写真・設定込み）', () => {
    const parsed = parseBackup(buildBackup({ days: [day], photos: [photo], options: [], settings: [setting] }))
    expect(parsed.days).toEqual([day])
    expect(parsed.settings).toEqual([setting])
    expect(new Uint8Array(parsed.photos[0].data)).toEqual(new Uint8Array(photo.data))
    expect(parsed.photos[0].date).toBe('2026-12-10')
  })

  it('試作（版1）のバックアップは、メモをその日の自由記述にまとめて読める', () => {
    const t1 = new Date(2026, 11, 10, 9, 0).toISOString()
    const t2 = new Date(2026, 11, 10, 21, 0).toISOString()
    const { data: _d, thumbData: _t, date: _date, ...meta } = photo
    const zip = zipSync({
      'manifest.json': strToU8(JSON.stringify({ format: BACKUP_FORMAT, formatVersion: 1, schemaVersion: 1, createdAt: t2, counts: { notes: 2, photos: 1 } })),
      'entries.json': strToU8(
        JSON.stringify([
          { id: 'n2', text: 'よる', createdAt: t2, updatedAt: t2, deleted: false },
          { id: 'n1', text: 'あさ', createdAt: t1, updatedAt: t1, deleted: false },
          { id: 'n3', text: '消した', createdAt: t1, updatedAt: t1, deleted: true },
        ]),
      ),
      'photos.json': strToU8(JSON.stringify([{ ...meta, createdAt: t1 }])),
      'photos/p1.jpg': new Uint8Array(photo.data),
      'photos/p1-thumb.jpg': new Uint8Array(photo.thumbData),
    })
    const parsed = parseBackup(zip)
    expect(parsed.days).toHaveLength(1)
    expect(parsed.days[0]).toMatchObject({ date: '2026-12-10', text: 'あさ\nよる', emotions: [], deleted: false })
    expect(parsed.photos[0].date).toBe('2026-12-10')
    expect(BACKUP_FORMAT_VERSION).toBe(2)
  })

  it('zip でないファイルは分かりやすいエラー', () => {
    expect(() => parseBackup(strToU8('hello'))).toThrow(/zip/)
  })

  it('ほかのアプリの zip は断る', () => {
    const zip = zipSync({ 'manifest.json': strToU8(JSON.stringify({ format: 'other' })) })
    expect(() => parseBackup(zip)).toThrow(/バックアップファイルではありません/)
  })

  it('アプリより新しい版のバックアップは断る', () => {
    const zip = zipSync({ 'manifest.json': strToU8(JSON.stringify({ format: BACKUP_FORMAT, formatVersion: BACKUP_FORMAT_VERSION + 1 })) })
    expect(() => parseBackup(zip)).toThrow(/新しい版/)
  })

  it('ファイル名は日時入りの .zip', () => {
    expect(backupFileName(new Date(2026, 11, 10, 9, 5))).toBe('diary-backup-20261210-0905.zip')
  })
})
