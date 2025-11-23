import { describe, it, expect } from "vitest";
import {
  getValueByPointer,
  applyOperation,
  applyPatch,
  type Operation,
  type AddOperation,
  type RemoveOperation,
  type ReplaceOperation,
  type MoveOperation,
  type CopyOperation,
  type TestOperation,
  type UpsertOperation,
  type LimitOperation,
} from "./jsonPatch";

describe("getValueByPointer", () => {
  const testDoc = {
    foo: "bar",
    baz: [1, 2, 3],
    nested: {
      key: "value",
      array: ["a", "b", "c"],
    },
    "special~key": "tilde",
    "slash/key": "slash",
  };

  it("should return root document for empty pointer", () => {
    expect(getValueByPointer(testDoc, "")).toBe(testDoc);
  });

  it("should get simple property", () => {
    expect(getValueByPointer(testDoc, "/foo")).toBe("bar");
  });

  it("should get array element by index", () => {
    expect(getValueByPointer(testDoc, "/baz/1")).toBe(2);
  });

  it("should get last array element with -", () => {
    expect(getValueByPointer(testDoc, "/baz/-")).toBe(3);
  });

  it("should get nested property", () => {
    expect(getValueByPointer(testDoc, "/nested/key")).toBe("value");
  });

  it("should get nested array element", () => {
    expect(getValueByPointer(testDoc, "/nested/array/0")).toBe("a");
  });

  it("should handle escaped tilde characters", () => {
    expect(getValueByPointer(testDoc, "/special~0key")).toBe("tilde");
  });

  it("should handle escaped slash characters", () => {
    expect(getValueByPointer(testDoc, "/slash~1key")).toBe("slash");
  });
});

