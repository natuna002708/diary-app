import { strToU8, unzipSync, zipSync, strFromU8 } from 'fflate'
import { describe, expect, it } from 'vitest'
import { BACKUP_FORMAT, BACKUP_FORMAT_VERSION, backupFileName, buildBackup, parseBackup } from '../src/data/backup'
import type { Note, Photo } from '../src/data/types'

const note: Note = { id: 'n1', text: 'きょうは晴れ', createdAt: '2026-12-10T01:00:00.000Z', updatedAt: '2026-12-10T01:00:00.000Z', deleted: false }
const photo: Photo = {
  id: 'p1',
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

describe('バックアップ形式', () => {
  it('manifest に形式名・版番号・件数が入る', () => {
    const zip = buildBackup({ notes: [note], photos: [photo] }, new Date('2026-12-10T03:00:00Z'))
    const files = unzipSync(zip)
    const manifest = JSON.parse(strFromU8(files['manifest.json']))
    expect(manifest).toMatchObject({
      format: BACKUP_FORMAT,
      formatVersion: BACKUP_FORMAT_VERSION,
      schemaVersion: 1,
      createdAt: '2026-12-10T03:00:00.000Z',
      counts: { notes: 1, photos: 1 },
    })
    expect(Object.keys(files).sort()).toEqual(['entries.json', 'manifest.json', 'photos.json', 'photos/p1-thumb.jpg', 'photos/p1.jpg'])
    // 画像データは photos.json に重ねて入れない
    expect(strFromU8(files['photos.json'])).not.toContain('thumbData')
  })

  it('書き出して読み込むと同じ中身に戻る（写真込み）', () => {
    const parsed = parseBackup(buildBackup({ notes: [note], photos: [photo] }))
    expect(parsed.notes).toEqual([note])
    expect(parsed.photos).toHaveLength(1)
    expect(new Uint8Array(parsed.photos[0].data)).toEqual(new Uint8Array(photo.data))
    expect(new Uint8Array(parsed.photos[0].thumbData)).toEqual(new Uint8Array(photo.thumbData))
    expect(parsed.photos[0].originalType).toBe('image/heic')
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
