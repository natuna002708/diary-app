<script lang="ts">
  import type { Mood } from '../data/types'
  import { MOOD_COLORS, MOOD_LABELS } from '../lib/themes'

  let { mood, size = 48, shape = 'bean' }: { mood: Mood; size?: number; shape?: 'bean' | 'moon' | 'drop' } = $props()

  const BODY = {
    bean: 'M33 6C50 5 60 17 59 33C58 50 46 59 31 58C15 57 5 47 5 31C5 15 17 7 33 6Z',
    moon: 'M32 5A27 27 0 1 1 31.9 5Z',
    drop: 'M32 5C49 5 59 13 59 32C59 51 49 59 32 59C15 59 5 51 5 32C5 13 15 5 32 5Z',
  }
  const INK = '#4a382c'
</script>

<svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={MOOD_LABELS[mood]}>
  <path d={BODY[shape]} fill={MOOD_COLORS[mood]} />
  {#if shape === 'bean'}
    <path d="M17 15C21 11 26 10 30 10" stroke="#fff" stroke-opacity=".55" stroke-width="3" stroke-linecap="round" fill="none" />
  {:else if shape === 'moon'}
    <path d="M47 13l1.4 3 3 1.4-3 1.4-1.4 3-1.4-3-3-1.4 3-1.4z" fill="#fff6cf" />
  {:else}
    <ellipse cx="19" cy="15" rx="5" ry="3" fill="#fff" fill-opacity=".6" />
  {/if}
  <g stroke={INK} stroke-width="3" stroke-linecap="round" fill="none">
    {#if mood === 1}
      <path d="M19 30q4.5-4 9 0M36 30q4.5-4 9 0" />
      <path d="M24 46q8-8 16 0" />
      <path d="M46 35q2 4 0 6" stroke="#6f8fd0" stroke-width="2.5" />
    {:else if mood === 2}
      <circle cx="24" cy="30" r="1.2" fill={INK} />
      <circle cx="40" cy="30" r="1.2" fill={INK} />
      <path d="M25 44q7-4 14 0" />
    {:else if mood === 3}
      <circle cx="24" cy="30" r="1.2" fill={INK} />
      <circle cx="40" cy="30" r="1.2" fill={INK} />
      <path d="M25 42h14" />
    {:else if mood === 4}
      <circle cx="24" cy="29" r="1.2" fill={INK} />
      <circle cx="40" cy="29" r="1.2" fill={INK} />
      <path d="M24 39q8 7 16 0" />
    {:else}
      <path d="M19 31q4.5-5 9 0M36 31q4.5-5 9 0" />
      <path d="M22 38q10 13 20 0z" fill={INK} />
      <ellipse cx="16" cy="38" rx="4" ry="2.4" fill="#e9707f" fill-opacity=".45" stroke="none" />
      <ellipse cx="48" cy="38" rx="4" ry="2.4" fill="#e9707f" fill-opacity=".45" stroke="none" />
    {/if}
  </g>
</svg>
