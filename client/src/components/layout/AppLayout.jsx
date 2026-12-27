import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import Sidebar, { MobileSidebar } from "@/components/dashboard/Sidebar";
import DashboardNav from "@/components/dashboard/DashboardNav";
import useUIStore from "@/store/useUIStore";
import { cn } from "@/utils/cn";

/**
 * Shared authenticated shell.
 *
 * - ≥1024px (lg): collapsible fixed sidebar; content is padded by the
 *   sidebar width (260px expanded / 80px collapsed) with a CSS transition.
 * - <1024px: sidebar becomes a slide-over drawer opened from the header
 *   hamburger; content spans the full width (no left margin), so nothing
 *   is pushed off-screen or overlapped on phones/tablets.
 */
export default function AppLayout({
  title,
  subtitle,
  actionLabel,
  actionIcon,
  onAction,
  actionLoading,
  children,
  contentClassName,
}) {
  const { isSidebarOpen, isMobileMenuOpen, closeMobileMenu } = useUIStore();
  const location = useLocation();

  // Close the mobile drawer whenever the route changes.
  useEffect(() => {
    closeMobileMenu();
  }, [location.pathname, closeMobileMenu]);

  // Lock body scroll + Escape-to-close while the drawer is open.
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") closeMobileMenu();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [isMobileMenuOpen, closeMobileMenu]);

  return (
    <div className="min-h-screen w-full bg-surface-cream">
      <Sidebar />
      <MobileSidebar />

      <div
        className={cn(
          "min-w-0 transition-[padding] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          isSidebarOpen ? "lg:pl-[260px]" : "lg:pl-[80px]",
        )}
      >
        <DashboardNav
          title={title}
          subtitle={subtitle}
          actionLabel={actionLabel}
          actionIcon={actionIcon}
          onAction={onAction}
          actionLoading={actionLoading}
        />
        <main
          className={cn(
            "mx-auto w-full max-w-[1440px] p-4 sm:p-6 lg:p-8",
            contentClassName,
          )}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
