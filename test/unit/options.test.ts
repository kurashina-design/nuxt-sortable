import { describe, expect, it } from 'vitest'
import { resolveOptions, unsupportedOptions } from '../../src/runtime/core/options'
import { sortableJsAdapter, toSortableOptions } from '../../src/runtime/adapters/sortablejs'
import { pragmaticAdapter } from '../../src/runtime/adapters/pragmatic'
import { holdPoint } from '../../src/runtime/core/grid'

describe('resolveOptions', () => {
  it('lets per-call options override global defaults, ignoring undefined', () => {
    const resolved = resolveOptions(
      { animation: 150, handle: '.global', activation: { delay: 100, touchOnly: true } },
      { handle: '.local', animation: undefined, activation: { delay: 50 } },
      false,
    )
    expect(resolved).toMatchObject({
      handle: '.local',
      animation: 150,
      activation: { delay: 50, touchOnly: true },
      disabled: false,
    })
  })
})

describe('unsupportedOptions', () => {
  it('reports non-empty engineOptions only for engines that ignore them', () => {
    const own = resolveOptions(undefined, {}, false)
    const options = { forceFallback: true }
    expect(unsupportedOptions(own, pragmaticAdapter.capabilities, options)).toEqual(['engineOptions'])
    expect(unsupportedOptions(own, pragmaticAdapter.capabilities, {})).toEqual([])
    expect(unsupportedOptions(own, sortableJsAdapter.capabilities, options)).toEqual([])
  })

  it('reports unsupported activation fields and animation', () => {
    const resolved = resolveOptions(undefined, { activation: { delay: 100, tolerance: 5, touchOnly: true }, animation: 100 }, false)
    expect(unsupportedOptions(resolved, pragmaticAdapter.capabilities)).toEqual([
      'activation.delay', 'activation.tolerance', 'activation.touchOnly', 'animation',
    ])
  })
})

describe('toSortableOptions', () => {
  it('uses the midpoint as the swap boundary', () => {
    expect(toSortableOptions(resolveOptions(undefined, {}, false))).toMatchObject({
      swapThreshold: 1,
      invertSwap: true,
      invertedSwapThreshold: 1,
    })
  })

  it('uses the explicit default and reverses the reorder axis for grids', () => {
    expect(toSortableOptions(resolveOptions(undefined, {}, false)).direction).toBe('vertical')
    expect(toSortableOptions(resolveOptions(undefined, { columns: 4 }, false)).direction).toBe('horizontal')
    expect(toSortableOptions(resolveOptions(undefined, { axis: 'horizontal', columns: 4 }, false)).direction).toBe('vertical')
  })
  it('maps engine-agnostic options to SortableJS options', () => {
    const resolved = resolveOptions(undefined, {
      itemSelector: '.item',
      handle: '.handle',
      axis: 'horizontal',
      animation: false,
      activation: { delay: 200, tolerance: 4, touchOnly: true },
    }, true)
    expect(toSortableOptions(resolved)).toMatchObject({
      draggable: '>.item',
      handle: '.handle',
      direction: 'horizontal',
      animation: 0,
      delay: 200,
      touchStartThreshold: 4,
      delayOnTouchOnly: true,
      disabled: true,
    })
  })
})

describe('holdPoint', () => {
  const size = { width: 200, height: 40 }
  const grab = { x: 30, y: 35 }
  it('centres the drag image on the reorder axis and keeps the grab point on the other', () => {
    expect(holdPoint(size, grab, { axis: 'vertical', columns: 1 })).toEqual({ x: 30, y: 20 })
    expect(holdPoint(size, grab, { axis: 'horizontal', columns: 1 })).toEqual({ x: 100, y: 35 })
  })
  it('centres it on both axes in a grid', () => {
    expect(holdPoint(size, grab, { axis: 'vertical', columns: 3 })).toEqual({ x: 100, y: 20 })
  })
  it('clamps the grab point to the image', () => {
    expect(holdPoint(size, { x: -5, y: 90 }, { axis: 'horizontal', columns: 1 })).toEqual({ x: 100, y: 40 })
  })
})
