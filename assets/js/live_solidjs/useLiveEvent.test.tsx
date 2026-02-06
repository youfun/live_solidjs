import { describe, it, expect, vi, afterEach } from "vitest";
import { render, cleanup } from "@solidjs/testing-library";
import { useLiveEvent } from "./useLiveEvent";

describe("useLiveEvent", () => {
  afterEach(() => {
    cleanup();
  });

  it("subscribes to phx: window event on mount and removes on unmount", () => {
    const handler = vi.fn();

    const { unmount } = render(() => {
      useLiveEvent("highlight", handler);
      return null;
    });

    const detail = { id: "item-1" };
    window.dispatchEvent(new CustomEvent("phx:highlight", { detail }));

    expect(handler).toHaveBeenCalledWith(detail);

    unmount();

    handler.mockClear();
    window.dispatchEvent(new CustomEvent("phx:highlight", { detail }));
    expect(handler).not.toHaveBeenCalled();
  });

  it("supports multiple events independently", () => {
    const handler1 = vi.fn();
    const handler2 = vi.fn();

    const { unmount } = render(() => {
      useLiveEvent("event_a", handler1);
      useLiveEvent("event_b", handler2);
      return null;
    });

    window.dispatchEvent(new CustomEvent("phx:event_a", { detail: { a: 1 } }));
    expect(handler1).toHaveBeenCalledWith({ a: 1 });
    expect(handler2).not.toHaveBeenCalled();

    window.dispatchEvent(new CustomEvent("phx:event_b", { detail: { b: 2 } }));
    expect(handler2).toHaveBeenCalledWith({ b: 2 });

    unmount();
  });

  it("passes detail payload correctly", () => {
    const handler = vi.fn();

    const { unmount } = render(() => {
      useLiveEvent("notify", handler);
      return null;
    });

    const payload = { message: "hello", count: 42, nested: { key: "value" } };
    window.dispatchEvent(new CustomEvent("phx:notify", { detail: payload }));

    expect(handler).toHaveBeenCalledWith(payload);

    unmount();
  });
});
