import { describe, it, expect, afterEach } from "vitest";
import { render, cleanup } from "@solidjs/testing-library";
import { onCleanup } from "solid-js";
import { useLiveActions } from "./useLiveActions";

describe("useLiveActions", () => {
  afterEach(() => {
    cleanup();
  });

  const dispatchActionEvent = (payload: any) => {
    const event = new CustomEvent("phx:live_solidjs:action", { detail: payload });
    window.dispatchEvent(event);
  };

  it("dispatches actions by type and cleans up", () => {
    let received: any = null;

    const TestComponent = () => {
      const actions = useLiveActions();
      const unsubscribe = actions.on("show_toast", (payload) => {
        received = payload;
      });
      onCleanup(() => unsubscribe());
      return null;
    };

    render(() => <TestComponent />);

    dispatchActionEvent({
      type: "show_toast",
      id: "toast-1",
      payload: { message: "ok" },
      timestamp: 123,
    });
    expect(received).toEqual({ message: "ok" });

    dispatchActionEvent({
      type: "other",
      payload: { message: "no" },
      timestamp: 123,
    });
    expect(received).toEqual({ message: "ok" }); // Should still be "ok" from previous
  });

  it("ignores invalid action payloads", () => {
    let received = false;

    const TestComponent = () => {
      const actions = useLiveActions();
      actions.on("show_toast", () => {
        received = true;
      });
      return null;
    };

    render(() => <TestComponent />);

    dispatchActionEvent({ payload: { message: "missing type" }, timestamp: 1 });
    dispatchActionEvent({ type: "show_toast", payload: { message: "missing timestamp" } });

    expect(received).toBe(false);
  });

  it("handles multiple subscribers for same action type", () => {
    let count1 = 0;
    let count2 = 0;

    const TestComponent = () => {
      const actions = useLiveActions();
      actions.on("increment", () => {
        count1++;
      });
      actions.on("increment", () => {
        count2++;
      });
      return null;
    };

    render(() => <TestComponent />);

    dispatchActionEvent({ type: "increment", timestamp: Date.now() });

    expect(count1).toBe(1);
    expect(count2).toBe(1);
  });
});