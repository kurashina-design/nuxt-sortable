import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { createPage, setup, url } from '@nuxt/test-utils/e2e'
import type { Locator, Page } from 'playwright-core'

type Point = { x: number, y: number }

describe('drop behavior parity', async () => {
  await setup({
    port: 4570,
    rootDir: fileURLToPath(new URL('../fixtures/basic', import.meta.url)),
    browser: true,
    browserOptions: { type: 'chromium', launch: process.env.TEST_CHROME ? { channel: 'chrome' } : {} },
  })

  async function open(engine: string) {
    const problems: string[] = []
    const page = await createPage()
    page.on('console', (msg) => {
      if (msg.type() === 'error' || msg.type() === 'warning')
        problems.push(msg.text())
    })
    page.on('pageerror', error => problems.push(error.message))
    await page.goto(url(`/parity?engine=${engine}`), { waitUntil: 'networkidle' })
    await page.waitForTimeout(300)
    return { page, problems }
  }

  async function dragTo(page: Page, source: Locator, to: Point, beforeRelease?: () => Promise<void>) {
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
    await beforeRelease?.()
    await page.mouse.up()
    await page.waitForTimeout(300)
  }

  async function point(locator: Locator, part: 'top' | 'bottom' | 'middle' = 'middle'): Promise<Point> {
    const box = (await locator.boundingBox())!
    const y = part === 'top' ? box.y + 6 : part === 'bottom' ? box.y + box.height - 6 : box.y + box.height / 2
    return { x: box.x + Math.min(20, box.width / 2), y }
  }

  const item = (page: Page, list: string, id: string) =>
    page.getByTestId(list).locator('.nuxt-sortable-item', { hasText: new RegExp(`^\\s*${id}\\s*$`) })

  const over = (page: Page) => page.getByTestId('over').textContent()
  const expectNoTarget = async (page: Page) => {
    expect.soft(await over(page)).toBe('[null,null,null]')
  }
  const initial = 'a0,a1,a2,a3|b0,b1|p0,p1'

  type Case = (page: Page) => Promise<void>
  const cases: Record<string, Case> = {
    'reorder a0 after a2': async page => dragTo(page, item(page, 'a', 'a0'), await point(item(page, 'a', 'a2'), 'bottom')),
    'drop a1 back in place': async (page) => {
      // Move sideways inside the item far enough to start a drag on every platform, then come back.
      const p = await point(item(page, 'a', 'a1'))
      await page.mouse.move(p.x, p.y)
      await page.mouse.down()
      for (let i = 1; i <= 10; i++) {
        await page.mouse.move(p.x + 4 * i, p.y)
        await page.waitForTimeout(25)
      }
      for (let i = 1; i <= 10; i++) {
        await page.mouse.move(p.x + 40 - 4 * i, p.y)
        await page.waitForTimeout(25)
      }
      await page.waitForTimeout(200)
      await page.mouse.up()
      await page.waitForTimeout(300)
    },
    'drop a1 outside every list (passing over a3)': async (page) => {
      const waypoint = await point(item(page, 'a', 'a3'))
      const s = (await item(page, 'a', 'a1').boundingBox())!
      await page.mouse.move(s.x + 20, s.y + 20)
      await page.mouse.down()
      for (let i = 1; i <= 20; i++) {
        await page.mouse.move(s.x + 20, s.y + 20 + ((waypoint.y - s.y - 20) * i) / 20)
        await page.waitForTimeout(25)
      }
      for (let i = 1; i <= 20; i++) {
        await page.mouse.move(s.x + 20 + 600 * i / 20, waypoint.y + 300 * i / 20)
        await page.waitForTimeout(25)
      }
      await page.waitForTimeout(200)
      await expectNoTarget(page)
      await page.mouse.up()
      await page.waitForTimeout(300)
    },
    'Escape while dragging a1 over a3': async page => dragTo(page, item(page, 'a', 'a1'), await point(item(page, 'a', 'a3'), 'bottom'), async () => {
      await page.keyboard.press('Escape')
      await page.waitForTimeout(200)
    }),
    'move a0 to b between b0 and b1': async page => dragTo(page, item(page, 'a', 'a0'), await point(item(page, 'b', 'b0'), 'bottom'), async () => {
      expect.soft(await over(page)).toBe('[null,1,null]')
    }),
    'move a3 to b (refused by can-drop)': async page => dragTo(page, item(page, 'a', 'a3'), await point(item(page, 'b', 'b1')), () => expectNoTarget(page)),
    'drag p0 below p1 (reorder false)': async page => dragTo(page, item(page, 'p', 'p0'), await point(item(page, 'p', 'p1'), 'bottom'), () => expectNoTarget(page)),
    'copy p0 to the top of a (clone)': async page => dragTo(page, item(page, 'p', 'p0'), await point(item(page, 'a', 'a0'), 'top'), async () => {
      expect.soft(await over(page)).toBe('[0,null,null]')
    }),
    'move a0 into p (refuses all)': async page => dragTo(page, item(page, 'a', 'a0'), await point(item(page, 'p', 'p0')), () => expectNoTarget(page)),
  }

  const canceled = (list: string, id: string, index: number) => [
    `${list}.start(item=${id} index=${index})`,
    `${list}.end(item=${id} oldIndex=${index} newIndex=${index} canceled=true)`,
  ]
  it.each(['list', 'virtual', 'fallback'])('preserves an external replacement during drag [%s]', async (engine) => {
    const { page, problems } = await open(engine)
    try {
      await dragTo(page, item(page, 'a', 'a0'), await point(item(page, 'a', 'a2'), 'bottom'), async () => {
        await page.getByTestId('refresh').evaluate(el => (el as HTMLElement).click())
        await page.waitForTimeout(100)
      })
      expect.soft(await page.getByTestId('state').textContent()).toBe('a3,a2,a1,a0|b0,b1|p0,p1')
      expect.soft(await page.getByTestId('log').textContent()).toBe(canceled('a', 'a0', 0).join('\n'))
      expect.soft((await page.getByTestId('a').locator('.nuxt-sortable-item').allTextContents()).map(t => t.trim())).toEqual(['a3', 'a2', 'a1', 'a0'])
      expect(problems).toEqual([])
    }
    finally {
      await page.close()
    }
  })

  it.each(['list', 'virtual'])('keeps the same event contract for a touch reorder [%s]', async (engine) => {
    const { page, problems } = await open(engine)
    try {
      const session = await page.context().newCDPSession(page)
      await session.send('Emulation.setTouchEmulationEnabled', { enabled: true })
      const from = await point(item(page, 'a', 'a0'))
      const to = await point(item(page, 'a', 'a2'), 'bottom')
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] })
      await page.waitForTimeout(400)
      for (let i = 1; i <= 16; i++) {
        const y = from.y + (to.y - from.y) * i / 16
        await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: from.x, y }] })
        await page.waitForTimeout(30)
      }
      await page.waitForTimeout(200)
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await page.waitForTimeout(250)
      expect(await page.getByTestId('state').textContent()).toBe('a1,a2,a0,a3|b0,b1|p0,p1')
      expect(await page.getByTestId('log').textContent()).toBe([
        'a.start(item=a0 index=0)',
        'a.reorder(item=a0 oldIndex=0 newIndex=2)',
        'a.end(item=a0 oldIndex=0 newIndex=2 canceled=false)',
      ].join('\n'))
      await expectNoTarget(page)
      expect(problems).toEqual([])
    }
    finally {
      await page.close()
    }
  })

  for (const engine of ['list', 'virtual']) {
    it.each([[0, 1], [1, 0]])(`crosses the neighbour at its midpoint [%i to %i, ${engine}]`, async (source, row) => {
      const { page } = await open(engine)
      try {
        const from = await point(item(page, 'a', `a${source}`))
        const target = (await item(page, 'a', `a${row}`).boundingBox())!
        const direction = Math.sign(row - source)
        const entry = direction > 0 ? target.y : target.y + target.height
        await page.mouse.move(from.x, from.y)
        await page.mouse.down()
        await page.mouse.move(from.x, from.y + 8 * direction, { steps: 4 })
        let fraction: number | undefined
        for (let distance = 1; distance < target.height; distance++) {
          const y = entry + distance * direction
          await page.mouse.move(from.x, y)
          await page.mouse.move(from.x + 1, y)
          // The virtual list draws on the next animation frame.
          await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
          if (JSON.parse((await over(page))!)[0] === row) {
            fraction = distance / target.height
            break
          }
        }
        await page.mouse.up()
        expect(fraction).toBeGreaterThanOrEqual(0.45)
        expect(fraction).toBeLessThanOrEqual(0.55)
      }
      finally {
        await page.close()
      }
    })

    it.each([
      [1, 0.25, 0, 0], [1, 0.75, 0, 1], [3, 0.25, 0, 2], [3, 0.75, 0, 3],
      [1, 0.25, 300, 0], [1, 0.75, 300, 1], [3, 0.25, 300, 2], [3, 0.75, 300, 3],
    ])(`commits the row under the pointer after a fast jump [%i, %f, %ims, %i, ${engine}]`, async (row, ratio, hold, index) => {
      const { page } = await open(engine)
      try {
        const from = await point(item(page, 'a', 'a0'))
        const target = (await item(page, 'a', `a${row}`).boundingBox())!
        const y = target.y + target.height * ratio
        await page.evaluate((targetY) => {
          document.addEventListener('dragover', (event) => {
            if (event.isTrusted && Math.abs(event.clientY - targetY) < 1)
              document.body.dataset.targetDragover = 'true'
          }, { capture: true })
        }, y)
        await page.mouse.move(from.x, from.y)
        await page.mouse.down()
        await page.mouse.move(from.x, from.y + 8, { steps: 4 })
        await page.mouse.move(from.x, y)
        // Chromium may skip dragover on the first move to a new target.
        await page.mouse.move(from.x + 1, y)
        const targetDragover = await page.locator('body').getAttribute('data-target-dragover')
        if (hold)
          await page.waitForTimeout(hold)
        const displayed = JSON.parse((await over(page))!)[0]
        await page.mouse.up()
        await expect.poll(async () => (await page.getByTestId('log').textContent())?.includes('a.end(')).toBe(true)
        const order = (await page.getByTestId('state').textContent())!.split('|')[0]!.split(',')
        // The release commits the row under the pointer, by the same rule as the display.
        expect(order.indexOf('a0')).toBe(index)
        // The display may lag by one frame (the virtual list draws on the next animation frame),
        // so it must match only once the pointer has rested.
        if (hold)
          expect(displayed, `trusted dragover at destination: ${targetDragover}`).toBe(index)
      }
      finally {
        await page.close()
      }
    })
  }

  const expected: [string, string[]][] = [
    ['a1,a2,a0,a3|b0,b1|p0,p1', ['a.start(item=a0 index=0)', 'a.reorder(item=a0 oldIndex=0 newIndex=2)', 'a.end(item=a0 oldIndex=0 newIndex=2 canceled=false)']],
    [initial, ['a.start(item=a1 index=1)', 'a.end(item=a1 oldIndex=1 newIndex=1 canceled=false)']],
    [initial, canceled('a', 'a1', 1)],
    [initial, canceled('a', 'a1', 1)],
    ['a1,a2,a3|b0,a0,b1|p0,p1', ['a.start(item=a0 index=0)', 'a.send(item=a0 from=a to=b oldIndex=0 newIndex=1)', 'b.receive(item=a0 from=a to=b oldIndex=0 newIndex=1)', 'a.end(item=a0 oldIndex=0 newIndex=1 canceled=false)']],
    [initial, canceled('a', 'a3', 3)],
    [initial, canceled('p', 'p0', 0)],
    ['p0-copy1,a0,a1,a2,a3|b0,b1|p0,p1', ['p.start(item=p0 index=0)', 'p.send(item=p0 from=p to=a oldIndex=0 newIndex=0)', 'a.receive(item=p0-copy1 from=p to=a oldIndex=0 newIndex=0)', 'p.end(item=p0 oldIndex=0 newIndex=0 canceled=false)']],
    [initial, canceled('a', 'a0', 0)],
  ]

  Object.entries(cases).forEach(([name, run], index) => {
    it.each(['list', 'virtual', 'fallback'])(`${name} [%s]`, async (engine) => {
      const { page, problems } = await open(engine)
      try {
        await run(page)
        const [state, log] = expected[index]!
        expect.soft(await page.getByTestId('state').textContent()).toBe(state)
        expect.soft(await page.getByTestId('log').textContent()).toBe(log.join('\n'))
        await expectNoTarget(page)
        for (const [column, ids] of state.split('|').entries()) {
          const rows = page.getByTestId(['a', 'b', 'p'][column]!).locator('.nuxt-sortable-item')
          expect.soft((await rows.allTextContents()).map(text => text.trim())).toEqual(ids.split(','))
        }
        expect(problems).toEqual([])
      }
      finally {
        await page.close()
      }
    })
  })
})
