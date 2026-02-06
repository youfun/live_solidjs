# Changelog

## [0.1.2] - 2026-02-06 (Evening)

### 💎 Type System Deep Reinforcement: "De-any" Refactoring

This update provides a comprehensive refactoring of the TypeScript type definitions, significantly reducing the use of `any` and providing solid type safety for complex application development.

#### 1. Strict Hook Interfaces
- **Change**: Upgraded `SolidHook` in `hooks.tsx` from `any` to a properly typed interface with explicit `this` context constraints.
- **Details**: Used `this: SolidHookInstance` to define the context within lifecycle functions, ensuring code inside `mounted`, `updated`, and `destroyed` is fully type-protected.

#### 2. Typed Phoenix Internal Objects
- **Change**: Defined `PhxSocket` and `LiveSocket` interfaces to replace previous `any` references.
- **Advantage**: Precision autocomplete and type checking when calling `pushHistoryPatch` or monitoring connection states, reducing risks from potential Phoenix internal API changes.

#### 3. Generic Enhancement & Reply Handling
- **useEventReply Generics**: The `execute` method now supports passing expected response types `execute<TResponse>(payload)`, enabling full-link type tracing from server reply to client handling.
- **Upload Type Refinement**: Detailed the internal structures of `UploadEntry` and `UploadConfig`, especially the error message arrays.

#### 4. Type Centralization
- **Definition Sync**: Migrated core interfaces to `index.d.mts` as the single source of truth, ensuring library users and internal logic share consistent type declarations.

---

## [0.1.1] - 2026-02-06

### 🛠️ Architecture Simplification: Compatibility Cleanup

Aiming to remove redundant logic from older versions, unify attribute naming conventions, and optimize the frontend Hook code structure.

#### 1. Unified Naming: `s-on:` replaces `on:*`
- **Change**: Standardized all event handler attributes to use the `s-on:` prefix.
- **Purpose**: Eliminates potential naming collisions with business props (e.g., `onLoading`) and maintains visual consistency with `s-ssr`, `s-diff`, etc.

#### 2. Redundancy Removal
- **Removed Frontend Fallbacks**: Deleted full `data-props` update logic in `hooks.tsx` for when patches were lost. The system now strictly relies on JSON Patch for performance and consistency.
- **Removed Client-side `s-once` Filtering**: Since the backend correctly excludes static attributes during patch generation, the frontend no longer needs to track `_onceKeys`, reducing `updated()` overhead.

---

## [0.1.0] - 2026-02-05

### 🎉 Major Update: Implementation of Phase 1-3.3 Features

This major release adds significant features, enhancing performance, DX, and functional completeness to match or exceed other LiveView integrations.

#### Key Features Added:
- **JSON Patch Props Diffing**: Only send what changed.
- **Specialized Hooks**: `useLiveEvent`, `useEventReply`, `useLiveNavigation`, `useLiveConnection`, `useLiveUpload`.
- **Developer Experience**: `~SOLID` Sigil, `LiveSolidJS.Components` DSL for auto-generating Elixir functions, and comprehensive TypeScript definitions.
