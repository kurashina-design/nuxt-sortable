import type { EngineCapabilities, ResolvedEngineOptions } from './engine'
import type { SortableActivation, SortableDefaults } from './types'
import { gridColumns } from './grid'

/** Merges global defaults with per-call options. Per-call values win; `undefined` does not override. */
export function resolveOptions(
  defaults: SortableDefaults | undefined,
  options: SortableDefaults & { columns?: number },
  disabled: boolean,
  reorder = true,
): ResolvedEngineOptions {
  const pick = <K extends keyof SortableDefaults>(key: K): SortableDefaults[K] =>
    options[key] !== undefined ? options[key] : defaults?.[key]

  return {
    itemSelector: pick('itemSelector'),
    handle: pick('handle'),
    ignore: pick('ignore'),
    axis: pick('axis') ?? 'vertical',
    columns: gridColumns(options.columns),
    animation: pick('animation'),
    activation: { ...stripUndefined(defaults?.activation), ...stripUndefined(options.activation) },
    disabled,
    reorder,
  }
}

/** Lists the options set by the user that the engine cannot honour. */
export function unsupportedOptions(options: ResolvedEngineOptions, caps: EngineCapabilities, engineOptions?: Record<string, unknown>): string[] {
  const a = options.activation
  const result: string[] = []
  if (a.delay !== undefined && !caps.activationDelay)
    result.push('activation.delay')
  if (a.tolerance !== undefined && !caps.activationTolerance)
    result.push('activation.tolerance')
  if (a.touchOnly !== undefined && !caps.activationTouchOnly)
    result.push('activation.touchOnly')
  if (options.animation !== undefined && !caps.animation)
    result.push('animation')
  if (engineOptions && Object.keys(engineOptions).length && !caps.engineOptions)
    result.push('engineOptions')
  return result
}

function stripUndefined(value: SortableActivation | undefined): SortableActivation {
  if (!value)
    return {}
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as SortableActivation
}
