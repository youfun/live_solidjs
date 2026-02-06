import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { render, cleanup } from "@solidjs/testing-library";
import { useLiveSolidJS } from "./context";
import { useLiveForm, liveSubmit } from "./useLiveForm";
import { getHooks } from "./hooks";
import { createRoot } from "solid-js";

// Mock useLiveSolidJS
vi.mock("./context", async (importOriginal) => {
  const actual = await importOriginal<any>();
  return {
    ...actual,
    useLiveSolidJS: vi.fn(),
  };
});

const mockUseLiveSolidJS = useLiveSolidJS as any;

describe("New Features: Global Context & Enhanced useLiveForm", () => {
  let mockLive: any;

  beforeEach(() => {
    mockLive = {
      pushEvent: vi.fn((_event, _payload, cb) => cb?.({ reset: false })),
      context: { current_user: { id: 1, name: "Admin" }, locale: "en" },
      props: {
        my_form_data: {
          name: "user_form",
          values: { name: "Initial" },
          errors: {},
          valid: true
        }
      }
    };
    mockUseLiveSolidJS.mockReturnValue(mockLive);
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  describe("Global Context", () => {
    it("should be accessible via useLiveSolidJS().context", () => {
      let context: any;
      createRoot(() => {
        const live = useLiveSolidJS();
        context = live.context;
      });
      expect(context.current_user.name).toBe("Admin");
      expect(context.locale).toBe("en");
    });

    it("should be reactive when data-context attribute changes", () => {
      let context: any;
      let hook: any;
      
      // Simulate hook setup
      const el = document.createElement("div");
      el.setAttribute("data-context", JSON.stringify({ theme: "light" }));
      el.setAttribute("data-name", "Test");
      el.setAttribute("data-props", "{}");
      el.setAttribute("data-streams-diff", "[]");
      
      const { SolidHook } = getHooks({ Test: () => null });
      hook = {
        ...SolidHook,
        el,
        pushEvent: vi.fn(),
        pushEventTo: vi.fn(),
        handleEvent: vi.fn(),
        removeHandleEvent: vi.fn(),
        upload: vi.fn(),
        uploadTo: vi.fn(),
      };
      
      createRoot(() => {
        hook.mounted();
        const live = (hook as any)._context; // Internal access for test
        context = live;
      });

      expect(context().theme).toBe("light");

      // Update attribute
      el.setAttribute("data-context", JSON.stringify({ theme: "dark" }));
      hook.updated();

      expect(context().theme).toBe("dark");
    });
  });

  describe("Enhanced useLiveForm", () => {
    it("should initialize from a string prop name", () => {
      let form: any;
      createRoot(() => {
        form = useLiveForm("my_form_data");
      });
      expect(form.name).toBe("user_form");
      expect(form.field("name").value()).toBe("Initial");
    });

    it("should use the new naming convention for input names", () => {
      let form: any;
      createRoot(() => {
        form = useLiveForm("my_form_data");
      });
      const nameField = form.field("name");
      expect(nameField.inputAttrs().name).toBe("user_form[name]");
      
      const nestedField = form.field("profile.bio");
      expect(nestedField.inputAttrs().name).toBe("user_form[profile.bio]");
    });

    it("should trigger 'validate' event on input with debounce", async () => {
      vi.useFakeTimers();
      let form: any;
      createRoot(() => {
        form = useLiveForm("my_form_data", { debounceInMiliseconds: 100 });
      });
      
      const nameField = form.field("name");
      nameField.inputAttrs().onInput({ target: { value: "Changed" } } as any);
      
      // Should not be called immediately due to debounce
      expect(mockLive.pushEvent).not.toHaveBeenCalled();
      
      vi.advanceTimersByTime(150);
      
      expect(mockLive.pushEvent).toHaveBeenCalledWith(
        "validate",
        { user_form: { name: "Changed" } },
        expect.any(Function)
      );
      vi.useRealTimers();
    });

    it("should trigger immediate validation on blur", () => {
      let form: any;
      createRoot(() => {
        form = useLiveForm("my_form_data");
      });
      
      const nameField = form.field("name");
      nameField.inputAttrs().onBlur();
      
      expect(mockLive.pushEvent).toHaveBeenCalledWith(
        "validate",
        { user_form: { name: "Initial" } },
        expect.any(Function)
      );
    });

    it("should support liveSubmit directive", () => {
      const TestComponent = () => {
        const form = useLiveForm("my_form_data");
        // Directive usage in Solid usually requires the variable to be in scope
        const _ = liveSubmit;
        return (
          <form use:liveSubmit={form}>
            <button type="submit">Submit</button>
          </form>
        );
      };

      const { getByRole } = render(() => <TestComponent />);
      const button = getByRole("button");
      
      button.click();
      
      expect(mockLive.pushEvent).toHaveBeenCalledWith(
        "submit",
        { user_form: { name: "Initial" } },
        expect.any(Function)
      );
    });
  });
});
