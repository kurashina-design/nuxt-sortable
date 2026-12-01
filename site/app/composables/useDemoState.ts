import type { InjectionKey, MaybeRefOrGetter } from 'vue'

interface DemoContext {
  variables: Ref<Record<string, MaybeRefOrGetter<unknown>>>
  events: Ref<string[]>
}

const DEMO: InjectionKey<DemoContext> = Symbol('demo')

/** Used by <DemoFrame>: collects what the demo inside it shows. */
export function provideDemo() {
  const context: DemoContext = { variables: shallowRef({}), events: ref([]) }
  provide(DEMO, context)
  return context
}

/**
 * Site helper: shows these variables live next to the demo, in the same notation as the source.
 * Outside a <DemoFrame> it does nothing.
 */
export function useDemoState(variables: Record<string, MaybeRefOrGetter<unknown>>) {
  const context = inject(DEMO, null)
  if (context)
    context.variables.value = { ...context.variables.value, ...variables }
}

/** Site helper: shows the latest events next to the demo, newest first. */
export function useDemoLog(max = 6) {
  const context = inject(DEMO, null)
  const events = context?.events ?? ref<string[]>([])
  function log(message: string) {
    events.value = [message, ...events.value].slice(0, max)
  }
  return { log }
}
