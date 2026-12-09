"use client";

import { Bell, Moon, Search, SlidersHorizontal, Sun } from "lucide-react";
import AppLogo from "@/components/AppLogo";
import IceBreakerGameButton from "@/components/IceBreakerGameButton";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useSidebarData } from "@/lib/hooks/use-sidebar-data";
import { useTheme } from "@/lib/theme/ThemeContext";

const DEFAULT_SEARCH_DISABLED_MESSAGE =
  "Search people on the Discover page.";

interface TopBarProps {
  placeholder?: string;
  /** Scroll-reactive hide/show. Default true. */
  collapseOnScroll?: boolean;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  /** @deprecated Use `searchEnabled` — when false, hides the search bar. */
  showSearch?: boolean;
  /** When false, search stays visible but read-only with a tooltip. */
  searchEnabled?: boolean;
  searchDisabledMessage?: string;
  /** Extra classes on the fixed header (e.g. tighter mobile padding). */
  className?: string;
}

const MOBILE_BAR_H = "h-[60px]";
const DESKTOP_BAR_H = "md:h-16";

/** Must scroll past this before hide can trigger */
const SCROLL_HIDE_THRESHOLD = 100;
/** Ignore micro scroll jitter */
const SCROLL_DIRECTION_THRESHOLD = 10;
/** Always show when near page top */
const REVEAL_NEAR_TOP_PX = 72;

