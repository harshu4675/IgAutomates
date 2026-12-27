import { motion } from "framer-motion";
import {
  HiOutlineExclamationTriangle,
  HiOutlineArrowPath,
} from "react-icons/hi2";
import Button from "./Button";

export function EmptyState({ icon: Icon, title, message, actionLabel, onAction }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-3xl border border-border-light bg-white p-8 text-center shadow-card sm:p-12"
    >
      {Icon && (
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-lightest/40">
          <Icon className="h-8 w-8 text-primary-mid" />
        </div>
      )}
      <h3 className="mb-2 font-manrope text-lg font-bold text-primary-darkest">
        {title}
      </h3>
      {message && (
        <p className="mx-auto mb-6 max-w-md text-sm font-jakarta text-text-muted">
          {message}
        </p>
      )}
      {actionLabel && onAction && (
        <Button variant="primary" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </motion.div>
  );
}

export function ErrorState({
  title = "Couldn't load this data",
  message = "Something went wrong while loading. Please check your connection and try again.",
  onRetry,
  isRetrying = false,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-3xl border border-red-200 bg-red-50/60 p-8 text-center sm:p-12"
      role="alert"
    >
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-100">
        <HiOutlineExclamationTriangle className="h-8 w-8 text-red-500" />
      </div>
      <h3 className="mb-2 font-manrope text-lg font-bold text-primary-darkest">
        {title}
      </h3>
      <p className="mx-auto mb-6 max-w-md text-sm font-jakarta text-text-muted">
        {message}
      </p>
      {onRetry && (
        <Button
          variant="primary"
          onClick={onRetry}
          loading={isRetrying}
          icon={<HiOutlineArrowPath />}
          iconPosition="left"
        >
          Retry
        </Button>
      )}
    </motion.div>
  );
}
