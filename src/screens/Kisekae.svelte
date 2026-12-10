<script lang="ts">
  import { setSetting, type Settings, type ThemeId } from '../data'
  import MoodFace from '../components/MoodFace.svelte'
  import { THEMES } from '../lib/themes'
  import { showToast } from '../lib/ui.svelte'

  let { settings }: { settings: Settings } = $props()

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
        >
          <span class="tc-preview">
            {#each [1, 3, 5] as const as m}<MoodFace mood={m} size={34} shape={t.face} />{/each}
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
