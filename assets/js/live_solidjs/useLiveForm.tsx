import {
  createContext,
  useContext,
  createMemo,
  createSignal,
  on,
  createEffect,
  onCleanup,
  Component,
  JSX,
  splitProps,
  Accessor,
} from "solid-js";
import { createStore, produce, reconcile, unwrap } from "solid-js/store";
import { useLiveSolidJS } from "./context";
import {
  parsePath,
  getValueByPath,
  setValueByPath,
  deepClone,
  debounce,
  deepEqual,
  sanitizeId,
} from "./formUtils";

// --- TYPE DEFINITIONS ---

// Injection key for providing form instances to child components
const LiveFormContext = createContext<UseLiveFormReturn<any> | undefined>(
  undefined
);

/**
 * Maps form field structure to a corresponding structure for validation errors
 */
export type FormErrors<T extends object> = {
  [K in keyof T]?: T[K] extends object ? FormErrors<T[K]> : string[];
};

/**
 * Base form interface representing the data coming from the server
 */
export interface Form<T extends object> {
  name: string;
  values: T;
  errors: FormErrors<T>;
  valid: boolean;
}

// TypeScript utility types for path safety
type PathsToStringProps<T> = T extends string | number | boolean | Date
  ? never
  : T extends readonly (infer U)[]
  ? U extends object
    ? `[${number}]` | `[${number}].${PathsToStringProps<U>}`
    : `[${number}]`
  : T extends object
  ? {
      [K in keyof T]: K extends string | number
        ? T[K] extends readonly (infer U)[]
          ? U extends object
            ?
                | `${K}`
                | `${K}[${number}]`
                | `${K}[${number}].${PathsToStringProps<U>}`
            : `${K}` | `${K}[${number}]`
          : T[K] extends object
          ? `${K}` | `${K}.${PathsToStringProps<T[K]>}`
          : `${K}`
        : never;
    }[keyof T]
  : never;

// Get type at path
type PathValue<T, P extends string> = P extends `${infer Key}[${infer Index}].${infer Rest}`
  ? Key extends keyof T
    ? T[Key] extends readonly (infer U)[]
      ? PathValue<U, Rest>
      : never
    : never
  : P extends `${infer Key}[${infer Index}]`
  ? Key extends keyof T
    ? T[Key] extends readonly (infer U)[]
      ? U
      : never
    : never
  : P extends `${infer Key}.${infer Rest}`
  ? Key extends keyof T
    ? PathValue<T[Key], Rest>
    : never
  : P extends `[${infer Index}]`
  ? T extends readonly (infer U)[]
    ? U
    : never
  : P extends keyof T
  ? T[P]
  : never;

// Helper type to resolve array field types
type ArrayFieldPath<T, P extends string | number> = P extends number
  ? FormField<T>
  : P extends `[${number}]`
  ? FormField<T>
  : P extends `[${number}].${infer Rest}`
  ? PathValue<T, Rest> extends readonly (infer U)[]
    ? FormFieldArray<U>
    : FormField<PathValue<T, Rest>>
  : P extends keyof T
  ? T[P] extends readonly (infer U)[]
    ? FormFieldArray<U>
    : FormField<T[P]>
  : FormField<any>;

// Helper type for array field array paths
type ArrayFieldArrayPath<T, P extends string | number> = P extends number
  ? never
  : P extends `[${number}]`
  ? never
  : P extends `[${number}].${infer Rest}`
  ? PathValue<T, Rest> extends readonly (infer U)[]
    ? FormFieldArray<U>
    : never
  : P extends keyof T
  ? T[P] extends readonly (infer U)[]
    ? FormFieldArray<U>
    : never
  : never;

export interface FieldOptions {
  type?: string;
  value?: any;
}

export interface FormOptions {
  changeEvent?: string | null;
  submitEvent?: string;
  debounceInMiliseconds?: number;
  prepareData?: (data: any) => any;
}

