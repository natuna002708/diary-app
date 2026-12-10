import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { addNote, deleteNote, exportBackup, importBackup, listNotes, useDatabase } from '../src/data'

let n = 0
beforeEach(() => useDatabase(`test-${++n}`))

describe('保存の窓口（src/data）', () => {
  it('記録を保存して新しい順に一覧できる', async () => {
    await addNote('ひとつめ', new Date('2026-12-01T00:00:00Z'))
    await addNote('ふたつめ', new Date('2026-12-02T00:00:00Z'))
    const list = await listNotes()
    expect(list.map((x) => x.text)).toEqual(['ふたつめ', 'ひとつめ'])
    expect(list[0].createdAt).toBe('2026-12-02T00:00:00.000Z')
  })

  it('削除は印をつけるだけで、一覧からは消える', async () => {
    const a = await addNote('消す')
    await deleteNote(a.id)
    expect(await listNotes()).toEqual([])
  })

  it('バックアップを別の端末（別の DB）に読み込める。2回目は重複しない', async () => {
    await addNote('移したい記録')
    const zip = await exportBackup()

    useDatabase(`test-${++n}`)
    const r1 = await importBackup(zip)
    expect(r1).toMatchObject({ added: 1, updated: 0, skipped: 0 })
    expect((await listNotes()).map((x) => x.text)).toEqual(['移したい記録'])

    const r2 = await importBackup(zip)
    expect(r2).toMatchObject({ added: 0, updated: 0, skipped: 1 })
    expect(await listNotes()).toHaveLength(1)
  })
})
