import type { DateKey, LateNightRule, Sleep } from '../data/types'

const p = (n: number) => String(n).padStart(2, '0')

/** 端末の暦での 'YYYY-MM-DD' */
export function toDateKey(d: Date): DateKey {
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function fromDateKey(key: DateKey): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(key: DateKey, n: number): DateKey {
  const d = fromDateKey(key)
  d.setDate(d.getDate() + n)
  return toDateKey(d)
}

/** 2つの日付の差（b - a の日数） */
export function diffDays(a: DateKey, b: DateKey): number {
  return Math.round((fromDateKey(b).getTime() - fromDateKey(a).getTime()) / 86_400_000)
}

/** いまが 0時〜4時か */
export function isLateNight(now: Date): boolean {
  return now.getHours() < 4
}

/** 記録を付ける「きょう」。0時〜4時は設定により前日にする */
export function diaryToday(now: Date, rule: LateNightRule): DateKey {
  const key = toDateKey(now)
  return isLateNight(now) && rule === 'previous' ? addDays(key, -1) : key
}

/** 同じ月日の1年前・1か月前（存在しない日はなし。例：3/31 の先月は null） */
export function sameDayMonthsAgo(key: DateKey, months: number): DateKey | null {
  const [y, m, d] = key.split('-').map(Number)
  const target = new Date(y, m - 1 - months, d)
  return target.getDate() === d ? toDateKey(target) : null
}

export function toTimeString(d: Date): string {
  return `${p(d.getHours())}:${p(d.getMinutes())}`
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

/** 睡眠時間（分）。寝た時刻が起きた時刻より遅ければ日をまたいだとみなす */
export function sleepMinutes(s: Sleep | undefined): number | null {
  if (!s?.bed || !s.wake) return null
  const diff = toMinutes(s.wake) - toMinutes(s.bed)
  return diff > 0 ? diff : diff + 24 * 60
}

export function formatDuration(min: number): string {
  const h = Math.floor(min / 60)
  const m = min % 60
  return m === 0 ? `${h}時間` : `${h}時間${m}分`
}

/** 30分刻みの時刻の一覧 */
export const HALF_HOURS: string[] = Array.from({ length: 48 }, (_, i) => `${p(Math.floor(i / 2))}:${i % 2 ? '30' : '00'}`)

/** 時刻を30分刻みに丸める */
export function roundToHalfHour(hhmm: string): string {
  const m = Math.round(toMinutes(hhmm) / 30) * 30
  const mm = ((m % 1440) + 1440) % 1440
  return `${p(Math.floor(mm / 60))}:${p(mm % 60)}`
}

const WEEK = ['日', '月', '火', '水', '木', '金', '土']
export function weekdayLabel(key: DateKey): string {
  return WEEK[fromDateKey(key).getDay()]
}

export function formatDateJa(key: DateKey): string {
  const [, m, d] = key.split('-').map(Number)
  return `${m}月${d}日（${weekdayLabel(key)}）`
}
