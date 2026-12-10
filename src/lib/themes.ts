import type { Mood, ThemeId } from '../data/types'

export interface Theme {
  id: ThemeId
  name: string
  note: string
  dark: boolean
  /** 気分の顔の形 */
  face: 'bean' | 'moon' | 'drop'
  vars: Record<string, string>
}

// 気分の色は全テーマ共通（並び順と明るさをそろえる。design.md）
export const MOOD_COLORS: Record<Mood, string> = {
  1: '#8f9cc2',
  2: '#a9c4d2',
  3: '#dcd3ad',
  4: '#f4c17f',
  5: '#f19aa2',
}
export const MOOD_LABELS: Record<Mood, string> = {
  1: 'つらい',
  2: 'いまいち',
  3: 'ふつう',
  4: 'いい',
  5: 'さいこう',
}

export const THEMES: Theme[] = [
  {
    id: 'milktea',
    name: 'ミルクティー',
    note: '生成りと薄茶に、桃色をひとさじ',
    dark: false,
    face: 'bean',
    vars: {
      '--bg': '#f2e6d8',
      '--bg-size': '16px 16px',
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
    id: 'yoru',
    name: 'よるのそら',
    note: '紺と薄紫。夜に書くとき目にやさしい',
    dark: true,
    face: 'moon',
    vars: {
      '--bg': '#1c2046',
      '--bg-size': '56px 56px',
      '--bg-pattern':
        'radial-gradient(circle at 12px 18px, rgb(255 240 190 / 0.55) 0.8px, transparent 1.2px), radial-gradient(circle at 44px 6px, rgb(255 255 255 / 0.35) 0.6px, transparent 1px)',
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
    note: '水色と白に、レモンの黄色',
    dark: false,
    face: 'drop',
    vars: {
      '--bg': '#dcf1fa',
      '--bg-size': '22px 22px',
      '--bg-pattern': 'radial-gradient(circle at 10px 10px, rgb(255 255 255 / 0.7) 2px, transparent 2.6px)',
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
  root.style.colorScheme = t.dark ? 'dark' : 'light'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.vars['--bg'])
  try {
    localStorage.setItem(CACHE_KEY, t.id)
  } catch {
    /* 控えられなくても困らない */
  }
}

export function cachedTheme(): ThemeId {
  try {
    return (localStorage.getItem(CACHE_KEY) as ThemeId) || 'milktea'
  } catch {
    return 'milktea'
  }
}
