import { describe, expect, it } from 'vitest'
import { resolveOptions, unsupportedOptions } from '../../src/runtime/core/options'
import { sortableJsAdapter, toSortableOptions } from '../../src/runtime/adapters/sortablejs'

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
  it('reports options the SortableJS engine cannot honour', () => {
    const resolved = resolveOptions(undefined, { activation: { distance: 5, delay: 100 } }, false)
    expect(unsupportedOptions(resolved, sortableJsAdapter.capabilities)).toEqual(['activation.distance'])
  })
})

describe('toSortableOptions', () => {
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
