import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

/** Slim indeterminate progress bar shown on route changes. */
export default function RouteProgress() {
  const location = useLocation();
  const [visible, setVisible] = useState(false);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setVisible(true);
    const t = setTimeout(() => setVisible(false), 550);
    return () => clearTimeout(t);
  }, [location.pathname]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="pointer-events-none fixed inset-x-0 top-0 z-[300] h-[3px] overflow-hidden"
          aria-hidden="true"
        >
          <motion.div
            initial={{ x: "-40%", width: "30%" }}
            animate={{ x: "340%", width: "30%" }}
            transition={{ duration: 0.55, ease: "easeInOut", repeat: Infinity }}
            className="h-full rounded-r-full bg-gradient-accent"
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
