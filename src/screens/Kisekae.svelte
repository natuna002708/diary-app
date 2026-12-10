<script lang="ts">
  import { onMount } from 'svelte'
  import { setSetting, type Settings, type ThemeId } from '../data'
  import MoodFace from '../components/MoodFace.svelte'
  import { THEMES } from '../lib/themes'
  import { showToast } from '../lib/ui.svelte'

  let { settings }: { settings: Settings } = $props()

  // 見本の文字を見せるため、テーマ専用の文字も読み込んでおく
  onMount(() => {
    for (const t of THEMES) t.loadFont?.()
  })

  async function choose(id: ThemeId, name: string) {
    await setSetting('theme', id)
    showToast(`${name}にしました`)
  }
</script>

<div class="kisekae">
  <h1 class="page-title">きせかえ</h1>
  <ul class="themes">
    {#each THEMES as t (t.id)}
      <li>
        <button
          class="theme-card"
          class:on={settings.theme === t.id}
          aria-pressed={settings.theme === t.id}
          onclick={() => choose(t.id, t.name)}
          style:--tc-bg={t.vars['--bg']}
          style:--tc-paper={t.vars['--paper']}
          style:--tc-ink={t.vars['--ink']}
          style:--tc-accent={t.vars['--accent']}
          style:--tc-pattern={t.vars['--bg-pattern']}
          style:--tc-font={t.vars['--font-head']}
        >
          <span class="tc-preview">
            <span class="tc-faces">{#each [5, 3, 1] as const as m}<MoodFace mood={m} size={34} set={t.icons} color={t.moods[m]} />{/each}</span>
            <span class="tc-title">きょう</span>
          </span>
          <span class="tc-text">
            <span class="tc-name">{t.name}{#if settings.theme === t.id}<span class="tc-now">つかっています</span>{/if}</span>
            <span class="tc-note">{t.note}</span>
          </span>
        </button>
      </li>
    {/each}
  </ul>
</div>
