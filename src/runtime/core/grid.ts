import type { SortableAxis } from './types'

/** The number of items along the cross axis, shared by layout, pointer and keyboard sorting. */
export function gridColumns(columns: number | undefined): number {
  return columns !== undefined && Number.isFinite(columns) ? Math.max(1, Math.floor(columns)) : 1
}

/** Grids reorder across each row, or down each column in a horizontal list. */
export function reorderAxis(axis: SortableAxis, columns: number): SortableAxis {
  if (columns <= 1)
    return axis
  return axis === 'vertical' ? 'horizontal' : 'vertical'
}

/**
 * Where the pointer holds the drag image, relative to its top-left corner. The image is centred on the reorder
 * axis (on both axes in a grid), so an item passes a neighbour exactly when its centre crosses the neighbour's
 * centre, wherever the item was grabbed. On the other axis it keeps the grab point.
 */
export function holdPoint(
  size: { width: number, height: number },
  grab: { x: number, y: number },
  options: { axis: SortableAxis, columns: number },
): { x: number, y: number } {
  const grid = options.columns > 1
  const horizontal = options.axis === 'horizontal'
  const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), max)
  return {
    x: grid || horizontal ? size.width / 2 : clamp(grab.x, size.width),
    y: grid || !horizontal ? size.height / 2 : clamp(grab.y, size.height),
  }
}
