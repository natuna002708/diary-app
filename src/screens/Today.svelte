<script lang="ts">
  import {
    addPhoto,
    deleteDay,
    deletePhoto,
    getDay,
    logError,
    saveDay,
    setSetting,
    watchAllDays,
    watchDay,
    watchOptions,
    watchPhotos,
    type DayRecord,
    type Flow,
    type Mood,
    type OptionItem,
    type Settings,
  } from '../data'
  import MoodFace from '../components/MoodFace.svelte'
  import Icon from '../components/Icon.svelte'
  import { live } from '../lib/live.svelte'
  import {
    addDays,
    diaryToday,
    formatDuration,
    HALF_HOURS,
    isLateNight,
    sameDayMonthsAgo,
    sleepMinutes,
    toDateKey,
    toTimeString,
  } from '../lib/dates'
  import { cycleInfo, frequentTimes } from '../lib/stats'
  import { questionFor, WRITING_HINTS } from '../lib/questions'
  import { MOOD_LABELS, themeById } from '../lib/themes'
  import { thumbUrl } from '../lib/photoUrl'
  import { openDay, showToast, ui } from '../lib/ui.svelte'

  let { settings }: { settings: Settings } = $props()

  const date = $derived(ui.date)
  const dayQ = live(() => watchDay(date), undefined as DayRecord | undefined)
  const day = $derived(dayQ.value)
  const photosQ = live(() => watchPhotos(date), [])
  const optionsQ = live(() => watchOptions(), [] as OptionItem[])
  const allDaysQ = live(() => watchAllDays(), [] as DayRecord[])

  const shape = $derived(themeById(settings.theme).face)
  const now = new Date()
  const realToday = $derived(diaryToday(now, settings.lateNight))
  const isToday = $derived(date === realToday)

  const visible = (kind: OptionItem['kind'], selected: string[] = []) =>
    optionsQ.value.filter((o) => o.kind === kind && (!o.hidden || selected.includes(o.id)))
  const emotions = $derived(visible('emotion', day?.emotions))
  const emotionGroups = $derived([
    { label: '明るい', items: emotions.filter((o) => o.valence === 1) },
    { label: 'ふつう', items: emotions.filter((o) => !o.valence) },
    { label: 'しんどい', items: emotions.filter((o) => o.valence === -1) },
  ])
  const activities = $derived(visible('activity', day?.activities))
  const symptoms = $derived(visible('symptom', day?.period?.symptoms))

  // ---- 自動保存 ----
  async function save(patch: Parameters<typeof saveDay>[1], msg = '保存しました') {
    try {
      await saveDay(date, patch)
      if (msg) showToast(msg)
    } catch (e) {
      logError('記録の保存', e)
      showToast('保存できませんでした。設定 → エラー記録を見てください')
    }
  }

  function pickMood(m: Mood) {
    save({ mood: day?.mood === m ? undefined : m }, day?.mood === m ? '気分を外しました' : '保存しました')
  }

  function toggle(list: string[] | undefined, id: string): string[] {
    const cur = list ?? []
    return cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]
  }

  // ---- 文章（打つたびに少し待って保存） ----
  let goodThings = $state('')
  let text = $state('')
  let loadedFor = ''
  let timer: ReturnType<typeof setTimeout> | undefined
  let pending: { goodThings?: string; text?: string } = {}

  $effect(() => {
    const key = `${date}#${ui.reloadKey}`
    if (key === loadedFor) return
    flush()
    loadedFor = key
    goodThings = ''
    text = ''
    getDay(date).then((d) => {
      if (loadedFor !== key) return
      goodThings = d?.goodThings ?? ''
      text = d?.text ?? ''
    })
  })

  function queue(field: 'goodThings' | 'text', value: string) {
    pending[field] = value
    clearTimeout(timer)
    timer = setTimeout(flush, 700)
  }

  function flush() {
    clearTimeout(timer)
    if (!loadedFor || Object.keys(pending).length === 0) return
    const target = loadedFor.split('#')[0]
    const patch = pending
    pending = {}
    saveDay(target, patch).then(
      () => showToast('保存しました'),
      (e) => logError('文章の保存', e),
    )
  }

  $effect(() => {
    const onHide = () => document.visibilityState === 'hidden' && flush()
    document.addEventListener('visibilitychange', onHide)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      flush()
    }
  })

  function insertHint(body: string) {
    text = text ? `${text.replace(/\n*$/, '')}\n\n${body}` : body
    queue('text', text)
    showHints = false
  }
  let showHints = $state(false)

  const hardDay = $derived(
    !!day?.emotions.some((id) => optionsQ.value.find((o) => o.id === id)?.valence === -1) && text.trim().length > 0 && !goodThings.trim(),
  )

  // ---- 睡眠 ----
  const bedTimes = $derived(frequentTimes(allDaysQ.value, 'bed'))
  const wakeTimes = $derived(frequentTimes(allDaysQ.value, 'wake'))
  const slept = $derived(sleepMinutes(day?.sleep))

  function setSleep(field: 'bed' | 'wake', value: string) {
    const next = { ...(day?.sleep ?? {}) }
    if (value) next[field] = value
    else delete next[field]
    save({ sleep: next.bed || next.wake ? next : undefined })
  }

  function goToBed() {
    const t = new Date()
    setSetting('pendingBed', `${toDateKey(t)}T${toTimeString(t)}`)
    showToast(`ねた時刻 ${toTimeString(t)} を覚えました。おやすみなさい`)
  }

  async function wakeUp() {
    const t = new Date()
    const wakeDate = toDateKey(t)
    const sleep: { bed?: string; wake: string } = { wake: toTimeString(t) }
    const pb = settings.pendingBed
    if (pb && t.getTime() - new Date(pb).getTime() < 20 * 3600_000) sleep.bed = pb.slice(11, 16)
    try {
      const cur = await getDay(wakeDate)
      await saveDay(wakeDate, { sleep: { ...(cur?.sleep ?? {}), ...sleep } })
      await setSetting('pendingBed', undefined)
      showToast(`おきた時刻 ${sleep.wake} を保存しました`)
    } catch (e) {
      logError('おきた', e)
    }
  }

  function timeOptions(current: string | undefined): string[] {
    return current && !HALF_HOURS.includes(current) ? [current, ...HALF_HOURS] : HALF_HOURS
  }

  // ---- 生理 ----
  const cycle = $derived(cycleInfo(date, allDaysQ.value))
  function togglePeriod() {
    save({ period: day?.period ? undefined : { symptoms: [] } })
  }
  function setFlow(f: Flow) {
    if (!day?.period) return
    save({ period: { ...day.period, flow: day.period.flow === f ? undefined : f } })
  }
  const FLOWS: [Flow, string][] = [
    ['light', '少'],
    ['normal', '普'],
    ['heavy', '多'],
  ]

  // ---- 写真 ----
  let photoProgress = $state('')
  async function pickPhotos(e: Event) {
    const input = e.currentTarget as HTMLInputElement
    const files = Array.from(input.files ?? [])
    input.value = ''
    let ok = 0
    for (const [i, f] of files.entries()) {
      photoProgress = `写真を保存しています（${i + 1}/${files.length}）`
      try {
        await addPhoto(f, date)
        ok++
      } catch (err) {
        logError(`写真の保存（${f.name} / ${f.type || '種類不明'}）`, err)
      }
    }
    photoProgress = ''
    if (ok) await saveDay(date, {}) // 写真だけの日も「記録した日」にする
    showToast(ok === files.length ? `写真を ${ok} 枚保存しました` : `${files.length - ok} 枚は保存できませんでした（設定 → エラー記録）`)
  }
  async function removePhoto(id: string) {
    if (!confirm('この写真を消しますか？')) return
    await deletePhoto(id)
    showToast('写真を消しました')
  }

  // ---- 思い出 ----
  let memory = $state<{ label: string; day: DayRecord } | null>(null)
  $effect(() => {
    const d = date
    memory = null
    const cands: [string, string | null][] = [
      ['1年前のきょう', sameDayMonthsAgo(d, 12)],
      ['先月のきょう', sameDayMonthsAgo(d, 1)],
    ]
    ;(async () => {
      for (const [label, key] of cands) {
        if (!key) continue
        const m = await getDay(key)
        if (m && date === d) {
          memory = { label, day: m }
          return
        }
      }
    })()
  })

  // ---- 深夜の確認（1回だけ） ----
  const askLateNight = $derived(isToday && isLateNight(now) && !settings.lateNightAsked)
  async function answerLateNight(rule: Settings['lateNight']) {
    await setSetting('lateNight', rule)
    await setSetting('lateNightAsked', true)
    if (rule === 'same') ui.date = toDateKey(new Date())
  }

  async function removeDay() {
    if (!confirm('この日の記録と写真をすべて消しますか？')) return
    clearTimeout(timer)
    pending = {}
    await deleteDay(date)
    goodThings = ''
    text = ''
    showToast('この日の記録を消しました')
  }

  const labelOf = (id: string) => optionsQ.value.find((o) => o.id === id)?.label ?? ''
