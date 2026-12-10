<script lang="ts">
  import { untrack } from 'svelte'
  import { watchDays, watchOptions, watchPhotos, type DayRecord, type OptionItem, type Settings } from '../data'
  import MoodFace from '../components/MoodFace.svelte'
  import Icon from '../components/Icon.svelte'
  import DayView from '../components/DayView.svelte'
  import { live } from '../lib/live.svelte'
  import { addDays, diaryToday, toDateKey } from '../lib/dates'
  import { themeById } from '../lib/themes'
  import { openDay, ui } from '../lib/ui.svelte'

  let { settings }: { settings: Settings } = $props()

  const today = untrack(() => diaryToday(new Date(), settings.lateNight))
  let month = $state(today.slice(0, 7)) // 'YYYY-MM'
  let selected = $state(ui.date || today)

  const first = $derived(`${month}-01`)
  const last = $derived.by(() => {
    const [y, m] = month.split('-').map(Number)
    return toDateKey(new Date(y, m, 0))
  })
  const daysQ = live(() => watchDays(first, last), [] as DayRecord[])
  const photosQ = live(() => watchPhotos(first, last), [])
  const optionsQ = live(() => watchOptions(), [] as OptionItem[])
  const byDate = $derived(new Map(daysQ.value.map((d) => [d.date, d])))
  const photoDates = $derived(new Set(photosQ.value.map((p) => p.date)))
  const shape = $derived(themeById(settings.theme).icons)

  const cells = $derived.by(() => {
    // 月曜始まり
    const lead = (new Date(first + 'T00:00').getDay() + 6) % 7
    const n = Number(last.slice(8, 10))
    return [...Array(lead).fill(null), ...Array.from({ length: n }, (_, i) => addDays(first, i))] as (string | null)[]
  })

  function shiftMonth(dir: -1 | 1) {
    const [y, m] = month.split('-').map(Number)
    month = toDateKey(new Date(y, m - 1 + dir, 1)).slice(0, 7)
  }

  const selectedDay = $derived(byDate.get(selected))
  const selectedPhotos = $derived(photosQ.value.filter((p) => p.date === selected))
</script>

<div class="calendar-layout">
  <div class="cal">
    <nav class="month-nav" aria-label="月">
      <button class="icon-btn" onclick={() => shiftMonth(-1)} aria-label="前の月"><Icon name="left" /></button>
      <h1>{Number(month.slice(0, 4))}年 {Number(month.slice(5, 7))}月</h1>
      <button class="icon-btn" onclick={() => shiftMonth(1)} aria-label="次の月"><Icon name="right" /></button>
    </nav>
    <div class="grid" role="grid" aria-label="カレンダー">
      {#each ['月', '火', '水', '木', '金', '土', '日'] as w, i}
        <div class="wd" class:sat={i === 5} class:sun={i === 6} role="columnheader">{w}</div>
      {/each}
      {#each cells as c}
        {#if c}
          {@const d = byDate.get(c)}
          <button
            class="cell"
            class:sel={c === selected}
            class:today={c === today}
            onclick={() => (selected = c)}
            aria-label={`${Number(c.slice(5, 7))}月${Number(c.slice(8))}日${d ? '・記録あり' : ''}${photoDates.has(c) ? '・写真あり' : ''}${d?.period && settings.showPeriodOnCalendar ? '・生理' : ''}`}
            aria-pressed={c === selected}
          >
            <span class="num">{Number(c.slice(8))}</span>
            <span class="face">
              {#if d?.mood}<MoodFace mood={d.mood} size={40} set={shape} />{:else if d}<span class="dot" aria-hidden="true"></span>{/if}
            </span>
            <span class="marks" aria-hidden="true">
              {#if photoDates.has(c)}<Icon name="camera" size={11} />{/if}
              {#if d?.period && settings.showPeriodOnCalendar}<Icon name="drop" size={11} />{/if}
            </span>
          </button>
        {:else}
          <span></span>
        {/if}
      {/each}
    </div>
    <p class="fine legend"><Icon name="camera" size={12} /> 写真あり{#if settings.showPeriodOnCalendar}　<Icon name="drop" size={12} /> 生理{/if}</p>
  </div>

  <div class="cal-detail">
    <DayView date={selected} day={selectedDay} photos={selectedPhotos} options={optionsQ.value} {shape} />
    {#if selected <= today}
      <button class="primary" onclick={() => openDay(selected)}>{selectedDay ? 'この日を書き足す・直す' : 'この日を書く'}</button>
    {/if}
  </div>
</div>
