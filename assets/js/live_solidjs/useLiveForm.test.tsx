import { describe, it, expect, beforeEach, vi } from "vitest";
import { createSignal, createRoot, onCleanup } from "solid-js";
import { render, cleanup } from "@solidjs/testing-library";

// Mock useLiveSolidJS to prevent injection errors
vi.mock("./context", () => ({
  useLiveSolidJS: vi.fn(),
}));

import { useLiveForm, type Form, type FormErrors } from "./useLiveForm";
import { useLiveSolidJS } from "./context";

const mockUseLiveSolidJS = useLiveSolidJS as any;
let mockLiveSolidJS: any;

// Helper to create forms within a reactive root
function createFormInScope<T extends object>(formSignal: any, options?: any) {
  let form: any;
  createRoot((dispose) => {
    form = useLiveForm(formSignal, options);
    onCleanup(dispose);
  });
  return form;
}

interface TestForm {
  name: string;
  email: string;
  age: number;
  profile: {
    bio: string;
    skills: string[];
  };
  items: Array<{
    name: string;
    tags: string[];
  }>;
  acceptTerms?: boolean;
  preferences?: string[];
}

function createFormSignal(overrides: Partial<Form<TestForm>> = {}) {
  const baseForm: Form<TestForm> = {
    name: "test_form",
    values: {
      name: "John Doe",
      email: "john@example.com",
      age: 30,
      profile: {
        bio: "Software developer",
        skills: ["JavaScript", "TypeScript"],
      },
      items: [
        { name: "Item 1", tags: ["tag1", "tag2"] },
        { name: "Item 2", tags: ["tag3"] },
      ],
    },
    errors: {} as FormErrors<TestForm>,
    valid: true,
  };
  const [signal, setSignal] = createSignal({
    ...baseForm,
    ...overrides,
    errors: (overrides.errors || {}) as FormErrors<TestForm>,
  });
  return [signal, setSignal] as const;
}

function createFormWithErrors() {
  return createFormSignal({
    errors: {
      name: ["Name is required"],
      email: ["Invalid email format"],
      profile: {
        bio: ["Bio is too short"],
      },
      items: [{ name: ["Item name required"] }, {}],
    },
  });
}

