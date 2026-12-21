import { create } from 'zustand';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastItem {
  id: number;
  type: ToastType;
  message: string;
}

interface ToastState {
  toasts: ToastItem[];
  push: (type: ToastType, message: string, durationMs?: number) => void;
  success: (message: string, durationMs?: number) => void;
  error: (message: string, durationMs?: number) => void;
  info: (message: string, durationMs?: number) => void;
  dismiss: (id: number) => void;
}

let nextToastId = 1;

export const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],
  dismiss: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
  push: (type, message, durationMs = 4500) => {
    const id = nextToastId++;
    set((state) => ({ toasts: [...state.toasts.slice(-3), { id, type, message }] }));
    if (durationMs > 0) {
      window.setTimeout(() => get().dismiss(id), durationMs);
    }
  },
  success: (message, ms) => get().push('success', message, ms),
  error: (message, ms) => get().push('error', message, ms ?? 6000),
  info: (message, ms) => get().push('info', message, ms)
}));

/**
 * Stable imperative helper safe to call inside useEffect/useCallback without causing re-renders or loops.
 */
export const toast = {
  success: (message: string, ms?: number) => useToastStore.getState().success(message, ms),
  error: (message: string, ms?: number) => useToastStore.getState().error(message, ms),
  info: (message: string, ms?: number) => useToastStore.getState().info(message, ms),
  dismiss: (id: number) => useToastStore.getState().dismiss(id)
};
