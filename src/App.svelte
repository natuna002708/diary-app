<script lang="ts">
  import { onMount } from 'svelte'
  import {
    addNote,
    addPhoto,
    BACKUP_FORMAT_VERSION,
    backupFileName,
    clearErrors,
    deleteNote,
    deletePhoto,
    exportBackup,
    getStorageInfo,
    importBackup,
    listNotes,
    listPhotos,
    logError,
    onErrorsChanged,
    readErrors,
    requestPersist,
    SCHEMA_VERSION,
    type ErrorRecord,
    type Note,
    type Photo,
    type StorageInfo,
  } from './data'
  import { isStandalone } from './lib/env'
  import { daysSince, formatBytes, formatDateTime } from './lib/format'

  const buildTime = __BUILD_TIME__

  let standalone = $state(false)
  let storage = $state<StorageInfo | null>(null)
  let persistAsked = $state<string>('')
  let notes = $state<Note[]>([])
  let photos = $state<Photo[]>([])
  let thumbUrls = $state<Record<string, string>>({})
  let noteText = $state('')
  let busy = $state('')
  let message = $state('')
  let errors = $state<ErrorRecord[]>([])
  let showErrors = $state(false)

  async function run(label: string, fn: () => Promise<void>) {
    busy = label
    message = ''
    try {
      await fn()
    } catch (e) {
      const rec = logError(label, e)
      message = `うまくいきませんでした：${rec.message}`
    } finally {
      busy = ''
    }
  }

  async function refreshStorage() {
    storage = await getStorageInfo()
  }

  async function refreshNotes() {
    notes = await listNotes()
  }

  async function refreshPhotos() {
    photos = await listPhotos()
    const next: Record<string, string> = {}
    for (const p of photos) {
      next[p.id] = thumbUrls[p.id] ?? URL.createObjectURL(new Blob([p.thumbData], { type: p.type }))
    }
    for (const [id, url] of Object.entries(thumbUrls)) if (!next[id]) URL.revokeObjectURL(url)
    thumbUrls = next
  }

  async function refreshAll() {
    await Promise.all([refreshStorage(), refreshNotes(), refreshPhotos()])
  }

  onMount(() => {
    standalone = isStandalone()
    errors = readErrors()
    const off = onErrorsChanged(() => (errors = readErrors()))
    run('起動', async () => {
      // 起動時に「消さないで」をお願いする（decisions/0002）
      const r = await requestPersist()
      persistAsked = r === null ? 'このブラウザは対応していません' : r ? 'OK（許可された）' : 'まだ許可されていない'
      await refreshAll()
    })
    return off
  })

  function saveNote(e: SubmitEvent) {
    e.preventDefault()
    const text = noteText.trim()
    if (!text) return
    run('記録の保存', async () => {
      await addNote(text)
      noteText = ''
      await Promise.all([refreshNotes(), refreshStorage()])
      message = '保存しました'
    })
  }

  function removeNote(id: string) {
    run('記録の削除', async () => {
      await deleteNote(id)
      await refreshNotes()
    })
  }

  function pickPhotos(e: Event) {
    const input = e.currentTarget as HTMLInputElement
    const files = Array.from(input.files ?? [])
    input.value = ''
    if (files.length === 0) return
    run('写真の保存', async () => {
      let ok = 0
      for (const f of files) {
        try {
          await addPhoto(f)
          ok++
        } catch (err) {
          logError(`写真の保存（${f.name} / ${f.type || '種類不明'}）`, err)
        }
      }
      await Promise.all([refreshPhotos(), refreshStorage()])
      message = `写真 ${ok} 枚を保存しました` + (ok < files.length ? `（${files.length - ok} 枚は失敗。エラー記録を見てください）` : '')
    })
  }

  function removePhoto(id: string) {
    run('写真の削除', async () => {
      await deletePhoto(id)
      await refreshPhotos()
    })
  }

  async function makeBackupFile(): Promise<File> {
    const bytes = await exportBackup()
    return new File([bytes as Uint8Array<ArrayBuffer>], backupFileName(), { type: 'application/zip' })
  }

  function shareBackup() {
    run('バックアップの書き出し（共有）', async () => {
      const file = await makeBackupFile()
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: file.name })
          message = `書き出しました（${formatBytes(file.size)}）`
        } catch (e) {
          if (e instanceof DOMException && e.name === 'AbortError') {
            message = '書き出しをやめました'
            return
          }
          throw e
        }
      } else {
        download(file)
        message = `この端末は共有に対応していないので、ダウンロードしました（${formatBytes(file.size)}）`
      }
    })
  }

  function downloadBackup() {
    run('バックアップの書き出し（ダウンロード）', async () => {
      const file = await makeBackupFile()
      download(file)
      message = `ダウンロードしました（${formatBytes(file.size)}）`
    })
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

  function pickBackup(e: Event) {
    const input = e.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    run('バックアップの読み込み', async () => {
      const r = await importBackup(new Uint8Array(await file.arrayBuffer()))
      await refreshAll()
      message =
        `読み込みました（${formatDateTime(r.manifest.createdAt)} 作成・形式 版${r.manifest.formatVersion}）：` +
        `新しく ${r.added} 件、更新 ${r.updated} 件、同じだったもの ${r.skipped} 件`
    })
  }

  function askPersist() {
    run('persist() のお願い', async () => {
      const r = await requestPersist()
      persistAsked = r === null ? 'このブラウザは対応していません' : r ? 'OK（許可された）' : 'まだ許可されていない'
      await refreshStorage()
    })
  }

  function testError() {
    logError('テスト', new Error('これはエラー記録のテストです'))
  }

  async function copyErrors() {
    const text = [`UA: ${navigator.userAgent}`, `build: ${buildTime}`, ...errors.map((r) => `${r.at} [${r.where}] ${r.message}\n${r.stack ?? ''}`)].join('\n')
    try {
      await navigator.clipboard.writeText(text)
      message = 'エラー記録をコピーしました'
    } catch (e) {
      logError('エラー記録のコピー', e)
    }
  }
</script>

<main>
  <header>
    <h1>日記アプリ 試作</h1>
    <p class="sub">iPhone での保存の確かめ用。記録はこの端末の中だけに保存され、外には送られません。</p>
  </header>

  {#if message}
    <p class="message" role="status">{message}</p>
  {/if}
  {#if busy}
    <p class="busy" role="status">{busy}中…</p>
  {/if}

  <section>
    <h2>① 開き方と保存の状態</h2>
    <dl>
      <dt>ホーム画面から開いている？</dt>
      <dd class={standalone ? 'ok' : 'warn'}>{standalone ? 'はい（ホーム画面アプリ）' : 'いいえ（ブラウザで開いている）'}</dd>
      <dt>起動時の persist() の結果</dt>
      <dd>{persistAsked || '確認中…'}</dd>
      <dt>persisted()（消さないで、が効いている？）</dt>
      <dd class={storage?.persisted ? 'ok' : 'warn'}>
        {storage == null ? '確認中…' : storage.persisted == null ? '不明（対応していない）' : storage.persisted ? 'はい' : 'いいえ'}
      </dd>
      <dt>使用量 / 上限の目安（estimate()）</dt>
      <dd>{formatBytes(storage?.usage)} / {formatBytes(storage?.quota)}</dd>
      <dt>アプリの版</dt>
      <dd>データ形式 版{SCHEMA_VERSION}・バックアップ形式 版{BACKUP_FORMAT_VERSION}・{formatDateTime(buildTime)} 作成</dd>
    </dl>
    <div class="row">
      <button onclick={askPersist} disabled={!!busy}>もう一度 persist() をお願いする</button>
      <button onclick={() => run('更新', refreshAll)} disabled={!!busy}>表示を更新</button>
    </div>
  </section>

  <section>
    <h2>② テキストの記録（{notes.length} 件）</h2>
    <form onsubmit={saveNote}>
      <textarea bind:value={noteText} rows="3" placeholder="なにか書いて保存してみてください"></textarea>
      <button type="submit" disabled={!!busy || !noteText.trim()}>保存する</button>
    </form>
    <ul class="notes">
      {#each notes as n (n.id)}
        <li>
          <div class="meta">
            {formatDateTime(n.createdAt)} に保存（{daysSince(n.createdAt)} 日前）
            <button class="small" onclick={() => removeNote(n.id)} disabled={!!busy}>削除</button>
          </div>
          <div class="text">{n.text}</div>
        </li>
      {:else}
        <li class="empty">まだ記録はありません</li>
      {/each}
    </ul>
  </section>

  <section>
    <h2>③ 写真（{photos.length} 枚）</h2>
    <p class="hint">長辺 1600px の JPEG に縮小して保存します。元の写真は保存しません。</p>
    <label class="file-button">
      写真を選ぶ
      <input type="file" accept="image/*,.heic,.heif" multiple onchange={pickPhotos} disabled={!!busy} />
    </label>
    <ul class="photos">
      {#each photos as p (p.id)}
        <li>
          {#if thumbUrls[p.id]}<img src={thumbUrls[p.id]} alt={p.originalName} />{/if}
          <div class="meta">
            <div>{p.originalName}</div>
            <div>元：{p.originalType || '種類不明'}・{formatBytes(p.originalSize)}</div>
            <div>縮小後：{p.width}×{p.height}・{formatBytes(p.data.byteLength)}（一覧用 {formatBytes(p.thumbData.byteLength)}）</div>
            <div>{formatDateTime(p.createdAt)} に保存（{daysSince(p.createdAt)} 日前）</div>
            <button class="small" onclick={() => removePhoto(p.id)} disabled={!!busy}>削除</button>
          </div>
        </li>
      {:else}
        <li class="empty">まだ写真はありません</li>
      {/each}
    </ul>
  </section>

  <section>
    <h2>④ バックアップ</h2>
    <p class="hint">記録と写真をまとめて zip ファイル1つにします（形式 版{BACKUP_FORMAT_VERSION}）。iPhone では「ファイルに保存」→ iCloud Drive を選べます。</p>
    <div class="row">
      <button onclick={shareBackup} disabled={!!busy}>書き出す（共有）</button>
      <button onclick={downloadBackup} disabled={!!busy}>書き出す（ダウンロード）</button>
    </div>
    <label class="file-button">
      バックアップを読み込む
      <input type="file" accept=".zip,application/zip" onchange={pickBackup} disabled={!!busy} />
    </label>
    <p class="hint">同じ記録があれば、更新日時が新しい方を残します。</p>
  </section>

  <section>
    <h2>⑤ エラー記録（{errors.length} 件）</h2>
    <div class="row">
      <button onclick={() => (showErrors = !showErrors)}>{showErrors ? '閉じる' : '見る'}</button>
      <button onclick={copyErrors} disabled={errors.length === 0}>コピー</button>
      <button onclick={testError}>テスト用のエラーを記録</button>
      <button onclick={clearErrors} disabled={errors.length === 0}>消す</button>
    </div>
    {#if showErrors}
      <p class="hint ua">{navigator.userAgent}</p>
      <ul class="errors">
        {#each errors as r, i (i)}
          <li>
            <div class="meta">{formatDateTime(r.at)}・{r.where}</div>
            <div>{r.message}</div>
            {#if r.stack}<pre>{r.stack}</pre>{/if}
          </li>
        {:else}
          <li class="empty">エラーはありません</li>
        {/each}
      </ul>
    {/if}
  </section>
</main>
