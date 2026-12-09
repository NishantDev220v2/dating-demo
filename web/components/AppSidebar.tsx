"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useState } from "react";
import { DEMO_MODE, DUPLE_URL } from "@/lib/demo";
import {
  Bell,
  CalendarDays,
  Sparkles,
  Heart,
  LogOut,
  MessageCircle,
  Search,
  Settings,
  User,
  Crown,
  ChevronRight,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import AppLogo from "@/components/AppLogo";
import ConfirmActionModal from "@/components/ConfirmActionModal";
import { logoutUser } from "@/lib/api/auth";
import {
  invalidateSidebarCache,
  useSidebarData,
} from "@/lib/hooks/use-sidebar-data";
import { toastApiError } from "@/lib/toast";

type NavItem = {
  label: string;
  icon: LucideIcon;
  href: string;
  badgeKey?: "messages" | "notifications" | "likes";
  tourKey?: string;
};

const NAV_ITEMS: NavItem[] = [
  { label: "Discover", icon: Search, href: "/discover", tourKey: "discover" },
  { label: "Events", icon: CalendarDays, href: "/events", tourKey: "events" },
  { label: "Likes", icon: Heart, href: "/likes", badgeKey: "likes", tourKey: "likes" },
  { label: "Favourites", icon: Sparkles, href: "/standouts" },
  {
    label: "Messages",
    icon: MessageCircle,
    href: "/messages",
    badgeKey: "messages",
    tourKey: "messages",
  },
  {
    label: "Notifications",
    icon: Bell,
    href: "/notifications",
    badgeKey: "notifications",
    tourKey: "notifications",
  },
  { label: "Profile", icon: User, href: "/profile", tourKey: "profile" },
  { label: "Discovery Settings", icon: Settings, href: "/settings" },
];

const MOBILE_LABELS = new Set([
  "Discover",
  "Events",
  "Likes",
  "Messages",
  "Profile",
]);

export default function AppSidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, badges } = useSidebarData();
  const [loggingOut, setLoggingOut] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const isDesktopActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  /** Mobile bottom bar: Likes covers favourites (merged on small screens). */
  const isMobileActive = (href: string) => {
    if (href === "/likes") {
      return pathname.startsWith("/likes") || pathname.startsWith("/standouts");
    }
    return isDesktopActive(href);
  };

  const badgeFor = (key?: NavItem["badgeKey"]) => {
    if (!key) return 0;
    const n = badges[key] ?? 0;
    return n > 0 ? n : 0;
  };

  const openLogoutModal = () => {
    setShowLogoutModal(true);
  };

  const closeLogoutModal = () => {
    if (loggingOut) return;
    setShowLogoutModal(false);
  };

  const confirmLogout = async () => {
    setLoggingOut(true);
    try {
      await logoutUser();
      invalidateSidebarCache();
      setShowLogoutModal(false);
      router.replace("/");
    } catch (e) {
      toastApiError(e, "Could not log out. Try again.");
    } finally {
      setLoggingOut(false);
    }
  };

  const renderNavItem = (item: NavItem, mobile = false) => {
    const active = mobile ? isMobileActive(item.href) : isDesktopActive(item.href);
    const Icon = item.icon;
    const count = badgeFor(item.badgeKey);
    const showBadge = count > 0;

    if (mobile) {
      return (
        <Link
          key={item.label}
          href={item.href}
          {...(item.tourKey
            ? { "data-tour-mobile": item.tourKey }
            : {})}
          className={`flex flex-col items-center gap-1 rounded-2xl px-2.5 py-1.5 transition-all relative ${
            active
              ? "bg-primary-rose/10 text-primary-rose"
              : "text-tab-inactive hover:text-text-primary"
          }`}
        >
          <div className="relative mb-0.5">
            <Icon size={22} strokeWidth={active ? 2.4 : 1.9} />
            {showBadge && !active && (
              <span className="absolute -top-1.5 -right-2 h-4 min-w-4 px-1 flex items-center justify-center rounded-full bg-primary-rose text-[#FFFDF9] text-[9px] font-bold shadow-sm ring-1 ring-surface">
                {count > 99 ? "99+" : count}
              </span>
            )}
          </div>
          <span className="text-[9px] font-semibold uppercase tracking-[0.09em]">
            {item.label.split(" ")[0]}
          </span>
          {active && (
            <div className="absolute -bottom-0.5 h-1 w-1 rounded-full bg-primary-rose" />
          )}
        </Link>
      );
    }

    return (
      <Link
        key={item.label}
        href={item.href}
        {...(item.tourKey
          ? { "data-tour-desktop": item.tourKey }
          : {})}
        className={`group relative flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 transition-all duration-200 active:scale-[0.985] ${
          active
            ? "bg-surface-alt text-primary-rose shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--primary-rose)_18%,transparent)]"
            : "text-text-secondary hover:bg-surface-alt/65 hover:text-text-primary"
        }`}
      >
        {active ? (
          <span
            aria-hidden="true"
            className="absolute left-1.5 top-2.5 bottom-2.5 w-[3px] rounded-full bg-brand-gradient"
          />
        ) : null}
        <div className="flex items-center gap-3 pl-1">
          <Icon
            size={19}
            strokeWidth={active ? 2.25 : 1.9}
            className={`${active ? "text-primary-rose" : "text-text-secondary group-hover:text-text-primary"} transition-colors`}
          />
          <span
            className={`text-sm tracking-tight ${active ? "font-bold text-text-primary" : "font-semibold"}`}
          >
            {item.label}
          </span>
        </div>

        {showBadge && (
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold text-[#FFFDF9] min-w-[1.25rem] text-center ${
              active ? "bg-primary-rose" : "bg-primary-rose/85"
            }`}
          >
            {count > 99 ? "99+" : count}
          </span>
        )}
      </Link>
    );
  };

  return (
    <>
      <aside className="group sticky top-3 z-20 hidden h-[calc(100dvh-1.5rem)] w-[248px] shrink-0 md:flex md:flex-col">
        <div className="flex h-full flex-col rounded-card-lg border border-outline/90 bg-surface/95 px-3 pb-4 pt-4 font-sans shadow-[0_12px_36px_-18px_rgba(34,24,20,0.12)] backdrop-blur-md transition-all duration-500">
          <Link
            href="/discover"
            className="mb-4 flex w-full cursor-pointer items-center justify-between px-2"
          >
            <AppLogo
              variant="lockup"
              className="transition-transform duration-300 group-hover:translate-x-0.5"
            />
          </Link>

          <nav className="space-y-1 overflow-y-auto no-scrollbar">
            {NAV_ITEMS.map((item) => renderNavItem(item))}
          </nav>

          {DEMO_MODE && (
            <div className="mt-auto mb-3 shrink-0 rounded-xl border border-[#F6871F]/40 bg-[#FFF7ED] p-3 text-[12px] leading-snug text-[#7C2D12] dark:bg-[#2A1408] dark:text-[#FED7AA]">
              <p>
                <strong>Live demo by Duple.</strong> Everyone here is made up; your copy is deleted after two hours.
              </p>
              <p className="mt-1.5 flex gap-3 font-semibold">
                <Link href="/demo" className="underline underline-offset-2">Switch role</Link>
                <a href={`${DUPLE_URL}/contact`} className="underline underline-offset-2">Talk to Duple</a>
              </p>
            </div>
          )}

          <div className={`${DEMO_MODE ? "" : "mt-auto "}shrink-0 border-t border-outline/80 pt-3`}>
            <div className="mb-2 px-0.5">
              <Link
                href="/profile"
                className="block rounded-2xl border border-outline/90 bg-surface-alt/65 p-2.5 shadow-2xs transition-colors hover:border-primary-rose/30 hover:bg-surface-alt"
              >
                <div className="flex items-center gap-2.5">
                  <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full border-2 border-surface bg-surface-dim shadow-sm ring-1 ring-outline/60">
                    <Image
                      src={user.avatarUrl}
                      alt={user.displayName}
                      fill
                      className="object-cover"
                      unoptimized={user.avatarUrl.startsWith("http")}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-text-primary">
                      {user.displayName}
                    </p>
                    <p className="mt-0.5 text-[10px] font-medium text-text-secondary">
                      {user.completionPercent >= 100
                        ? "Profile complete"
                        : `${user.completionPercent}% complete`}
                    </p>
                  </div>
                  {user.isPremium ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-secondary-coral/15 border border-secondary-coral/40 px-2 py-1 text-[9px] font-bold text-[#9E5A14] dark:text-secondary-coral">
                      <Crown size={11} className="fill-secondary-coral text-secondary-coral shrink-0" />
                      <span className="whitespace-nowrap font-bold tracking-wide">PREMIUM</span>
                    </span>
                  ) : (
                    <span
                      role="link"
                      tabIndex={0}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        router.push("/premium");
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          e.stopPropagation();
                          router.push("/premium");
                        }
                      }}
                      className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-primary-rose/30 bg-surface px-2 py-1 text-[9px] font-semibold leading-none tracking-wide text-primary-rose transition-colors hover:border-primary-rose/50 hover:bg-primary-rose/10"
                    >
                      <Crown size={10} className="shrink-0 opacity-85" strokeWidth={2} />
                      <span className="whitespace-nowrap">Go Premium</span>
                      <ChevronRight size={10} strokeWidth={2.5} className="shrink-0 opacity-70" />
                    </span>
                  )}
                </div>
              </Link>
            </div>

            <div className="space-y-0">
              <button
                type="button"
                disabled={loggingOut}
                onClick={openLogoutModal}
                className="group/footer flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-[11px] font-semibold text-text-secondary transition-colors hover:bg-primary-rose/10 hover:text-primary-rose disabled:opacity-50"
              >
                <LogOut
                  size={15}
                  className="shrink-0 opacity-80 transition-transform group-hover/footer:scale-105"
                  strokeWidth={2}
                />
                <span className="truncate tracking-tight">
                  {loggingOut ? "Logging out…" : "Log Out"}
                </span>
              </button>
            </div>
          </div>
        </div>
      </aside>

      <nav className="fixed bottom-0 left-0 right-0 z-50 overscroll-none md:hidden border-t border-separator bg-tab-bar/95 px-2 pt-1.5 pb-[max(env(safe-area-inset-bottom),8px)] shadow-[0_-10px_32px_rgba(34,24,20,0.1)] backdrop-blur-md supports-[backdrop-filter]:bg-tab-bar/90">
        <div className="flex items-center justify-around">
          {NAV_ITEMS.filter((item) => MOBILE_LABELS.has(item.label)).map((item) =>
            renderNavItem(item, true),
          )}
        </div>
      </nav>

      <ConfirmActionModal
        open={showLogoutModal}
        variant="logout"
        loading={loggingOut}
        error=""
        onClose={closeLogoutModal}
        onConfirm={() => void confirmLogout()}
      />
    </>
  );
}
