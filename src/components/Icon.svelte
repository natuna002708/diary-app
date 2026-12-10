<script lang="ts">
  // 線のアイコン（外部のアイコン集は使わない）
  let { name, size = 24 }: { name: 'today' | 'calendar' | 'review' | 'kisekae' | 'gear' | 'left' | 'right' | 'camera' | 'drop' | 'moon' | 'sun' | 'close' | 'up' | 'down' | 'trash'; size?: number } = $props()
</script>

<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  {#if name === 'today'}
    <path d="M6 3.5h10.5a2 2 0 0 1 2 2V20l-3-2-3 2-3-2-3 2V5.5a2 2 0 0 1 1.5-2Z" /><path d="M9 8.5h6M9 12h4" />
  {:else if name === 'calendar'}
    <rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" />
  {:else if name === 'review'}
    <path d="M4 19.5h16" /><path d="M7 16v-4M12 16V8M17 16v-6" />
  {:else if name === 'kisekae'}
    <path d="M9 4 4.5 6.5 6 11l2-1v10h8V10l2 1 1.5-4.5L15 4a3 3 0 0 1-6 0Z" />
  {:else if name === 'gear'}
    <circle cx="12" cy="12" r="3.2" /><path d="M19.4 13.5a7.6 7.6 0 0 0 0-3l2-1.5-2-3.4-2.3.9a7.5 7.5 0 0 0-2.6-1.5L14 2.5h-4l-.5 2.5a7.5 7.5 0 0 0-2.6 1.5l-2.3-.9-2 3.4 2 1.5a7.6 7.6 0 0 0 0 3l-2 1.5 2 3.4 2.3-.9a7.5 7.5 0 0 0 2.6 1.5l.5 2.5h4l.5-2.5a7.5 7.5 0 0 0 2.6-1.5l2.3.9 2-3.4Z" />
  {:else if name === 'left'}
    <path d="m14.5 5.5-6 6.5 6 6.5" />
  {:else if name === 'right'}
    <path d="m9.5 5.5 6 6.5-6 6.5" />
  {:else if name === 'camera'}
    <path d="M4 8h3l1.6-2.5h6.8L17 8h3v11H4Z" /><circle cx="12" cy="13" r="3.2" />
  {:else if name === 'drop'}
    <path d="M12 3.5s6 6.4 6 10.5a6 6 0 0 1-12 0c0-4.1 6-10.5 6-10.5Z" />
  {:else if name === 'moon'}
    <path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z" />
  {:else if name === 'sun'}
    <circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
  {:else if name === 'close'}
    <path d="m6 6 12 12M18 6 6 18" />
  {:else if name === 'up'}
    <path d="m6 14.5 6-6 6 6" />
  {:else if name === 'down'}
    <path d="m6 9.5 6 6 6-6" />
  {:else if name === 'trash'}
    <path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13" />
  {/if}
</svg>
