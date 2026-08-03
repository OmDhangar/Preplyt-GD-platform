import { Link, useRouter } from "@tanstack/react-router";
import { useAuth } from "@/hooks/useAuth";
import { useSidebarStore } from "@/lib/sidebar-store";
import { CornerPillBadge } from "@/components/brand/CornerPillBadge";
import { NotificationBell } from "./NotificationBell";
import { LogOut, Menu } from "lucide-react";
import { useEffect } from "react";
import { useSubscriptionStore } from "@/lib/subscription-store";

const getInitials = (name: string) => {
  if (!name) return "";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
};

export function TopNav() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const { toggleCollapsed, toggleMobile } = useSidebarStore();
  const { subscription, fetchSubscription, clear: clearSubscription } = useSubscriptionStore();

  useEffect(() => {
    if (user && user.role === "student" && !subscription) {
      fetchSubscription();
    }
  }, [user, subscription, fetchSubscription]);

  const onLogout = async () => {
    clearSubscription();
    await logout();
    router.navigate({ to: "/auth/login" });
  };

  const handleMenuClick = () => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      toggleMobile();
    } else {
      toggleCollapsed();
    }
  };

  return (
    <header className="sticky top-0 z-30 backdrop-blur-xl bg-bg-dark/90 text-text-on-dark border-b border-hairline-dark">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {user && (
            <button
              onClick={handleMenuClick}
              className="p-2 -ml-2 rounded-lg text-text-muted-dark hover:text-text-on-dark hover:bg-surface-dark transition cursor-pointer"
              title="Toggle menu"
              aria-label="Toggle menu"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}
          <Link to="/" className="flex items-center gap-2.5 group" title="Go to home page">
            <div className="h-9 w-9 rounded-full bg-gradient-teal flex items-center justify-center font-display text-base font-bold text-white shadow-glow-teal shrink-0">
              PL
            </div>
            <span className="hidden sm:inline-block font-display text-lg tracking-tight">
              Preplyt <span className="text-gradient-teal font-semibold">PL</span>
            </span>
          </Link>
        </div>
        <div className="flex items-center gap-3">
          {user && (
            <CornerPillBadge tone="teal">{user.role}</CornerPillBadge>
          )}
          <NotificationBell />
          {user && (
            <div className="relative shrink-0">
              <Link
                to="/dashboard"
                className={`h-8 w-8 rounded-full overflow-hidden flex items-center justify-center border bg-surface-dark hover:border-accent-teal transition cursor-pointer ${
                  subscription && subscription.planKey !== "free_trial"
                    ? "ring-2 ring-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)] border-amber-400"
                    : "border-hairline-dark"
                }`}
                title="Dashboard"
              >
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    className="h-full w-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="text-xs font-bold text-text-on-dark font-display">
                    {getInitials(user.name)}
                  </span>
                )}
              </Link>
              {subscription && subscription.planKey !== "free_trial" && (
                <span className="absolute -bottom-1 -right-1 h-3.5 w-3.5 bg-amber-500 rounded-full border border-bg-dark flex items-center justify-center text-[8px] text-white font-extrabold shadow-glow-teal pointer-events-none" title={`${subscription.planKey.toUpperCase()} Member`}>
                  ★
                </span>
              )}
            </div>
          )}
          <button
            onClick={onLogout}
            className="p-2 rounded-lg text-text-muted-dark hover:text-text-on-dark hover:bg-surface-dark transition"
            title="Log out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
