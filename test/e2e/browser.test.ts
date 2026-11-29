import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { createPage, setup, url } from '@nuxt/test-utils/e2e'
import type { Locator, Page } from 'playwright-core'

/**
 * Real-browser drag tests (Chromium via Playwright), using native mouse input.
 * They cover each engine end to end: engine → adapter → array update → Vue re-render.
 */
describe('browser', async () => {
  await setup({
    rootDir: fileURLToPath(new URL('../fixtures/basic', import.meta.url)),
    browser: true,
  })

  async function open() {
    const problems: string[] = []
    const page = await createPage()
    page.on('console', (msg) => {
      if (msg.type() === 'error' || (msg.type() === 'warning' && /hydration/i.test(msg.text())))
        problems.push(msg.text())
    })
    page.on('pageerror', error => problems.push(error.message))
    await page.goto(url('/'), { waitUntil: 'networkidle' })
    // Engines are created asynchronously after mount.
    await page.waitForTimeout(300)
    return { page, problems }
  }

  /** Drags with real mouse input in small steps, so engines see a realistic stream of events. */
  async function drag(page: Page, source: Locator, target: Locator, edge: 'before' | 'after', hold?: () => Promise<void>) {
    const s = (await source.boundingBox())!
    const t = (await target.boundingBox())!
    const x = s.x + Math.min(20, s.width / 2)
    await page.mouse.move(x, s.y + s.height / 2)
    await page.mouse.down()
    await page.mouse.move(x, s.y + s.height / 2 + 6, { steps: 4 })
    const y = edge === 'before' ? t.y + 4 : t.y + t.height - 4
    // Move at a human pace: engines throttle to animation frames and SortableJS waits for its animations.
    const from = s.y + s.height / 2 + 6
    for (let i = 1; i <= 20; i++) {
      await page.mouse.move(x, from + ((y - from) * i) / 20)
      await page.waitForTimeout(25)
    }
    // Wiggle on the target so the final position is reported after any animation settles.
    for (let i = 0; i < 6; i++) {
      await page.mouse.move(x + (i % 2), y)
      await page.waitForTimeout(40)
    }
    await hold?.()
    await page.mouse.up()
    await page.waitForTimeout(250)
  }

  const text = (page: Page, testId: string) => page.getByTestId(testId).textContent()

  it('useSortable (SortableJS) reorders the bound array', async () => {
    const { page, problems } = await open()
    const items = page.getByTestId('composable').locator('li')
    await drag(page, items.nth(0), items.nth(2), 'after')
    expect(await text(page, 'composable-state')).toBe('beta,gamma,alpha')
    expect(await items.allTextContents()).toEqual(['beta', 'gamma', 'alpha'].map(s => expect.stringContaining(s)))
    expect(problems).toEqual([])
  })

  it('<SortableList> (SortableJS) reorders forward and backward, keeping DOM and data in sync', async () => {
    const { page, problems } = await open()
    const rows = () => page.getByTestId('letters').locator('.letter')
    await drag(page, rows().nth(0), rows().nth(3), 'after')
    expect(await text(page, 'letters-state')).toBe('b,c,d,a,e')
    await drag(page, rows().nth(4), rows().nth(0), 'before')
    expect(await text(page, 'letters-state')).toBe('e,b,c,d,a')
    const dom = (await rows().allTextContents()).map(s => s.trim()).join(',')
    expect(dom).toBe('e,b,c,d,a')
    expect(problems).toEqual([])
  })

  it('<SortableVirtualList> (Pragmatic) shows a drop indicator and reorders', async () => {
    const { page, problems } = await open()
    const list = page.getByTestId('virtual')
    const row = (index: number) => list.locator(`[data-index="${index}"]`)
    let indicatorShown = false
    // Row 2 sits mid-viewport, away from the auto-scroll zones at the container edges.
    await drag(page, row(0), row(2), 'after', async () => {
      indicatorShown = await list.locator('.nuxt-sortable-indicator').isVisible()
    })
    expect(indicatorShown).toBe(true)
    expect(await text(page, 'virtual-state')).toBe('1,2,0,3,4,5,6,7,8,9')
    await expect.poll(() => list.locator('.nuxt-sortable-indicator').count()).toBe(0)
    expect(problems).toEqual([])
  })

  it('<SortableVirtualList> auto-scrolls while dragging near the edge', async () => {
    const { page, problems } = await open()
    const list = page.getByTestId('virtual')
    const box = (await list.boundingBox())!
    const source = (await list.locator('[data-index="0"]').boundingBox())!
    const x = source.x + 20
    await page.mouse.move(x, source.y + source.height / 2)
    await page.mouse.down()
    await page.mouse.move(x, source.y + source.height / 2 + 6, { steps: 4 })
    // Hover near the bottom edge of the scroll container and keep moving so the browser keeps firing drag events.
    for (let i = 0; i < 30; i++) {
      await page.mouse.move(x + (i % 2), box.y + box.height - 6)
      await page.waitForTimeout(30)
    }
    const scrolled = await list.evaluate(el => el.scrollTop)
    await page.mouse.up()
    await page.waitForTimeout(250)
    expect(scrolled).toBeGreaterThan(100)
    const state = (await text(page, 'virtual-state'))!.split(',')
    // Row 0 was dropped far down the list, so it is no longer among the first rows.
    expect(state[0]).toBe('1')
    expect(state).not.toContain('0')
    expect(problems).toEqual([])
  })
})
