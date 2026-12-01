import { describe, expect, it, vi } from 'vitest'

vi.mock('@nuxt/kit', async (importOriginal) => {
  const kit = await importOriginal<typeof import('@nuxt/kit')>()
  return {
    ...kit,
    // Pretend that no optional package is installed.
    tryResolveModule: async () => undefined,
    addComponent: vi.fn(),
    addImports: vi.fn(),
  }
})

describe('module', () => {
  it('fails the build when `virtual` is enabled without the optional packages', async () => {
    const { loadNuxt } = await import('@nuxt/kit')
    const nuxt = await loadNuxt({ ready: false, overrides: { modules: [] } })
    const { default: sortable } = await import('../../src/module')
    await expect(sortable({ virtual: true }, nuxt)).rejects.toThrow(/npx nypm add @atlaskit\/pragmatic-drag-and-drop/)
    await nuxt.close()
  })
})