</script>

<div class="today">
  <nav class="date-nav" aria-label="日付">
    <button class="icon-btn" onclick={() => (ui.date = addDays(date, -1))} aria-label="前の日"><Icon name="left" /></button>
    <h1>
      <span class="md">{Number(date.slice(5, 7))}月{Number(date.slice(8, 10))}日</span>
      <span class="wd">{'日月火水木金土'[new Date(date + 'T00:00').getDay()]}曜日</span>
    </h1>
    <button class="icon-btn" onclick={() => (ui.date = addDays(date, 1))} aria-label="次の日" disabled={date >= realToday}><Icon name="right" /></button>
  </nav>
  {#if !isToday}
    <p class="back-today"><button class="link" onclick={() => (ui.date = realToday)}>きょうへ戻る</button></p>
  {/if}

  {#if askLateNight}
    <div class="notice" role="note">
      <p>いまは夜中なので、きのうの分として書きます。</p>
      <div class="row">
        <button class="soft" onclick={() => answerLateNight('previous')}>このままでいい</button>
        <button class="soft" onclick={() => answerLateNight('same')}>きょうの日付にする</button>
      </div>
      <p class="fine">あとで設定から変えられます。</p>
    </div>
  {/if}

  {#if isToday}
    <div class="sleep-quick">
      {#if settings.pendingBed}
        <span class="fine">ねた時刻 {settings.pendingBed.slice(11, 16)}</span>
      {/if}
      <button class="pill" onclick={goToBed}><Icon name="moon" size={18} />ねる</button>
      <button class="pill" onclick={wakeUp}><Icon name="sun" size={18} />おきた</button>
    </div>
  {/if}

  <section class="mood-sheet" aria-labelledby="mood-h">
    <h2 id="mood-h" class="visually-hidden">きょうの気分</h2>
    <div class="moods" role="radiogroup" aria-label="きょうの気分">
      {#each [1, 2, 3, 4, 5] as const as m}
        <button class="mood" class:on={day?.mood === m} role="radio" aria-checked={day?.mood === m} onclick={() => pickMood(m)}>
          <MoodFace mood={m} size={52} {shape} />
          <span>{MOOD_LABELS[m]}</span>
        </button>
      {/each}
    </div>
    {#if settings.showQuestion}
      <p class="question">{questionFor(date)}</p>
    {/if}
  </section>

  <section aria-labelledby="emo-h">
    <h2 id="emo-h">気持ち</h2>
    {#each emotionGroups as g}
      {#if g.items.length}
        <div class="chip-group">
          <span class="group-label">{g.label}</span>
          <div class="chips">
            {#each g.items as o (o.id)}
              <button
                class="chip"
                class:pos={o.valence === 1}
                class:neg={o.valence === -1}
                class:on={day?.emotions.includes(o.id)}
                aria-pressed={day?.emotions.includes(o.id) ?? false}
                onclick={() => save({ emotions: toggle(day?.emotions, o.id) })}>{o.label}</button
              >
            {/each}
          </div>
        </div>
      {/if}
    {/each}
  </section>

  <section aria-labelledby="act-h">
    <h2 id="act-h">したこと</h2>
    <div class="chips">
      {#each activities as o (o.id)}
        <button
          class="chip"
          class:on={day?.activities.includes(o.id)}
          aria-pressed={day?.activities.includes(o.id) ?? false}
          onclick={() => save({ activities: toggle(day?.activities, o.id) })}>{o.label}</button
        >
      {/each}
    </div>
  </section>

  <section aria-labelledby="other-h">
    <h2 id="other-h">からだ</h2>

    <div class="sub">
      <h3>ねむり</h3>
      <div class="sleep-grid">
        <label>
          <span>ねた</span>
          <select value={day?.sleep?.bed ?? ''} onchange={(e) => setSleep('bed', e.currentTarget.value)}>
            <option value="">—</option>
            {#each timeOptions(day?.sleep?.bed) as t}<option value={t}>{t}</option>{/each}
          </select>
        </label>
        <label>
          <span>おきた</span>
          <select value={day?.sleep?.wake ?? ''} onchange={(e) => setSleep('wake', e.currentTarget.value)}>
            <option value="">—</option>
            {#each timeOptions(day?.sleep?.wake) as t}<option value={t}>{t}</option>{/each}
          </select>
        </label>
      </div>
      {#if bedTimes.length || wakeTimes.length}
        <div class="quick-times">
          {#each bedTimes as t}<button class="chip small" onclick={() => setSleep('bed', t)}>ねた {t}</button>{/each}
          {#each wakeTimes as t}<button class="chip small" onclick={() => setSleep('wake', t)}>おきた {t}</button>{/each}
        </div>
      {/if}
      {#if slept != null}
        <p class="result">{formatDuration(slept)} ねむりました</p>
      {/if}
    </div>

    <div class="sub">
      <h3>生理</h3>
      <button class="chip" class:on={!!day?.period} aria-pressed={!!day?.period} onclick={togglePeriod}>
        <Icon name="drop" size={16} />{day?.period ? '生理の日' : '生理の日にする'}
      </button>
      {#if day?.period}
        <div class="seg" role="radiogroup" aria-label="量">
          <span class="group-label">量</span>
          {#each FLOWS as [f, label]}
            <button class="chip" class:on={day.period.flow === f} role="radio" aria-checked={day.period.flow === f} onclick={() => setFlow(f)}>{label}</button>
          {/each}
        </div>
        <div class="chips">
          {#each symptoms as o (o.id)}
            <button
              class="chip"
              class:on={day.period.symptoms.includes(o.id)}
              aria-pressed={day.period.symptoms.includes(o.id)}
              onclick={() => day?.period && save({ period: { ...day.period, symptoms: toggle(day.period.symptoms, o.id) } })}>{o.label}</button
            >
          {/each}
        </div>
      {/if}
      {#if cycle.dayOfCycle != null}
        <p class="result">
          前回の開始から {cycle.dayOfCycle} 日目{#if cycle.range}<br /><span class="fine"
              >これまでの周期 {cycle.range.min === cycle.range.max ? `${cycle.range.min}` : `${cycle.range.min}〜${cycle.range.max}`} 日（{cycle.range.count}回分）</span
            >{/if}
        </p>
      {/if}
    </div>
  </section>

  <section aria-labelledby="good-h">
    <h2 id="good-h"><label for="good">きょうのよかったこと</label></h2>
    <textarea id="good" class="paper" rows="3" placeholder="小さなことでも" bind:value={goodThings} oninput={() => queue('goodThings', goodThings)} onblur={flush}></textarea>
  </section>

  <section aria-labelledby="text-h">
    <div class="head-row">
      <h2 id="text-h"><label for="text">日記</label></h2>
      <button class="link" onclick={() => (showHints = !showHints)} aria-expanded={showHints}>書き出しのヒント</button>
    </div>
    {#if showHints}
      <ul class="hints">
        {#each WRITING_HINTS as h}
          <li><button class="soft" onclick={() => insertHint(h.body)}>{h.title}</button></li>
        {/each}
      </ul>
    {/if}
    <textarea id="text" class="paper ruled" rows="8" placeholder="自由に。空のままでも大丈夫です" bind:value={text} oninput={() => queue('text', text)} onblur={flush}></textarea>
    {#if hardDay}
      <p class="fine gentle">よかったら、上の「よかったこと」にも小さなことを1つ。</p>
    {/if}
  </section>

  <section aria-labelledby="photo-h">
    <h2 id="photo-h">写真</h2>
    {#if photosQ.value.length}
      <ul class="photos">
        {#each photosQ.value as p (p.id)}
          <li>
            <img src={thumbUrl(p)} alt="" />
            <button class="photo-del" onclick={() => removePhoto(p.id)} aria-label="この写真を消す"><Icon name="close" size={16} /></button>
          </li>
        {/each}
      </ul>
    {/if}
    <label class="pill file">
      <Icon name="camera" size={18} />写真をえらぶ
      <input type="file" accept="image/*,.heic,.heif" multiple onchange={pickPhotos} />
    </label>
    {#if photoProgress}<p class="fine" role="status">{photoProgress}</p>{/if}
  </section>

  {#if memory}
    <section class="memory" aria-label={memory.label}>
      <h2>{memory.label}</h2>
      <button class="memory-card" onclick={() => memory && openDay(memory.day.date)}>
        {#if memory.day.mood}<MoodFace mood={memory.day.mood} size={40} {shape} />{/if}
        <span class="memory-text">
          {memory.day.goodThings || memory.day.text || [...memory.day.emotions, ...memory.day.activities].map(labelOf).filter(Boolean).join('・') || 'ひらく'}
        </span>
      </button>
    </section>
  {/if}

  {#if day}
    <p class="danger-zone"><button class="link danger" onclick={removeDay}><Icon name="trash" size={16} />この日の記録を消す</button></p>
  {/if}
</div>
