"use client";

import { useCallback, useEffect, useMemo, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Search, Sparkles } from "lucide-react";
import AppSidebar from "@/components/AppSidebar";
import FavouritesList from "@/components/likes/FavouritesList";
import ProfileInteractionCard from "@/components/likes/ProfileInteractionCard";
import TopBar from "@/components/TopBar";
import { appShell } from "@/lib/app-shell";
import { addInteraction } from "@/lib/api/discover";
import { fetchCrushOnMe, fetchMyCrushes } from "@/lib/api/likes";
import { emitSidebarRefresh } from "@/lib/sidebar-refresh-bus";
import { toastApiError } from "@/lib/toast";
import { mapInteractionUsers, type LikeProfile } from "@/lib/likes-mappers";
import { useSidebarData } from "@/lib/hooks/use-sidebar-data";

type Tab = "crushes" | "crushOn";
type MobileSection = "likes" | "favourites";

const TABS: { key: Tab; label: string }[] = [
  { key: "crushes", label: "Your Crushes" },
  { key: "crushOn", label: "Crush on You" },
];

const PAGE_SIZE = 12;

export default function LikesPage() {
  return (
    <Suspense
      fallback={
        <div className={appShell.page}>
          <p className="py-24 text-center text-sm text-text-secondary">
            Loading…
          </p>
        </div>
      }
    >
      <LikesPageContent />
    </Suspense>
  );
}

function LikesPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useSidebarData();
  const isFreeUser = !user?.isPremium;

  const [tab, setTab] = useState<Tab>("crushes");
  const [mobileSection, setMobileSection] = useState<MobileSection>(() =>
    searchParams.get("section") === "favourites" ? "favourites" : "likes",
  );
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [profiles, setProfiles] = useState<LikeProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [crushBackIds, setCrushBackIds] = useState<Set<string>>(new Set());
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  const hasMoreCrushes =
    tab === "crushOn" &&
    (profiles.some((p) => p.isLocked) || (isFreeUser && profiles.length > 1));

  const visibleProfiles = useMemo(() => {
    if (hasMoreCrushes) {
      const unlocked = profiles.filter((p) => !p.isLocked);
      return unlocked.length > 0 ? unlocked.slice(0, 1) : profiles.slice(0, 1);
    }
    return profiles;
  }, [hasMoreCrushes, profiles]);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobileViewport(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const section = searchParams.get("section");
    setMobileSection(section === "favourites" ? "favourites" : "likes");
  }, [searchParams]);

  const handleMobileSectionChange = (next: MobileSection) => {
    if (next === mobileSection) return;
    setMobileSection(next);
    setSearch("");
    setDebouncedSearch("");
    if (next === "favourites") {
      router.replace("/likes?section=favourites", { scroll: false });
    } else {
      router.replace("/likes", { scroll: false });
    }
  };

  const showFavouritesOnMobile =
    isMobileViewport && mobileSection === "favourites";
  const searchPlaceholder =
    showFavouritesOnMobile ? "Search favourites..." : "Search crushes...";

  const loadList = useCallback(
    async (opts: { pageNum: number; append: boolean; tabKey: Tab; query: string }) => {
      const { pageNum, append, tabKey, query } = opts;
      if (append) setLoadingMore(true);
      else setLoading(true);
      setLoadFailed(false);

      try {
        const params = {
          page: pageNum,
          limit: PAGE_SIZE,
          ...(query ? { search: query } : {}),
        };

        const data =
          tabKey === "crushes"
            ? await fetchMyCrushes(params)
            : await fetchCrushOnMe(params);

        const mapped = mapInteractionUsers(data.users ?? []);
        setProfiles((prev) => (append ? [...prev, ...mapped] : mapped));
        setPage(pageNum);
        setHasNextPage(Boolean(data.pagination?.hasNextPage));
      } catch (e) {
        if (!append) {
          setProfiles([]);
          setLoadFailed(true);
          toastApiError(e, "Could not load likes. Please try again.");
        }
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (showFavouritesOnMobile) return;
    void loadList({ pageNum: 1, append: false, tabKey: tab, query: debouncedSearch });
  }, [tab, debouncedSearch, loadList, showFavouritesOnMobile]);

  const handleTabChange = (next: Tab) => {
    if (next === tab) return;
    setTab(next);
    setSearch("");
    setDebouncedSearch("");
    setCrushBackIds(new Set());
  };

  const removeProfile = (id: string) => {
    setProfiles((prev) => prev.filter((p) => p.id !== id));
  };

  const handleReject = async (profile: LikeProfile) => {
    try {
      await addInteraction("reject", profile.id);
      removeProfile(profile.id);
    } catch (e) {
      toastApiError(e, "Could not update this profile.");
    }
  };

  const handleCrushBack = async (profile: LikeProfile) => {
    if (crushBackIds.has(profile.id)) return;
    try {
      await addInteraction("crush", profile.id, profile.eventId);
      setCrushBackIds((prev) => new Set(prev).add(profile.id));
      emitSidebarRefresh();
    } catch (e) {
      toastApiError(e, "Could not like back.");
    }
  };

  const emptyMessage = useMemo(() => {
    if (debouncedSearch) {
      return "No matches found for your search.";
    }
    if (tab === "crushes") {
      return "You haven't liked anyone yet — keep swiping on Discover!";
    }
    return "No one has crushed on you yet — but love works in mysterious ways.";
  }, [tab, debouncedSearch]);

  return (
    <div className={appShell.page}>
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-[380px] w-[380px] rounded-full bg-primary-rose/10 blur-3xl dark:bg-primary-rose/8" />
        <div className="absolute -bottom-24 -right-24 h-[380px] w-[380px] rounded-full bg-secondary-coral/12 blur-3xl dark:bg-secondary-coral/8" />
      </div>

      <div className={appShell.layout}>
        <AppSidebar />

        <main className={appShell.main}>
          <TopBar
            placeholder={
              showFavouritesOnMobile
                ? "Search favourites..."
                : "Search likes..."
            }
            searchValue={search}
            onSearchChange={setSearch}
            collapseOnScroll={false}
          />

          <section className={appShell.fixedPageSection}>
            <div className={appShell.fixedPageShell}>
              <div className={`${appShell.responsivePageHeader} shrink-0 md:pt-3 md:pb-0`}>
                <div className="mb-3 md:hidden">
                  <div className="flex gap-1 rounded-[20px] border border-outline bg-surface-dim p-1">
                    {(
                      [
                        { key: "likes", label: "Likes" },
                        { key: "favourites", label: "Favourites" },
                      ] as const
                    ).map(({ key, label }) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => handleMobileSectionChange(key)}
                        className={`flex-1 whitespace-nowrap rounded-2xl px-3 py-2 text-xs font-bold transition-all ${
                          mobileSection === key
                            ? "bg-surface text-primary-rose shadow-sm"
                            : "text-text-secondary"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="relative mb-2 md:hidden">
                  <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={searchPlaceholder}
                    className="h-10 w-full rounded-full border border-outline bg-surface/80 pl-11 pr-4 font-sans text-xs outline-none focus:ring-2 focus:ring-primary-rose/20 md:h-12 md:text-sm"
                  />
                </div>

                <div
                  className={`${appShell.tabRow} mb-0 md:mb-0 ${showFavouritesOnMobile ? "hidden md:flex" : ""}`}
                >
                  {TABS.map(({ key, label }) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleTabChange(key)}
                      className={`shrink-0 pb-2 text-sm font-bold transition-all relative ${
                        tab === key
                          ? "text-primary-rose"
                          : "text-text-secondary hover:text-text-primary"
                      }`}
                    >
                      {label}
                      {key === "crushes" && tab === "crushes" && !loading && (
                        <span className="ml-2 rounded-full bg-primary-rose/10 px-2 py-0.5 text-[10px] font-bold text-primary-rose">
                          {profiles.length}
                        </span>
                      )}
                      {tab === key && (
                        <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-primary-rose" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div
                className={`${appShell.fixedPageScrollBody} md:pt-2.5 max-md:pb-[calc(112px+env(safe-area-inset-bottom))]`}
              >
                {showFavouritesOnMobile ? (
                  <div className="md:hidden">
                    <FavouritesList debouncedSearch={debouncedSearch} compact />
                  </div>
                ) : null}

                <div className={showFavouritesOnMobile ? "hidden md:block" : ""}>
                {loading ? (
                  <p className="py-24 text-center text-sm text-text-secondary">
                    Loading…
                  </p>
                ) : loadFailed && profiles.length === 0 ? (
                  <div className="flex flex-col items-center py-24 text-center">
                    <p className="text-sm font-medium text-text-secondary">
                      Could not load likes.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        void loadList({
                          pageNum: 1,
                          append: false,
                          tabKey: tab,
                          query: debouncedSearch,
                        })
                      }
                      className="mt-4 rounded-full bg-brand-gradient px-5 py-2 text-xs font-bold text-white"
                    >
                      Retry
                    </button>
                  </div>
                ) : profiles.length === 0 ? (
                  <div className="flex flex-col items-center py-24 text-center">
                    <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-surface-alt border border-outline">
                      <Search className="h-10 w-10 text-primary-rose opacity-45" />
                    </div>
                    <h3 className="font-display text-2xl font-semibold text-text-primary">
                      No matches yet
                    </h3>
                    <p className="mt-2 max-w-sm text-sm text-text-secondary font-sans">
                      {emptyMessage}
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-3.5 md:gap-4 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                      {visibleProfiles.map((profile) => {
                        const likedBack = crushBackIds.has(profile.id);
                        const isCrushOnTab = tab === "crushOn";
                        const hasLikedProfile = !isCrushOnTab || likedBack;
                        const likedStateLabel = isCrushOnTab
                          ? "Liked back"
                          : "Liked";
                        const contextLabel = profile.fromEvent && profile.eventName
                          ? isCrushOnTab
                            ? `Liked you at ${profile.eventName}`
                            : `Liked at ${profile.eventName}`
                          : undefined;

                        return (
                          <ProfileInteractionCard
                            key={profile.id}
                            name={profile.name}
                            age={profile.age}
                            location={profile.location}
                            match={profile.match}
                            image={profile.image}
                            tag={profile.tags[0]}
                            contextLabel={contextLabel}
                            isLocked={profile.isLocked}
                            onUnlock={() => router.push("/premium")}
                            onReject={() => void handleReject(profile)}
                            onHeart={
                              hasLikedProfile
                                ? undefined
                                : () => void handleCrushBack(profile)
                            }
                            heartFilled={hasLikedProfile}
                            heartAriaLabel={likedStateLabel}
                          />
                        );
                      })}

                      {/* Premium Upgrade Teaser Card if there are more cards */}
                      {hasMoreCrushes && (
                        <div className="relative flex flex-col justify-between overflow-hidden rounded-[24px] border border-outline bg-surface p-4 sm:p-5 shadow-[0_14px_34px_-14px_rgba(34,24,20,0.18)] backdrop-blur-xl aspect-[3/4]">
                          <div className="pointer-events-none absolute -right-6 -top-6 h-28 w-28 rounded-full bg-secondary-coral/20 blur-2xl" />
                          <div>
                            <div className="mb-3 flex items-center justify-between">
                              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-gradient text-[#FFFDF9] shadow-md shadow-primary-rose/20">
                                <Sparkles className="h-5 w-5" />
                              </div>
                              <span className="rounded-full bg-secondary-coral/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#9E5A14] dark:text-secondary-coral">
                                Premium VIP
                              </span>
                            </div>
                            <h3 className="font-display text-lg font-semibold tracking-tight text-text-primary">
                              Unlock Secret Admirers
                            </h3>
                            <p className="mt-1.5 text-xs leading-relaxed text-text-secondary">
                              Free accounts can view up to 1 crush. Upgrade to Duple Match Premium to discover all admirers who have a crush on you and match instantly!
                            </p>
                          </div>

                          <div className="mt-5 pt-3 border-t border-border">
                            <Link
                              href="/premium"
                              className="flex w-full items-center justify-center gap-1.5 rounded-full bg-brand-gradient py-2.5 text-xs font-bold text-[#FFFDF9] shadow-md shadow-primary-rose/25 transition-transform hover:scale-[1.02] active:scale-95"
                            >
                              <span>Unlock All Likes</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </div>
                        </div>
                      )}
                    </div>

                    {hasNextPage && !hasMoreCrushes && (
                      <div className="mt-8 flex justify-center">
                        <button
                          type="button"
                          disabled={loadingMore}
                          onClick={() =>
                            void loadList({
                              pageNum: page + 1,
                              append: true,
                              tabKey: tab,
                              query: debouncedSearch,
                            })
                          }
                          className="rounded-full border border-outline bg-surface px-6 py-2.5 text-xs font-bold text-text-primary hover:border-primary-rose/30 disabled:opacity-50"
                        >
                          {loadingMore ? "Loading…" : "Load more"}
                        </button>
                      </div>
                    )}
                  </>
                )}
                </div>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
