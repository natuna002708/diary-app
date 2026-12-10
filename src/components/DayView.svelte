<script lang="ts">
  import type { DayRecord, OptionItem, Photo } from '../data'
  import MoodFace from './MoodFace.svelte'
  import { formatDateJa, formatDuration, sleepMinutes } from '../lib/dates'
  import { MOOD_LABELS, type IconSet } from '../lib/themes'
  import { fullUrl, thumbUrl } from '../lib/photoUrl'

  let {
    date,
    day,
    photos,
    options,
    shape,
  }: { date: string; day: DayRecord | undefined; photos: Photo[]; options: OptionItem[]; shape: IconSet } = $props()

  const label = (id: string) => options.find((o) => o.id === id)?.label
  const names = (ids: string[]) => ids.map(label).filter(Boolean).join('、')
  const FLOW = { light: '少', normal: '普', heavy: '多' }
  const slept = $derived(sleepMinutes(day?.sleep))
  let big = $state<string | null>(null)
</script>

<article class="day-view">
  <h2>{formatDateJa(date)}</h2>
  {#if !day && photos.length === 0}
    <p class="fine">この日の記録はありません。</p>
  {:else}
    {#if day?.mood}
      <p class="dv-mood"><MoodFace mood={day.mood} size={40} set={shape} /><span>{MOOD_LABELS[day.mood]}</span></p>
    {/if}
    <dl>
      {#if day?.emotions.length}<dt>気持ち</dt><dd>{names(day.emotions)}</dd>{/if}
      {#if day?.activities.length}<dt>したこと</dt><dd>{names(day.activities)}</dd>{/if}
      {#if day?.sleep?.bed || day?.sleep?.wake}
        <dt>ねむり</dt>
        <dd>{day.sleep.bed ?? '—'} → {day.sleep.wake ?? '—'}{#if slept != null}（{formatDuration(slept)}）{/if}</dd>
      {/if}
      {#if day?.period}
        <dt>生理</dt>
        <dd>
          {day.period.flow ? `量 ${FLOW[day.period.flow]}` : 'あり'}{#if day.period.symptoms.length}・{names(day.period.symptoms)}{/if}
        </dd>
      {/if}
      {#if day?.goodThings.trim()}<dt>よかったこと</dt><dd class="pre">{day.goodThings}</dd>{/if}
      {#if day?.text.trim()}<dt>日記</dt><dd class="pre">{day.text}</dd>{/if}
    </dl>
    {#if photos.length}
      <ul class="photos">
        {#each photos as p (p.id)}
          <li><button class="photo-open" onclick={() => (big = fullUrl(p))} aria-label="大きく見る"><img src={thumbUrl(p)} alt="" /></button></li>
        {/each}
      </ul>
    {/if}
  {/if}
</article>

{#if big}
  <div class="lightbox" role="dialog" aria-modal="true" aria-label="写真">
    <button class="lightbox-close" onclick={() => (big = null)} aria-label="閉じる">閉じる</button>
    <img src={big} alt="" />
  </div>
{/if}
