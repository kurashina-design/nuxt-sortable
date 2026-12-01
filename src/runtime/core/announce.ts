/** Visually hidden, but read by screen readers. */
const HIDDEN: Partial<CSSStyleDeclaration> = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  margin: '-1px',
  padding: '0',
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  border: '0',
}

let region: HTMLElement | undefined
let last = ''

/** Speaks `message` through a shared live region (created on first use, client only). */
export function announce(message: string) {
  if (typeof document === 'undefined' || !message)
    return
  if (!region?.isConnected) {
    region = document.createElement('div')
    region.className = 'nuxt-sortable-live-region'
    region.setAttribute('aria-live', 'assertive')
    region.setAttribute('aria-atomic', 'true')
    Object.assign(region.style, HIDDEN)
    document.body.appendChild(region)
  }
  // Screen readers ignore a live region whose text did not change, so vary repeated messages.
  last = message === last ? `${message}\u00A0` : message
  region.textContent = last
}