export default function TopBar({
  placeholder = "Search...",
  collapseOnScroll = true,
  searchValue,
  onSearchChange,
  showSearch = true,
  searchEnabled,
  searchDisabledMessage = DEFAULT_SEARCH_DISABLED_MESSAGE,
  className,
}: TopBarProps) {
  const { badges } = useSidebarData();
  const { isDark, toggleTheme } = useTheme();
  const [internalSearchValue, setInternalSearchValue] = useState("");
  const [visible, setVisible] = useState(true);
  const [scrollDepth, setScrollDepth] = useState(0);
  const lastY = useRef(0);
  const ticking = useRef(false);
  const reduceMotion = useReducedMotion();
  const activityUnread = badges.notifications + badges.messages;
  const showActivityBadge = activityUnread > 0;
  const inputValue = searchValue ?? internalSearchValue;

  const isSearchEnabled =
    searchEnabled ?? (showSearch !== false && Boolean(onSearchChange));

  const handleSearchChange = (value: string) => {
    if (!isSearchEnabled) return;
    if (onSearchChange) {
      onSearchChange(value);
      return;
    }
    setInternalSearchValue(value);
  };

  useEffect(() => {
    if (!collapseOnScroll || reduceMotion) {
      setVisible(true);
      return;
    }

    lastY.current = window.scrollY || document.documentElement.scrollTop;

    const flush = () => {
      ticking.current = false;
      const y = window.scrollY || document.documentElement.scrollTop;
      const delta = y - lastY.current;

      setScrollDepth(y);

      if (y <= REVEAL_NEAR_TOP_PX) {
        setVisible(true);
      } else if (delta > SCROLL_DIRECTION_THRESHOLD && y > SCROLL_HIDE_THRESHOLD) {
        setVisible(false);
      } else if (delta < -SCROLL_DIRECTION_THRESHOLD) {
        setVisible(true);
      }

      lastY.current = y;
    };

    const onScroll = () => {
      if (!ticking.current) {
        ticking.current = true;
        requestAnimationFrame(flush);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [collapseOnScroll, reduceMotion]);

  const show = !collapseOnScroll || reduceMotion || visible;

  const glassOpacity = Math.min(
    0.94,
    0.78 + Math.min(scrollDepth, 180) / 180 * 0.16,
  );
  const blurAmount = show
    ? Math.min(20, 12 + Math.min(scrollDepth, 120) / 120 * 8)
    : 24;

  return (
    <>
      <div
        className={`${MOBILE_BAR_H} shrink-0 max-md:block md:hidden`}
        aria-hidden
      />
      <div className={`hidden shrink-0 ${DESKTOP_BAR_H} md:block`} aria-hidden />

      <motion.header
        initial={false}
        animate={{
          y: show ? 0 : "-108%",
          opacity: show ? 1 : 0,
          scale: show ? 1 : 0.98,
        }}
        transition={
          show
            ? {
                type: "spring",
                stiffness: 460,
                damping: 34,
                mass: 0.72,
              }
            : {
                duration: 0.4,
                ease: [0.32, 0.72, 0, 1],
              }
        }
        style={{
          pointerEvents: show ? "auto" : "none",
          backgroundColor: isDark
            ? `rgba(24, 19, 16, ${glassOpacity})`
            : `rgba(246, 240, 230, ${glassOpacity})`,
          backdropFilter: `blur(${blurAmount}px) saturate(1.2)`,
          WebkitBackdropFilter: `blur(${blurAmount}px) saturate(1.2)`,
          boxShadow: show && scrollDepth > 24
            ? isDark
              ? "0 10px 30px -12px rgba(0, 0, 0, 0.65), 0 1px 0 rgba(245,239,230,0.06) inset"
              : "0 10px 28px -14px rgba(34, 24, 20, 0.12), 0 1px 0 rgba(255,253,249,0.75) inset"
            : "none",
        }}
        className={[
          "fixed z-50 will-change-transform",
          "top-0 left-0 right-0 max-md:px-3 max-md:py-2 max-md:border-b max-md:border-outline/60",
          "pt-[max(0px,env(safe-area-inset-top))]",
          "md:top-3 md:left-[calc(0.75rem+248px+0.75rem)] md:right-3 md:w-auto md:rounded-2xl md:border md:border-outline/80 md:px-4",
          "md:pt-0 md:h-16 md:flex md:items-center",
          "transform-gpu",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <motion.div
          className="flex h-full w-full flex-col items-center justify-between gap-2 md:flex-row md:gap-4"
          animate={{ scaleY: show ? 1 : 0.94 }}
          transition={{ duration: 0.35, ease: [0.32, 0.72, 0, 1] }}
          style={{ transformOrigin: "top center" }}
        >
          <div className="flex w-full items-center justify-between md:hidden">
            <Link href="/discover" className="flex shrink-0 items-center">
              <AppLogo variant="lockup" />
            </Link>
            <div className="flex items-center gap-2">
              <IceBreakerGameButton />
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
                title={isDark ? "Switch to light mode" : "Switch to dark mode"}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-outline bg-surface/85 text-text-secondary shadow-2xs transition-colors hover:text-primary-rose active:scale-95"
              >
                {isDark ? (
                  <Sun size={18} className="text-secondary-coral" />
                ) : (
                  <Moon size={18} className="text-text-primary" />
                )}
              </button>
              <Link
                href="/notifications"
                className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-outline bg-surface/85 text-text-secondary shadow-2xs hover:text-primary-rose"
              >
                <Bell size={19} />
                {showActivityBadge ? (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary-rose px-1 text-[9px] font-bold text-[#FFFDF9] shadow-sm ring-2 ring-surface">
                    {activityUnread > 99 ? "99+" : activityUnread}
                  </span>
                ) : null}
              </Link>
              <Link
                href="/settings"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-outline bg-surface/85 text-text-secondary shadow-2xs hover:text-primary-rose"
              >
                <SlidersHorizontal size={19} />
              </Link>
            </div>
          </div>

          <div className="hidden max-w-3xl flex-1 items-center gap-4 md:flex">
            <div
              className={`group relative flex-1 ${!isSearchEnabled ? "cursor-not-allowed" : ""}`}
              title={!isSearchEnabled ? searchDisabledMessage : undefined}
            >
              <Search
                className={`absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 transition-colors ${
                  isSearchEnabled
                    ? "text-text-secondary group-focus-within:text-primary-rose"
                    : "text-text-muted"
                }`}
              />
              <input
                type="text"
                value={inputValue}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder={placeholder}
                disabled={!isSearchEnabled}
                readOnly={!isSearchEnabled}
                tabIndex={isSearchEnabled ? 0 : -1}
                aria-disabled={!isSearchEnabled}
                title={!isSearchEnabled ? searchDisabledMessage : undefined}
                className={`h-[40px] w-full rounded-xl border pl-9 pr-4 font-sans text-sm shadow-2xs outline-none transition-all placeholder:text-text-muted ${
                  isSearchEnabled
                    ? "cursor-text border-outline bg-surface/95 text-text-primary focus:border-primary-rose/50 focus:bg-surface focus:ring-4 focus:ring-primary-rose/10"
                    : "cursor-not-allowed border-outline/70 bg-surface-dim/75 text-text-muted"
                }`}
              />
            </div>
          </div>

          <div className="ml-8 hidden items-center gap-2.5 md:flex">
            <IceBreakerGameButton />
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              title={isDark ? "Switch to light mode" : "Switch to dark mode"}
              className="group relative flex h-9 w-9 items-center justify-center rounded-xl border border-outline/80 bg-surface/80 text-text-secondary shadow-2xs transition-all hover:border-primary-rose/35 hover:bg-surface hover:text-primary-rose active:scale-95"
            >
              {isDark ? (
                <Sun
                  size={18}
                  className="text-secondary-coral transition-transform duration-300 group-hover:rotate-45"
                />
              ) : (
                <Moon
                  size={18}
                  className="text-text-primary transition-transform duration-300 group-hover:-rotate-12"
                />
              )}
            </button>
            <Link
              href="/notifications"
              className="group relative flex h-9 w-9 items-center justify-center rounded-xl border border-outline/80 bg-surface/80 text-text-secondary shadow-2xs transition-all hover:border-primary-rose/35 hover:bg-surface hover:text-primary-rose"
            >
              <Bell size={18} className="transition-transform group-hover:scale-110" />
              {showActivityBadge ? (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary-rose px-1 text-[9px] font-bold text-[#FFFDF9] shadow-sm ring-2 ring-surface">
                  {activityUnread > 99 ? "99+" : activityUnread}
                </span>
              ) : null}
            </Link>
            <Link
              href="/settings"
              className="group flex h-9 w-9 items-center justify-center rounded-xl border border-outline/80 bg-surface/80 text-text-secondary shadow-2xs transition-all hover:border-primary-rose/35 hover:bg-surface hover:text-primary-rose"
            >
              <SlidersHorizontal
                size={18}
                className="transition-transform duration-300 group-hover:rotate-90"
              />
            </Link>
          </div>
        </motion.div>
      </motion.header>
    </>
  );
}
