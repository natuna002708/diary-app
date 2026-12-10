import Dexie, { type EntityTable } from 'dexie'
import type { Note, Photo } from './types'

// IndexedDB の中身。画面からは直接使わず、src/data/index.ts を通す。
export class DiaryDB extends Dexie {
  notes!: EntityTable<Note, 'id'>
  photos!: EntityTable<Photo, 'id'>

  constructor(name = 'diary-app') {
    super(name)
    this.version(1).stores({
      notes: 'id, createdAt, updatedAt',
      photos: 'id, createdAt, updatedAt',
    })
  }
}
