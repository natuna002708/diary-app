import type { DateKey } from '../data/types'

export type Tab = 'today' | 'calendar' | 'review' | 'kisekae'

/** 画面どうしで共有する状態 */
export const ui = $state({
  tab: 'today' as Tab,
  /** 「きょう」タブで開いている日 */
  date: '' as DateKey,
  settingsOpen: false,
  toast: '',
  /** バックアップを読み込んだら増やす（入力欄を読み直すため） */
  reloadKey: 0,
})

let toastTimer: ReturnType<typeof setTimeout> | undefined
export function showToast(msg: string): void {
  ui.toast = msg
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (ui.toast = ''), 1800)
}

export function openDay(date: DateKey): void {
  ui.date = date
  ui.tab = 'today'
  ui.settingsOpen = false
  window.scrollTo({ top: 0 })
}
