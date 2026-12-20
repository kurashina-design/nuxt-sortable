import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { $fetch, fetch, setup } from '@nuxt/test-utils/e2e'

describe('ssr', async () => {
  await setup({
    port: 4580,
    rootDir: fileURLToPath(new URL('../fixtures/basic', import.meta.url)),
  })

  it('server-renders useSortable without errors', async () => {
    const res = await fetch('/')
    expect(res.status).toBe(200)
    const html = await res.text()
    expect(html).toMatch(/<li[^>]*>\s*alpha\s*<\/li>/)
    expect(html).toContain('data-dragging="false"')
  })

  it('server-renders <SortableList> with the slot and custom tags', async () => {
    const html = await $fetch<string>('/')
    expect(html).toMatch(/<ol[^>]*data-testid="component"/)
    // `<!--[-->` / `<!--]-->` are Vue's slot fragment anchors.
    expect(html).toMatch(/<li class="nuxt-sortable-item"[^>]*>(<!--\[-->)?0:alpha(<!--\]-->)?<\/li>/)
    expect(html).toMatch(/<li class="nuxt-sortable-item"[^>]*>(<!--\[-->)?2:gamma(<!--\]-->)?<\/li>/)
  })

  it('server-renders <SortableVirtualList> (the optional engine never runs on the server)', async () => {
    const html = await $fetch<string>('/')
    expect(html).toMatch(/class="nuxt-sortable-virtual"[^>]*data-testid="virtual"|data-testid="virtual"[^>]*class="nuxt-sortable-virtual"/)
    // The full size is reserved so the scrollbar is right before hydration.
    expect(html).toContain('height:40000px')
  })

  it('exposes global defaults through runtimeConfig.public', async () => {
    const html = await $fetch<string>('/')
    expect(html).toMatch(/sortable:\{defaults:\{animation:123\}\}|"sortable":\{"defaults":\{"animation":123\}\}/)
  })

  it('server-renders <SortableVirtualList scroll-target="window"> without a scroll container', async () => {
    const html = await $fetch<string>('/window')
    expect(html).toMatch(/data-testid="window"/)
    expect(html).toContain('height:40000px')
    expect(html).not.toMatch(/data-testid="window"[^>]*overflow/)
  })

  it('server-renders focusable items with instructions when keyboard sorting is on', async () => {
    const html = await $fetch<string>('/keyboard')
    expect(html).toMatch(/class="nuxt-sortable-item"[^>]*tabindex="0"[^>]*aria-description="Press Space or Enter to pick up/)
  })
})
