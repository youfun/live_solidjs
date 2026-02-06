import { describe, it, expect, vi, afterEach } from "vitest";
import { createRoot } from "solid-js";
import { useLiveEvent } from "./useLiveEvent";

describe("useLiveEvent", () => {
  it("subscribes to phx: window event on mount and removes on unmount", () => {
    const handler = vi.fn();

    let dispose: any;
    createRoot((d) => {
      dispose = d;
      useLiveEvent("highlight", handler);
    });

    const detail = { id: "item-1" };
    window.dispatchEvent(new CustomEvent("phx:highlight", { detail }));

    expect(handler).toHaveBeenCalledWith(detail);

    dispose();

    handler.mockClear();
    window.dispatchEvent(new CustomEvent("phx:highlight", { detail }));
    expect(handler).not.toHaveBeenCalled();
  });

  it("supports multiple events independently", () => {
    const handler1 = vi.fn();
    const handler2 = vi.fn();

    let dispose: any;
    createRoot((d) => {
      dispose = d;
      useLiveEvent("event_a", handler1);
      useLiveEvent("event_b", handler2);
    });

    window.dispatchEvent(new CustomEvent("phx:event_a", { detail: { a: 1 } }));
    expect(handler1).toHaveBeenCalledWith({ a: 1 });
    expect(handler2).not.toHaveBeenCalled();

    window.dispatchEvent(new CustomEvent("phx:event_b", { detail: { b: 2 } }));
    expect(handler2).toHaveBeenCalledWith({ b: 2 });

    dispose();
  });

  it("passes detail payload correctly", () => {
    const handler = vi.fn();

    let dispose: any;
    createRoot((d) => {
      dispose = d;
      useLiveEvent("notify", handler);
    });

    const payload = { message: "hello", count: 42, nested: { key: "value" } };
    window.dispatchEvent(new CustomEvent("phx:notify", { detail: payload }));

    expect(handler).toHaveBeenCalledWith(payload);

    dispose();
  });
});