describe("applyOperation", () => {
  describe("root operations", () => {
    it("should add to root", () => {
      const doc = { foo: "bar" };
      const op: AddOperation = { op: "add", path: "", value: { new: "value" } };
      const result = applyOperation(doc, op);
      expect(result).toEqual({ new: "value" });
    });

    it("should replace root", () => {
      const doc = { foo: "bar" };
      const op: ReplaceOperation = { op: "replace", path: "", value: { new: "value" } };
      const result = applyOperation(doc, op);
      expect(result).toEqual({ new: "value" });
    });

    it("should remove root", () => {
      const doc = { foo: "bar" };
      const op: RemoveOperation = { op: "remove", path: "" };
      const result = applyOperation(doc, op);
      expect(result).toBeNull();
    });

    it("should move from root", () => {
      const doc = { source: "value", target: {} };
      const op: MoveOperation = { op: "move", path: "", from: "/source" };
      const result = applyOperation(doc, op);
      expect(result).toBe("value");
    });

    it("should copy from root", () => {
      const doc = { source: "value" };
      const op: CopyOperation = { op: "copy", path: "", from: "/source" };
      const result = applyOperation(doc, op);
      expect(result).toBe("value");
    });

    it("should test root", () => {
      const doc = { foo: "bar" };
      const op: TestOperation = { op: "test", path: "", value: { foo: "bar" } };
      const result = applyOperation(doc, op);
      expect(result).toBe(doc);
    });
  });

  describe("object operations", () => {
    it("should add property to object", () => {
      const doc = { foo: "bar" };
      const op: AddOperation = { op: "add", path: "/baz", value: "qux" };
      applyOperation(doc, op);
      expect(doc).toEqual({ foo: "bar", baz: "qux" });
    });

    it("should replace property in object", () => {
      const doc = { foo: "bar" };
      const op: ReplaceOperation = { op: "replace", path: "/foo", value: "baz" };
      applyOperation(doc, op);
      expect(doc).toEqual({ foo: "baz" });
    });

    it("should remove property from object", () => {
      const doc = { foo: "bar", baz: "qux" };
      const op: RemoveOperation = { op: "remove", path: "/foo" };
      applyOperation(doc, op);
      expect(doc).toEqual({ baz: "qux" });
    });

    it("should move property within object", () => {
      const doc = { foo: "bar", baz: "qux" };
      const op: MoveOperation = { op: "move", path: "/new", from: "/foo" };
      applyOperation(doc, op);
      expect(doc).toEqual({ baz: "qux", new: "bar" });
    });

    it("should copy property within object", () => {
      const doc = { foo: "bar", baz: "qux" };
      const op: CopyOperation = { op: "copy", path: "/new", from: "/foo" };
      applyOperation(doc, op);
      expect(doc).toEqual({ foo: "bar", baz: "qux", new: "bar" });
    });

    it("should handle nested object operations", () => {
      const doc = { nested: { foo: "bar" } };
      const op: AddOperation = { op: "add", path: "/nested/baz", value: "qux" };
      applyOperation(doc, op);
      expect(doc).toEqual({ nested: { foo: "bar", baz: "qux" } });
    });
  });

  describe("array operations", () => {
    it("should add element to array at specific index", () => {
      const doc = { arr: [1, 2, 3] };
      const op: AddOperation = { op: "add", path: "/arr/1", value: "new" };
      applyOperation(doc, op);
      expect(doc).toEqual({ arr: [1, "new", 2, 3] });
    });

    it("should add element to end of array with -", () => {
      const doc = { arr: [1, 2, 3] };
      const op: AddOperation = { op: "add", path: "/arr/-", value: "new" };
      applyOperation(doc, op);
      expect(doc).toEqual({ arr: [1, 2, 3, "new"] });
    });

    it("should replace element in array", () => {
      const doc = { arr: [1, 2, 3] };
      const op: ReplaceOperation = { op: "replace", path: "/arr/1", value: "new" };
      applyOperation(doc, op);
      expect(doc).toEqual({ arr: [1, "new", 3] });
    });

    it("should remove element from array", () => {
      const doc = { arr: [1, 2, 3] };
      const op: RemoveOperation = { op: "remove", path: "/arr/1" };
      applyOperation(doc, op);
      expect(doc).toEqual({ arr: [1, 3] });
    });

    it("should move element within array", () => {
      const doc = { arr: [1, 2, 3], other: "value" };
      const op: MoveOperation = { op: "move", path: "/arr/0", from: "/arr/2" };
      applyOperation(doc, op);
      expect(doc.arr).toEqual([3, 1, 2]);
    });

    it("should copy element within array", () => {
      const doc = { arr: [1, 2, 3] };
      const op: CopyOperation = { op: "copy", path: "/arr/1", from: "/arr/0" };
      applyOperation(doc, op);
      expect(doc).toEqual({ arr: [1, 1, 2, 3] });
    });

    it("should handle move from object to array", () => {
      const doc = { obj: { foo: "bar" }, arr: [1, 2] };
      const op: MoveOperation = { op: "move", path: "/arr/1", from: "/obj/foo" };
      applyOperation(doc, op);
      expect(doc).toEqual({ obj: {}, arr: [1, "bar", 2] });
    });
  });

  describe("upsert operation", () => {
    it("should add element if __dom_id doesn't exist", () => {
      const doc = { arr: [{ __dom_id: "1" }, { __dom_id: "2" }] };
      const op: UpsertOperation = { 
        op: "upsert", 
        path: "/arr/-", 
        value: { __dom_id: "3", name: "New" } 
      };
      applyOperation(doc, op);
      expect(doc.arr).toHaveLength(3);
      expect(doc.arr[2]).toEqual({ __dom_id: "3", name: "New" });
    });

    it("should update element if __dom_id matches", () => {
      const doc = { arr: [{ __dom_id: "1", name: "Old" }, { __dom_id: "2" }] };
      const op: UpsertOperation = { 
        op: "upsert", 
        path: "/arr/-", 
        value: { __dom_id: "1", name: "Updated" } 
      };
      applyOperation(doc, op);
      expect(doc.arr).toHaveLength(2);
      expect(doc.arr[0]).toEqual({ __dom_id: "1", name: "Updated" });
    });
  });

  describe("limit operation", () => {
    it("should limit array to specified max length", () => {
      const doc = { arr: [1, 2, 3, 4, 5] };
      const op: LimitOperation = { op: "limit", path: "/arr", value: 3 };
      applyOperation(doc, op);
      expect(doc.arr).toEqual([1, 2, 3]);
    });

    it("should keep array as is if already within limit", () => {
      const doc = { arr: [1, 2] };
      const op: LimitOperation = { op: "limit", path: "/arr", value: 5 };
      applyOperation(doc, op);
      expect(doc.arr).toEqual([1, 2]);
    });

    it("should handle empty arrays", () => {
      const doc = { arr: [] };
      const op: LimitOperation = { op: "limit", path: "/arr", value: 3 };
      applyOperation(doc, op);
      expect(doc.arr).toEqual([]);
    });
  });
});

