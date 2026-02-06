import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, cleanup } from "@solidjs/testing-library";

vi.mock("./context", () => ({
  useLiveSolidJS: vi.fn(),
}));

import { useLiveNavigation } from "./useLiveNavigation";
import { useLiveSolidJS } from "./context";

const mockUseLiveSolidJS = useLiveSolidJS as any;

describe("useLiveNavigation", () => {
  let live: any;

  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();

    live = {
      liveSocket: {
        pushHistoryPatch: vi.fn(),
        historyRedirect: vi.fn(),
      },
    };
    mockUseLiveSolidJS.mockReturnValue(live);
  });

  it("calls pushHistoryPatch when patch is called with string", () => {
    const TestComponent = () => {
      const { patch } = useLiveNavigation();
      patch("/new-path");
      return null;
    };

    render(() => <TestComponent />);

    expect(live.liveSocket.pushHistoryPatch).toHaveBeenCalledWith(
      expect.any(Event),
      "/new-path",
      "push",
      null
    );
  });

  it("calls pushHistoryPatch when patch is called with object", () => {
    const TestComponent = () => {
      const { patch } = useLiveNavigation();
      patch({ page: "2", sort: "name" });
      return null;
    };

    render(() => <TestComponent />);

    expect(live.liveSocket.pushHistoryPatch).toHaveBeenCalledWith(
      expect.any(Event),
      expect.stringContaining("?page=2&sort=name"),
      "push",
      null
    );
  });

  it("calls pushHistoryPatch with replace mode", () => {
    const TestComponent = () => {
      const { patch } = useLiveNavigation();
      patch("/new-path", { replace: true });
      return null;
    };

    render(() => <TestComponent />);

    expect(live.liveSocket.pushHistoryPatch).toHaveBeenCalledWith(
      expect.any(Event),
      "/new-path",
      "replace",
      null
    );
  });

  it("calls historyRedirect when navigate is called", () => {
    const TestComponent = () => {
      const { navigate } = useLiveNavigation();
      navigate("/dashboard");
      return null;
    };

    render(() => <TestComponent />);

    expect(live.liveSocket.historyRedirect).toHaveBeenCalledWith(
      expect.any(Event),
      "/dashboard",
      "push",
      null,
      null
    );
  });

  it("calls historyRedirect with replace mode", () => {
    const TestComponent = () => {
      const { navigate } = useLiveNavigation();
      navigate("/dashboard", { replace: true });
      return null;
    };

    render(() => <TestComponent />);

    expect(live.liveSocket.historyRedirect).toHaveBeenCalledWith(
      expect.any(Event),
      "/dashboard",
      "replace",
      null,
      null
    );
  });
});
