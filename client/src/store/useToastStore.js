import { create } from "zustand";

let nextId = 1;

const useToastStore = create((set, get) => ({
  toasts: [],

  push: ({ type = "info", title, message, duration = 4500 }) => {
    const id = nextId++;
    const toast = {
      id,
      type,
      title: title || "",
      message: message || "",
    };
    set((state) => ({ toasts: [...state.toasts.slice(-3), toast] }));
    if (duration > 0) {
      setTimeout(() => get().dismiss(id), duration);
    }
    return id;
  },

  dismiss: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}));

/** Imperative helpers so hooks / services can toast without a component. */
export const toast = {
  success: (title, message) =>
    useToastStore.getState().push({ type: "success", title, message }),
  error: (title, message, duration) =>
    useToastStore
      .getState()
      .push({ type: "error", title, message, duration: duration ?? 6000 }),
  info: (title, message) =>
    useToastStore.getState().push({ type: "info", title, message }),
  warning: (title, message) =>
    useToastStore.getState().push({ type: "warning", title, message }),
};

export default useToastStore;
