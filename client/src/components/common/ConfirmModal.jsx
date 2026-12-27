import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  HiOutlineExclamationTriangle,
  HiOutlineTrash,
} from "react-icons/hi2";
import Button from "./Button";

/**
 * Accessible confirmation dialog (replaces window.confirm, which is
 * unreliable in embedded iframes/previews and cannot show spinners).
 */
export default function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = false,
  loading = false,
  icon,
  onConfirm,
  onCancel,
}) {
  const cancelRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape" && !loading) onCancel?.();
    };
    document.addEventListener("keydown", onKey);
    // Focus the safe action by default for destructive dialogs.
    const t = setTimeout(() => cancelRef.current?.focus(), 50);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
      clearTimeout(t);
    };
  }, [open, loading, onCancel]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[150] flex items-end justify-center bg-primary-darkest/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => !loading && onCancel?.()}
          role="presentation"
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-md rounded-t-3xl bg-white p-6 shadow-glass-xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-message"
          >
            <div
              className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl ${
                destructive ? "bg-red-50" : "bg-primary-lightest/40"
              }`}
            >
              {icon ||
                (destructive ? (
                  <HiOutlineTrash className="h-7 w-7 text-red-500" />
                ) : (
                  <HiOutlineExclamationTriangle className="h-7 w-7 text-primary-mid" />
                ))}
            </div>

            <h2
              id="confirm-title"
              className="text-center font-manrope text-lg font-bold text-primary-darkest"
            >
              {title}
            </h2>
            {message && (
              <p
                id="confirm-message"
                className="mt-2 text-center text-sm font-jakarta leading-relaxed text-text-muted"
              >
                {message}
              </p>
            )}

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
              <Button
                ref={cancelRef}
                variant="secondary"
                onClick={onCancel}
                disabled={loading}
                className="w-full flex-1 justify-center"
              >
                {cancelLabel}
              </Button>
              <Button
                variant="primary"
                onClick={onConfirm}
                loading={loading}
                className={`w-full flex-1 justify-center ${
                  destructive
                    ? "!bg-none bg-red-500 hover:!bg-red-600 text-white"
                    : ""
                }`}
              >
                {confirmLabel}
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
