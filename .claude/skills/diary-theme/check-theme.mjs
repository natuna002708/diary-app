// テーマの色を点検する（外とは通信しない）。
// 使い方（C:\diary-app で）: node .claude/skills/diary-theme/check-theme.mjs [テーマid]
// id を省くと全テーマ。問題があれば終了コード 1。
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const { THEMES } = await import(pathToFileURL(resolve('src/lib/themes.ts')).href)

const hex = (v) => {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(v).trim())
  if (!m) return null
  let h = m[1]
  if (h.length === 3) h = [...h].map((c) => c + c).join('')
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
}
const lum = (rgb) => {
  const [r, g, b] = rgb.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

// [前景, 背景, 最低限の比] 本文は 4.5、補助の文字は 3
const PAIRS = [
  ['--ink', '--paper', 4.5],
  ['--ink', '--bg', 4.5],
  ['--ink-soft', '--paper', 3],
  ['--accent-ink', '--accent', 3],
  ['--chip-on-ink', '--chip-on', 4.5],
  ['--ink', '--tab', 4.5],
]

const want = process.argv[2]
const list = want ? THEMES.filter((t) => t.id === want) : THEMES
if (want && list.length === 0) {
  console.error(`テーマ "${want}" が見つかりません（${THEMES.map((t) => t.id).join(', ')}）`)
  process.exit(1)
}
const baseKeys = Object.keys(THEMES[0].vars)
let bad = 0

for (const t of list) {
  const out = []
  const missing = baseKeys.filter((k) => !(k in t.vars))
  if (missing.length) out.push(`✗ 足りない変数: ${missing.join(', ')}`)
  for (const [fg, bg, min] of PAIRS) {
    const a = hex(t.vars[fg])
    const b = hex(t.vars[bg])
    if (!a || !b) {
      out.push(`- ${fg} / ${bg}: 色の値でないので飛ばす`)
      continue
    }
    const r = ratio(a, b)
    out.push(`${r >= min ? '✓' : '✗'} ${fg} / ${bg}: ${r.toFixed(2)}（${min} 以上）`)
    if (r < min) bad++
  }
  // 気分の色：1→5 で明るくなる（形・表情でも区別するが、明るさの順はそろえる）
  const ls = [1, 2, 3, 4, 5].map((m) => hex(t.moods[m]))
  if (ls.some((x) => !x)) {
    out.push('✗ 気分の色に #rrggbb でない値がある')
    bad++
  } else {
    const L = ls.map(lum)
    const okOrder = L.every((v, i) => i === 0 || v > L[i - 1] - 0.02)
    out.push(`${okOrder ? '✓' : '△'} 気分の明るさ 1→5: ${L.map((v) => v.toFixed(2)).join(' → ')}${okOrder ? '' : '（数値の明るさは逆転。今のテーマにも多い。暖かさ・表情で 5 が明るく見えるか目で確かめる）'}`)
  }
  if (missing.length) bad++
  console.log(`\n[${t.id}] ${t.name}${t.dark ? '（暗い）' : ''}`)
  for (const line of out) console.log('  ' + line)
}
console.log(bad ? `\n問題 ${bad} 件` : '\n問題なし')
process.exit(bad ? 1 : 0)
