<script lang="ts">
  import { onMount } from 'svelte'
  import {
    addOption,
    BACKUP_FORMAT_VERSION,
    backupFileName,
    clearErrors,
    exportBackup,
    getStorageInfo,
    importBackup,
    logError,
    markExported,
    moveOption,
    onErrorsChanged,
    readErrors,
    requestPersist,
    SCHEMA_VERSION,
    setSetting,
    updateOption,
    watchOptions,
    type ErrorRecord,
    type OptionItem,
    type OptionKind,
    type Settings,
    type StorageInfo,
  } from '../data'
  import Icon from '../components/Icon.svelte'
  import { live } from '../lib/live.svelte'
  import { daysSince, formatBytes, formatDateTime } from '../lib/format'
  import { isStandalone } from '../lib/env'
  import { showToast, ui } from '../lib/ui.svelte'

  let { settings }: { settings: Settings } = $props()

  const buildTime = __BUILD_TIME__
  let storage = $state<StorageInfo | null>(null)
  let busy = $state('')
  let message = $state('')
  let errors = $state<ErrorRecord[]>([])
  let showErrors = $state(false)

  onMount(() => {
    getStorageInfo().then((s) => (storage = s))
    errors = readErrors()
    return onErrorsChanged(() => (errors = readErrors()))
  })

  async function run(label: string, fn: () => Promise<void>) {
    busy = label
    message = ''
    try {
      await fn()
    } catch (e) {
      message = `うまくいきませんでした：${logError(label, e).message}`
    } finally {
      busy = ''
    }
  }

  // ---- バックアップ ----
  async function makeFile(): Promise<File> {
    const bytes = await exportBackup()
    return new File([bytes as Uint8Array<ArrayBuffer>], backupFileName(), { type: 'application/zip' })
  }

  function download(file: File) {
    const url = URL.createObjectURL(file)
    const a = document.createElement('a')
    a.href = url
    a.download = file.name
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  }

  // iPhone は「押した直後」でないと共有シートを開けない（NotAllowedError）。
  // そこで ①ファイルを作る → ②もう一度押して保存先をえらぶ、の2段階にする
  let prepared = $state<File | null>(null)

  const prepareExport = () =>
    run('バックアップの準備', async () => {
      const file = await makeFile()
      if (navigator.canShare?.({ files: [file] })) {
        prepared = file
      } else {
        download(file)
        await markExported()
        message = `ダウンロードしました（${formatBytes(file.size)}）`
      }
    })

  function shareExport() {
    const file = prepared
    if (!file) return
    // await の前に share を呼ぶ（押した直後のうちに）
    navigator.share({ files: [file], title: file.name }).then(
      async () => {
        prepared = null
        await markExported()
        message = `書き出しました（${formatBytes(file.size)}）`
      },
      (e) => {
        if (e instanceof DOMException && e.name === 'AbortError') {
          message = 'やめました。もう一度「保存先をえらぶ」を押せます'
          return
        }
        message = `うまくいきませんでした：${logError('バックアップの共有', e).message}`
      },
    )
  }

  const downloadExport = () =>
    run('バックアップの書き出し', async () => {
      const file = await makeFile()
      download(file)
      await markExported()
      message = `ダウンロードしました（${formatBytes(file.size)}）`
    })

  function pickBackup(e: Event) {
    const input = e.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    run('バックアップの読み込み', async () => {
      const r = await importBackup(new Uint8Array(await file.arrayBuffer()))
      ui.reloadKey++
      message = `読み込みました（${formatDateTime(r.manifest.createdAt)} に書き出したもの）。新しく ${r.added} 日分、新しい内容に更新 ${r.updated} 日分、変わりなし ${r.skipped} 日分。`
    })
  }

  const lastExportDays = $derived(settings.lastExportAt ? daysSince(settings.lastExportAt) : null)

  // ---- 選択肢 ----
  const optionsQ = live(() => watchOptions(), [] as OptionItem[])
  let editKind = $state<OptionKind>('emotion')
  let newLabel = $state('')
  let newValence = $state<-1 | 0 | 1>(0)
  const KINDS: [OptionKind, string][] = [
    ['emotion', '気持ち'],
    ['activity', 'したこと'],
    ['symptom', '生理の症状'],
  ]
  const editing = $derived(optionsQ.value.filter((o) => o.kind === editKind))
  const VALENCE: Record<string, string> = { '1': '明るい', '0': 'ふつう', '-1': 'しんどい' }

  async function add(e: SubmitEvent) {
    e.preventDefault()
    const label = newLabel.trim()
    if (!label) return
    await addOption(editKind, label, editKind === 'emotion' ? newValence : undefined)
    newLabel = ''
    showToast(`「${label}」を足しました`)
  }

  async function rename(o: OptionItem) {
    const label = prompt('新しい名前', o.label)?.trim()
    if (label && label !== o.label) await updateOption(o.id, { label })
  }

  const askPersist = () =>
    run('persist', async () => {
      await requestPersist()
      storage = await getStorageInfo()
    })

  async function copyErrors() {
    const text = [`UA: ${navigator.userAgent}`, `build: ${buildTime}`, ...errors.map((r) => `${r.at} [${r.where}] ${r.message}\n${r.stack ?? ''}`)].join('\n')
    try {
      await navigator.clipboard.writeText(text)
      showToast('エラー記録をコピーしました')
    } catch (e) {
      logError('エラー記録のコピー', e)
    }
  }
