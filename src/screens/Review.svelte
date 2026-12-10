<script lang="ts">
  import { untrack } from 'svelte'
  import { watchDays, watchOptions, watchPhotos, type DayRecord, type Mood, type OptionItem, type Settings } from '../data'
  import MoodFace from '../components/MoodFace.svelte'
  import Icon from '../components/Icon.svelte'
  import { live } from '../lib/live.svelte'
  import { diaryToday, formatDuration, sleepMinutes, toDateKey } from '../lib/dates'
  import { dailySeries, MIN_CHART_DAYS, monthSummary } from '../lib/stats'
  import LineChart from '../components/LineChart.svelte'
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
  const shape = $derived(themeById(settings.theme).icons)
  const maxCount = $derived(Math.max(1, ...s.moodCounts))
  const label = (id: string) => optionsQ.value.find((o) => o.id === id)?.label ?? '（消した項目）'
  const nearest = $derived((s.moodAverage ? Math.round(s.moodAverage) : 3) as Mood)

  const moodSeries = $derived(dailySeries(month, daysQ.value, (d) => d.mood ?? null))
  const sleepSeries = $derived(
    dailySeries(month, daysQ.value, (d) => {
      const m = sleepMinutes(d.sleep)
      return m == null ? null : Math.round((m / 60) * 10) / 10
    }),
  )
  const periodDays = $derived(
    settings.showPeriodOnCalendar
      ? dailySeries(month, daysQ.value, (d) => (d.period ? 1 : null))
          .map((v, i) => (v ? i + 1 : 0))
          .filter(Boolean)
      : [],
  )
  const moodCount = $derived(moodSeries.filter((v) => v != null).length)
  const sleepCount = $derived(sleepSeries.filter((v) => v != null).length)
  const sleepRange = $derived.by(() => {
    const v = sleepSeries.filter((x): x is number => x != null)
    const lo = Math.max(0, Math.floor(Math.min(...v, 6)) - 1)
    const hi = Math.ceil(Math.max(...v, 8)) + 1
    const step = hi - lo > 8 ? 3 : 2
    const ticks: number[] = []
    for (let t = Math.ceil(lo / step) * step; t <= hi; t += step) ticks.push(t)
    return { lo, hi, ticks }
  })
  const monthNum = $derived(Number(month.slice(5, 7)))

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
          <MoodFace mood={nearest} size={44} set={shape} />
          <span><strong>{s.moodAverage.toFixed(1)}</strong> / 5<br /><span class="fine">気分を記録した {s.moodDays} 日の平均</span></span>
        </p>
        <ul class="bars">
          {#each [5, 4, 3, 2, 1] as const as m}
            <li>
              <span class="bar-label"><MoodFace mood={m} size={24} set={shape} />{MOOD_LABELS[m]}</span>
              <span class="bar-track"><span class="bar" style:width={`${(s.moodCounts[m - 1] / maxCount) * 100}%`} style:background={`var(--mood-${m})`}></span></span>
              <span class="bar-num">{s.moodCounts[m - 1]}日</span>
            </li>
          {/each}
        </ul>
      {:else}
        <p class="fine">この月は気分の記録がありません。</p>
      {/if}
    </section>

    <section>
      <h2>気分とねむりの変化</h2>
      {#if moodCount >= MIN_CHART_DAYS || sleepCount >= MIN_CHART_DAYS}
        <p class="fine">グラフをさわると、その日の値が出ます。</p>
      {/if}
      {#if moodCount >= MIN_CHART_DAYS}
        <LineChart
          title="気分"
          values={moodSeries}
          min={0.6}
          max={5.4}
          ticks={[1, 3, 5]}
          bands={periodDays}
          tooltip={(d, v) => `${monthNum}月${d}日：${MOOD_LABELS[v as Mood]}`}
        >
          {#snippet yAxis(t: number, yy: number)}
            <g transform={`translate(4 ${yy - 11})`}><MoodFace mood={t as Mood} size={22} set={shape} /></g>
          {/snippet}
        </LineChart>
      {:else}
        <p class="fine">気分の記録がこの月に{MIN_CHART_DAYS}日以上になると、折れ線グラフが出ます（あと{MIN_CHART_DAYS - moodCount}日）。</p>
      {/if}
      {#if sleepCount >= MIN_CHART_DAYS}
        <LineChart
          title="ねむった時間"
          values={sleepSeries}
          min={sleepRange.lo}
          max={sleepRange.hi}
          ticks={sleepRange.ticks}
          tickLabel={(t) => `${t}h`}
          bands={periodDays}
          tooltip={(d, v) => `${monthNum}月${d}日：${formatDuration(Math.round(v * 60))}`}
        />
      {:else}
        <p class="fine">ねた・おきたの両方がある日が{MIN_CHART_DAYS}日以上になると、ねむりのグラフが出ます（あと{MIN_CHART_DAYS - sleepCount}日）。</p>
      {/if}
      {#if periodDays.length && (moodCount >= MIN_CHART_DAYS || sleepCount >= MIN_CHART_DAYS)}
        <p class="chart-legend fine"><span class="swatch" aria-hidden="true"></span>帯は生理の日</p>
      {/if}
      {#if moodCount >= MIN_CHART_DAYS && sleepCount >= MIN_CHART_DAYS}
        <p class="fine">同じ日を上下にそろえて並べています。重なって見えても、理由まではわかりません。</p>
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
