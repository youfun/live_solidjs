import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, cleanup } from "@solidjs/testing-library";
import { createSignal } from "solid-js";

vi.mock("./context", () => ({
  useLiveSolidJS: vi.fn(),
}));

import { useLiveUpload } from "./useLiveUpload";
import { useLiveSolidJS } from "./context";

const mockUseLiveSolidJS = useLiveSolidJS as any;

describe("useLiveUpload", () => {
  let live: any;

  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();

    live = {
      pushEvent: vi.fn(),
    };
    mockUseLiveSolidJS.mockReturnValue(live);
  });

  afterEach(() => {
    // Cleanup any forms added to body during test
    document.body.querySelectorAll("form").forEach(f => f.remove());
  });

  it("creates a hidden file input on mount", () => {
    const config = {
      name: "avatar",
      ref: "phx-F123",
      accept: "image/*",
      max_entries: 1,
      max_file_size: 1000000,
      auto_upload: true,
      entries: [],
      errors: [],
    };

    render(() => {
      useLiveUpload(config, { changeEvent: "validate", submitEvent: "save" });
      return null;
    });

    const input = document.getElementById("phx-F123") as HTMLInputElement;
    expect(input).toBeDefined();
    expect(input.type).toBe("file");
    expect(input.name).toBe("avatar");
    expect(input.accept).toBe("image/*");
    expect(input.getAttribute("data-phx-auto-upload")).toBe("true");
  });

  it("calculates progress correctly", () => {
    const [config, setConfig] = createSignal({
      name: "avatar",
      ref: "phx-F123",
      entries: [
        { ref: "1", progress: 50, done: false } as any,
        { ref: "2", progress: 100, done: true } as any,
      ],
      errors: [],
    });

    let progress: any;

    render(() => {
      const res = useLiveUpload(config, {});
      progress = res.progress;
      return null;
    });

    expect(progress()).toBe(75); // (50 + 100) / 2
  });

  it("triggers form submit when submit() is called", () => {
    const config = {
      name: "avatar",
      ref: "phx-F123",
      entries: [],
      errors: [],
    } as any;

    let upload: any;

    render(() => {
      upload = useLiveUpload(config, { submitEvent: "save" });
      return null;
    });

    const input = document.getElementById("phx-F123") as HTMLInputElement;
    const form = input.form!;
    const submitSpy = vi.fn();
    form.addEventListener("submit", (e) => {
        e.preventDefault();
        submitSpy();
    });

    upload.submit();
    expect(submitSpy).toHaveBeenCalled();
  });
});