export interface FormField<T> {
  value: Accessor<T>;
  errors: Accessor<string[]>;
  errorMessage: Accessor<string | undefined>;
  isValid: Accessor<boolean>;
  isDirty: Accessor<boolean>;
  isTouched: Accessor<boolean>;
  inputAttrs: Accessor<any>;
  onInput: (e: Event | T) => void;
  onBlur: () => void;
  _options: FieldOptions;
  field<K extends keyof T>(
    key: K,
    options?: FieldOptions
  ): T[K] extends readonly (infer U)[] ? FormFieldArray<U> : FormField<T[K]>;
  fieldArray<K extends keyof T>(
    key: K
  ): T[K] extends readonly (infer U)[] ? FormFieldArray<U> : never;
  blur: () => void;
}

export interface FormFieldArray<T> extends Omit<FormField<T[]>, "field" | "fieldArray"> {
  add: (item?: Partial<T>) => Promise<any>;
  remove: (index: number) => Promise<any>;
  move: (from: number, to: number) => Promise<any>;
  fields: Accessor<FormField<T>[]>;
  field: <P extends string | number>(
    path: P,
    options?: FieldOptions
  ) => ArrayFieldPath<T, P>;
  fieldArray: <P extends string | number>(path: P) => ArrayFieldArrayPath<T, P>;
}

export interface UseLiveFormReturn<T extends object> {
  name: string;
  isValid: Accessor<boolean>;
  isDirty: Accessor<boolean>;
  isTouched: Accessor<boolean>;
  isValidating: Accessor<boolean>;
  submitCount: Accessor<number>;
  initialValues: T;
  field<P extends PathsToStringProps<T>>(
    path: P,
    options?: FieldOptions
  ): FormField<PathValue<T, P>>;
  fieldArray<P extends PathsToStringProps<T>>(
    path: P
  ): PathValue<T, P> extends readonly (infer U)[] ? FormFieldArray<U> : never;
  submit: () => Promise<Form<T>>;
  reset: () => void;
}

import { isServer } from "solid-js/web";

/**
 * Custom directive for SolidJS to handle Phoenix LiveView form submission.
 * 
 * Usage: <form use:liveSubmit={form}>
 */
export function liveSubmit(el: HTMLFormElement, formAccessor: Accessor<UseLiveFormReturn<any>>) {
  if (isServer) return;
  
  const form = formAccessor();
  
  const handleSubmit = (e: Event) => {
    e.preventDefault();
    form.submit().catch(err => console.error("[LiveSolidJS] Form submission failed:", err));
  };

  el.addEventListener("submit", handleSubmit);
  onCleanup(() => el.removeEventListener("submit", handleSubmit));
}

// Add to global JSX namespace for the directive
declare module "solid-js" {
  namespace JSX {
    interface Directives {
      liveSubmit: UseLiveFormReturn<any>;
    }
  }
}

// --- HOOK IMPLEMENTATION ---

