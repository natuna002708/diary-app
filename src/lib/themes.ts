import type { Mood, ThemeId } from '../data/types'

/** 気分アイコンの絵柄 */
export type IconSet = 'mochi' | 'moon' | 'drop' | 'pixel' | 'simple' | 'ballet' | 'mode'

export interface Theme {
  id: ThemeId
  name: string
  note: string
  dark: boolean
  icons: IconSet
  /** 気分 1〜5 の色。テーマごとに色合いは変えてよいが、5 ほど明るく暖かく、1 ほど暗く冷たくする */
  moods: Record<Mood, string>
  vars: Record<string, string>
  /** このテーマだけで使う文字を読み込む（使うときだけ） */
  loadFont?: () => Promise<unknown>
}

export const MOOD_LABELS: Record<Mood, string> = {
  1: 'つらい',
  2: 'いまいち',
  3: 'ふつう',
  4: 'いい',
  5: 'さいこう',
}

/** 気分を並べる順（いい方から） */
export const MOOD_ORDER = [5, 4, 3, 2, 1] as const

const MARU = "'Zen Maru Gothic', 'Hiragino Maru Gothic ProN', 'Hiragino Sans', 'Yu Gothic UI', sans-serif"
const GOTHIC = "-apple-system, 'Hiragino Sans', 'Hiragino Kaku Gothic ProN', 'Yu Gothic UI', 'Meiryo', sans-serif"
// 明朝は端末に入っているものを使う（重い文字ファイルを足さない）
const MINCHO = "'Hiragino Mincho ProN', 'Yu Mincho', 'YuMincho', 'Noto Serif JP', serif"
const DOT = "'DotGothic16', 'Hiragino Sans', monospace"

// 下は形の初期値。各テーマで上書きする
const BASE: Record<string, string> = {
  '--font-body': MARU,
  '--font-head': MARU,
  '--head-spacing': '0.02em',
  '--radius-sheet': '22px',
  '--radius-chip': '999px',
  '--radius-btn': '14px',
  '--divider': '1.5px dashed var(--line)',
  '--bg-size': '16px 16px',
  '--bg-pattern': 'none',
}