</script>

<div class="settings">
  <div class="settings-head">
    <h1 class="page-title">設定</h1>
    <button class="icon-btn" onclick={() => (ui.settingsOpen = false)} aria-label="設定を閉じる"><Icon name="close" /></button>
  </div>

  {#if message}<p class="notice" role="status">{message}</p>{/if}
  {#if busy}<p class="fine" role="status">{busy}をしています…</p>{/if}

  <section>
    <h2>バックアップ</h2>
    <p class="fine">
      記録と写真をまとめて1つのファイルにします。iPhone では「"ファイル"に保存」→ iCloud Drive を選ぶと、PC からも読み込めます。
      {#if lastExportDays != null}<br />最後に書き出したのは {lastExportDays === 0 ? 'きょう' : `${lastExportDays}日前`}です。{/if}
    </p>
    <div class="row">
      {#if prepared}
        <button class="primary" onclick={shareExport}>保存先をえらぶ（{formatBytes(prepared.size)}）</button>
      {:else}
        <button class="primary" onclick={prepareExport} disabled={!!busy}>書き出す</button>
      {/if}
      <button class="soft" onclick={downloadExport} disabled={!!busy}>ダウンロードで書き出す</button>
    </div>
    <label class="soft file">
      ファイルから読み込む
      <input type="file" accept=".zip,application/zip" onchange={pickBackup} disabled={!!busy} />
    </label>
    <p class="fine">同じ日の記録があるときは、あとから書いた方を残します。ファイルには日記の中身が入っているので、人に渡さないでください。</p>
  </section>

  <section>
    <h2>記録のしかた</h2>
    <label class="switch">
      <input type="checkbox" checked={settings.lateNight === 'previous'} onchange={(e) => setSetting('lateNight', e.currentTarget.checked ? 'previous' : 'same')} />
      <span>夜中（0時〜4時）に書いたら、前の日の分にする</span>
    </label>
    <label class="switch">
      <input type="checkbox" checked={settings.showQuestion} onchange={(e) => setSetting('showQuestion', e.currentTarget.checked)} />
      <span>「きょうの問いかけ」を出す</span>
    </label>
    <label class="switch">
      <input type="checkbox" checked={settings.showPeriodOnCalendar} onchange={(e) => setSetting('showPeriodOnCalendar', e.currentTarget.checked)} />
      <span>カレンダーに生理の印を出す</span>
    </label>
  </section>

  <section>
    <h2>えらぶ項目を変える</h2>
    <div class="seg" role="tablist">
      {#each KINDS as [k, label]}
        <button class="chip" class:on={editKind === k} role="tab" aria-selected={editKind === k} onclick={() => (editKind = k)}>{label}</button>
      {/each}
    </div>
    <ul class="opt-list">
      {#each editing as o, i (o.id)}
        <li class:hidden-opt={o.hidden}>
          <button class="opt-name" onclick={() => rename(o)} aria-label={`${o.label}の名前を変える`}>
            {o.label}{#if editKind === 'emotion'}<span class="fine">（{VALENCE[String(o.valence ?? 0)]}）</span>{/if}
          </button>
          <button class="icon-btn small" onclick={() => moveOption(o.id, -1)} disabled={i === 0} aria-label={`${o.label}を上へ`}><Icon name="up" size={18} /></button>
          <button class="icon-btn small" onclick={() => moveOption(o.id, 1)} disabled={i === editing.length - 1} aria-label={`${o.label}を下へ`}><Icon name="down" size={18} /></button>
          <button class="soft small" onclick={() => updateOption(o.id, { hidden: !o.hidden })}>{o.hidden ? '出す' : 'かくす'}</button>
        </li>
      {/each}
    </ul>
    <form class="add-opt" onsubmit={add}>
      <input type="text" bind:value={newLabel} placeholder="新しい項目" aria-label="新しい項目の名前" maxlength="12" />
      {#if editKind === 'emotion'}
        <select bind:value={newValence} aria-label="気持ちの種類">
          <option value={1}>明るい</option>
          <option value={0}>ふつう</option>
          <option value={-1}>しんどい</option>
        </select>
      {/if}
      <button class="soft" type="submit" disabled={!newLabel.trim()}>足す</button>
    </form>
    <p class="fine">かくしても、これまでの記録からは消えません。</p>
  </section>

  <section>
    <h2>保存の状態</h2>
    <dl class="kv">
      <dt>ホーム画面から開いている</dt>
      <dd>{isStandalone() ? 'はい' : 'いいえ（Safari などで開いています）'}</dd>
      <dt>消さないでのお願い（persist）</dt>
      <dd>{storage == null ? '確認中' : storage.persisted == null ? '対応していません' : storage.persisted ? '通っています' : 'まだ通っていません'}</dd>
      <dt>使っている量</dt>
      <dd>{formatBytes(storage?.usage)}（目安の上限 {formatBytes(storage?.quota)}）</dd>
      <dt>版</dt>
      <dd>データ 版{SCHEMA_VERSION}・バックアップ 版{BACKUP_FORMAT_VERSION}・{formatDateTime(buildTime)}</dd>
    </dl>
    {#if storage && !storage.persisted}
      <button class="soft" onclick={askPersist} disabled={!!busy}>もう一度お願いする</button>
    {/if}
  </section>

  <section>
    <h2>このアプリについて</h2>
    <p>日記はこの端末の中だけに保存され、外には送られません。</p>
    <p>このアプリは医療ではありません。診断や治療には使えません。</p>
    <h3>つらいときの相談先</h3>
    <p class="fine">話を聞いてもらえる公的な窓口です。</p>
    <ul class="contacts">
      <li><strong>こころの健康相談統一ダイヤル</strong><br />0570-064-556<span class="fine">（住んでいる地域の窓口につながります。曜日・時間は地域によります。通話料がかかります）</span></li>
      <li><strong>よりそいホットライン</strong><br />0120-279-338<span class="fine">（無料・24時間）</span></li>
      <li><strong>いのちの電話</strong><br />0120-783-556<span class="fine">（無料・毎日16時〜21時、毎月10日は8時〜翌8時）</span></li>
      <li><strong>#いのちSOS</strong><br />0120-061-338<span class="fine">（無料・24時間）</span></li>
    </ul>
    <p class="fine">厚生労働省「まもろうよ こころ」の電話相談のページをもとに 2026年12月10日に確認しました。番号や時間が変わることがあります。</p>
  </section>

  <section>
    <h2>エラー記録（{errors.length}件）</h2>
    <p class="fine">うまく動かないとき、ここに理由が残ります。</p>
    <div class="row">
      <button class="soft" onclick={() => (showErrors = !showErrors)} aria-expanded={showErrors}>{showErrors ? '閉じる' : '見る'}</button>
      <button class="soft" onclick={copyErrors} disabled={errors.length === 0}>コピー</button>
      <button class="soft" onclick={clearErrors} disabled={errors.length === 0}>消す</button>
    </div>
    {#if showErrors}
      <ul class="errors">
        {#each errors as r, i (i)}
          <li><span class="fine">{formatDateTime(r.at)}・{r.where}</span><br />{r.message}</li>
        {:else}
          <li class="fine">エラーはありません</li>
        {/each}
      </ul>
    {/if}
  </section>
</div>
