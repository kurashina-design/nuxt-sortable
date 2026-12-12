# Contributing

## License of contributions

nuxt-sortable is licensed under the [MIT License](LICENSE). By submitting a
contribution, you agree to provide it under the MIT License, unless a separate
written agreement explicitly applies. You also confirm that you have the right
to submit it under those terms.

The project does not require a Contributor License Agreement (CLA) or a
Developer Certificate of Origin (DCO) sign-off. You keep the copyright in your
contribution. Contributions are recorded in the repository history, and the
copyright notice in `LICENSE` names only the project's copyright holder.

If you copy or adapt code from another open-source project, keep its original
copyright notice and license text at the top of each affected file, and tell us
in the pull request. The maintainer then records it in
`THIRD_PARTY_NOTICES.md` and includes that file in the package.

## Setup

```bash
corepack enable
yarn install
yarn dev:prepare
yarn dev          # playground at http://localhost:4500
```

The documentation site lives in `site/` and uses the module from this repository:

```bash
yarn site:dev       # http://localhost:4510
yarn site:generate  # static build in site/.output/public
yarn site:preview   # serve the static build at http://localhost:4520
```

Each example is one file in `site/app/examples/`, and its page text is in `site/content/{en,ja}/examples/`.
Update the English and Japanese pages together.

Browser tests (`test/e2e/browser.test.ts`) drag with real mouse input in Chromium. Install it once:

```bash
yarn playwright-core install chromium
```

Before opening a pull request:

```bash
yarn lint
yarn test:types
yarn test
```

## Design rules

- The public API (options, events, types) must stay **engine-agnostic**. Do not expose SortableJS or
  Pragmatic drag and drop names or types.
- Code that imports a drag-and-drop engine lives only in `src/runtime/adapters/`.
- The engine only reports what moved where. The module updates the array, and Vue re-renders.
  Adapters must restore any DOM the engine moved.
- Everything must be SSR-safe: engines are loaded and created on the client after mount.

## Commit messages

Use [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `chore:` …).
The changelog and the next version number are generated from them.

## Releasing (maintainers)

1. On an up-to-date `main`, run:

   ```bash
   yarn release
   ```

   This runs lint, type check and tests, then [changelogen](https://github.com/unjs/changelogen) bumps the version,
   updates `CHANGELOG.md`, commits, tags `vX.Y.Z`, and pushes.
2. Pushing the tag triggers `.github/workflows/release.yml`. It checks that the tag matches `package.json`,
   tests again, and waits for a maintainer to approve the `npm` environment. It then publishes to npm with
   provenance (npm trusted publishing) and creates the GitHub release.

The first version is published by hand, because npm registers a trusted publisher only for a package that
exists. Run `yarn release -r 0.1.0`, then `npm publish --access public` from the tagged commit, and approve
the `npm` environment only after that. The workflow then sees that the version is already on npm, skips
publishing, and only creates the GitHub release.

One-time setup:

- In the repository settings, create the `npm` environment with a required reviewer and allow only `v*` tags.
- After the first version, register this repository, `release.yml` and the `npm` environment as a trusted
  publisher of `@kurashina-design/nuxt-sortable` on npmjs.com.

Replacing the default drag-and-drop engine is always a **major** release with a migration guide.
