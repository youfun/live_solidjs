# LiveSolidJS Future Roadmap & Enhancement Plan

This plan leverages the fine-grained reactivity of SolidJS and the end-to-end development paradigm of Phoenix LiveView. Features are categorized by priority and technical dependency.

## 1. Core Performance Optimization (High Priority - P0)

These features focus on minimizing data transfer and optimizing the bridge between Elixir and JavaScript.

### 1.1 `s-once` Static Properties 【Backend Dependency 🟢】
*   **Concept**: Mark specific large properties to be sent **only** during initial mount (HTTP SSR) or the first WebSocket connection. They are completely ignored in subsequent diffs/updates.
*   **Implementation Strategy**:
    *   Add `s-once` handling in `LiveSolidJS.extract/2`.
    *   If `init` is true: include in the initial props payload.
    *   If `init` is false: drop these keys entirely from both `props` and `props_diff` calculation.
*   **Value**: **Hardcore Optimization**. drastically reduces WebSocket payload for static configuration data, translation strings, or initial large datasets that never change.

### 1.2 Server-Side Action Signals (`push_action`) 【Dual-Side 🟠】
*   **Concept**: A mechanism to send "one-off" events from the server to the client without modifying state (assigns).
*   **Use Cases**: Triggering toast notifications, scrolling to an element, focusing an input, or playing a sound.
*   **Implementation Strategy**:
    *   **Elixir**: `LiveSolidJS.push_action(socket, "action_name", payload)`
    *   **Client**: `const actions = useLiveActions(); createEffect(() => { actions.on("action_name", (data) => ...) })`
*   **Value**: Fills the gap for imperative interactions, separating "State" (Data) from "Actions" (Events).

## 2. Agentic DX (AI-Friendly Development) 【High Priority 🚀】

These features are designed to make LLM Agents (Claude, GPT, Gemini) extremely efficient at writing full-stack code by reducing ambiguity.

### 2.1 Explicit Property Contracts (`prop_schema`) 【Backend Dependency 🟢】
*   **Concept**: A macro DSL in Elixir to define the shape of props and events a component expects.
*   **Syntax Proposal**:
    ```elixir
    defmodule MyApp.Components.Chart do
      use LiveSolidJS.Component
      prop :data, :list, required: true, description: "List of data points"
      prop :color, :string, default: "blue"
      emit :on_select
    end
    ```
*   **Value**:
    *   **For AI**: Agents can read the Elixir file and generate the exact TypeScript interface without hallucinating prop names.
    *   **For Humans**: Documentation and compile-time warnings.

### 2.2 Full-Stack Generators (`mix live_solidjs.gen`) 【Backend Tool 🟢】
*   **Concept**: A CLI tool to scaffold a working LiveSolidJS feature.
*   **Command**: `mix live_solidjs.gen Counter`
*   **Generates**:
    1.  `lib/my_app_web/live/counter_live.ex` (The LiveView host)
    2.  `assets/js/live_solidjs/components/Counter.tsx` (The SolidJS component with TS types)
*   **Value**: Enables "Instruction-as-Code". An Agent can set up a feature in one shot.

### 2.3 Standardized Event Protocols 【Dual-Side 🟠】
*   **Concept**: Define a strict JSON structure for common events to avoid "magic strings".
*   **Structure**: `{ type: "event_type", id: "component_id", payload: Any, timestamp: 12345 }`
*   **Value**: Reduces cognitive load for the Agent; it doesn't need to invent an event structure every time.

## 3. Architecture & Complex Applications (Medium Priority - P1)

### 3.1 Global Shared Context (Context Provider) 【Dual-Side 🟠】
*   **Concept**: A way to share specific LiveView assigns (like `current_user`, `theme`, `permissions`) with *all* SolidJS components without prop-drilling.
*   **Implementation**: A `LiveSolidJS.Provider` on the client that subscribes to a specific "global" channel or prop set.
*   **Value**: Essential for complex layouts where deeply nested components need access to global app state.

### 3.2 Enhanced Reactive Forms (`useLiveForm`) 【Dual-Side 🟠】
*   **Concept**: A hook that bridges SolidJS forms with Phoenix `Ecto.Changeset`.
*   **Features**:
    *   Auto-syncs input values to server.
    *   Receives server-side validation errors and maps them to fields.
    *   Handles `phx-change` and `phx-submit` semantics transparently.
*   **Value**: Elevates form development to a "fully automated" level, matching standard LiveView ease-of-use.

## 4. Auxiliary & Edge Tools (Low Priority - P2)

### 4.1 SolidJS Native Phoenix Directives (`use:phx`) 【Frontend 🔵】
*   **Concept**: A SolidJS directive to map native DOM events to Phoenix bindings.
*   **Usage**: `<button use:phx={{ click: "save", value: {id: 1} }}>`
*   **Value**: Smoother transition for existing Phoenix developers who are used to `phx-click`.

### 4.2 Performance Profiling Mode 【Frontend 🔵】
*   **Concept**: A debug overlay showing prop updates, render times, and payload sizes.
*   **Value**: Helps developers optimize large applications.

---

**Legend:**
*   🔵 **Frontend**: Requires changes only in JS/TS (SolidJS hooks/components).
*   🟢 **Backend**: Requires changes in Elixir (Macros, Render logic).
*   🟠 **Dual-Side**: Requires coordinated changes in both Elixir and JS/TS (Protocol updates).
