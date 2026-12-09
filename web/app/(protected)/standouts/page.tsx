"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AppSidebar from "@/components/AppSidebar";
import FavouritesList from "@/components/likes/FavouritesList";
import TopBar from "@/components/TopBar";
import { appShell } from "@/lib/app-shell";

export default function StandoutsPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    if (mq.matches) {
      router.replace("/likes?section=favourites");
      return;
    }
    setReady(true);

    const onChange = () => {
      if (mq.matches) {
        router.replace("/likes?section=favourites");
      }
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [router]);

  if (!ready) {
    return (
      <div className={appShell.page}>
        <p className="py-24 text-center text-sm text-text-secondary">Loading…</p>
      </div>
    );
  }

  return (
    <div className={appShell.page}>
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-[420px] w-[420px] rounded-full bg-primary-rose/10 blur-3xl dark:bg-primary-rose/8" />
        <div className="absolute -bottom-32 -right-32 h-[420px] w-[420px] rounded-full bg-secondary-coral/12 blur-3xl dark:bg-secondary-coral/8" />
      </div>

      <div className={appShell.layout}>
        <AppSidebar />

        <main className={appShell.main}>
          <TopBar
            placeholder="Search favourites..."
            searchValue={search}
            onSearchChange={setSearch}
            collapseOnScroll={false}
          />

          <section className={appShell.fixedPageSection}>
            <div className={appShell.fixedPageShell}>
              <header className={`${appShell.responsivePageHeader} shrink-0 mb-0 md:pt-3 md:pb-3 border-b border-border`}>
                <h1 className={appShell.pageTitle}>Favourites</h1>
                <p className={`${appShell.pageSubtitle} max-w-2xl`}>
                  Top profiles you favorited — refreshed as you discover new
                  connections.
                </p>
              </header>

              <div
                className={`${appShell.fixedPageScrollBody} md:pt-4 max-md:pb-[calc(112px+env(safe-area-inset-bottom))]`}
              >
                <FavouritesList debouncedSearch={debouncedSearch} />
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
