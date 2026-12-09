"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";
import ProfileInteractionCard from "@/components/likes/ProfileInteractionCard";
import { appShell } from "@/lib/app-shell";
import { addInteraction } from "@/lib/api/discover";
import { fetchFavorites } from "@/lib/api/likes";
import { toastApiError, toastUpgradePrompt } from "@/lib/toast";
import {
  mapStandoutUsers,
  type StandoutProfile,
} from "@/lib/standouts-mappers";

const PAGE_SIZE = 12;

type Props = {
  debouncedSearch: string;
  compact?: boolean;
};

export default function FavouritesList({ debouncedSearch, compact }: Props) {
  const router = useRouter();
  const [profiles, setProfiles] = useState<StandoutProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [crushedIds, setCrushedIds] = useState<Set<string>>(new Set());

  const loadList = useCallback(
    async (pageNum: number, append: boolean, query: string) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      setLoadFailed(false);

      try {
        const data = await fetchFavorites({
          page: pageNum,
          limit: PAGE_SIZE,
          ...(query ? { search: query } : {}),
        });

        const mapped = mapStandoutUsers(data.users ?? []);
        setProfiles((prev) => (append ? [...prev, ...mapped] : mapped));
        setPage(pageNum);
        setHasNextPage(Boolean(data.pagination?.hasNextPage));
      } catch (e) {
        if (!append) {
          setProfiles([]);
          setLoadFailed(true);
          toastApiError(e, "Could not load favourites. Please try again.");
        }
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [],
  );

  useEffect(() => {
    void loadList(1, false, debouncedSearch);
  }, [debouncedSearch, loadList]);

  const removeProfile = (id: string) => {
    setProfiles((prev) => prev.filter((p) => p.id !== id));
  };

  const handleReject = async (profile: StandoutProfile) => {
    try {
      await addInteraction("reject", profile.id);
      removeProfile(profile.id);
    } catch (e) {
      toastApiError(e, "Could not update this profile.");
    }
  };

  const handleCrush = async (profile: StandoutProfile) => {
    if (crushedIds.has(profile.id)) return;
    try {
      await addInteraction("crush", profile.id);
      setCrushedIds((prev) => new Set(prev).add(profile.id));
      removeProfile(profile.id);
    } catch (e: unknown) {
      const msg = String(
        (e as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          (e as { message?: string })?.message ||
          "",
      );
      if (
        msg.toLowerCase().includes("limit") ||
        msg.toLowerCase().includes("upgrade to") ||
        (e as { status?: number })?.status === 403
      ) {
        toastUpgradePrompt({
          type: "like",
          onUpgrade: () => router.push("/premium"),
        });
      } else {
        toastApiError(e, "Could not like this profile.");
      }
    }
  };

  if (loading) {
    return (
      <p className="py-24 text-center text-sm text-text-secondary">
        Loading favourites…
      </p>
    );
  }

  if (loadFailed && profiles.length === 0) {
    return (
      <div className="flex flex-col items-center py-24 text-center">
        <p className="text-sm font-medium text-text-secondary">
          Could not load favourites.
        </p>
        <button
          type="button"
          onClick={() => void loadList(1, false, debouncedSearch)}
          className="mt-4 rounded-full bg-brand-gradient px-5 py-2 text-xs font-bold text-white"
        >
          Retry
        </button>
      </div>
    );
  }

  if (profiles.length === 0) {
    return (
      <div className="flex flex-col items-center py-24 text-center">
        <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-full border border-outline bg-surface-alt">
          <Star className="h-10 w-10 text-primary-rose opacity-45" />
        </div>
        <h3 className="font-display text-2xl font-semibold text-text-primary">
          No favourites yet
        </h3>
        <p className="mt-2 max-w-sm font-sans text-sm text-text-secondary">
          {debouncedSearch
            ? "No matches for your search."
            : "Use the star button on Discover to favorite profiles — they'll show up here."}
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-3.5 md:gap-4 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
        {profiles.map((profile) => (
          <ProfileInteractionCard
            key={profile.id}
            name={profile.name}
            age={profile.age}
            location={profile.location}
            match={profile.match}
            image={profile.image}
            tag={profile.tags[0] ?? profile.role}
            onReject={() => void handleReject(profile)}
            onHeart={() => void handleCrush(profile)}
            heartAriaLabel="Like"
          />
        ))}
      </div>

      {hasNextPage && (
        <div className="mt-8 flex justify-center">
          <button
            type="button"
            disabled={loadingMore}
            onClick={() => void loadList(page + 1, true, debouncedSearch)}
            className="rounded-full border border-outline bg-surface px-6 py-2.5 text-xs font-bold text-text-primary hover:border-primary-rose/30 disabled:opacity-50"
          >
            {loadingMore ? "Loading…" : "Load more"}
          </button>
        </div>
      )}
    </>
  );
}
