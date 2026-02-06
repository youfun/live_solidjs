import { describe, it, expect, vi, afterEach } from "vitest";
import { render, cleanup } from "@solidjs/testing-library";
import { onCleanup } from "solid-js";

vi.mock("./context", () => ({
  useLiveSolidJS: vi.fn(),
}));

import { useLiveActions } from "./useLiveActions";
import { useLiveSolidJS } from "./context";

const mockUseLiveSolidJS = useLiveSolidJS as any;

describe("useLiveActions", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("dispatches actions by type and cleans up", () => {
    let callback: ((payload: any) => void) | null = null;

    const live = {
      pushEvent: vi.fn(),
      pushEventTo: vi.fn(),
      handleEvent: vi.fn((_event: string, cb: (payload: any) => void) => {
        callback = cb;
        return "ref-1";
      }),
      removeHandleEvent: vi.fn(),
      upload: vi.fn(),
      uploadTo: vi.fn(),
      el: document.createElement("div"),
      liveSocket: {},
    };

    mockUseLiveSolidJS.mockReturnValue(live);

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

    expect(live.handleEvent).toHaveBeenCalledWith("live_solidjs:action", expect.any(Function));

    callback?.({ type: "show_toast", id: "toast-1", payload: { message: "ok" }, timestamp: 123 });
    expect(received).toEqual({ message: "ok" });

    callback?.({ type: "other", payload: { message: "no" }, timestamp: 123 });
    expect(received).toEqual({ message: "ok" });

    cleanup();
    expect(live.removeHandleEvent).toHaveBeenCalledWith("ref-1");
  });

  it("ignores invalid action payloads", () => {
    let callback: ((payload: any) => void) | null = null;

    const live = {
      pushEvent: vi.fn(),
      pushEventTo: vi.fn(),
      handleEvent: vi.fn((_event: string, cb: (payload: any) => void) => {
        callback = cb;
        return "ref-2";
      }),
      removeHandleEvent: vi.fn(),
      upload: vi.fn(),
      uploadTo: vi.fn(),
      el: document.createElement("div"),
      liveSocket: {},
    };

    mockUseLiveSolidJS.mockReturnValue(live);

    let received = false;

    const TestComponent = () => {
      const actions = useLiveActions();
      actions.on("show_toast", () => {
        received = true;
      });
      return null;
    };

    render(() => <TestComponent />);

    callback?.({ payload: { message: "missing type" }, timestamp: 1 });
    callback?.({ type: "show_toast", payload: { message: "missing timestamp" } });

    expect(received).toBe(false);
  });
});
