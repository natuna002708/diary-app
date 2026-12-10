import type { OptionItem, OptionKind } from './types'

// 初期の選択肢（proposal.md 2節・4節）。id は固定（バックアップをまたいで同じものを指すため）
type Seed = [id: string, label: string, valence?: -1 | 0 | 1]

const EMOTIONS: Seed[] = [
  ['emo-ureshii', 'うれしい', 1],
  ['emo-tanoshii', '楽しい', 1],
  ['emo-hotto', 'ほっとした', 1],
  ['emo-kansha', '感謝', 1],
  ['emo-wakuwaku', 'わくわく', 1],
  ['emo-hokori', '誇らしい', 1],
  ['emo-futsuu', 'ふつう', 0],
  ['emo-bonyari', 'ぼんやり', 0],
  ['emo-fuan', '不安', -1],
  ['emo-iraira', 'イライラ', -1],
  ['emo-kanashii', '悲しい', -1],
  ['emo-samishii', 'さみしい', -1],
  ['emo-tsukareta', '疲れた', -1],
  ['emo-moyamoya', 'もやもや', -1],
]

const ACTIVITIES: Seed[] = [
  ['act-souji', '掃除'],
  ['act-ryouri', '料理'],
  ['act-kaimono', '買い物'],
  ['act-undou', '運動'],
  ['act-benkyou', '勉強'],
  ['act-shigoto', '仕事'],
  ['act-sanpo', '散歩'],
  ['act-dokusho', '読書'],
  ['act-game', 'ゲーム'],
  ['act-tomodachi', '友だち'],
  ['act-kazoku', '家族'],
  ['act-odekake', 'おでかけ'],
  ['act-yukkuri', 'ゆっくり'],
]

const SYMPTOMS: Seed[] = [
  ['sym-fukutsuu', '腹痛'],
  ['sym-zutsuu', '頭痛'],
  ['sym-youtsuu', '腰痛'],
  ['sym-darui', 'だるい'],
  ['sym-nemui', '眠い'],
  ['sym-hadaare', '肌あれ'],
  ['sym-mukumi', 'むくみ'],
]

function build(kind: OptionKind, seeds: Seed[], now: string): OptionItem[] {
  return seeds.map(([id, label, valence], i) => ({
    id,
    kind,
    label,
    ...(kind === 'emotion' ? { valence: valence ?? 0 } : {}),
    order: i,
    hidden: false,
    builtin: true,
    updatedAt: now,
  }))
}

export function defaultOptions(now = new Date(0).toISOString()): OptionItem[] {
  return [...build('emotion', EMOTIONS, now), ...build('activity', ACTIVITIES, now), ...build('symptom', SYMPTOMS, now)]
}
