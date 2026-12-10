import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  addOption,
  deleteDay,
  exportBackup,
  getDay,
  getSettings,
  importBackup,
  init,
  listDays,
  listOptions,
  moveOption,
  saveDay,
  setSetting,
  updateOption,
  useDatabase,
} from '../src/data'
import { DiaryDB } from '../src/data/db'

let n = 0
beforeEach(async () => {
  useDatabase(`test-${++n}`)
  await init()
})

describe('1日分の記録', () => {
  it('押すたびに一部だけ保存でき、ほかの項目は残る', async () => {
    await saveDay('2026-12-10', { mood: 3 })
    await saveDay('2026-12-10', { emotions: ['emo-ureshii'] })
    const d = await getDay('2026-12-10')
    expect(d).toMatchObject({ mood: 3, emotions: ['emo-ureshii'], text: '', deleted: false })
  })

  it('気分を外す（undefined）と保存からも消える', async () => {
    await saveDay('2026-12-10', { mood: 3, text: 'メモ' })
    await saveDay('2026-12-10', { mood: undefined })
    const d = await getDay('2026-12-10')
    expect(d && 'mood' in d).toBe(false)
  })

  it('消した日は一覧に出ず、もう一度書けば戻る', async () => {
    await saveDay('2026-12-10', { mood: 5 })
    await deleteDay('2026-12-10')
    expect(await getDay('2026-12-10')).toBeUndefined()
    expect(await listDays('2026-12-01', '2026-12-31')).toEqual([])
    await saveDay('2026-12-10', { mood: 2 })
    expect((await getDay('2026-12-10'))?.mood).toBe(2)
  })

  it('期間で一覧できる', async () => {
    await saveDay('2026-11-30', { mood: 1 })
    await saveDay('2026-12-01', { mood: 2 })
    await saveDay('2026-12-31', { mood: 3 })
    await saveDay('2027-01-01', { mood: 4 })
    expect((await listDays('2026-12-01', '2026-12-31')).map((d) => d.date)).toEqual(['2026-12-01', '2026-12-31'])
  })
})

describe('選択肢', () => {
  it('初期の候補が入り、追加・非表示・並べ替えができる', async () => {
    const emo = await listOptions('emotion')
    expect(emo[0].label).toBe('うれしい')
    const added = await addOption('activity', 'ヨガ')
    expect((await listOptions('activity')).at(-1)?.label).toBe('ヨガ')
    await moveOption(added.id, -1)
    const acts = await listOptions('activity')
    expect(acts.at(-2)?.label).toBe('ヨガ')
    await updateOption(added.id, { hidden: true })
    expect((await listOptions('activity')).find((o) => o.id === added.id)?.hidden).toBe(true)
  })
})

describe('設定', () => {
  it('初期値と書きかえ', async () => {
    expect((await getSettings()).theme).toBe('milktea')
    await setSetting('theme', 'yoru')
    expect((await getSettings()).theme).toBe('yoru')
  })
})

describe('バックアップの読み込み', () => {
  it('別の端末（別の DB）に読み込める。2回目は重複しない。端末ごとの設定は運ばない', async () => {
    await saveDay('2026-12-10', { mood: 4, text: '移したい記録' })
    await setSetting('theme', 'soda')
    await setSetting('pendingBed', '2026-12-10T23:00')
    const zip = await exportBackup()

    useDatabase(`test-${++n}`)
    await init()
    const r1 = await importBackup(zip)
    expect(r1).toMatchObject({ added: 1, updated: 0, skipped: 0 })
    expect((await getDay('2026-12-10'))?.text).toBe('移したい記録')
    const s = await getSettings()
    expect(s.theme).toBe('soda')
    expect(s.pendingBed).toBeUndefined()

    const r2 = await importBackup(zip)
    expect(r2).toMatchObject({ added: 0, updated: 0, skipped: 1 })
  })

  it('こちらの方が新しい記録は上書きしない', async () => {
    await saveDay('2026-12-10', { text: '古い' })
    const zip = await exportBackup()
    await new Promise((r) => setTimeout(r, 5))
    await saveDay('2026-12-10', { text: '新しい' })
    const r = await importBackup(zip)
    expect(r.skipped).toBe(1)
    expect((await getDay('2026-12-10'))?.text).toBe('新しい')
  })
})

describe('試作（版1）の DB からの引っ越し', () => {
  it('メモはその日の自由記述へ、写真には日付が付き、選択肢が入る', async () => {
    const name = `legacy-${++n}`
    const old = new Dexie(name)
    old.version(1).stores({ notes: 'id, createdAt, updatedAt', photos: 'id, createdAt, updatedAt' })
    const t = new Date(2026, 11, 10, 12, 0).toISOString()
    await old.table('notes').add({ id: 'n1', text: '12/10 はじめての記録', createdAt: t, updatedAt: t, deleted: false })
    await old.table('photos').add({ id: 'p1', createdAt: t, updatedAt: t, deleted: false })
    old.close()

    useDatabase(name)
    await init()
    expect((await getDay('2026-12-10'))?.text).toBe('12/10 はじめての記録')
    const raw = new DiaryDB(name)
    expect((await raw.photos.get('p1'))?.date).toBe('2026-12-10')
    expect(await raw.notes.count()).toBe(0)
    raw.close()
    expect((await listOptions('emotion')).length).toBeGreaterThan(0)
  })
})
