import type { Component } from 'vue'

// Each example is one SFC in this folder. The site renders it and shows the same file as its source,
// so the code on the page is always the code that runs.
const demos = import.meta.glob<{ default: Component }>('./*.vue')
const sources = import.meta.glob<string>('./*.vue', { query: '?raw', import: 'default' })

export function hasExample(name: string) {
  return `./${name}.vue` in demos
}

export function loadExample(name: string) {
  const load = demos[`./${name}.vue`]
  if (!load)
    throw new Error(`Unknown example: ${name}`)
  return defineAsyncComponent(load)
}

export async function loadExampleSource(name: string) {
  const load = sources[`./${name}.vue`]
  if (!load)
    throw new Error(`Unknown example: ${name}`)
  return (await load()).trim()
}
