<script lang="ts">
  import { untrack } from 'svelte'
  import { watchDays, watchOptions, watchPhotos, type DayRecord, type Mood, type OptionItem, type Settings } from '../data'
  import MoodFace from '../components/MoodFace.svelte'
  import Icon from '../components/Icon.svelte'
  import { live } from '../lib/live.svelte'
  import { diaryToday, formatDuration, toDateKey } from '../lib/dates'
  import { monthSummary } from '../lib/stats'
  import { MOOD_LABELS, themeById } from '../lib/themes'
  import { thumbUrl } from '../lib/photoUrl'
  import { openDay } from '../lib/ui.svelte'

  let { settings }: { settings: Settings } = $props()

  let month = $state(untrack(() => diaryToday(new Date(), settings.lateNight)).slice(0, 7))
  const first = $derived(`${month}-01`)
  const last = $derived.by(() => {
    const [y, m] = month.split('-').map(Number)
    return toDateKey(new Date(y, m, 0))
  })
  const daysQ = live(() => watchDays(first, last), [] as DayRecord[])
  const photosQ = live(() => watchPhotos(first, last), [])
  const optionsQ = live(() => watchOptions(), [] as OptionItem[])
  const s = $derived(monthSummary(daysQ.value))
  const shape = $derived(themeById(settings.theme).face)
  const maxCount = $derived(Math.max(1, ...s.moodCounts))
  const label = (id: string) => optionsQ.value.find((o) => o.id === id)?.label ?? '（消した項目）'
  const nearest = $derived((s.moodAverage ? Math.round(s.moodAverage) : 3) as Mood)

  function shiftMonth(dir: -1 | 1) {
    const [y, m] = month.split('-').map(Number)
    month = toDateKey(new Date(y, m - 1 + dir, 1)).slice(0, 7)
  }
</script>

<div class="review">
  <nav class="month-nav" aria-label="月">
    <button class="icon-btn" onclick={() => shiftMonth(-1)} aria-label="前の月"><Icon name="left" /></button>
    <h1>{Number(month.slice(0, 4))}年 {Number(month.slice(5, 7))}月のまとめ</h1>
    <button class="icon-btn" onclick={() => shiftMonth(1)} aria-label="次の月"><Icon name="right" /></button>
  </nav>

  {#if s.recordDays === 0}
    <p class="empty">この月の記録はまだありません。「きょう」から気分をひとつ押すと、ここにまとまります。</p>
  {:else}
    <section>
      <h2>気分</h2>
      {#if s.moodAverage != null}
        <p class="avg">
          <MoodFace mood={nearest} size={44} {shape} />
          <span><strong>{s.moodAverage.toFixed(1)}</strong> / 5<br /><span class="fine">気分を記録した {s.moodDays} 日の平均</span></span>
        </p>
        <ul class="bars">
          {#each [5, 4, 3, 2, 1] as const as m}
            <li>
              <span class="bar-label"><MoodFace mood={m} size={24} {shape} />{MOOD_LABELS[m]}</span>
              <span class="bar-track"><span class="bar" style:width={`${(s.moodCounts[m - 1] / maxCount) * 100}%`} style:background={`var(--mood-${m})`}></span></span>
              <span class="bar-num">{s.moodCounts[m - 1]}日</span>
            </li>
          {/each}
        </ul>
      {:else}
        <p class="fine">この月は気分の記録がありません。</p>
      {/if}
    </section>

    {#if s.topEmotions.length || s.topActivities.length}
      <section class="tops">
        {#if s.topEmotions.length}
          <div>
            <h2>よく選んだ気持ち</h2>
            <ol>
              {#each s.topEmotions as t}<li><span>{label(t.id)}</span><span class="fine">{t.count}日</span></li>{/each}
            </ol>
          </div>
        {/if}
        {#if s.topActivities.length}
          <div>
            <h2>よくしたこと</h2>
            <ol>
              {#each s.topActivities as t}<li><span>{label(t.id)}</span><span class="fine">{t.count}日</span></li>{/each}
            </ol>
          </div>
        {/if}
      </section>
    {/if}

    {#if s.sleepAverage != null}
      <section>
        <h2>ねむり</h2>
        <p><strong>{formatDuration(s.sleepAverage)}</strong> <span class="fine">（ねた・おきたの両方がある {s.sleepDays} 日の平均）</span></p>
      </section>
    {/if}

    {#if photosQ.value.length}
      <section>
        <h2>この月の写真</h2>
        <ul class="photos">
          {#each photosQ.value as p (p.id)}
            <li><button class="photo-open" onclick={() => openDay(p.date)} aria-label={`${p.date} の日記をひらく`}><img src={thumbUrl(p)} alt="" /></button></li>
          {/each}
        </ul>
      </section>
    {/if}

    <p class="fine">記録した日：{s.recordDays}日</p>
  {/if}
</div>
