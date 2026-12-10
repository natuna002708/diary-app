import Dexie, { type EntityTable } from 'dexie'
import { defaultOptions } from './defaults'
import type { DayRecord, LegacyNote, OptionItem, Photo, SettingRow } from './types'
import { toDateKey } from '../lib/dates'

// IndexedDB の中身。画面からは直接使わず、src/data/index.ts を通す。
export class DiaryDB extends Dexie {
  days!: EntityTable<DayRecord, 'date'>
  photos!: EntityTable<Photo, 'id'>
  options!: EntityTable<OptionItem, 'id'>
  settings!: EntityTable<SettingRow, 'key'>
  notes!: EntityTable<LegacyNote, 'id'> // 試作（版1）の名残。版2で days へ移した

  constructor(name = 'diary-app') {
    super(name)
    // 版1：試作
    this.version(1).stores({
      notes: 'id, createdAt, updatedAt',
      photos: 'id, createdAt, updatedAt',
    })
    // 版2：本番の形。試作の記録はその日の自由記述へ、写真には日付を付ける
    this.version(2)
      .stores({
        days: 'date, updatedAt',
        photos: 'id, date, createdAt, updatedAt',
        options: 'id, kind',
        settings: 'key',
        notes: 'id',
      })
      .upgrade(async (tx) => {
        const now = new Date().toISOString()
        await tx.table('photos').toCollection().modify((p: Photo) => {
          if (!p.date) p.date = toDateKey(new Date(p.createdAt))
        })
        const notes = (await tx.table('notes').toArray()) as LegacyNote[]
        for (const n of notes.filter((x) => !x.deleted).sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
          const date = toDateKey(new Date(n.createdAt))
          const cur = (await tx.table('days').get(date)) as DayRecord | undefined
          const day: DayRecord = cur ?? {
            date,
            emotions: [],
            activities: [],
            goodThings: '',
            text: '',
            createdAt: n.createdAt,
            updatedAt: now,
            deleted: false,
          }
          day.text = day.text ? `${day.text}\n${n.text}` : n.text
          day.updatedAt = now
          await tx.table('days').put(day)
        }
        await tx.table('notes').clear()
      })
    this.on('populate', (tx) => {
      tx.table('options').bulkAdd(defaultOptions())
    })
  }
}
