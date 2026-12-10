<script lang="ts">
  import type { Snippet } from 'svelte'

  // 1か月分の折れ線。1つのグラフに1つの量だけ（目盛りを2つ持たない）。
  // 生理の日は帯で示し、凡例を添える（色だけに頼らない）。
  let {
    title,
    values,
    min,
    max,
    ticks,
    tickLabel,
    tooltip,
    bands = [],
    bandLabel = '',
    yAxis,
  }: {
    title: string
    /** 1日目から月末までの値。記録のない日は null */
    values: (number | null)[]
    min: number
    max: number
    ticks: number[]
    tickLabel?: (v: number) => string
    tooltip: (day: number, v: number) => string
    /** 帯をつける日（1始まり） */
    bands?: number[]
    bandLabel?: string
    /** 目盛りの代わりに絵を置くとき */
    yAxis?: Snippet<[number, number]>
  } = $props()

  const W = 320
  const H = 150
  const L = 34
  const R = 8
  const T = 10
  const B = 22
  const n = $derived(values.length)
  const x = (i: number) => L + ((W - L - R) * i) / Math.max(1, n - 1)
  const y = (v: number) => T + ((H - T - B) * (max - v)) / (max - min)

  // 記録のない日で線を切る
  const segments = $derived.by(() => {
    const segs: [number, number][][] = []
    let cur: [number, number][] = []
    values.forEach((v, i) => {
      if (v == null) {
        if (cur.length) segs.push(cur)
        cur = []
      } else cur.push([x(i), y(v)])
    })
    if (cur.length) segs.push(cur)
    return segs
  })
  const xTicks = $derived([1, 8, 15, 22, 29].filter((d) => d <= n))
  const bandW = $derived((W - L - R) / Math.max(1, n - 1))

  let active = $state<number | null>(null)
  let svgEl: SVGSVGElement | undefined = $state()

  function pick(e: PointerEvent) {
    if (!svgEl) return
    const rect = svgEl.getBoundingClientRect()
    const px = ((e.clientX - rect.left) / rect.width) * W
    let best: number | null = null
    let dist = Infinity
    values.forEach((v, i) => {
      if (v == null) return
      const d = Math.abs(x(i) - px)
      if (d < dist) {
        dist = d
        best = i
      }
    })
    active = best
  }
</script>

<figure class="chart">
  <figcaption>
    <span class="chart-title">{title}</span>
    {#if active != null && values[active] != null}
      <span class="chart-tip" aria-live="polite">{tooltip(active + 1, values[active] as number)}</span>
    {/if}
  </figcaption>
  <svg
    bind:this={svgEl}
    viewBox={`0 0 ${W} ${H}`}
    role="img"
    aria-label={`${title}の折れ線グラフ`}
    onpointerdown={pick}
    onpointermove={pick}
    onpointerleave={(e) => e.pointerType === 'mouse' && (active = null)}
  >
    {#each bands as d}
      <rect x={x(d - 1) - bandW / 2} y={T} width={bandW} height={H - T - B} class="band" />
    {/each}
    {#each ticks as t}
      <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} class="grid" />
      {#if yAxis}
        {@render yAxis(t, y(t))}
      {:else}
        <text x={L - 6} y={y(t)} class="tick" text-anchor="end" dominant-baseline="middle">{tickLabel ? tickLabel(t) : t}</text>
      {/if}
    {/each}
    {#each xTicks as d}
      <text x={x(d - 1)} y={H - 6} class="tick" text-anchor="middle">{d}</text>
    {/each}
    {#each segments as seg}
      {#if seg.length > 1}
        <polyline points={seg.map((p) => p.join(',')).join(' ')} class="line" />
      {/if}
    {/each}
    {#each values as v, i}
      {#if v != null}
        <circle cx={x(i)} cy={y(v)} r={active === i ? 5 : 3.2} class="dot" class:on={active === i} />
      {/if}
    {/each}
    {#if active != null}
      <line x1={x(active)} x2={x(active)} y1={T} y2={H - B} class="cross" />
    {/if}
  </svg>
  {#if bands.length && bandLabel}
    <p class="chart-legend fine"><span class="swatch" aria-hidden="true"></span>{bandLabel}</p>
  {/if}
</figure>
