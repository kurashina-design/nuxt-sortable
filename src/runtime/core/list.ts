/**
 * Returns a new array with the item at `from` moved to `to`.
 * The input array is not mutated. Out-of-range indices return a shallow copy unchanged.
 */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const next = list.slice()
  if (!isIndex(next, from) || !isIndex(next, to) || from === to)
    return next
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item as T)
  return next
}

export function isIndex(list: readonly unknown[], index: number): boolean {
  return Number.isInteger(index) && index >= 0 && index < list.length
}