export function useLiveForm<T extends object>(
  formProp: Accessor<Form<T>> | string,
  options: FormOptions = {}
): UseLiveFormReturn<T> {
  const live = useLiveSolidJS() as any;
  
  // If a string is passed, it refers to a prop name in the component
  const getFormProp = (): Form<T> => {
    if (typeof formProp === "string") {
      return (live as any).props?.[formProp] || { name: formProp, values: {} as T, errors: {} as FormErrors<T>, valid: true };
    }
    const data = formProp();
    return data || { name: "unknown", values: {} as T, errors: {} as FormErrors<T>, valid: true };
  };

  const {
    changeEvent = null,
    submitEvent = "submit",
    debounceInMiliseconds = 300,
    prepareData = (data: any) => data,
  } = options;

  const [initialValues, setInitialValues] = createStore(
    deepClone(getFormProp().values || {} as T)
  );
  const [currentValues, setCurrentValues] = createStore(
    deepClone(getFormProp().values || {} as T)
  );
  const [currentErrors, setCurrentErrors] = createStore(
    deepClone(getFormProp().errors || {} as FormErrors<T>)
  );

  const [touchedFields, setTouchedFields] = createStore<{ [key: string]: boolean }>({});
  const [submitCount, setSubmitCount] = createSignal(0);

  const fieldCache = new Map<string, FormField<any>[]>();
  const fieldArrayCache = new Map<string, FormFieldArray<any>>();

  function hasAnyErrors(errors: any): boolean {
    if (!errors) return false;
    if (Array.isArray(errors)) {
      if (errors.length === 0) return false;
      if (typeof errors[0] === "string") return errors.length > 0;
      return errors.some((item) => hasAnyErrors(item));
    }
    if (typeof errors === "object" && errors !== null) {
      return Object.values(errors).some((value) => hasAnyErrors(value));
    }
    return false;
  }

  const isValid = createMemo(() => !hasAnyErrors(currentErrors));
  const isDirty = createMemo(() => !deepEqual(currentValues, initialValues));
  const isTouched = createMemo(() => submitCount() > 0 || Object.keys(touchedFields).length > 0);

  const sendChanges = async (): Promise<any> => {
    const targetEvent = changeEvent || "validate"; // Default to "validate" if none provided
    const values = unwrap(currentValues);
    const data = prepareData(values);
    
    return new Promise((resolve) => {
      let hasResolved = false;
      const safetyTimeout = setTimeout(() => {
        if (!hasResolved) {
          hasResolved = true;
          console.warn(`[LiveSolidJS] Validation request '${targetEvent}' timed out on client`);
          resolve({ timeout: true });
        }
      }, 5000); // 5s failsafe

      if (live) {
        live.pushEvent(targetEvent, { [getFormProp().name]: data }, (result: any) => {
          if (!hasResolved) {
            hasResolved = true;
            clearTimeout(safetyTimeout);
            resolve(result);
          }
        });
      } else {
        console.warn("LiveSolidJS context not available");
        clearTimeout(safetyTimeout);
        resolve(null);
      }
    });
  };

  const { debouncedFn: debouncedSendChanges, isPending: isValidatingChanges } =
    debounce(sendChanges, debounceInMiliseconds);

  function createFormField<V>(path: string, options: FieldOptions = {}): FormField<V> {
    if (!fieldCache.has(path)) {
      fieldCache.set(path, []);
    }
    const fieldsForPath = fieldCache.get(path)!;
    const existingField = fieldsForPath.find((f) => deepEqual(f._options, options));
    if (existingField) {
      return existingField as FormField<V>;
    }

    const keys = parsePath(path);
    const fieldId =
      sanitizeId(path) +
      (options.value !== undefined ? `_${sanitizeId(String(options.value))}` : "");

    const fieldValue = createMemo(() => getValueByPath(currentValues, keys));
    const setFieldValue = (newValue: V) => {
        setCurrentValues(produce(s => {
            setValueByPath(s, keys, newValue);
        }));
        debouncedSendChanges().catch(err => console.error("[LiveSolidJS] Validation error:", err));
    };

    const fieldErrors = createMemo(() => {
        const errors = getValueByPath(currentErrors, keys);
        return Array.isArray(errors) ? errors : [];
    });
    const fieldErrorMessage = createMemo(() => fieldErrors()[0]);
    const fieldIsValid = createMemo(() => fieldErrors().length === 0);
    const fieldIsTouched = createMemo(() => submitCount() > 0 || !!touchedFields[path]);
    const fieldIsDirty = createMemo(() => !deepEqual(fieldValue(), getValueByPath(initialValues, keys)));

    const onBlur = () => {
      if (!touchedFields[path]) {
        setTouchedFields(path, true);
        sendChanges(); // Immediate validation on blur if touched
      }
    };

    const onInput = (e: Event | V) => {
      let newValue: V;
      if (e instanceof Event) {
        newValue = (e.target as any).value as V;
      } else {
        newValue = e as V;
      }
      setFieldValue(newValue);
    };

    const isMultiCheckboxValue = createMemo(() => options.type === "checkbox" && Array.isArray(fieldValue()));

    const fieldInputAttrs = createMemo<any>(() => {
        const baseAttrs = {
            name: `${getFormProp().name}[${path}]`,
            id: fieldId,
            type: options.type,
            onBlur: onBlur,
            "aria-invalid": !fieldIsValid(),
            get "aria-describedby"() {
                return fieldErrors().length > 0 ? `${fieldId}-error` : undefined;
            },
        };

        if (isMultiCheckboxValue()) {
            return {
                ...baseAttrs,
                value: options.value,
                get checked() { return (fieldValue() as V[] || []).includes(options.value) },
                onInput: (e: Event) => {
                    const target = e.target as HTMLInputElement;
                    const currentArray = (fieldValue() as V[] || []).slice();
                    const idx = currentArray.indexOf(options.value);
                    if (target.checked && idx === -1) {
                        currentArray.push(options.value);
                    } else if (!target.checked && idx !== -1) {
                        currentArray.splice(idx, 1);
                    }
                    setFieldValue(currentArray as V);
                }
            };
        } else if (options.type === "checkbox") {
            const optionsValue = options.value !== undefined ? options.value : true;
            return {
                ...baseAttrs,
                value: options.value,
                get checked() { return fieldValue() === optionsValue },
                onInput: (e: Event) => {
                    const target = e.target as HTMLInputElement;
                    setFieldValue(target.checked ? (optionsValue as V) : (null as V));
                },
            };
        } else {
            return {
                ...baseAttrs,
                get value() { return fieldValue() as string | number | undefined ?? '' },
                onInput: (e: Event) => {
                    const target = e.target as HTMLInputElement;
                    setFieldValue(target.value as V);
                },
            };
        }
    });

    const field: FormField<V> = {
      value: fieldValue,
      errors: fieldErrors,
      errorMessage: fieldErrorMessage,
      isValid: fieldIsValid,
      isDirty: fieldIsDirty,
      isTouched: fieldIsTouched,
      inputAttrs: fieldInputAttrs,
      onInput: onInput,
      onBlur: onBlur,
      _options: options,
      field<K extends keyof V>(
        key: K,
        options?: FieldOptions
      ): T[K] extends readonly (infer U)[] ? FormFieldArray<U> : FormField<T[K]> {
        const subPath = path ? `${path}.${String(key)}` : String(key);
        return createFormField(subPath, options) as any;
      },
      fieldArray<K extends keyof V>(
        key: K
      ): V[K] extends readonly (infer U)[] ? FormFieldArray<U> : never {
        const subPath = path ? `${path}.${String(key)}` : String(key);
        return createFormFieldArray(subPath) as any;
      },
      blur() {
        onBlur();
      },
    };

    fieldsForPath.push(field);
    return field;
  }

  function createFormFieldArray<V>(path: string): FormFieldArray<V> {
    if (fieldArrayCache.has(path)) {
        return fieldArrayCache.get(path) as FormFieldArray<V>;
    }
    const baseField = createFormField<V[]>(path);
    const keys = parsePath(path);

    const updateArray = (newArray: V[]) => {
        setCurrentValues(produce(s => setValueByPath(s, keys, newArray)));
        return debouncedSendChanges().catch(err => console.error("[LiveSolidJS] Validation error in array:", err));
    };

    const fieldArray: FormFieldArray<V> = {
        ...baseField,
        add(item?: Partial<V>) {
            const currentArray = baseField.value() || [];
            return updateArray([...currentArray, item as V]);
        },
        remove(index: number) {
            const currentArray = baseField.value() || [];
            return updateArray(currentArray.filter((_, i) => i !== index));
        },
        move(from: number, to: number) {
            const currentArray = [...(baseField.value() || [])];
            if (from >= 0 && from < currentArray.length && to >= 0 && to < currentArray.length) {
                const item = currentArray.splice(from, 1)[0];
                currentArray.splice(to, 0, item);
                return updateArray(currentArray);
            }
            return Promise.resolve();
        },
        fields: createMemo(() => {
            const array = baseField.value() || [];
            return array.map((_, index) => createFormField<V>(`${path}[${index}]`));
        }),
        field<P extends string | number>(pathOrIndex: P, options?: FieldOptions): ArrayFieldPath<V, P> {
            const subPath = typeof pathOrIndex === "number" ? `[${pathOrIndex}]` : pathOrIndex as string;
            return createFormField(`${path}${subPath}`, options) as any;
        },
        fieldArray<P extends string | number>(pathOrIndex: P): ArrayFieldArrayPath<V, P> {
            const subPath = typeof pathOrIndex === "number" ? `[${pathOrIndex}]` : pathOrIndex as string;
            return createFormFieldArray(`${path}${subPath}`) as any;
        },
    };

    fieldArrayCache.set(path, fieldArray);
    return fieldArray;
  }

  function updateFromServer(newForm: Form<T>) {
    setCurrentErrors(reconcile(newForm.errors || {}));
    if (!isValidatingChanges()) {
      setCurrentValues(reconcile(newForm.values || {}));
      setInitialValues(reconcile(newForm.values || {}));
    }
  }

  if (typeof formProp !== "string") {
    createEffect(on(formProp, (newForm) => {
      if (newForm) {
          updateFromServer(newForm)
      }
    }, { defer: true }));
  }

  const reset = () => {
    const initial = getFormProp();
    setCurrentValues(reconcile(initial.values));
    setTouchedFields(produce(s => {
        for (const key in s) {
            delete s[key];
        }
    }));
    setSubmitCount(0);
  };

  const submit = async () => {
    setSubmitCount(p => p + 1);

    if (live) {
      const data = prepareData(unwrap(currentValues));
      return new Promise<Form<T>>((resolve) => {
        let hasResolved = false;
        const safetyTimeout = setTimeout(() => {
          if (!hasResolved) {
            hasResolved = true;
            console.warn(`[LiveSolidJS] Form submission '${submitEvent}' timed out on client`);
            resolve({ timeout: true } as any);
          }
        }, 10000); // 10s for submit

        live.pushEvent(submitEvent, { [getFormProp().name]: data }, (result: any) => {
          if (!hasResolved) {
            hasResolved = true;
            clearTimeout(safetyTimeout);
            
            if (result && result.reset) {
              setTimeout(() => {
                  setInitialValues(reconcile(currentValues));
                  reset();
              }, 0);
            }
            resolve(result);
          }
        });
      });
    } else {
      console.warn("LiveSolidJS hook not available, form submission skipped");
      return Promise.resolve(undefined as any);
    }
  };

  const formInstance: UseLiveFormReturn<T> = {
    name: getFormProp().name,
    isValid,
    isDirty,
    isTouched,
    isValidating: isValidatingChanges,
    submitCount,
    initialValues: initialValues as T,
    submit,
    reset,
    field<P extends PathsToStringProps<T>>(
      path: P,
      options?: FieldOptions
    ): FormField<PathValue<T, P>> {
      return createFormField<PathValue<T, P>>(path as string, options);
    },
    fieldArray<P extends PathsToStringProps<T>>(path: P): any {
      return createFormFieldArray(path as string);
    },
  };

  return formInstance;
}

// --- CONTEXT PROVIDER & HELPER HOOKS ---

export const LiveFormProvider: Component<{
  form: UseLiveFormReturn<any>;
  children: JSX.Element;
}> = (props) => {
    const [_, rest] = splitProps(props, ["form"]);
    return (
        <LiveFormContext.Provider value={props.form}>
            {rest.children}
        </LiveFormContext.Provider>
    );
};

export function useField<T = any>(
  path: string,
  options?: FieldOptions
): FormField<T> {
  const form = useContext(LiveFormContext);
  if (!form) {
    throw new Error(
      "useField() must be used within a <LiveFormProvider> component"
    );
  }
  return form.field(path, options) as FormField<T>;
}

export function useArrayField<T = any>(path: string): FormFieldArray<T> {
  const form = useContext(LiveFormContext);
  if (!form) {
    throw new Error(
      "useArrayField() must be used within a <LiveFormProvider> component"
    );
  }
  return form.fieldArray(path) as FormFieldArray<T>;
}
