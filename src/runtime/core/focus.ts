/**
 * Keeps keyboard focus on an item while it moves to another position.
 *
 * Vue may re-insert a moved item's element (which drops focus), and a virtual list may render
 * it as a different element. Both render the same template, so the focused element is found again
 * by its path of child positions inside the item.
 */
export function captureFocus(item: Element | null | undefined): ((item: Element | null | undefined) => void) | undefined {
  if (typeof document === 'undefined' || !item)
    return undefined
  const focused = document.activeElement
  if (!focused || !item.contains(focused))
    return undefined
  const path: number[] = []
  for (let el: Element = focused; el !== item; el = el.parentElement!)
    path.unshift(Array.prototype.indexOf.call(el.parentElement!.children, el))

  return (next) => {
    if (!next)
      return
    let el: Element | undefined = next
    for (const index of path)
      el = el?.children[index]
    if (el instanceof HTMLElement && document.activeElement !== el)
      el.focus({ preventScroll: true })
  }
}
