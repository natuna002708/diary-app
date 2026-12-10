<script lang="ts" module>
  import type { Mood } from '../data/types'

  // ピクセルの顔：16×16 のマス。体は楕円から作り、顔のパーツを上にのせる
  type Px = [x: number, y: number, c: 'k' | 'w' | 'b' | 't']
  const BODY: { x: number; y: number; edge: boolean }[] = (() => {
    const inside = (x: number, y: number) => ((x - 7.5) / 7.2) ** 2 + ((y - 8.3) / 6.4) ** 2 <= 1
    const cells: { x: number; y: number; edge: boolean }[] = []
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++)
        if (inside(x, y)) cells.push({ x, y, edge: !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1) })
    return cells
  })()
  const HI: Px[] = [
    [4, 4, 'w'],
    [5, 4, 'w'],
    [4, 5, 'w'],
  ]
  const BLUSH: Px[] = [
    [3, 10, 'b'],
    [12, 10, 'b'],
  ]
  const PIXEL_FACE: Record<Mood, Px[]> = {
    5: [[4, 8, 'k'], [5, 7, 'k'], [6, 8, 'k'], [9, 8, 'k'], [10, 7, 'k'], [11, 8, 'k'], [6, 10, 'k'], [7, 10, 'k'], [8, 10, 'k'], [9, 10, 'k'], [7, 11, 'k'], [8, 11, 'k'], ...BLUSH],
    4: [[5, 7, 'k'], [5, 8, 'k'], [10, 7, 'k'], [10, 8, 'k'], [6, 10, 'k'], [7, 11, 'k'], [8, 11, 'k'], [9, 10, 'k'], ...BLUSH],
    3: [[5, 7, 'k'], [5, 8, 'k'], [10, 7, 'k'], [10, 8, 'k'], [7, 11, 'k'], [8, 11, 'k']],
    2: [[5, 8, 'k'], [10, 8, 'k'], [6, 12, 'k'], [7, 11, 'k'], [8, 11, 'k'], [9, 12, 'k'], [12, 5, 't'], [12, 6, 't']],
    1: [[4, 7, 'k'], [5, 8, 'k'], [4, 9, 'k'], [11, 7, 'k'], [10, 8, 'k'], [11, 9, 'k'], [6, 12, 'k'], [7, 11, 'k'], [8, 11, 'k'], [9, 12, 'k'], [4, 10, 't'], [4, 11, 't']],
  }
</script>

<script lang="ts">
  import { MOOD_LABELS, type IconSet } from '../lib/themes'

  let { mood, size = 48, set = 'mochi', color }: { mood: Mood; size?: number; set?: IconSet; color?: string } = $props()

  const fill = $derived(color ?? `var(--mood-${mood})`)
  const INK = '#4b3a33'
  const BLUSH_C = '#f07c8f'
  const TEAR = '#7fb0e8'
</script>

<svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={MOOD_LABELS[mood]} class="mood-icon" class:pixel={set === 'pixel'}>
  {#if set === 'pixel'}
    <g shape-rendering="crispEdges" transform="translate(0 0) scale(4)">
      {#each BODY as c}
        <rect x={c.x} y={c.y} width="1" height="1" fill={c.edge ? '#2b2340' : fill} />
      {/each}
      {#each [...HI, ...PIXEL_FACE[mood]] as [x, y, c]}
        <rect {x} {y} width="1" height="1" fill={c === 'k' ? '#2b2340' : c === 'w' ? '#ffffff' : c === 'b' ? '#ff9fb0' : '#9fd4ff'} />
      {/each}
    </g>
  {:else if set === 'simple'}
    <circle cx="32" cy="32" r="25" fill={fill} />
    <g stroke="#2a2a2a" stroke-width="2.2" stroke-linecap="round" fill="none">
      {#if mood === 5}
        <path d="M21 29q3.5-4 7 0M36 29q3.5-4 7 0" /><path d="M21 37q11 11 22 0" />
      {:else if mood === 4}
        <circle cx="24.5" cy="28" r="1.3" fill="#2a2a2a" /><circle cx="39.5" cy="28" r="1.3" fill="#2a2a2a" /><path d="M24 38q8 6 16 0" />
      {:else if mood === 3}
        <circle cx="24.5" cy="28" r="1.3" fill="#2a2a2a" /><circle cx="39.5" cy="28" r="1.3" fill="#2a2a2a" /><path d="M25 40h14" />
      {:else if mood === 2}
        <circle cx="24.5" cy="29" r="1.3" fill="#2a2a2a" /><circle cx="39.5" cy="29" r="1.3" fill="#2a2a2a" /><path d="M25 42q7-4 14 0" />
      {:else}
        <path d="M20 25l7 2M44 25l-7 2" /><circle cx="24.5" cy="30" r="1.3" fill="#2a2a2a" /><circle cx="39.5" cy="30" r="1.3" fill="#2a2a2a" /><path d="M23 44q9-8 18 0" />
      {/if}
    </g>
  {:else if set === 'mode'}
    <g stroke="#1f1f1d" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      {#if mood === 5}
        <circle cx="32" cy="32" r="11" fill={fill} />
        <path d="M32 9v6M32 49v6M9 32h6M49 32h6M15.7 15.7l4.2 4.2M44.1 44.1l4.2 4.2M15.7 48.3l4.2-4.2M44.1 19.9l4.2-4.2" fill="none" />
      {:else if mood === 4}
        <circle cx="25" cy="24" r="9" fill={fill} />
        <path d="M25 8v4M9 24h4M13.7 12.7l2.8 2.8M36.3 12.7l-2.8 2.8" fill="none" />
        <path d="M24 50h22a8 8 0 0 0 1-16 11 11 0 0 0-21-1 8.5 8.5 0 0 0-2 17Z" fill="#f7f5f0" />
      {:else if mood === 3}
        <path d="M19 46h27a9 9 0 0 0 1-18 13 13 0 0 0-25-2 10 10 0 0 0-3 20Z" fill={fill} />
      {:else if mood === 2}
        <path d="M19 40h27a9 9 0 0 0 1-18 13 13 0 0 0-25-2 10 10 0 0 0-3 20Z" fill={fill} />
        <path d="M24 46l-2 5M33 46l-2 5M42 46l-2 5" fill="none" />
      {:else}
        <path d="M19 38h27a9 9 0 0 0 1-18 13 13 0 0 0-25-2 10 10 0 0 0-3 20Z" fill={fill} />
        <path d="M23 43l-3 7M31 43l-3 7M39 43l-3 7M27 51l-2 5M35 51l-2 5" fill="none" />
      {/if}
    </g>
  {:else if set === 'ballet'}
    <circle cx="32" cy="37" r="21" fill="#fff7f5" />
    <circle cx="32" cy="37" r="21" fill={fill} fill-opacity=".45" stroke={fill} stroke-width="2.5" />
    <!-- リボン -->
    <g fill={fill} stroke="#8a5a6b" stroke-width="1.2" stroke-linejoin="round">
      <path d="M31 16c-6-7-15-6-14 1 1 5 8 5 14 0Z" />
      <path d="M33 16c6-7 15-6 14 1-1 5-8 5-14 0Z" />
      <path d="M30 17l-5 9 4-1 2 3 2-10Z" />
      <path d="M34 17l5 9-4-1-2 3-2-10Z" />
      <ellipse cx="32" cy="16.5" rx="3" ry="2.8" />
    </g>
    <g stroke="#6b4757" stroke-width="2" stroke-linecap="round" fill="none">
      {#if mood === 5}
        <path d="M20 38q4-5 8 0M36 38q4-5 8 0M19.5 36l-2-1.5M44.5 36l2-1.5" />
        <path d="M28 44q4 5 8 0" fill="#6b4757" />
      {:else if mood === 4}
        <ellipse cx="24" cy="38" rx="2.3" ry="2.9" fill="#6b4757" stroke="none" /><ellipse cx="40" cy="38" rx="2.3" ry="2.9" fill="#6b4757" stroke="none" />
        <circle cx="24.8" cy="36.9" r=".9" fill="#fff" stroke="none" /><circle cx="40.8" cy="36.9" r=".9" fill="#fff" stroke="none" />
        <path d="M21 35.5l-2-1.5M43 35.5l2-1.5M29 45q3 3 6 0" />
      {:else if mood === 3}
        <ellipse cx="24" cy="38" rx="2.1" ry="2.6" fill="#6b4757" stroke="none" /><ellipse cx="40" cy="38" rx="2.1" ry="2.6" fill="#6b4757" stroke="none" />
        <path d="M21 35.5l-2-1.5M43 35.5l2-1.5M30 46h4" />
      {:else if mood === 2}
        <path d="M20.5 38q3.5 2.5 7 0M36.5 38q3.5 2.5 7 0M20 38l-2 .8M44 38l2 .8" />
        <path d="M29 47q1.5-1.5 3 0q1.5 1.5 3 0" />
      {:else}
        <path d="M20.5 37q3.5 3 7 0M36.5 37q3.5 3 7 0" />
        <path d="M29 48q3-3 6 0" />
        <path d="M22 41q-1.5 3 0 4.5q1.5-1.5 0-4.5Z" fill={TEAR} stroke="none" />
      {/if}
    </g>
    {#if mood >= 3}
      <ellipse cx="18" cy="44" rx="3.6" ry="2.2" fill={BLUSH_C} opacity={mood === 3 ? 0.25 : 0.45} />
      <ellipse cx="46" cy="44" rx="3.6" ry="2.2" fill={BLUSH_C} opacity={mood === 3 ? 0.25 : 0.45} />
    {/if}
  {:else}
    <!-- おもち・月・しずく：同じ顔で体の形だけ変える -->
    {#if set === 'moon'}
      <circle cx="32" cy="35" r="24" fill={fill} />
      <path d="M50 12l1.3 2.8 2.8 1.3-2.8 1.3-1.3 2.8-1.3-2.8-2.8-1.3 2.8-1.3z" fill="#fff6cf" />
    {:else if set === 'drop'}
      <path d="M32 6C39 17 57 26 57 40C57 52 46 59 32 59C18 59 7 52 7 40C7 26 25 17 32 6Z" fill={fill} />
      <ellipse cx="21" cy="30" rx="4" ry="2.4" fill="#fff" opacity=".7" transform="rotate(-35 21 30)" />
    {:else}
      <path d="M32 11C50 11 60 23 60 38C60 51 49 57 32 57C15 57 4 51 4 38C4 23 14 11 32 11Z" fill={fill} />
      <ellipse cx="18" cy="21" rx="5" ry="2.6" fill="#fff" opacity=".6" transform="rotate(-25 18 21)" />
    {/if}
    <g stroke={INK} stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none">
      {#if mood === 5}
        <path d="M18 39q4-5 8 0M38 39q4-5 8 0" />
        <path d="M28 44q4 6 8 0Z" fill={INK} />
        <path d="M30.5 47q1.5 1.6 3 0" stroke="#f48a9c" stroke-width="1.6" />
      {:else if mood === 4}
        <ellipse cx="22" cy="39" rx="2.6" ry="3.2" fill={INK} stroke="none" /><ellipse cx="42" cy="39" rx="2.6" ry="3.2" fill={INK} stroke="none" />
        <circle cx="23" cy="37.6" r="1" fill="#fff" stroke="none" /><circle cx="43" cy="37.6" r="1" fill="#fff" stroke="none" />
        <path d="M28.5 45q1.7 2.2 3.5 0q1.8 2.2 3.5 0" />
      {:else if mood === 3}
        <ellipse cx="22" cy="39" rx="2.4" ry="3" fill={INK} stroke="none" /><ellipse cx="42" cy="39" rx="2.4" ry="3" fill={INK} stroke="none" />
        <circle cx="22.9" cy="37.8" r=".9" fill="#fff" stroke="none" /><circle cx="42.9" cy="37.8" r=".9" fill="#fff" stroke="none" />
        <path d="M29.5 46.5h5" />
      {:else if mood === 2}
        <path d="M19 40q3 2 6 0M39 40q3 2 6 0" />
        <path d="M28 48q2-2 4 0q2 2 4 0" />
        <path d="M51 25q-2 4 0 5.5q2-1.5 0-5.5Z" fill={TEAR} stroke="none" />
      {:else}
        <path d="M18 36l6 3.2-6 3.2M46 36l-6 3.2 6 3.2" />
        <path d="M28 49q4-4 8 0" />
        <path d="M15 44q-2 4 0 5.5q2-1.5 0-5.5Z" fill={TEAR} stroke="none" />
      {/if}
    </g>
    {#if mood >= 3}
      <ellipse cx="15" cy="45" rx="4.2" ry="2.5" fill={BLUSH_C} opacity={mood === 3 ? 0.28 : 0.5} />
      <ellipse cx="49" cy="45" rx="4.2" ry="2.5" fill={BLUSH_C} opacity={mood === 3 ? 0.28 : 0.5} />
    {/if}
    {#if mood === 5}
      <path d="M53 18l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1z" fill="#fff" />
    {/if}
  {/if}
</svg>
