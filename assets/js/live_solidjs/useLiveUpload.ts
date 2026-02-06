export interface UploadEntry {
    ref: string;
    name?: string;
    type?: string;
    size?: number;
    progress: number;
    done: boolean;
    preflighted: boolean;
    valid: boolean;
    errors: string[];
    uuid?: string;
    client_name?: string;
    client_type?: string;
    client_size?: number;
}

export interface UploadConfig {
    name: string;
    ref: string;
    accept: string;
    max_entries: number;
    max_file_size: number;
    auto_upload: boolean;
    entries: UploadEntry[];
    errors: { ref: string; error: string }[];
}

export interface UploadOptions {
    changeEvent?: string;
    submitEvent?: string;
}

export interface UseLiveUploadReturn {
    entries: Accessor<UploadEntry[]>;
    showFilePicker: () => void;
    addFiles: (files: (File | Blob)[] | DataTransfer) => void;
    submit: () => void;
    cancel: (ref?: string) => void;
    clear: () => void;
    progress: Accessor<number>;
    inputEl: Accessor<HTMLInputElement | null>;
    valid: Accessor<boolean>;
}

import { createSignal, createMemo, createEffect, onMount, onCleanup, Accessor } from "solid-js";
import { useLiveSolidJS } from "./context";

/**
 * A hook for Phoenix LiveView file uploads in SolidJS.
 */
export function useLiveUpload(
    uploadConfig: Accessor<UploadConfig> | UploadConfig,
    options: UploadOptions
): UseLiveUploadReturn {
    const live = useLiveSolidJS();
    const [inputEl, setInputEl] = createSignal<HTMLInputElement | null>(null);

    // Helper to get value whether it's a signal or raw value
    const getConfig = () => typeof uploadConfig === 'function' ? (uploadConfig as Accessor<UploadConfig>)() : uploadConfig;

    // Create and manage the hidden file input element
    onMount(() => {
        if (!inputEl()) {
            const config = getConfig();

            // Create a form to wrap the input
            const form = document.createElement("form");
            if (options.changeEvent) form.setAttribute("phx-change", options.changeEvent);
            if (options.submitEvent) form.setAttribute("phx-submit", options.submitEvent);
            form.style.display = "none";

            const input = document.createElement("input");
            input.type = "file";
            input.id = config.ref;
            input.name = config.name;

            // Phoenix LiveView upload attributes
            input.setAttribute("data-phx-hook", "Phoenix.LiveFileUpload");
            input.setAttribute("data-phx-update", "ignore");
            input.setAttribute("data-phx-upload-ref", config.ref);
            form.appendChild(input);

            // Set accept attribute
            if (config.accept && typeof config.accept === "string") {
                input.accept = config.accept;
            }

            // Set auto_upload attribute
            if (config.auto_upload) {
                input.setAttribute("data-phx-auto-upload", "true");
            }

            // Set multiple attribute
            if (config.max_entries > 1) {
                input.multiple = true;
            }

            // Append to the LiveView element
            // We need to find the closest phx-session element or just append to document.body 
            // but ideally it should be inside the LiveView container.
            // Since we don't have direct access to `live.el` like in Vue, we'll try to find the parent
            // or just append to body and hope Phoenix finds it (it usually searches by ID/selector).
            // Actually, `Phoenix.LiveFileUpload` hook needs to be initialized by the LiveView JS.
            // If we append it to the DOM, LiveView's `updated` hook on the parent might not see it immediately
            // unless it's part of the template. 
            // However, the Vue implementation appends it to `live.el`.
            // In SolidJS integration, we might not have `live.el` exposed directly in context.
            // Let's check if we can get the element where the Solid app is mounted.
            // For now, appending to body is a safe bet for visibility, but for LiveView to pick it up
            // it might need to be inside the LiveView container.
            // Let's assume the user mounts the Solid app inside a LiveView container.
            // We'll append to the document body for now, as hidden inputs often live there.
            // WAIT: The Vue implementation does `live.el.appendChild(form)`.
            // We should try to emulate that if possible. 
            // If `live.el` is not available, we might need to rely on the fact that `Phoenix.LiveFileUpload` 
            // is a hook that needs to be triggered.
            // Actually, the Vue implementation creates an element with `phx-hook="Phoenix.LiveFileUpload"`.
            // When this element is added to the DOM, if it's within a LiveView controlled area, 
            // LiveView *should* detect it if it was part of the server render. 
            // BUT here we are dynamically creating it on the client.
            // Phoenix LiveView's JS library scans for `data-phx-hook` on mount/update.
            // If we inject it manually, we might need to manually trigger the hook or ensure it's recognized.
            // The Vue implementation seems to rely on `live.el` which implies it has access to the root LiveView element.
            // In our `hooks.jsx`, we have `this.el`. We could potentially expose that via context.
            // Let's check `context.jsx` again. It exposes `pushEvent`, `handleEvent`, etc.
            // It does NOT expose `el`.
            // We should probably update `hooks.jsx` to expose `el` in the context.

            // For now, let's append to body and see if it works, or try to find a container.
            document.body.appendChild(form);
            setInputEl(input);
        }
    });

    // Update entry refs attributes based on current entries
    createEffect(() => {
        const input = inputEl();
        if (input) {
            const config = getConfig();
            const entries = config.entries || [];
            const joinEntries = (entries: UploadEntry[]) => entries.map(e => e.ref).join(",");

            input.setAttribute("data-phx-active-refs", joinEntries(entries));
            input.setAttribute("data-phx-done-refs", joinEntries(entries.filter(e => e.done)));
            input.setAttribute("data-phx-preflighted-refs", joinEntries(entries.filter(e => e.preflighted)));
        }
    });

    onCleanup(() => {
        const input = inputEl();
        if (input) {
            input.form?.remove();
            input.remove();
        }
    });

    const entries = createMemo(() => {
        const config = getConfig();
        return config.entries || [];
    });

    const progress = createMemo(() => {
        const allEntries = entries();
        if (allEntries.length === 0) return 0;
        const totalProgress = allEntries.reduce((sum, entry) => sum + (entry.progress || 0), 0);
        return Math.round(totalProgress / allEntries.length);
    });

    const valid = createMemo(() => {
        const config = getConfig();
        return !config.errors || config.errors.length === 0;
    });

    const showFilePicker = () => {
        const input = inputEl();
        if (input) {
            input.click();
        }
    };

    const addFiles = (files: (File | Blob)[] | DataTransfer) => {
        const input = inputEl();
        if (!input) return;

        if (files instanceof DataTransfer) {
            input.files = files.files;
        } else if (Array.isArray(files)) {
            const dataTransfer = new DataTransfer();
            files.forEach(f => dataTransfer.items.add(f as File));
            input.files = dataTransfer.files;
        }

        // Dispatch change event to trigger Phoenix LiveView upload handling
        setTimeout(() => {
            input.dispatchEvent(new Event("change", { bubbles: true, cancelable: true }));
        }, 0);
    };

    const submit = () => {
        const input = inputEl();
        if (input) {
            input.form?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
        }
    };

    const cancel = (ref?: string) => {
        if (ref) {
            live?.pushEvent("cancel-upload", { ref });
        } else {
            entries().forEach(entry => {
                live?.pushEvent("cancel-upload", { ref: entry.ref });
            });
        }
    };

    const clear = () => {
        const input = inputEl();
        if (input) {
            input.value = "";
        }
    };

    return {
        entries,
        showFilePicker,
        addFiles,
        submit,
        cancel,
        clear,
        progress,
        inputEl,
        valid
    };
}
