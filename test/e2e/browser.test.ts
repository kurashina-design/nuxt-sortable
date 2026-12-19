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
    port: 4560,
    rootDir: fileURLToPath(new URL('../fixtures/basic', import.meta.url)),
    browser: true,
    browserOptions: { type: 'chromium', launch: process.env.TEST_CHROME ? { channel: 'chrome' } : {} },
  })

  async function open(path = '/') {
    const problems: string[] = []
    const page = await createPage()
    page.on('console', (msg) => {
      if (msg.type() === 'error' || (msg.type() === 'warning' && /hydration/i.test(msg.text())))
        problems.push(msg.text())
    })
    page.on('pageerror', error => problems.push(error.message))
    await page.goto(url(path), { waitUntil: 'networkidle' })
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

  /** Drags from the middle of `source` to a point, moving along both axes at a human pace. */
  async function dragToPoint(page: Page, source: Locator, to: { x: number, y: number }, hold?: () => Promise<void>) {
    const s = (await source.boundingBox())!
    const from = { x: s.x + Math.min(20, s.width / 2), y: s.y + s.height / 2 }
    await page.mouse.move(from.x, from.y)
    await page.mouse.down()
    await page.mouse.move(from.x + 3, from.y + 3, { steps: 4 })
    for (let i = 1; i <= 20; i++) {
      await page.mouse.move(from.x + ((to.x - from.x) * i) / 20, from.y + ((to.y - from.y) * i) / 20)
      await page.waitForTimeout(25)
    }
    for (let i = 0; i < 6; i++) {
      await page.mouse.move(to.x + (i % 2), to.y)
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

  it('<SortableVirtualList> auto-scrolls while dragging near the edge and drops at the indicated position', async () => {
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
    // Leave the auto-scroll zone, let the indicator settle, and remember where it points.
    for (let i = 0; i < 8; i++) {
      await page.mouse.move(x + (i % 2), box.y + box.height / 2 + 5)
      await page.waitForTimeout(40)
    }
    const indicated = await list.locator('.nuxt-sortable-indicator').evaluate(el => ({
      index: Number(el.parentElement!.dataset.index),
      edge: el.getAttribute('data-edge'),
    }))
    await page.mouse.up()
    await page.waitForTimeout(250)
    expect(scrolled).toBeGreaterThan(100)
    // Row 0 moves forward: "after row i" lands at i, "before row i" at i - 1.
    const expected = indicated.edge === 'after' ? indicated.index : indicated.index - 1
    expect(Number(await text(page, 'virtual-zero'))).toBe(expected)
    expect(problems).toEqual([])
  })

  it('<SortableVirtualList> drops after the last item when released in the empty space below it', async () => {
    const { page, problems } = await open('/virtual')
    const list = page.getByTestId('short')
    const box = (await list.boundingBox())!
    const last = (await list.locator('[data-index="2"]').boundingBox())!
    let indicatorShown = false
    await dragToPoint(page, list.locator('[data-index="0"]'), { x: box.x + 20, y: last.y + last.height + 60 }, async () => {
      indicatorShown = await list.locator('[data-index="2"] .nuxt-sortable-indicator[data-edge="after"]').isVisible()
    })
    expect(indicatorShown).toBe(true)
    expect(await text(page, 'short-state')).toBe('b,c,a')
    expect(problems).toEqual([])
  })

  it('<SortableVirtualList> does not change the order when dropped outside the list', async () => {
    const { page, problems } = await open('/virtual')
    const list = page.getByTestId('short')
    const state = (await page.getByTestId('short-state').boundingBox())!
    await dragToPoint(page, list.locator('[data-index="0"]'), { x: state.x + 20, y: state.y + state.height + 40 })
    expect(await text(page, 'short-state')).toBe('a,b,c')
    expect(problems).toEqual([])
  })

  it('<SortableVirtualList> keeps rows of different heights in place after a reorder', async () => {
    const { page, problems } = await open('/virtual')
    const list = page.getByTestId('sized')
    const row = (index: number) => list.locator(`[data-index="${index}"]`)
    await dragToPoint(page, row(0), await row(2).boundingBox().then(b => ({ x: b!.x + 20, y: b!.y + b!.height - 4 })))
    expect(await text(page, 'sized-state')).toBe('1,2,0,3,4')
    await page.waitForTimeout(100)
    // Each row starts where the previous one ends: no gaps or overlaps after re-measuring.
    const boxes = await Promise.all([0, 1, 2, 3, 4].map(i => row(i).boundingBox()))
    for (let i = 1; i < boxes.length; i++)
      expect(Math.abs(boxes[i]!.y - (boxes[i - 1]!.y + boxes[i - 1]!.height))).toBeLessThanOrEqual(1)
    expect(boxes.map(b => Math.round(b!.height))).toEqual([50, 70, 30, 30, 50])
    expect(problems).toEqual([])
  })

  it('<SortableVirtualList> reorders on the horizontal axis', async () => {
    const { page, problems } = await open('/virtual')
    const list = page.getByTestId('horizontal')
    const target = (await list.locator('[data-index="2"]').boundingBox())!
    await dragToPoint(page, list.locator('[data-index="0"]'), { x: target.x + target.width - 4, y: target.y + target.height / 2 })
    expect(await text(page, 'horizontal-state')).toBe('1,2,0,3,4')
    expect(problems).toEqual([])
  })

  it('<SortableVirtualList> move() scrolls to the moved item and keeps the focus on it', async () => {
    const { page, problems } = await open('/virtual')
    const list = page.getByTestId('focus')
    await list.locator('[data-index="0"] .to-end').focus()
    await page.keyboard.press('Enter')
    expect(await text(page, 'focus-state')).toBe('row-0')
    await expect.poll(() => list.evaluate(el => el.scrollTop)).toBeGreaterThan(1000)
    const focused = await page.evaluate(() => {
      const el = document.activeElement
      return { button: el?.classList.contains('to-end'), row: el?.closest('[data-index]')?.textContent?.trim() }
    })
    expect(focused).toEqual({ button: true, row: expect.stringContaining('row-0') })
    expect(problems).toEqual([])
  })

  it('<SortableVirtualList> keeps the focused row rendered while it is scrolled out of view', async () => {
    const { page, problems } = await open('/virtual')
    const list = page.getByTestId('focus')
    await list.locator('[data-index="1"] .to-end').focus()
    await list.evaluate((el) => {
      el.scrollTop = 8000
    })
    await page.waitForTimeout(200)
    const focused = await page.evaluate(() => document.activeElement?.closest('[data-index]')?.getAttribute('data-index'))
    expect(focused).toBe('1')
    expect(problems).toEqual([])
  })

  it('<SortableVirtualList scroll-target="window"> renders rows below the content above it and follows the page scroll', async () => {
    const { page, problems } = await open('/window')
    const list = page.getByTestId('window')
    const first = (await list.locator('[data-index="0"]').boundingBox())!
    expect(Math.round(first.y)).toBe(300 + 8) // header + body margin
    expect(await list.evaluate(el => getComputedStyle(el).overflow)).toBe('visible')
    await page.evaluate(() => window.scrollTo(0, 300 + 8 + 500 * 40))
    await page.waitForTimeout(200)
    const row = (await list.locator('[data-index="500"]').boundingBox())!
    expect(Math.abs(row.y)).toBeLessThanOrEqual(1)
    expect(problems).toEqual([])
  })

  it('<SortableVirtualList scroll-target="window"> reorders and auto-scrolls the window', async () => {
    const { page, problems } = await open('/window')
    const list = page.getByTestId('window')
    const row = (index: number) => list.locator(`[data-index="${index}"]`)
    await drag(page, row(0), row(2), 'after')
    expect(await text(page, 'window-state')).toBe('1,2,0,3,4')

    const viewport = page.viewportSize()!
    const source = (await row(3).boundingBox())!
    await page.mouse.move(source.x + 20, source.y + 20)
    await page.mouse.down()
    await page.mouse.move(source.x + 20, source.y + 26, { steps: 4 })
    for (let i = 0; i < 30; i++) {
      await page.mouse.move(source.x + 20 + (i % 2), viewport.height - 4)
      await page.waitForTimeout(30)
    }
    const scrolled = await page.evaluate(() => window.scrollY)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    expect(scrolled).toBeGreaterThan(100)
    expect(problems).toEqual([])
  })

  const focusedText = (page: Page) => page.evaluate(() => document.activeElement?.textContent?.trim())

  it('<SortableList keyboard> sorts with Space, the arrow keys and Enter, keeping the focus', async () => {
    const { page, problems } = await open('/keyboard')
    const list = page.getByTestId('kb-list')
    await page.keyboard.press('Tab')
    expect(await focusedText(page)).toBe('a')
    expect(await list.locator('.nuxt-sortable-item').first().getAttribute('aria-description')).toContain('Space or Enter')
    await page.keyboard.press('Space')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    expect(await text(page, 'kb-list-state')).toBe('b,c,a,d')
    expect(await focusedText(page)).toBe('a')
    await page.keyboard.press('Enter')
    expect(await text(page, 'kb-list-state')).toBe('b,c,a,d')
    expect(await page.locator('.nuxt-sortable-live-region').textContent()).toContain('Dropped at position 3 of 4')

    // Escape restores the order.
    await page.keyboard.press('Space')
    await page.keyboard.press('Home')
    expect(await text(page, 'kb-list-state')).toBe('a,b,c,d')
    await page.keyboard.press('Escape')
    expect(await text(page, 'kb-list-state')).toBe('b,c,a,d')
    expect(await focusedText(page)).toBe('a')
    expect(problems).toEqual([])
  })

  it('<SortableVirtualList keyboard> moves to the end, scrolling and keeping the focus', async () => {
    const { page, problems } = await open('/keyboard')
    const list = page.getByTestId('kb-virtual')
    await list.locator('[data-index="0"]').focus()
    await page.keyboard.press('Enter')
    await page.keyboard.press('End')
    await page.keyboard.press('Enter')
    expect(await text(page, 'kb-virtual-state')).toBe('row-0')
    await expect.poll(() => list.evaluate(el => el.scrollTop)).toBeGreaterThan(1000)
    expect(await focusedText(page)).toBe('row-0')
    expect(problems).toEqual([])
  })

  it('<SortableVirtualList scroll-target="window" keyboard> shows the moved item, not the bottom of the page', async () => {
    const { page, problems } = await open('/window')
    const list = page.getByTestId('window')
    await list.locator('[data-index="0"]').focus()
    await page.keyboard.press('Space')
    await page.keyboard.press('End')
    await page.keyboard.press('Space')
    await page.waitForTimeout(300)
    const focused = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement
      const rect = el.getBoundingClientRect()
      return { index: el.dataset.index, text: el.textContent?.trim(), top: rect.top, bottom: rect.bottom, viewport: window.innerHeight }
    })
    expect(focused).toMatchObject({ index: '999', text: 'row-0' })
    expect(focused.top).toBeGreaterThanOrEqual(0)
    expect(focused.bottom).toBeLessThanOrEqual(focused.viewport + 1)
    expect(problems).toEqual([])
  })

  it('<SortableVirtualList :columns> lays out rows of items, as tall as their tallest item', async () => {
    const { page, problems } = await open('/grid')
    const list = page.getByTestId('grid')
    const box = (i: number) => list.locator(`[data-index="${i}"]`).boundingBox().then(b => b!)
    const row0 = await Promise.all([0, 1, 2, 3].map(box))
    const row1 = await Promise.all([4, 5].map(box))
    expect(new Set(row0.map(b => Math.round(b.y))).size).toBe(1)
    expect(row0.map(b => Math.round(b.width))).toEqual([104, 104, 104, 104]) // (440 - 3 * 8) / 4
    expect(Math.round(row0[1]!.x - row0[0]!.x)).toBe(112) // width + gap
    // Row 0 holds heights 40, 50, 60, 40: row 1 starts 60 + 8 below it.
    expect(Math.round(row1[0]!.y - row0[0]!.y)).toBe(68)
    expect(Math.round(row1[1]!.x - row1[0]!.x)).toBe(112)
    expect(problems).toEqual([])
  })

  it('<SortableVirtualList :columns> reorders with the left and right edges', async () => {
    const { page, problems } = await open('/grid')
    const list = page.getByTestId('grid')
    const target = (await list.locator('[data-index="2"]').boundingBox())!
    let vertical = false
    await dragToPoint(page, list.locator('[data-index="0"]'), { x: target.x + target.width - 6, y: target.y + 10 }, async () => {
      const size = await list.locator('.nuxt-sortable-indicator').boundingBox()
      vertical = !!size && size.height > size.width
    })
    expect(vertical).toBe(true)
    expect(await text(page, 'grid-state')).toBe('1,2,0,3,4,5,6,7')
    expect(problems).toEqual([])
  })

  it('<SortableVirtualList :columns keyboard> moves by a row with up/down and by one with left/right', async () => {
    const { page, problems } = await open('/grid')
    const list = page.getByTestId('grid')
    await list.locator('[data-index="0"]').focus()
    await page.keyboard.press('Space')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Space')
    expect(await text(page, 'grid-state')).toBe('1,2,3,4,5,0,6,7')
    expect(await page.evaluate(() => document.activeElement?.getAttribute('data-index'))).toBe('5')
    expect(problems).toEqual([])
  })

  it.each([
    ['regular', false],
    ['virtual', false],
    ['regular', true],
    ['virtual', true],
  ])('uses the same grid coordinates, drag and keyboard rules (%s, horizontal=%s)', async (kind, horizontal) => {
    const { page, problems } = await open(`/shared-grid?kind=${kind}&grid=1${horizontal ? '&axis=horizontal' : ''}`)
    const rows = page.getByTestId('list').locator('.nuxt-sortable-item')
    const origin = (await rows.first().boundingBox())!
    const layout = await Promise.all([0, 1, 2, 3, 4].map(async (i) => {
      const box = (await rows.nth(i).boundingBox())!
      return horizontal
        ? [Math.round(box.y - origin.y), Math.round(box.x - origin.x), Math.round(box.height)]
        : [Math.round(box.x - origin.x), Math.round(box.y - origin.y), Math.round(box.width)]
    }))
    const size = horizontal ? 69 : 104
    const step = size + 8
    expect(layout).toEqual([[0, 0, size], [step, 0, size], [step * 2, 0, size], [step * 3, 0, size], [0, 68, size]])
    const target = (await rows.nth(2).boundingBox())!
    await dragToPoint(page, rows.first(), horizontal
      ? { x: target.x + 18, y: target.y + target.height - 6 }
      : { x: target.x + target.width - 6, y: target.y + 18 })
    expect(await text(page, 'grid-data')).toBe('1,2,0,3,4,5,6,7')
    await page.getByTestId('columns').click()
    const nextRow = (await rows.nth(2).boundingBox())!
    expect(Math.round(nextRow.x - origin.x)).toBe(horizontal ? 68 : 0)
    expect(Math.round(nextRow.y - origin.y)).toBe(horizontal ? 0 : 68)
    await rows.first().focus()
    for (const key of ['Space', ...(horizontal ? ['ArrowRight', 'ArrowDown'] : ['ArrowDown', 'ArrowRight']), 'Space'])
      await page.keyboard.press(key)
    expect(await text(page, 'grid-data')).toBe('2,0,3,1,4,5,6,7')
    const across = (await rows.nth(5).boundingBox())!
    await dragToPoint(page, rows.first(), horizontal
      ? { x: across.x + 18, y: across.y + across.height - 6 }
      : { x: across.x + across.width - 6, y: across.y + 18 }, async () => {
      if (kind === 'virtual') {
        const parent = page.getByTestId('list').locator('.nuxt-sortable-indicator').locator('..')
        expect.soft(await parent.getAttribute('data-index', { timeout: 1000 })).toBe('5')
      }
    })
    expect(await text(page, 'grid-data')).toBe('0,3,1,4,5,2,6,7')
    expect(problems).toEqual([])
  })

  it.each([
    ['regular', undefined],
    ['virtual', undefined],
    ['regular', 'horizontal'],
    ['virtual', 'horizontal'],
  ])('only accepts arrow keys on the list axis (%s, %s)', async (kind, axis) => {
    const { page, problems } = await open(`/shared-grid?kind=${kind}${axis ? `&axis=${axis}` : ''}`)
    await page.getByTestId('list').locator('.nuxt-sortable-item').first().focus()
    await page.keyboard.press('Space')
    await page.keyboard.press(axis ? 'ArrowDown' : 'ArrowRight')
    expect(await text(page, 'grid-data')).toBe('0,1,2,3,4,5,6,7')
    await page.keyboard.press(axis ? 'ArrowRight' : 'ArrowDown')
    await page.keyboard.press('Space')
    expect(await text(page, 'grid-data')).toBe('1,0,2,3,4,5,6,7')
    expect(problems).toEqual([])
  })

  /** Records what the engines pass to the browser's setDragImage. */
  async function recordDragImages(page: Page) {
    await page.evaluate(() => {
      const calls: unknown[] = []
      ;(window as unknown as { dragImages: unknown[] }).dragImages = calls
      const original = DataTransfer.prototype.setDragImage
      DataTransfer.prototype.setDragImage = function (element, x, y) {
        const rect = element.getBoundingClientRect()
        calls.push({ className: element.className, text: element.textContent?.trim(), x, y, top: rect.top, width: rect.width })
        return original.call(this, element, x, y)
      }
    })
    return () => page.evaluate(() => (window as unknown as { dragImages: unknown[] }).dragImages)
  }

  it('<SortableList #preview> uses the slot as the drag image', async () => {
    const { page, problems } = await open('/preview')
    const images = await recordDragImages(page)
    const rows = page.getByTestId('preview-list').locator('.nuxt-sortable-item')
    const listWidth = (await rows.nth(1).boundingBox())!.width
    await drag(page, rows.nth(1), rows.nth(3), 'after')
    expect(await text(page, 'preview-list-state')).toBe('a,c,d,b')
    const [image] = await images() as { className: string, text: string, y: number, top: number, width: number }[]
    // Shown in the viewport while the browser takes the snapshot, held where the item was pressed (clamped).
    expect(image).toMatchObject({ className: 'nuxt-sortable-preview', text: 'Moving b from 1', top: 0, y: 20 })
    expect(Math.round(image!.width)).toBe(Math.round(listWidth))
    // Back off screen afterwards.
    const top = await page.locator('.nuxt-sortable-preview').first().evaluate(el => el.getBoundingClientRect().top)
    expect(top).toBeLessThan(-1000)
    expect(problems).toEqual([])
  })

  it('<SortableVirtualList #preview> uses the slot as the drag image', async () => {
    const { page, problems } = await open('/preview')
    const images = await recordDragImages(page)
    const list = page.getByTestId('preview-virtual')
    await drag(page, list.locator('[data-index="0"]'), list.locator('[data-index="2"]'), 'after')
    expect(await text(page, 'preview-virtual-state')).toBe('1,2,0,3')
    const [image] = await images() as { className: string, text: string }[]
    expect(image).toMatchObject({ className: 'nuxt-sortable-preview', text: 'Moving row-0' })
    expect(problems).toEqual([])
  })

  /** A point in the lower (or upper) part of an element, for drops between lists. */
  async function pointIn(locator: Locator, part: 'top' | 'bottom' | 'middle' = 'middle') {
    const box = (await locator.boundingBox())!
    const y = part === 'top' ? box.y + 6 : part === 'bottom' ? box.y + box.height - 6 : box.y + box.height / 2
    return { x: box.x + box.width / 2, y }
  }

  /** The texts of the item elements in a list, to check the DOM matches the arrays. */
  const domItems = (page: Page, testId: string) =>
    page.getByTestId(testId).locator(':scope > .nuxt-sortable-item').allTextContents().then(t => t.map(s => s.trim()).join(','))

  it('<SortableList group> moves an item to another list and reports send and receive', async () => {
    const { page, problems } = await open('/transfer')
    const todo = page.getByTestId('todo').locator('.nuxt-sortable-item')
    const done = page.getByTestId('done').locator('.nuxt-sortable-item')
    await dragToPoint(page, todo.nth(0), await pointIn(done.nth(0), 'bottom'))
    expect(await text(page, 'state')).toBe('p1,p2|b,c|x,a,y,z|')
    expect((await text(page, 'log'))!.split('\n')).toEqual(['send:a:todo>done:0>1', 'receive:a:todo>done:0>1'])
    expect(await domItems(page, 'todo')).toBe('b,c')
    expect(await domItems(page, 'done')).toBe('x,a,y,z')

    // Into an empty list.
    await dragToPoint(page, page.getByTestId('todo').locator('.nuxt-sortable-item').nth(0), await pointIn(page.getByTestId('empty')))
    expect(await text(page, 'state')).toBe('p1,p2|c|x,a,y,z|b')
    expect(await domItems(page, 'empty')).toBe('b')
    expect(problems).toEqual([])
  })

  it('<SortableList clone> copies the item and keeps the original in place', async () => {
    const { page, problems } = await open('/transfer')
    const palette = page.getByTestId('palette').locator('.nuxt-sortable-item')
    const todo = page.getByTestId('todo').locator('.nuxt-sortable-item')
    await dragToPoint(page, palette.nth(0), await pointIn(todo.nth(0), 'top'))
    expect(await text(page, 'state')).toBe('p1,p2|p1-copy1,a,b,c|x,y,z|')
    expect((await text(page, 'log'))!.split('\n')).toEqual(['send:p1:palette>todo:0>0', 'receive:p1-copy1:palette>todo:0>0'])
    // SortableJS's leftover copy is gone: the DOM matches the arrays.
    expect(await domItems(page, 'palette')).toBe('p1,p2')
    expect(await domItems(page, 'todo')).toBe('p1-copy1,a,b,c')

    // `reorder: false`: the palette's items do not move inside it, not even during the drag.
    let liveOrder = ''
    await dragToPoint(page, palette.nth(0), await pointIn(palette.nth(1), 'bottom'), async () => {
      liveOrder = await domItems(page, 'palette')
    })
    expect(liveOrder).toBe('p1,p2')
    expect(await text(page, 'state')).toBe('p1,p2|p1-copy1,a,b,c|x,y,z|')
    expect(await domItems(page, 'palette')).toBe('p1,p2')
    expect(problems).toEqual([])
  })

  it('<SortableList can-drop> refuses items, and the lists stay unchanged', async () => {
    const { page, problems } = await open('/transfer')
    const todo = page.getByTestId('todo').locator('.nuxt-sortable-item')
    // `done` refuses "c"; `palette` refuses everything. Each drag stays level with the item, so it is not reordered.
    await dragToPoint(page, todo.nth(2), await pointIn(page.getByTestId('done').locator('.nuxt-sortable-item').nth(2)))
    await dragToPoint(page, todo.nth(0), await pointIn(page.getByTestId('palette').locator('.nuxt-sortable-item').nth(0)))
    expect(await text(page, 'state')).toBe('p1,p2|a,b,c|x,y,z|')
    expect(await text(page, 'log')).toBe('')
    expect(await domItems(page, 'todo')).toBe('a,b,c')
    expect(await domItems(page, 'done')).toBe('x,y,z')
    expect(problems).toEqual([])
  })

  it('<SortableVirtualList group> moves rows between lists, with the drop line in the target list', async () => {
    const { page, problems } = await open('/transfer-virtual')
    const left = page.getByTestId('left')
    const right = page.getByTestId('right')
    let indicatorShown = false
    await dragToPoint(page, left.locator('[data-index="0"]'), await pointIn(right.locator('[data-index="0"]'), 'bottom'), async () => {
      indicatorShown = await right.locator('.nuxt-sortable-indicator').isVisible()
    })
    expect(indicatorShown).toBe(true)
    expect(await text(page, 'state')).toBe('p1,p2|l1,l2,l3,l4|49|r0,l0,r1,r2|')
    expect((await text(page, 'log'))!.split('\n')).toEqual(['send:l0:left>right:0>1', 'receive:l0:left>right:0>1'])
    await expect.poll(() => page.locator('.nuxt-sortable-indicator').count()).toBe(0)

    // Into an empty list.
    await dragToPoint(page, left.locator('[data-index="0"]'), await pointIn(page.getByTestId('empty')))
    expect(await text(page, 'state')).toBe('p1,p2|l2,l3,l4,l5|48|r0,l0,r1,r2|l1')
    expect(problems).toEqual([])
  })

  it('<SortableVirtualList clone can-drop> copies from a palette and refuses items', async () => {
    const { page, problems } = await open('/transfer-virtual')
    const right = page.getByTestId('right')
    await dragToPoint(page, page.getByTestId('palette').locator('[data-index="0"]'), await pointIn(right.locator('[data-index="0"]'), 'top'))
    expect(await text(page, 'state')).toBe('p1,p2|l0,l1,l2,l3|50|p1-copy1,r0,r1,r2|')
    expect((await text(page, 'log'))!.split('\n')).toEqual(['send:p1:palette>right:0>0', 'receive:p1-copy1:palette>right:0>0'])

    // `right` refuses "l1"; the palette refuses everything.
    const left = page.getByTestId('left')
    await dragToPoint(page, left.locator('[data-index="1"]'), await pointIn(right.locator('[data-index="1"]')))
    await dragToPoint(page, left.locator('[data-index="0"]'), await pointIn(page.getByTestId('palette').locator('[data-index="0"]')))
    expect(await text(page, 'state')).toBe('p1,p2|l0,l1,l2,l3|50|p1-copy1,r0,r1,r2|')

    // `reorder: false`: no drop line in the palette, and its order stays.
    const palette = page.getByTestId('palette')
    let indicatorShown = true
    await dragToPoint(page, palette.locator('[data-index="0"]'), await pointIn(palette.locator('[data-index="1"]'), 'bottom'), async () => {
      indicatorShown = await palette.locator('.nuxt-sortable-indicator').isVisible()
    })
    expect(indicatorShown).toBe(false)
    expect(await text(page, 'state')).toBe('p1,p2|l0,l1,l2,l3|50|p1-copy1,r0,r1,r2|')
    expect(problems).toEqual([])
  })
})