export const THEMES: Theme[] = [
  {
    id: 'milktea',
    name: 'ミルクティー',
    note: 'やわらかいおもち顔。生成りと薄茶に、桃色をひとさじ',
    dark: false,
    icons: 'mochi',
    moods: { 5: '#f6a8b4', 4: '#f8c995', 3: '#ebdcb4', 2: '#b9cfd9', 1: '#9ea7c9' },
    vars: {
      ...BASE,
      '--bg': '#f2e6d8',
      '--bg-pattern': 'radial-gradient(circle at 1px 1px, rgb(150 110 80 / 0.10) 1.2px, transparent 1.5px)',
      '--paper': '#fffaf3',
      '--ink': '#5a4433',
      '--ink-soft': '#8a6f5a',
      '--line': '#ead8c4',
      '--rule': '#f0e2d2',
      '--accent': '#de8796',
      '--accent-ink': '#ffffff',
      '--chip': '#f5e8da',
      '--chip-pos': '#fbe3e3',
      '--chip-neu': '#f1ead9',
      '--chip-neg': '#e3e4ec',
      '--chip-on': '#5a4433',
      '--chip-on-ink': '#fffaf3',
      '--tab': '#fffaf3',
      '--shadow': '0 1px 0 #e3cfb9',
    },
  },
  {
    id: 'ballet',
    name: 'バレエ',
    note: 'サテンのリボンと淡いピンク。見出しは明朝で',
    dark: false,
    icons: 'ballet',
    moods: { 5: '#f5a9bf', 4: '#f7cdbb', 3: '#eedfe4', 2: '#cfc8e6', 1: '#aaa7cf' },
    vars: {
      ...BASE,
      '--font-head': MINCHO,
      '--head-spacing': '0.14em',
      '--radius-sheet': '28px',
      '--divider': '1px solid var(--line)',
      '--bg': '#f8e9ec',
      '--bg-pattern': 'repeating-linear-gradient(135deg, rgb(255 255 255 / 0.45) 0 7px, transparent 7px 16px)',
      '--bg-size': 'auto',
      '--paper': '#fffafa',
      '--ink': '#6b4757',
      '--ink-soft': '#a3808d',
      '--line': '#efd2da',
      '--rule': '#f7e3e8',
      '--accent': '#d98aa3',
      '--accent-ink': '#ffffff',
      '--chip': '#fbeef1',
      '--chip-pos': '#fde2ea',
      '--chip-neu': '#f6edf0',
      '--chip-neg': '#ece7f4',
      '--chip-on': '#6b4757',
      '--chip-on-ink': '#fffafa',
      '--tab': '#fffafa',
      '--shadow': '0 2px 14px rgb(217 138 163 / 0.16)',
    },
  },
  {
    id: 'pixel',
    name: 'ピクセル',
    note: 'ドットの文字と、カクカクの枠。昔のゲームみたいに',
    dark: false,
    icons: 'pixel',
    moods: { 5: '#ff7f8e', 4: '#ffc94d', 3: '#bcd46a', 2: '#7cc3ee', 1: '#8086d9' },
    loadFont: () => import('@fontsource/dotgothic16/400.css'),
    vars: {
      ...BASE,
      '--font-body': DOT,
      '--font-head': DOT,
      '--head-spacing': '0.06em',
      '--radius-sheet': '0',
      '--radius-chip': '0',
      '--radius-btn': '0',
      '--divider': '3px dotted var(--ink)',
      '--bg': '#f4e4bc',
      '--bg-pattern': 'conic-gradient(rgb(0 0 0 / 0.05) 25%, transparent 0 50%, rgb(0 0 0 / 0.05) 0 75%, transparent 0)',
      '--bg-size': '16px 16px',
      '--paper': '#fffcf0',
      '--ink': '#2b2340',
      '--ink-soft': '#6b5d80',
      '--line': '#2b2340',
      '--rule': '#eadcb6',
      '--accent': '#e24c5c',
      '--accent-ink': '#ffffff',
      '--chip': '#f3e6c4',
      '--chip-pos': '#ffd9de',
      '--chip-neu': '#efe6c8',
      '--chip-neg': '#d2e2f6',
      '--chip-on': '#2b2340',
      '--chip-on-ink': '#fffcf0',
      '--tab': '#fffcf0',
      '--shadow': 'none',
    },
  },
  {
    id: 'simple',
    name: 'シンプル',
    note: '白と灰色だけ。飾りのない、静かなノート',
    dark: false,
    icons: 'simple',
    moods: { 5: '#f3eee4', 4: '#e2ddd3', 3: '#cdc9c1', 2: '#aeaba5', 1: '#8b8883' },
    vars: {
      ...BASE,
      '--font-body': GOTHIC,
      '--font-head': GOTHIC,
      '--radius-sheet': '14px',
      '--radius-chip': '10px',
      '--radius-btn': '10px',
      '--divider': '1px solid var(--line)',
      '--bg': '#f3f3f1',
      '--paper': '#ffffff',
      '--ink': '#2a2a2a',
      '--ink-soft': '#8c8c8c',
      '--line': '#e7e7e4',
      '--rule': '#f0f0ee',
      '--accent': '#2a2a2a',
      '--accent-ink': '#ffffff',
      '--chip': '#f3f3f1',
      '--chip-pos': '#f3f3f1',
      '--chip-neu': '#f3f3f1',
      '--chip-neg': '#f3f3f1',
      '--chip-on': '#2a2a2a',
      '--chip-on-ink': '#ffffff',
      '--tab': '#ffffff',
      '--shadow': 'none',
    },
  },
  {
    id: 'mode',
    name: 'モード',
    note: '気分はお天気で。明朝の数字と、細い線',
    dark: false,
    icons: 'mode',
    moods: { 5: '#f1c84b', 4: '#e7d9a8', 3: '#d5d1c7', 2: '#a9b5c2', 1: '#7d8a99' },
    vars: {
      ...BASE,
      '--font-body': GOTHIC,
      '--font-head': MINCHO,
      '--head-spacing': '0.08em',
      '--radius-sheet': '2px',
      '--radius-chip': '2px',
      '--radius-btn': '2px',
      '--divider': '1px solid var(--ink)',
      '--bg': '#e8e5dd',
      '--paper': '#f7f5f0',
      '--ink': '#1f1f1d',
      '--ink-soft': '#77736a',
      '--line': '#cfcabe',
      '--rule': '#e4e0d6',
      '--accent': '#2f4fd6',
      '--accent-ink': '#ffffff',
      '--chip': 'transparent',
      '--chip-pos': 'transparent',
      '--chip-neu': 'transparent',
      '--chip-neg': 'transparent',
      '--chip-on': '#1f1f1d',
      '--chip-on-ink': '#f7f5f0',
      '--tab': '#f7f5f0',
      '--shadow': 'none',
    },
  },
  {
    id: 'yoru',
    name: 'よるのそら',
    note: '紺と薄紫に、小さな星。夜に書くとき目にやさしい',
    dark: true,
    icons: 'moon',
    moods: { 5: '#f6b3c4', 4: '#f7d79a', 3: '#d9d4c0', 2: '#9fb7d6', 1: '#8a8fc9' },
    vars: {
      ...BASE,
      '--bg': '#1c2046',
      '--bg-pattern':
        'radial-gradient(circle at 12px 18px, rgb(255 240 190 / 0.55) 0.8px, transparent 1.2px), radial-gradient(circle at 44px 6px, rgb(255 255 255 / 0.35) 0.6px, transparent 1px)',
      '--bg-size': '56px 56px',
      '--paper': '#272c5a',
      '--ink': '#efebff',
      '--ink-soft': '#b4aed8',
      '--line': '#3a4079',
      '--rule': '#30366a',
      '--accent': '#bba8f6',
      '--accent-ink': '#1c2046',
      '--chip': '#323870',
      '--chip-pos': '#4a3e74',
      '--chip-neu': '#383d6c',
      '--chip-neg': '#2c4170',
      '--chip-on': '#ffe7a3',
      '--chip-on-ink': '#1c2046',
      '--tab': '#232850',
      '--shadow': '0 1px 0 #151838',
    },
  },
  {
    id: 'soda',
    name: 'ソーダ',
    note: '水色と白に、レモンの黄色。しずく顔',
    dark: false,
    icons: 'drop',
    moods: { 5: '#ffb3c1', 4: '#ffd95e', 3: '#d9ecc4', 2: '#9fd6f0', 1: '#8fa6e0' },
    vars: {
      ...BASE,
      '--bg': '#dcf1fa',
      '--bg-pattern': 'radial-gradient(circle at 10px 10px, rgb(255 255 255 / 0.7) 2px, transparent 2.6px)',
      '--bg-size': '22px 22px',
      '--paper': '#ffffff',
      '--ink': '#21465a',
      '--ink-soft': '#5a8296',
      '--line': '#c3e3f0',
      '--rule': '#e3f2f8',
      '--accent': '#2f9fd0',
      '--accent-ink': '#ffffff',
      '--chip': '#ebf6fb',
      '--chip-pos': '#fff1b5',
      '--chip-neu': '#edf2f4',
      '--chip-neg': '#d9e6f6',
      '--chip-on': '#21465a',
      '--chip-on-ink': '#ffffff',
      '--tab': '#ffffff',
      '--shadow': '0 1px 0 #bfe0ee',
    },
  },
]

export function themeById(id: ThemeId): Theme {
  return THEMES.find((t) => t.id === id) ?? THEMES[0]
}

const CACHE_KEY = 'diary-app:theme'

/** テーマを画面全体に当てる。起動直後のちらつきを防ぐため localStorage にも控える */
export function applyTheme(id: ThemeId): void {
  const t = themeById(id)
  const root = document.documentElement
  for (const [k, v] of Object.entries(t.vars)) root.style.setProperty(k, v)
  for (const [m, c] of Object.entries(t.moods)) root.style.setProperty(`--mood-${m}`, c)
  root.dataset.theme = t.id
  root.style.colorScheme = t.dark ? 'dark' : 'light'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.vars['--bg'])
  t.loadFont?.()
  try {
    localStorage.setItem(CACHE_KEY, t.id)
  } catch {
    /* 控えられなくても困らない */
  }
}

export function cachedTheme(): ThemeId {
  try {
    const id = localStorage.getItem(CACHE_KEY) as ThemeId | null
    return id && THEMES.some((t) => t.id === id) ? id : 'milktea'
  } catch {
    return 'milktea'
  }
}
