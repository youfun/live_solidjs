import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, cleanup } from "@solidjs/testing-library";

vi.mock("./context", () => ({
  useLiveSolidJS: vi.fn(),
}));

import { useLiveConnection } from "./useLiveConnection";
import { useLiveSolidJS } from "./context";

const mockUseLiveSolidJS = useLiveSolidJS as any;

describe("useLiveConnection", () => {
  let socket: any;
  let live: any;

  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();

    socket = {
      connectionState: vi.fn().mockReturnValue("connecting"),
      onOpen: vi.fn().mockReturnValue("ref-open"),
      onClose: vi.fn().mockReturnValue("ref-close"),
      onError: vi.fn().mockReturnValue("ref-error"),
      off: vi.fn(),
    };

    live = {
      liveSocket: {
        socket: socket,
      },
    };
    mockUseLiveSolidJS.mockReturnValue(live);
  });

  it("updates state on open and close", () => {
    let openCallback: any;
    let closeCallback: any;

    socket.onOpen.mockImplementation((cb: any) => {
      openCallback = cb;
      return "ref-open";
    });
    socket.onClose.mockImplementation((cb: any) => {
      closeCallback = cb;
      return "ref-close";
    });

    let state: any;
    let connected: any;

    const TestComponent = () => {
      const { connectionState, isConnected } = useLiveConnection();
      state = connectionState;
      connected = isConnected;
      return null;
    };

    render(() => <TestComponent />);

    expect(state()).toBe("connecting");

    openCallback();
    expect(state()).toBe("open");
    expect(connected()).toBe(true);

    closeCallback();
    expect(state()).toBe("closed");
    expect(connected()).toBe(false);
  });

  it("cleans up listeners on unmount", () => {
    const { unmount } = render(() => {
      useLiveConnection();
      return null;
    });

    unmount();

    expect(socket.off).toHaveBeenCalledWith(["ref-open", "ref-close", "ref-error"]);
  });
});
