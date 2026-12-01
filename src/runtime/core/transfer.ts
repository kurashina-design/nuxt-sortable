import type { SortableListHandle } from './types'

/**
 * Lists that can exchange items, keyed by their container element. Engine-agnostic: an adapter
 * reports the container of the list where an item was dropped, and the core finds that list here.
 */
export interface TransferList {
  handle: SortableListHandle
  group: string
  /** Whether the list accepts `item`, dragged from the list `from`. */
  accepts: (item: unknown, from: SortableListHandle) => boolean
  /** Number of items in the list. */
  count: () => number
  /** Inserts `item` at `index` (assigns a new array). */
  insert: (item: unknown, index: number) => void
  /** Notifies the list that it received an item. */
  received: (event: { item: unknown, from: SortableListHandle, to: SortableListHandle, oldIndex: number, newIndex: number }) => void
}

const lists = new Map<HTMLElement, TransferList>()

/** The drag in progress: the list it started in and the dragged item. Only one drag runs at a time. */
let active: { source: TransferList, item: unknown } | null = null

let counter = 0

/** A generated list id, for lists without `listId`. Only called in the browser. */
export function nextListId(): string {
  return `nuxt-sortable-${++counter}`
}

export function registerList(element: HTMLElement, list: TransferList): () => void {
  lists.set(element, list)
  return () => {
    if (lists.get(element) === list)
      lists.delete(element)
    if (active?.source === list)
      active = null
  }
}

export function findList(element: HTMLElement): TransferList | undefined {
  return lists.get(element)
}

export function setActiveDrag(drag: { source: TransferList, item: unknown } | null): void {
  active = drag
}

export function activeDrag(): { source: TransferList, item: unknown } | null {
  return active
}
