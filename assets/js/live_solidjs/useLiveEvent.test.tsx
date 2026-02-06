import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, cleanup } from "@solidjs/testing-library";

vi.mock("./context", () => ({
  useLiveSolidJS: vi.fn(),
}));

import { useLiveEvent } from "./useLiveEvent";
import { useLiveSolidJS } from "./context";

const mockUseLiveSolidJS = useLiveSolidJS as any;

describe("useLiveEvent", () => {
  let live: any;

  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();

    live = {
      handleEvent: vi.fn().mockReturnValue("ref-event"),
      removeHandleEvent: vi.fn(),
    };
    mockUseLiveSolidJS.mockReturnValue(live);
  });

  it("subscribes to event on mount and unsubscribes on unmount", () => {
    const handler = vi.fn();
    
    const { unmount } = render(() => {
      useLiveEvent("my_event", handler);
      return null;
    });

    expect(live.handleEvent).toHaveBeenCalledWith("my_event", handler);

    unmount();
    expect(live.removeHandleEvent).toHaveBeenCalledWith("ref-event");
  });
});