describe("applyPatch", () => {
  it("should apply multiple operations in order", () => {
    const doc = { foo: "bar" };
    const patch: Operation[] = [
      { op: "add", path: "/baz", value: "qux" },
      { op: "replace", path: "/foo", value: "updated" },
      { op: "add", path: "/arr", value: [1, 2] },
    ];
    applyPatch(doc, patch);
    expect(doc).toEqual({ foo: "updated", baz: "qux", arr: [1, 2] });
  });

  it("should handle empty patch array", () => {
    const doc = { foo: "bar" };
    applyPatch(doc, []);
    expect(doc).toEqual({ foo: "bar" });
  });

  it("should handle stream operations", () => {
    const doc = { items: [] };
    const patch: Operation[] = [
      { op: "add", path: "/items/-", value: { id: 1, name: "Item 1" } },
      { op: "add", path: "/items/-", value: { id: 2, name: "Item 2" } },
    ];
    applyPatch(doc, patch);
    expect(doc.items).toHaveLength(2);
    expect(doc.items[0]).toEqual({ id: 1, name: "Item 1" });
    expect(doc.items[1]).toEqual({ id: 2, name: "Item 2" });
  });

  it("should handle upsert operations in patch", () => {
    const doc = { users: [] };
    const patch: Operation[] = [
      { op: "upsert", path: "/users/-", value: { __dom_id: "1", name: "User 1" } },
      { op: "upsert", path: "/users/-", value: { __dom_id: "2", name: "User 2" } },
      { op: "upsert", path: "/users/-", value: { __dom_id: "1", name: "User 1 Updated" } },
    ];
    applyPatch(doc, patch);
    expect(doc.users).toHaveLength(2);
    expect(doc.users[0]).toEqual({ __dom_id: "1", name: "User 1 Updated" });
    expect(doc.users[1]).toEqual({ __dom_id: "2", name: "User 2" });
  });

  it("should handle limit operations in patch", () => {
    const doc = { messages: [] };
    const patch: Operation[] = [
      { op: "add", path: "/messages/-", value: "msg1" },
      { op: "add", path: "/messages/-", value: "msg2" },
      { op: "add", path: "/messages/-", value: "msg3" },
      { op: "add", path: "/messages/-", value: "msg4" },
      { op: "limit", path: "/messages", value: 2 },
    ];
    applyPatch(doc, patch);
    expect(doc.messages).toEqual(["msg1", "msg2"]);
  });

  it("should handle complex nested operations", () => {
    const doc = { 
      users: [], 
      config: { theme: "light" } 
    };
    const patch: Operation[] = [
      { op: "add", path: "/users/-", value: { id: 1, name: "Alice" } },
      { op: "replace", path: "/config/theme", value: "dark" },
      { op: "add", path: "/users/-", value: { id: 2, name: "Bob" } },
      { op: "add", path: "/config/locale", value: "en-US" },
    ];
    applyPatch(doc, patch);
    expect(doc).toEqual({
      users: [
        { id: 1, name: "Alice" },
        { id: 2, name: "Bob" },
      ],
      config: { theme: "dark", locale: "en-US" },
    });
  });
});
