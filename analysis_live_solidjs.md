# LiveSolidJS implementation review (2026-02-06)

This review focuses on the on:* event handler pipeline, props diffing behavior, and how the SolidJS examples align with LiveView/SolidJS best practices. It includes the findings behind the CounterDemos issues and broader library notes.

## Findings (bugs/risks)

1) on:* handlers are not guaranteed to be delivered on the initial render
- Cause: event handler extraction relies on `__changed__`. When handlers are static, they are not marked changed, so `data-event-handlers` can be `{}` even on first render.
- Impact: client `props.onIncrement` / `props.onDecrement` / `props.onReset` can be undefined, so events never reach the server.
- Fix applied: always send event handlers on initial render or when the socket is disconnected.

2) on:* handlers ignore payloads and $event templating
- Cause: the client-side `parseEventHandlers()` previously created handlers with no parameters and always pushed only the static value from `JS.push`.
- Impact: custom payloads from SolidJS (like `{ amount: 5 }`) are discarded. `$event` placeholders are never substituted, so `change_tab` receives the literal string `"$event"`.
- Fix applied: allow handlers to accept payloads, resolve `$event`, and merge payloads into the template value.

3) Props diff key collisions across multiple instances
- Cause: props diffing stores previous props using a process dictionary key based only on `component_name`.
- Impact: multiple instances of the same component name within a single LiveView can overwrite each other's diff baseline and cause incorrect updates.
- Recommendation: include a stable component id in the diff key (e.g. `{:live_solidjs_prev_props, component_id}`), or scope by assign identity.

4) Event handler updates are ignored after mount
- Cause: handlers are only parsed in `mounted()` and never re-read in `updated()`.
- Impact: if `on:*` bindings change dynamically (rare, but possible), the client continues to use stale handlers.
- Recommendation: if you expect dynamic handler changes, refresh `data-event-handlers` in `updated()` when it differs.

## CounterDemos root causes

- Tab 2 server count never changed because `on:*` handlers were not always delivered on initial render, so `props.onIncrement` could be undefined.
- Tab 2 amount always added `1` because handler payloads were ignored; the server only saw the fallback path.
- Tab 1 was susceptible to stale tab state because `active_tab` was stored as a local signal and not synced to props. (If the server ever reassigns `active_tab`, the client UI can drift.)

## Best-practice alignment notes

Elixir / LiveView:
- Handler guards should accept string payloads (e.g., `"5"`), because event payloads arrive as strings when sourced from the DOM or JSON. This reduces unexpected crashes and makes the API more forgiving.
- Props diffing is a good optimization, but it should be scoped by component instance to avoid cross-instance interference.

SolidJS:
- Event handler props can accept payload objects to preserve type safety and avoid ad-hoc string parsing.
- Keep prop-driven UI in sync with server assigns. If a prop can change (like `active_tab`), consider syncing local signals with a small effect, or use the prop directly where possible.

## Summary

The library is generally aligned with LiveView + SolidJS best practices, but the on:* handler delivery and payload flow had two concrete issues that prevented the demo from working. These were fixed by ensuring handlers are sent on initial render and by supporting payloads. The remaining items are medium-risk quality concerns (diff key collisions and handler updates) that are worth addressing if you plan to support multiple instances or dynamic handler changes.
