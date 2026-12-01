import type { SortableAnnouncementEvent, SortableAnnouncements } from './types'

/** Default (English) texts. Positions are 1-based for people. */
export const defaultAnnouncements: Required<SortableAnnouncements<unknown>> = {
  instructions: 'Press Space or Enter to pick up. While holding, use the arrow keys to move, Space or Enter to drop, and Escape to cancel.',
  pickUp: ({ index, count }) => `Picked up the item at position ${index + 1} of ${count}.`,
  move: ({ index, count }) => `Moved to position ${index + 1} of ${count}.`,
  drop: ({ index, oldIndex, count }) => index === oldIndex
    ? `Dropped. The item stays at position ${index + 1} of ${count}.`
    : `Dropped at position ${index + 1} of ${count}, from position ${oldIndex + 1}.`,
  cancel: ({ oldIndex, count }) => `Cancelled. The item returned to position ${oldIndex + 1} of ${count}.`,
}

export type KeyboardAction
  = | { type: 'pickUp' }
    | { type: 'move', to: (index: number, count: number) => number }
    | { type: 'drop', preventDefault: boolean }
    | { type: 'cancel' }

/**
 * Maps a key to an action. `holding`: an item is picked up. `axis` undefined accepts both arrow pairs.
 * In a grid (`columns` > 1), the arrows on `axis` move by one and the other arrows move by a row.
 */
export function keyboardAction(
  event: KeyboardEvent,
  holding: boolean,
  axis: 'vertical' | 'horizontal' | undefined,
  columns = 1,
): KeyboardAction | null {
  if (event.altKey || event.ctrlKey || event.metaKey)
    return null
  const isSpace = event.key === ' ' || event.key === 'Spacebar'
  if (!holding)
    return isSpace || event.key === 'Enter' ? { type: 'pickUp' } : null
  if (isSpace || event.key === 'Enter')
    return { type: 'drop', preventDefault: true }
  // Moving the focus away while holding drops the item where it is.
  if (event.key === 'Tab')
    return { type: 'drop', preventDefault: false }
  if (event.key === 'Escape')
    return { type: 'cancel' }
  if (columns > 1) {
    const byOne = axis === 'vertical' ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight']
    const byRow = axis === 'vertical' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown']
    if (byOne.includes(event.key))
      return { type: 'move', to: index => index + (event.key === byOne[0] ? -1 : 1) }
    if (byRow.includes(event.key))
      return { type: 'move', to: (index, count) => {
        const to = index + (event.key === byRow[0] ? -columns : columns)
        // Stay put instead of jumping to the first or last item when there is no row there.
        return to < 0 || to >= count ? index : to
      } }
  }
  const vertical = axis !== 'horizontal'
  const horizontal = axis !== 'vertical'
  if ((vertical && event.key === 'ArrowUp') || (horizontal && event.key === 'ArrowLeft'))
    return { type: 'move', to: index => index - 1 }
  if ((vertical && event.key === 'ArrowDown') || (horizontal && event.key === 'ArrowRight'))
    return { type: 'move', to: index => index + 1 }
  if (event.key === 'Home')
    return { type: 'move', to: () => 0 }
  if (event.key === 'End')
    return { type: 'move', to: (_, count) => count - 1 }
  return null
}

export function announcementText<T>(
  announcements: SortableAnnouncements<T> | undefined,
  kind: 'pickUp' | 'move' | 'drop' | 'cancel',
  event: SortableAnnouncementEvent<T>,
): string {
  const custom = announcements?.[kind]
  return custom ? custom(event) : (defaultAnnouncements[kind] as (e: SortableAnnouncementEvent<T>) => string)(event)
}
