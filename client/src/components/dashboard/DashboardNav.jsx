import { HiOutlineBars3 } from "react-icons/hi2";
import useAuthStore from "@/store/useAuthStore";
import useUIStore from "@/store/useUIStore";
import Avatar from "@/components/common/Avatar";
import Button from "@/components/common/Button";

/**
 * Sticky top header. Title/subtitle and the user identity are all
 * min-w-0 + truncate so nothing clips at any viewport width (320px+).
 * A hamburger button (visible < lg) opens the mobile drawer.
 */
export default function DashboardNav({
  title,
  subtitle,
  onAction,
  actionLabel,
  actionIcon,
  actionLoading = false,
}) {
  const { user } = useAuthStore();
  const { toggleMobileMenu, isMobileMenuOpen } = useUIStore();

  return (
    <header className="sticky top-0 z-30 border-b border-border-light bg-white/85 backdrop-blur-xl">
      <div className="flex h-[4.5rem] items-center gap-3 px-4 sm:gap-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={toggleMobileMenu}
          aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={isMobileMenuOpen}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border-light bg-white text-primary-darkest transition-colors hover:bg-surface-cream lg:hidden"
        >
          <HiOutlineBars3 className="h-5 w-5" />
        </button>

        <div className="min-w-0 flex-1">
          <h1 className="truncate font-manrope text-base font-bold text-primary-darkest sm:text-lg lg:text-xl">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-0.5 truncate text-[11px] font-jakarta text-text-muted sm:text-xs">
              {subtitle}
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {actionLabel && onAction && (
            <Button
              variant="primary"
              size="small"
              icon={actionIcon}
              iconPosition="left"
              onClick={onAction}
              loading={actionLoading}
              className="min-h-11 px-3 sm:px-5"
            >
              <span className="hidden sm:inline">{actionLabel}</span>
            </Button>
          )}

          <div className="hidden h-8 w-px bg-border-light sm:block" aria-hidden="true" />

          <div className="flex min-w-0 items-center gap-2.5">
            <Avatar name={user?.name || "User"} size="small" className="shrink-0" />
            <div className="hidden min-w-0 max-w-[160px] md:block lg:max-w-[220px]">
              <p className="truncate text-xs font-jakarta font-bold text-primary-darkest">
                {user?.name || "User"}
              </p>
              <p className="truncate text-[10px] font-jakarta text-text-muted">
                {user?.email || ""}
              </p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

