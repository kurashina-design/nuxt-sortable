# Changelog


## v0.3.1

[compare changes](https://github.com/kurashina-design/nuxt-sortable/compare/v0.3.0...v0.3.1)

### 🩹 Fixes

- **virtual:** Keep touch drags on the touch fallback ([d9d41a1](https://github.com/kurashina-design/nuxt-sortable/commit/d9d41a1)). On a long press, Android Chrome and iOS Safari used to start a native drag, and Android centred the drag image on the finger, so part of the row could leave the screen. Touch drags in `<SortableVirtualList>` now always show the copy held like in `<SortableList>`. Mouse drags are unchanged.

### 📖 Documentation

- Explain how the two lists differ when a drag reverses ([3360630](https://github.com/kurashina-design/nuxt-sortable/commit/3360630))

### Notes

- Touch was checked on the Android emulator (API 36.1, Chrome 134) and the iOS simulator (iOS 26.5). Real devices have not been checked.

### ❤️ Contributors

- Tomohiro Kaneda ([@kurashina-design](https://github.com/kurashina-design))

## v0.3.0

[compare changes](https://github.com/kurashina-design/nuxt-sortable/compare/v0.2.0...v0.3.0)

### Behaviour changes

- `<SortableList>` and `useSortable` now switch items where `<SortableVirtualList>` does: when the dragged item's centre passes the centre of a neighbouring item. Before, the regular list switched as soon as the pointer entered the neighbour.
- The drag image, the touch copy and the `#preview` image are held at the item's centre along the reorder axis (both axes in a grid). At drag start the image can shift by up to half an item.
- `swapThreshold`, `invertSwap`, `invertedSwapThreshold`, `fallbackOffset` and SortableJS's scroll options in `engineOptions` are now managed by the module and ignored.

### Notes

- `@atlaskit/pragmatic-drag-and-drop-auto-scroll` is no longer needed for `virtual: true`. You can remove it. Keeping it installed does no harm, so this is not a breaking change, although the commit is marked as one.
- The touch fallback of `<SortableVirtualList>` has not been checked on a real Android device yet.

### 🚀 Enhancements

- **virtual:** Fall back to touch events when native dragging does not start ([cd2fd01](https://github.com/kurashina-design/nuxt-sortable/commit/cd2fd01))
- **virtual:** Show a copy of the row under the finger during touch drags ([eb2c95c](https://github.com/kurashina-design/nuxt-sortable/commit/eb2c95c))
- Share edge auto-scroll across drag adapters ([e44e715](https://github.com/kurashina-design/nuxt-sortable/commit/e44e715))
- **virtual:** Drop the auto-scroll optional dependency ([ff603fd](https://github.com/kurashina-design/nuxt-sortable/commit/ff603fd))
- **list:** Switch items at the neighbour's centre ([8466094](https://github.com/kurashina-design/nuxt-sortable/commit/8466094))
- **list:** Hold the drag image at the item's centre ([3a960ef](https://github.com/kurashina-design/nuxt-sortable/commit/3a960ef))

### 🩹 Fixes

- Stop edge scrolling on release even without an engine drop event ([b389322](https://github.com/kurashina-design/nuxt-sortable/commit/b389322))

### ❤️ Contributors

- Tomohiro Kaneda ([@kurashina-design](https://github.com/kurashina-design))

## v0.2.0

[compare changes](https://github.com/kurashina-design/nuxt-sortable/compare/v0.1.0...v0.2.0)

### 🚀 Enhancements

- Add cancel() and cancel sorts that the list no longer matches ([ee08f8d](https://github.com/kurashina-design/nuxt-sortable/commit/ee08f8d))

### 📖 Documentation

- Add a demo that switches list types and explain cancel() and saving ([f783ecd](https://github.com/kurashina-design/nuxt-sortable/commit/f783ecd))

### ❤️ Contributors

- Tomohiro Kaneda ([@kurashina-design](https://github.com/kurashina-design))

## v0.1.0


### 🚀 Enhancements

- Initial release ([6a49255](https://github.com/kurashina-design/nuxt-sortable/commit/6a49255))
- **virtual:** Scroll with the window, drop after the last item, keep focus on move() ([7b3a0df](https://github.com/kurashina-design/nuxt-sortable/commit/7b3a0df))
- Keyboard sorting with screen reader announcements ([72930ea](https://github.com/kurashina-design/nuxt-sortable/commit/72930ea))
- **virtual:** Lay out items in a grid with `columns` and `gap` ([14c4124](https://github.com/kurashina-design/nuxt-sortable/commit/14c4124))
- Customize the drag image with a `#preview` slot ([fcd783a](https://github.com/kurashina-design/nuxt-sortable/commit/fcd783a))
- Move and copy items between lists with `group` ([f8faa90](https://github.com/kurashina-design/nuxt-sortable/commit/f8faa90))
- **virtual:** Move and copy items between virtual lists with `group` ([c3cbe99](https://github.com/kurashina-design/nuxt-sortable/commit/c3cbe99))
- Add `reorder` to keep a list's order while its items can leave it ([5e31506](https://github.com/kurashina-design/nuxt-sortable/commit/5e31506))
- ⚠️  Unify grid and axis behavior across sortable lists ([a807b9c](https://github.com/kurashina-design/nuxt-sortable/commit/a807b9c))

### 🩹 Fixes

- Unify drop behavior across sortable lists ([148a7cd](https://github.com/kurashina-design/nuxt-sortable/commit/148a7cd))

### 💅 Refactors

- Read global defaults without loading an engine binding ([48b36cb](https://github.com/kurashina-design/nuxt-sortable/commit/48b36cb))

### 📖 Documentation

- Add the documentation site with live examples ([6203f2a](https://github.com/kurashina-design/nuxt-sortable/commit/6203f2a))
- Add a migration guide from vuedraggable ([774bd63](https://github.com/kurashina-design/nuxt-sortable/commit/774bd63))
- Say that a disabled list accepts no items from other lists ([da93dc9](https://github.com/kurashina-design/nuxt-sortable/commit/da93dc9))
- Explain the shared sorting API and advanced options ([0b9f8b6](https://github.com/kurashina-design/nuxt-sortable/commit/0b9f8b6))
- Clarify transfer and cancellation in public types ([d490f9d](https://github.com/kurashina-design/nuxt-sortable/commit/d490f9d))

### 🏡 Chore

- Use the shared English and Japanese description and the site as homepage ([ff5f9b8](https://github.com/kurashina-design/nuxt-sortable/commit/ff5f9b8))

### ✅ Tests

- Start the back-in-place drag reliably on every platform ([993d243](https://github.com/kurashina-design/nuxt-sortable/commit/993d243))

### 🤖 CI

- Gate npm publishing behind an approval and support a hand-published first version ([58ef559](https://github.com/kurashina-design/nuxt-sortable/commit/58ef559))

#### ⚠️ Breaking Changes

- ⚠️  Unify grid and axis behavior across sortable lists ([a807b9c](https://github.com/kurashina-design/nuxt-sortable/commit/a807b9c))

### ❤️ Contributors

- Tomohiro Kaneda ([@kurashina-design](https://github.com/kurashina-design))

