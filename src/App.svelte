<script lang="ts">
  import { onMount } from 'svelte'
  import { DEFAULT_SETTINGS, init, logError, requestPersist, watchSettings, type Settings } from './data'
  import Icon from './components/Icon.svelte'
  import Today from './screens/Today.svelte'
  import Calendar from './screens/Calendar.svelte'
  import Review from './screens/Review.svelte'
  import Kisekae from './screens/Kisekae.svelte'
  import SettingsPage from './screens/SettingsPage.svelte'
  import { live } from './lib/live.svelte'
  import { applyTheme, cachedTheme } from './lib/themes'
  import { diaryToday } from './lib/dates'
  import { ui, type Tab } from './lib/ui.svelte'

  let ready = $state(false)
  const settingsQ = live(() => watchSettings(), { ...DEFAULT_SETTINGS, theme: cachedTheme() } as Settings)
  const settings = $derived(settingsQ.value)

  $effect(() => applyTheme(settings.theme))

  onMount(() => {
    init()
      .then(() => {
        ui.date ||= diaryToday(new Date(), settings.lateNight)
        ready = true
      })
      .catch((e) => logError('起動', e))
    // 起動時に「消さないで」をお願いする（decisions/0002）
    requestPersist().catch((e) => logError('persist', e))
  })

  const TABS: [Tab, string, 'today' | 'calendar' | 'review' | 'kisekae'][] = [
    ['today', 'きょう', 'today'],
    ['calendar', 'カレンダー', 'calendar'],
    ['review', 'ふりかえり', 'review'],
    ['kisekae', 'きせかえ', 'kisekae'],
  ]

  function goTab(t: Tab) {
    if (t === 'today' && ui.tab === 'today') ui.date = diaryToday(new Date(), settings.lateNight)
    ui.tab = t
    ui.settingsOpen = false
    window.scrollTo({ top: 0 })
  }
</script>

<div class="app">
  <header class="topbar">
    <span class="brand" aria-hidden="true">日記</span>
    <button class="icon-btn" onclick={() => (ui.settingsOpen = !ui.settingsOpen)} aria-label="設定" aria-pressed={ui.settingsOpen}>
      <Icon name="gear" />
    </button>
  </header>

  <main>
    {#if !ready}
      <p class="fine loading">ひらいています…</p>
    {:else if ui.settingsOpen}
      <SettingsPage {settings} />
    {:else if ui.tab === 'today'}
      <Today {settings} />
    {:else if ui.tab === 'calendar'}
      <Calendar {settings} />
    {:else if ui.tab === 'review'}
      <Review {settings} />
    {:else}
      <Kisekae {settings} />
    {/if}
  </main>

  {#if ui.toast}
    <div class="toast" role="status">{ui.toast}</div>
  {/if}

  <nav class="tabbar" aria-label="画面の切りかえ">
    {#each TABS as [t, label, icon]}
      <button class="tab" class:on={ui.tab === t && !ui.settingsOpen} aria-current={ui.tab === t && !ui.settingsOpen ? 'page' : undefined} onclick={() => goTab(t)}>
        <Icon name={icon} />
        <span>{label}</span>
      </button>
    {/each}
  </nav>
</div>
