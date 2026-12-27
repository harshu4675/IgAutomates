import { motion, AnimatePresence } from "framer-motion";
import {
  HiOutlineCheckCircle,
  HiOutlineXCircle,
  HiOutlineExclamationTriangle,
  HiOutlineInformationCircle,
  HiOutlineXMark,
} from "react-icons/hi2";
import useToastStore from "@/store/useToastStore";
import { cn } from "@/utils/cn";

const ICONS = {
  success: { Icon: HiOutlineCheckCircle, className: "text-emerald-500" },
  error: { Icon: HiOutlineXCircle, className: "text-red-500" },
  warning: { Icon: HiOutlineExclamationTriangle, className: "text-amber-500" },
  info: { Icon: HiOutlineInformationCircle, className: "text-primary-mid" },
};

export default function Toaster() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);

  return (
    <div
      className="pointer-events-none fixed inset-x-3 bottom-3 z-[200] flex flex-col gap-2 sm:inset-x-auto sm:right-4 sm:top-4 sm:bottom-auto sm:w-[360px] sm:max-w-[calc(100vw-2rem)]"
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const { Icon, className } = ICONS[toast.type] || ICONS.info;
          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-border-light bg-white p-4 shadow-glass-lg"
              role={toast.type === "error" ? "alert" : "status"}
            >
              <Icon className={cn("mt-0.5 h-5 w-5 shrink-0", className)} />
              <div className="min-w-0 flex-1">
                {toast.title && (
                  <p className="text-sm font-manrope font-bold text-primary-darkest">
                    {toast.title}
                  </p>
                )}
                {toast.message && (
                  <p className="mt-0.5 break-words text-xs font-jakarta text-text-muted">
                    {toast.message}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label="Dismiss notification"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-surface-cream hover:text-primary-darkest"
              >
                <HiOutlineXMark className="h-4 w-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