describe("useLiveForm", () => {
  beforeEach(() => {
    mockLiveSolidJS = {
      pushEvent: vi.fn((_event: any, _payload: any, callback: any) => {
        if (callback) {
          setTimeout(() => callback({ reset: true }), 0);
        }
        return Promise.resolve({ reset: true });
      }),
    };
    mockUseLiveSolidJS.mockReturnValue(mockLiveSolidJS);
    cleanup();
  });

  describe("basic form initialization", () => {
    it("should initialize form with proper state", () => {
      const [formSignal] = createFormSignal();
      const form = createFormInScope(formSignal);

      expect(form.initialValues).toEqual(formSignal().values);
      expect(form.isValid()).toBe(true);
      expect(form.isDirty()).toBe(false);
      expect(form.isTouched()).toBe(false);
    });
  });

  describe("field creation and path resolution", () => {
    it("should create field for simple property", () => {
      const [formSignal] = createFormSignal();
      const form = createFormInScope(formSignal);
      const nameField = form.field("name");

      expect(nameField.value()).toBe("John Doe");
      expect(nameField.errors()).toEqual([]);
      expect(nameField.errorMessage()).toBeUndefined();
      expect(nameField.isValid()).toBe(true);
      expect(nameField.isDirty()).toBe(false);
      expect(nameField.isTouched()).toBe(false);
    });

    it("should create field for nested property", () => {
      const [formSignal] = createFormSignal();
      const form = createFormInScope(formSignal);
      const bioField = form.field("profile.bio");

      expect(bioField.value()).toBe("Software developer");
      expect(bioField.isValid()).toBe(true);
    });

    it("should create field for array element", () => {
        const [formSignal] = createFormSignal();
        const form = createFormInScope(formSignal);
        const itemNameField = form.field("items[0].name");
  
        expect(itemNameField.value()).toBe("Item 1");
        expect(itemNameField.isValid()).toBe(true);
    });
  });

  describe("field value updates", () => {
    it("should update field value via inputAttrs", async () => {
      const [formSignal] = createFormSignal();
      const form = createFormInScope(formSignal);
      const nameField = form.field("name");

      const mockEvent = { target: { value: "Jane Doe" } } as unknown as Event;
      nameField.inputAttrs().onInput(mockEvent);

      expect(nameField.value()).toBe("Jane Doe");
    });
  });

  describe("form state tracking", () => {
    it("should track touched state when blur is called", async () => {
      const [formSignal] = createFormSignal();
      const form = createFormInScope(formSignal);
      const nameField = form.field("name");

      expect(nameField.isTouched()).toBe(false);
      expect(form.isTouched()).toBe(false);

      nameField.blur();
      
      expect(nameField.isTouched()).toBe(true);
      expect(form.isTouched()).toBe(true);
    });

    it("should track dirty state when value changes", async () => {
      const [formSignal] = createFormSignal();
      const form = createFormInScope(formSignal);
      const nameField = form.field("name");

      expect(nameField.isDirty()).toBe(false);
      
      const mockEvent = { target: { value: "Jane Doe" } } as unknown as Event;
      nameField.inputAttrs().onInput(mockEvent);

      expect(nameField.isDirty()).toBe(true);
    });
  });

  describe("form reset", () => {
    it("should reset all values to initial state", async () => {
        const [formSignal] = createFormSignal();
        const form = createFormInScope(formSignal);
        const nameField = form.field("name");

        const mockEvent = { target: { value: "Jane Doe" } } as unknown as Event;
        nameField.inputAttrs().onInput(mockEvent);
        nameField.blur();

        expect(nameField.value()).toBe("Jane Doe");
        expect(nameField.isTouched()).toBe(true);

        form.reset();

        expect(nameField.value()).toBe("John Doe");
        expect(nameField.isTouched()).toBe(false);
        expect(form.isTouched()).toBe(false);
    });
  });

  describe("validation and error handling", () => {
    it("should reflect validation errors from server", () => {
      const [formSignal] = createFormWithErrors();
      const form = createFormInScope(formSignal);

      expect(form.isValid()).toBe(false);

      const nameField = form.field("name");
      expect(nameField.errors()).toEqual(["Name is required"]);
      expect(nameField.errorMessage()).toBe("Name is required");
      expect(nameField.isValid()).toBe(false);

      const bioField = form.field("profile.bio");
      expect(bioField.errors()).toEqual(["Bio is too short"]);
      expect(bioField.isValid()).toBe(false);

      const itemNameField = form.field("items[0].name");
      expect(itemNameField.errors()).toEqual(["Item name required"]);
      expect(itemNameField.isValid()).toBe(false);
    });
  });

  describe("inputAttrs helper", () => {
    it("should provide basic input attributes", () => {
        const [formSignal] = createFormSignal();
        const form = createFormInScope(formSignal);
        const nameField = form.field("name");

        const attrs = nameField.inputAttrs();

        expect(attrs.value).toBe("John Doe");
        expect(attrs.name).toBe("test_form[name]");
        expect(attrs.id).toBe("name");
        expect(attrs["aria-invalid"]).toBe(false);
        expect(attrs["aria-describedby"]).toBeUndefined();
    });

    it("should set aria-invalid when field has errors", () => {
        const [formSignal] = createFormWithErrors();
        const form = createFormInScope(formSignal);
        const nameField = form.field("name");
        expect(nameField.inputAttrs()["aria-invalid"]).toBe(true);
    });
  });

  describe("array fields", () => {
    it("should add items to array", async () => {
        const [formSignal] = createFormSignal();
        const form = createFormInScope(formSignal);
        const skillsArray = form.fieldArray("profile.skills");

        skillsArray.add("SolidJS");

        expect(skillsArray.value()).toEqual(["JavaScript", "TypeScript", "SolidJS"]);
        expect(skillsArray.fields().length).toBe(3);
    });

    it("should remove items from array", async () => {
        const [formSignal] = createFormSignal();
        const form = createFormInScope(formSignal);
        const skillsArray = form.fieldArray("profile.skills");

        skillsArray.remove(0);

        expect(skillsArray.value()).toEqual(["TypeScript"]);
        expect(skillsArray.fields().length).toBe(1);
    });

    it("should move items in array", async () => {
        const [formSignal] = createFormSignal();
        const form = createFormInScope(formSignal);
        const skillsArray = form.fieldArray("profile.skills");

        skillsArray.move(0, 1);

        expect(skillsArray.value()).toEqual(["TypeScript", "JavaScript"]);
    });
  });

  describe("form submission", () => {
    it("should call pushEvent on submit", async () => {
        const [formSignal] = createFormSignal();
        const form = createFormInScope(formSignal);
        await form.submit();
        expect(mockLiveSolidJS.pushEvent).toHaveBeenCalledWith("submit", {
            test_form: expect.any(Object)
        }, expect.any(Function));
    });

    it("should use prepareData function before sending to server", async () => {
        const [formSignal] = createFormSignal();
        const prepareData = vi.fn(data => ({ transformed: data }));
        const form = createFormInScope(formSignal, { prepareData });
  
        await form.submit();
  
        expect(prepareData).toHaveBeenCalledWith(expect.any(Object));
        expect(mockLiveSolidJS.pushEvent).toHaveBeenCalledWith("submit", {
            test_form: { transformed: expect.any(Object) }
        }, expect.any(Function));
    });
  });
});
