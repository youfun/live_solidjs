import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, cleanup } from "@solidjs/testing-library";

vi.mock("./context", () => ({
  useLiveSolidJS: vi.fn(),
}));

import { useEventReply } from "./useEventReply";
import { useLiveSolidJS } from "./context";

const mockUseLiveSolidJS = useLiveSolidJS as any;

describe("useEventReply", () => {
  let live: any;

  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();

    live = {
      pushEvent: vi.fn(),
    };
    mockUseLiveSolidJS.mockReturnValue(live);
  });

  it("sets data when event reply is received", async () => {
    live.pushEvent.mockImplementation((_event: string, _payload: any, cb: any) => {
      setTimeout(() => cb({ result: "success" }), 10);
    });

    let data: any;
    let loading: any;
    let execute: any;

    const TestComponent = () => {
      const res = useEventReply("my_event");
      data = res.data;
      loading = res.isLoading;
      execute = res.execute;
      return null;
    };

    render(() => <TestComponent />);

    const promise = execute();
    expect(loading()).toBe(true);

    await promise;

    expect(loading()).toBe(false);
    expect(data()).toEqual({ result: "success" });
  });

  it("handles cancellation", async () => {
    let callback: any;
    live.pushEvent.mockImplementation((_event: string, _payload: any, cb: any) => {
      callback = cb;
    });

    let loading: any;
    let execute: any;
    let cancel: any;

    const TestComponent = () => {
      const res = useEventReply("my_event");
      loading = res.isLoading;
      execute = res.execute;
      cancel = res.cancel;
      return null;
    };

    render(() => <TestComponent />);

    const promise = execute();
    expect(loading()).toBe(true);

    cancel();
    expect(loading()).toBe(false);

    // Call callback after cancellation - should be ignored
    callback({ result: "too late" });
    
    await expect(promise).rejects.toThrow("was cancelled");
  });
});
