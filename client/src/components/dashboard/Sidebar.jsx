import { useState } from "react";
import { NavLink, useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import {
  HiOutlineSquares2X2,
  HiOutlineRocketLaunch,
  HiOutlineChartBarSquare,
  HiOutlineCog6Tooth,
  HiOutlineArrowLeftOnRectangle,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlineShieldCheck,
  HiOutlineXMark,
} from "react-icons/hi2";
import Logo from "@/components/common/Logo";
import useAuthStore from "@/store/useAuthStore";
import useUIStore from "@/store/useUIStore";
import Avatar from "@/components/common/Avatar";
import { authService } from "@/services/authService";
import { toast } from "@/store/useToastStore";
import { cn } from "@/utils/cn";

const sidebarLinks = [
  { label: "Dashboard", href: "/dashboard", icon: HiOutlineSquares2X2 },
  { label: "Campaigns", href: "/campaigns", icon: HiOutlineRocketLaunch },
  { label: "Analytics", href: "/analytics", icon: HiOutlineChartBarSquare },
  { label: "Settings", href: "/settings", icon: HiOutlineCog6Tooth },
];

function Spinner() {
  return (
    <svg
      className="h-5 w-5 shrink-0 animate-spin"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}

export function SidebarContent({
  expanded = true,
  onNavigate,
  showToggle = false,
  onClose,
}) {
  const { user, logout } = useAuthStore();
  const { toggleSidebar, closeMobileMenu } = useUIStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await authService.logout();
    } catch {
      // Session is cleared locally regardless of the network result.
    }
    logout();
    queryClient.clear();
    closeMobileMenu();
    toast.success("Signed out", "See you soon!");
    navigate("/login", { replace: true });
  };

  const handleNavClick = () => {
    closeMobileMenu();
    onNavigate?.();
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-[4.5rem] items-center justify-between border-b border-border-light p-4">
        {expanded ? (
          <Logo size="default" />
        ) : (
          <span className="sr-only">IGAutomates</span>
        )}
        {showToggle && (
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={expanded ? "Collapse sidebar" : "Expand sidebar"}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-primary-lightest/30 lg:flex"
          >
            {expanded ? (
              <HiOutlineChevronLeft className="h-5 w-5 text-text-muted" />
            ) : (
              <HiOutlineChevronRight className="h-5 w-5 text-text-muted" />
            )}
          </button>
        )}
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-primary-lightest/30 lg:hidden"
          >
            <HiOutlineXMark className="h-5 w-5 text-text-muted" />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Primary">
        {sidebarLinks.map((link) => (
          <NavLink
            key={link.href}
            to={link.href}
            onClick={handleNavClick}
            className={({ isActive }) =>
              cn(
                "flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-jakarta font-medium transition-all duration-200",
                isActive
                  ? "bg-gradient-cta text-white shadow-button"
                  : "text-text-muted hover:bg-primary-lightest/20 hover:text-primary-darkest",
                !expanded && "justify-center px-2",
              )
            }
          >
            <link.icon className="h-5 w-5 shrink-0" />
            {expanded && <span className="truncate">{link.label}</span>}
          </NavLink>
        ))}
      </nav>

      {expanded && (
        <div className="px-3 pb-3">
          <div className="rounded-xl border border-border-light bg-surface-cream p-3">
            <div className="mb-2 flex items-center gap-2">
              <HiOutlineShieldCheck className="h-3.5 w-3.5 text-primary-mid" />
              <span className="text-[10px] font-jakarta font-bold uppercase tracking-wider text-text-muted">
                Legal
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <Link
                to="/privacy-policy"
                target="_blank"
                rel="noreferrer"
                onClick={handleNavClick}
                className="py-1 text-[11px] font-jakarta text-text-muted transition-colors hover:text-primary-dark"
              >
                Privacy Policy
              </Link>
              <Link
                to="/terms"
                target="_blank"
                rel="noreferrer"
                onClick={handleNavClick}
                className="py-1 text-[11px] font-jakarta text-text-muted transition-colors hover:text-primary-dark"
              >
                Terms of Service
              </Link>
              <Link
                to="/data-deletion"
                target="_blank"
                rel="noreferrer"
                onClick={handleNavClick}
                className="py-1 text-[11px] font-jakarta text-text-muted transition-colors hover:text-primary-dark"
              >
                Data Deletion
              </Link>
            </div>
          </div>
        </div>
      )}

      <div className="border-t border-border-light p-3">
        <div
          className={cn(
            "mb-2 flex items-center gap-3 rounded-xl bg-surface-cream px-3 py-3",
            !expanded && "justify-center px-2",
          )}
        >
          <Avatar name={user?.name || "User"} size="small" className="shrink-0" />
          {expanded && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-jakarta font-bold text-primary-darkest">
                {user?.name || "User"}
              </p>
              <p className="truncate text-[10px] font-jakarta text-text-muted">
                {user?.email || ""}
              </p>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleLogout}
          disabled={isLoggingOut}
          className={cn(
            "flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-jakarta font-medium text-red-500 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60",
            !expanded && "justify-center px-2",
          )}
        >
          {isLoggingOut ? (
            <Spinner />
          ) : (
            <HiOutlineArrowLeftOnRectangle className="h-5 w-5 shrink-0" />
          )}
          {expanded && <span>{isLoggingOut ? "Signing out…" : "Logout"}</span>}
        </button>
      </div>
    </div>
  );
}

/** Desktop collapsible sidebar (hidden below lg). */
export default function Sidebar() {
  const { isSidebarOpen } = useUIStore();
  return (
    <motion.aside
      animate={{ width: isSidebarOpen ? 260 : 80 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className="fixed bottom-0 left-0 top-0 z-40 hidden overflow-hidden border-r border-border-light bg-white lg:block"
      aria-label="Sidebar"
    >
      <SidebarContent expanded={isSidebarOpen} showToggle />
    </motion.aside>
  );
}

/** Mobile slide-over drawer (below lg). */
export function MobileSidebar() {
  const { isMobileMenuOpen, closeMobileMenu } = useUIStore();
  return (
    <AnimatePresence>
      {isMobileMenuOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-primary-darkest/50 backdrop-blur-sm lg:hidden"
            onClick={closeMobileMenu}
            aria-hidden="true"
          />
          <motion.aside
            initial={{ x: -300 }}
            animate={{ x: 0 }}
            exit={{ x: -300 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-0 left-0 top-0 z-50 w-[280px] max-w-[85vw] border-r border-border-light bg-white shadow-glass-xl lg:hidden"
            aria-label="Menu"
          >
            <SidebarContent expanded onClose={closeMobileMenu} />
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
