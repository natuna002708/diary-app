import type { DateKey, DayRecord, Mood } from '../data/types'
import { diffDays, sleepMinutes } from './dates'

/** 生理が続いているとみなす記録のすき間（つけ忘れの日があっても1回の生理として数える） */
export const PERIOD_GAP_DAYS = 7

/** 生理が始まった日（直前 PERIOD_GAP_DAYS 日に生理の日がない日）の一覧。古い順 */
export function periodStarts(days: DayRecord[]): DateKey[] {
  const sorted = [...new Set(days.filter((d) => d.period && !d.deleted).map((d) => d.date))].sort()
  return sorted.filter((d, i) => i === 0 || diffDays(sorted[i - 1], d) > PERIOD_GAP_DAYS)
}

export interface CycleInfo {
  /** 前回の開始から何日目か（開始日を1日目とする）。記録がなければ null */
  dayOfCycle: number | null
  lastStart: DateKey | null
  /** これまでの周期の長さ（日）の最短・最長。2回以上の開始がなければ null */
  range: { min: number; max: number; count: number } | null
}

export function cycleInfo(today: DateKey, days: DayRecord[]): CycleInfo {
  const starts = periodStarts(days).filter((d) => d <= today)
  const lastStart = starts.at(-1) ?? null
  const lengths = starts.slice(1).map((d, i) => diffDays(starts[i], d))
  return {
    lastStart,
    dayOfCycle: lastStart ? diffDays(lastStart, today) + 1 : null,
    range: lengths.length ? { min: Math.min(...lengths), max: Math.max(...lengths), count: lengths.length } : null,
  }
}

/** よく使う時刻（多い順・同数なら新しく使った順）を最大 n 個 */
export function frequentTimes(days: DayRecord[], field: 'bed' | 'wake', n = 3): string[] {
  const count = new Map<string, { c: number; last: string }>()
  for (const d of days) {
    const t = d.sleep?.[field]
    if (!t) continue
    const cur = count.get(t) ?? { c: 0, last: '' }
    count.set(t, { c: cur.c + 1, last: d.date > cur.last ? d.date : cur.last })
  }
  return [...count.entries()]
    .sort((a, b) => b[1].c - a[1].c || b[1].last.localeCompare(a[1].last))
    .slice(0, n)
    .map(([t]) => t)
}

export interface MonthSummary {
  moodDays: number
  moodAverage: number | null
  /** 気分 1〜5 それぞれの日数（添字 0 が気分1） */
  moodCounts: [number, number, number, number, number]
  topEmotions: { id: string; count: number }[]
  topActivities: { id: string; count: number }[]
  sleepDays: number
  sleepAverage: number | null // 分
  recordDays: number
}

function top(ids: string[], n: number): { id: string; count: number }[] {
  const m = new Map<string, number>()
  for (const id of ids) m.set(id, (m.get(id) ?? 0) + 1)
  return [...m.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([id, count]) => ({ id, count }))
}

export function monthSummary(days: DayRecord[], topN = 5): MonthSummary {
  const live = days.filter((d) => !d.deleted)
  const moods = live.map((d) => d.mood).filter((m): m is Mood => m != null)
  const counts: [number, number, number, number, number] = [0, 0, 0, 0, 0]
  for (const m of moods) counts[m - 1]++
  const sleeps = live.map((d) => sleepMinutes(d.sleep)).filter((m): m is number => m != null)
  return {
    recordDays: live.length,
    moodDays: moods.length,
    moodAverage: moods.length ? moods.reduce((a, b) => a + b, 0) / moods.length : null,
    moodCounts: counts,
    topEmotions: top(live.flatMap((d) => d.emotions), topN),
    topActivities: top(live.flatMap((d) => d.activities), topN),
    sleepDays: sleeps.length,
    sleepAverage: sleeps.length ? Math.round(sleeps.reduce((a, b) => a + b, 0) / sleeps.length) : null,
  }
}

/** 折れ線グラフを出すのに必要な、その月の記録の日数（少ないと線が意味を持たないため） */
export const MIN_CHART_DAYS = 7

/** 月の1日〜月末について、日ごとの値を並べる（ない日は null） */
export function dailySeries(month: string, days: DayRecord[], pick: (d: DayRecord) => number | null): (number | null)[] {
  const [y, m] = month.split('-').map(Number)
  const n = new Date(y, m, 0).getDate()
  const byDay = new Map(days.filter((d) => !d.deleted && d.date.startsWith(month)).map((d) => [Number(d.date.slice(8, 10)), d]))
  return Array.from({ length: n }, (_, i) => {
    const d = byDay.get(i + 1)
    return d ? pick(d) : null
  })
}
