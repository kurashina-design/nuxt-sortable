/** Formats a value the way it would be written in the example's source, on one line. */
export function formatValue(value: unknown, maxString = 48): string {
  if (typeof value === 'string') {
    const text = value.length > maxString ? `${value.slice(0, maxString)}…` : value
    return `'${text.replace(/'/g, '\\\'')}'`
  }
  if (value === null || value === undefined || typeof value !== 'object')
    return String(value)
  if (Array.isArray(value))
    return `[${value.map(v => formatValue(v, maxString)).join(', ')}]`
  const entries = Object.entries(value as Record<string, unknown>)
  if (!entries.length)
    return '{}'
  return `{ ${entries.map(([k, v]) => `${k}: ${formatValue(v, maxString)}`).join(', ')} }`
}
