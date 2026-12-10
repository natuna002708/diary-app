// 保存するデータの形。形が変わったら SCHEMA_VERSION を上げ、db.ts に移行を書く。
export const SCHEMA_VERSION = 2

/** 日付は端末の暦の 'YYYY-MM-DD' 文字列で持つ（時差・深夜のずれを避ける） */
export type DateKey = string

export type Mood = 1 | 2 | 3 | 4 | 5
export type Flow = 'light' | 'normal' | 'heavy'

export interface Sleep {
  /** 寝た時刻 'HH:mm'。起きた時刻より遅ければ前の日の夜とみなす */
  bed?: string
  /** 起きた時刻 'HH:mm' */
  wake?: string
}

export interface Period {
  flow?: Flow
  symptoms: string[] // OptionItem の id
}

/** 1日分の記録。睡眠は起きた日に付ける */
export interface DayRecord {
  date: DateKey
  mood?: Mood
  emotions: string[] // OptionItem の id
  activities: string[] // OptionItem の id
  sleep?: Sleep
  period?: Period // あれば生理の日
  goodThings: string
  text: string
  createdAt: string
  updatedAt: string
  deleted: boolean // 将来の同期に備えた「削除の印」
}

export type OptionKind = 'emotion' | 'activity' | 'symptom'

/** 感情・行動・症状の選択肢。消しても過去の記録は残るよう、hidden で隠す */
export interface OptionItem {
  id: string
  kind: OptionKind
  label: string
  /** 感情だけ：快(+1)・どちらでも(0)・不快(-1) */
  valence?: -1 | 0 | 1
  order: number
  hidden: boolean
  builtin: boolean
  updatedAt: string
}

export interface Photo {
  id: string
  date: DateKey // どの日の写真か
  createdAt: string
  updatedAt: string
  deleted: boolean
  originalName: string
  originalType: string
  originalSize: number
  width: number
  height: number
  type: string // 保存した画像の種類（image/jpeg）
  data: ArrayBuffer // 縮小後の画像
  thumbData: ArrayBuffer // 一覧用の小さな画像
}

export type LateNightRule = 'previous' | 'same'
export type ThemeId = 'milktea' | 'ballet' | 'pixel' | 'simple' | 'mode' | 'yoru' | 'soda'

export interface Settings {
  theme: ThemeId
  /** 0時〜4時の記録をどの日にするか（初期値は前日） */
  lateNight: LateNightRule
  /** 0時〜4時のルールを1回聞いたか */
  lateNightAsked: boolean
  showQuestion: boolean
  showPeriodOnCalendar: boolean
  /** ワンタップ「ねる」を押した時刻（'YYYY-MM-DDTHH:mm'）。「おきた」で使って消す */
  pendingBed?: string
  lastExportAt?: string
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'milktea',
  lateNight: 'previous',
  lateNightAsked: false,
  showQuestion: true,
  showPeriodOnCalendar: true,
}

export interface SettingRow {
  key: string
  value: unknown
  updatedAt: string
}

/** 試作のときの記録（版1）。版2で各日の自由記述へ移した */
export interface LegacyNote {
  id: string
  text: string
  createdAt: string
  updatedAt: string
  deleted: boolean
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
