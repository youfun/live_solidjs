import { createSignal, onCleanup } from "solid-js";

/**
 * Parses a path string like "user.items[0].name" into an array of keys
 */
export function parsePath(path: string): (string | number)[] {
  if (!path) return [];

  const keys: (string | number)[] = [];
  let current = "";
  let i = 0;

  while (i < path.length) {
    const char = path[i];

    if (char === ".") {
      if (current) {
        keys.push(current);
        current = "";
      }
    } else if (char === "[") {
      if (current) {
        keys.push(current);
        current = "";
      }

      // Find the closing bracket
      i++;
      let bracketContent = "";
      while (i < path.length && path[i] !== "]") {
        bracketContent += path[i];
        i++;
      }

      if (path[i] === "]") {
        const index = parseInt(bracketContent, 10);
        if (!isNaN(index)) {
          keys.push(index);
        } else {
          keys.push(bracketContent); // String key in brackets
        }
      }
    } else {
      current += char;
    }

    i++;
  }

  if (current) {
    keys.push(current);
  }

  return keys;
}

/**
 * Gets a value from an object using a parsed path
 */
export function getValueByPath(obj: any, keys: (string | number)[]): any {
  let current = obj;

  for (const key of keys) {
    if (current == null) return undefined;
    current = current[key];
  }

  return current;
}

/**
 * Sets a value in an object using a parsed path. This function mutates the object.
 */
export function setValueByPath(
  obj: any,
  keys: (string | number)[],
  value: any
): void {
  if (keys.length === 0) return;

  let current = obj;

  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i];
    if (current[key] == null) {
      // Create object or array based on next key type
      const nextKey = keys[i + 1];
      current[key] = typeof nextKey === "number" ? [] : {};
    }
    current = current[key];
  }

  const lastKey = keys[keys.length - 1];
  current[lastKey] = value;
}


export function deepClone<T>(obj: T): T {
  try {
    // Try structuredClone first for better performance
    if (typeof structuredClone === "function") {
      return structuredClone(obj);
    }
  } catch (e) {
    // If structuredClone fails, fall back to JSON method
  }
  
  // Fallback to JSON parse/stringify
  try {
    return JSON.parse(JSON.stringify(obj));
  } catch (e) {
    // If JSON method also fails, return a shallow copy
    if (Array.isArray(obj)) {
      return [...obj] as T;
    } else if (obj !== null && typeof obj === "object") {
      return { ...obj } as T;
    }
    return obj;
  }
}

/**
 * Helper function to replace reactive object contents while preserving reactivity
 * This is for solid-js stores
 */
export function replaceStore(target: any, source: any) {
    // Remove properties that exist in target but not in source
    for (const key in target) {
      if (!(key in source)) {
        delete target[key];
      }
    }
  
    // Recursively update/add properties from source
    for (const key in source) {
      if (typeof source[key] === "object" && source[key] !== null && !Array.isArray(source[key])) {
        // Handle nested objects
        if (!target[key] || typeof target[key] !== "object" || Array.isArray(target[key])) {
          target[key] = {};
        }
        replaceStore(target[key], source[key]);
      } else {
        // Handle primitive values and arrays
        target[key] = source[key];
      }
    }
}

/**
 * Deep equality comparison for objects
 */
export function deepEqual(a: any, b: any): boolean {
  if (a === b) return true;
  if (a == null || b == null) return false;
  if (typeof a !== 'object' || typeof b !== 'object') return false;
  
  const keysA = Object.keys(a).sort();
  const keysB = Object.keys(b).sort();
  
  if (keysA.length !== keysB.length) return false;
  
  for (let i = 0; i < keysA.length; i++) {
    if (keysA[i] !== keysB[i]) return false;
    if (!deepEqual(a[keysA[i]], b[keysB[i]])) return false;
  }
  
  return true;
}


/**
 * Sanitizes a string for use as an HTML ID attribute
 */
export function sanitizeId(input: string): string {
    return input.replace(/\./g, "_").replace(/\[|\]/g, "_").replace(/_+/g, "_").replace(/^_|_$/g, "");
}

/**
 * Debounce function for SolidJS
 */
export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  wait?: number
): {
  debouncedFn: (...args: Parameters<T>) => Promise<Awaited<ReturnType<T>>>;
  isPending: () => boolean;
} => {
  if (!wait || wait <= 0) {
    return {
      debouncedFn: func,
      isPending: () => false,
    };
  }

  let timeout: ReturnType<typeof setTimeout> | null = null;
  const [isPending, setIsPending] = createSignal(false);
  let pendingResolvers: Array<{
    resolve: (value: Awaited<ReturnType<T>>) => void;
    reject: (error: any) => void;
  }> = [];

  const debouncedFn = (...args: Parameters<T>) => {
    return new Promise<Awaited<ReturnType<T>>>((resolve, reject) => {
      pendingResolvers.push({ resolve, reject });
      setIsPending(true);

      if (timeout !== null) clearTimeout(timeout);

      timeout = setTimeout(async () => {
        const currentResolvers = pendingResolvers;
        pendingResolvers = [];
        
        try {
          const result = await func(...args);
          currentResolvers.forEach(({ resolve }) => resolve(result));
        } catch (error) {
          currentResolvers.forEach(({ reject }) => reject(error));
        } finally {
          setIsPending(false);
          timeout = null;
        }
      }, wait);
    });
  };

  onCleanup(() => {
    if (timeout) {
      clearTimeout(timeout);
    }
  });

  return { debouncedFn, isPending };
};
