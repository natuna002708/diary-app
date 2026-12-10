import { describe, expect, it } from 'vitest'
import { addDays, diaryToday, diffDays, roundToHalfHour, sameDayMonthsAgo, sleepMinutes } from '../src/lib/dates'
import { cycleInfo, frequentTimes, monthSummary, periodStarts } from '../src/lib/stats'
import { questionFor } from '../src/lib/questions'
import type { DayRecord } from '../src/data/types'

const d = (date: string, extra: Partial<DayRecord> = {}): DayRecord => ({
  date,
  emotions: [],
  activities: [],
  goodThings: '',
  text: '',
  createdAt: '',
  updatedAt: '',
  deleted: false,
  ...extra,
})

describe('日付', () => {
  it('月や年をまたいで足し引きできる', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
    expect(diffDays('2026-12-01', '2027-01-01')).toBe(31)
  })
  it('0時〜4時は設定どおり前日にする', () => {
    expect(diaryToday(new Date(2026, 11, 11, 1, 30), 'previous')).toBe('2026-12-10')
    expect(diaryToday(new Date(2026, 11, 11, 1, 30), 'same')).toBe('2026-12-11')
    expect(diaryToday(new Date(2026, 11, 11, 4, 0), 'previous')).toBe('2026-12-11')
  })
  it('1年前・先月の同じ日（ない日は null）', () => {
    expect(sameDayMonthsAgo('2026-12-10', 12)).toBe('2025-12-10')
    expect(sameDayMonthsAgo('2026-12-10', 1)).toBe('2026-11-10')
    expect(sameDayMonthsAgo('2026-03-31', 1)).toBeNull()
  })
  it('睡眠時間は日をまたいでも計算できる', () => {
    expect(sleepMinutes({ bed: '23:30', wake: '07:00' })).toBe(450)
    expect(sleepMinutes({ bed: '01:00', wake: '08:30' })).toBe(450)
    expect(sleepMinutes({ bed: '23:30' })).toBeNull()
  })
  it('30分刻みに丸める', () => {
    expect(roundToHalfHour('23:44')).toBe('23:30')
    expect(roundToHalfHour('23:46')).toBe('00:00')
  })
})

describe('生理', () => {
  const days = [
    d('2026-10-01', { period: { symptoms: [] } }),
    d('2026-10-02', { period: { symptoms: [] } }),
    d('2026-10-29', { period: { symptoms: [] } }),
    d('2026-11-30', { period: { symptoms: [] } }),
    d('2026-12-01', { period: { symptoms: [] } }),
  ]
  it('開始日だけを拾う', () => {
    expect(periodStarts(days)).toEqual(['2026-10-01', '2026-10-29', '2026-11-30'])
  })
  it('前回の開始から○日目と、周期の幅', () => {
    expect(cycleInfo('2026-12-10', days)).toEqual({ lastStart: '2026-11-30', dayOfCycle: 11, range: { min: 28, max: 32, count: 2 } })
  })
  it('記録がなければ何も出さない', () => {
    expect(cycleInfo('2026-12-10', [])).toEqual({ lastStart: null, dayOfCycle: null, range: null })
  })
})

describe('まとめ', () => {
  it('気分の平均・分布・上位・睡眠の平均', () => {
    const s = monthSummary([
      d('2026-12-01', { mood: 5, emotions: ['a', 'b'], activities: ['x'], sleep: { bed: '23:00', wake: '07:00' } }),
      d('2026-12-02', { mood: 3, emotions: ['a'], sleep: { bed: '00:00', wake: '07:00' } }),
      d('2026-12-03', { text: 'メモだけ' }),
    ])
    expect(s.moodDays).toBe(2)
    expect(s.moodAverage).toBe(4)
    expect(s.moodCounts).toEqual([0, 0, 1, 0, 1])
    expect(s.topEmotions[0]).toEqual({ id: 'a', count: 2 })
    expect(s.sleepAverage).toBe(450)
    expect(s.recordDays).toBe(3)
  })
  it('よく使う時刻', () => {
    const days = [d('1', { sleep: { wake: '07:00' } }), d('2', { sleep: { wake: '07:00' } }), d('3', { sleep: { wake: '06:30' } })]
    expect(frequentTimes(days, 'wake')).toEqual(['07:00', '06:30'])
  })
})

describe('問いかけ', () => {
  it('同じ日はいつも同じ', () => {
    expect(questionFor('2026-12-10')).toBe(questionFor('2026-12-10'))
  })
})

describe('生理のつけ忘れ', () => {
  it('間の日をつけ忘れても1回として数える', () => {
    const p = { period: { symptoms: [] } }
    expect(periodStarts([d('2026-12-01', p), d('2026-12-03', p), d('2026-12-29', p)])).toEqual(['2026-12-01', '2026-12-29'])
  })
})

describe('グラフ用の並び', () => {
  it('月の日数ぶん並び、ない日は null', async () => {
    const { dailySeries } = await import('../src/lib/stats')
    const s = dailySeries('2026-02', [d('2026-02-03', { mood: 4 }), d('2026-03-01', { mood: 1 })], (x) => x.mood ?? null)
    expect(s).toHaveLength(28)
    expect(s[2]).toBe(4)
    expect(s.filter((v) => v != null)).toHaveLength(1)
  })
})
