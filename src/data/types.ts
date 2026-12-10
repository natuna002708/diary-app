// 保存するデータの形。形が変わったら SCHEMA_VERSION を上げ、db.ts に移行を書く。
export const SCHEMA_VERSION = 1

export interface Note {
  id: string
  text: string
  createdAt: string // ISO 日時
  updatedAt: string
  deleted: boolean // 将来の同期に備えた「削除の印」
}

export interface Photo {
  id: string
  createdAt: string
  updatedAt: string
  deleted: boolean
  originalName: string
  originalType: string // 例: image/heic, image/jpeg（HEIC が選べたかの確認用）
  originalSize: number // バイト
  width: number
  height: number
  type: string // 保存した画像の種類（image/jpeg）
  data: ArrayBuffer // 縮小後の画像
  thumbData: ArrayBuffer // 一覧用の小さな画像
}

export interface StorageInfo {
  supported: boolean
  persisted: boolean | null
  usage: number | null
  quota: number | null
}

export interface ErrorRecord {
  at: string
  where: string
  message: string
  stack?: string
}
