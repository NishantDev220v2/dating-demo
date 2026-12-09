"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  Heart,
  MessageCircle,
  Sparkles,
  Users,
  Wine,
  Languages,
  PawPrint,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import AppSidebar from "@/components/AppSidebar";
import TopBar from "@/components/TopBar";
import { appShell } from "@/lib/app-shell";
import { fetchOtherUserProfile } from "@/lib/api/users";
import { addInteraction } from "@/lib/api/discover";
import { authForm } from "@/lib/auth-form-styles";
import { fetchProfileCrushState } from "@/lib/profile-crush-state";
import {
  mapOtherUserToView,
  type OtherUserProfileView,
} from "@/lib/other-user-mappers";
import { buildMessagesThreadPath } from "@/lib/messages-navigation";
import ProfileEventsSection from "@/components/events/ProfileEventsSection";
import { toastApiError, toastSuccess, toastUpgradePrompt } from "@/lib/toast";

const SECTION_ICONS: Record<string, LucideIcon> = {
  "Relationship goals": Heart,
  "Love style": Sparkles,
  Basics: Languages,
  Lifestyle: Wine,
  "Interested in": Users,
};

const contentWrap = appShell.minimalContent;

function ProfileSkeleton() {
  return (
    <div className={`${contentWrap} space-y-5 animate-pulse`}>
      <div className="h-44 rounded-[40px] bg-surface-dim border border-outline sm:h-48" />
      <div className="h-32 rounded-[28px] bg-surface-dim border border-outline" />
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="aspect-[3/4] rounded-2xl bg-surface-dim border border-outline"
          />
        ))}
      </div>
    </div>
  );
}

function DetailSection({
  title,
  items,
}: {
  title: string;
  items: string[];
}) {
  const Icon = SECTION_ICONS[title] ?? Sparkles;
  const uniqueItems = [...new Set(items.filter(Boolean))];

  if (uniqueItems.length === 0) return null;

  return (
    <div className="rounded-[24px] border border-outline/80 bg-surface p-4 sm:p-5 shadow-sm">
      <div className="mb-3 flex items-center gap-3 border-b border-outline/50 pb-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary-rose/10 text-primary-rose">
          <Icon size={18} strokeWidth={2} />
        </div>
        <h3 className="text-base font-semibold tracking-tight text-text-primary font-display">
          {title}
        </h3>
      </div>
      <div className="flex flex-wrap gap-2">
        {uniqueItems.map((item) => (
          <span
            key={item}
            className="inline-flex max-w-full items-center rounded-full border border-outline bg-surface-alt px-4 py-2 text-xs font-semibold leading-snug text-text-primary"
          >
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function OtherUserProfilePage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const userId = typeof params.userId === "string" ? params.userId : "";

  const fromMessages = searchParams.get("from") === "messages";

  const [view, setView] = useState<OtherUserProfileView | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [crushedOnMe, setCrushedOnMe] = useState(false);
  const [myCrush, setMyCrush] = useState(false);
  const [interactionLoading, setInteractionLoading] = useState(true);
  const [crushPending, setCrushPending] = useState(false);
  const [passPending, setPassPending] = useState(false);

  const messagesThreadHref = userId
    ? buildMessagesThreadPath({ userId })
    : "/messages";
  const backHref = fromMessages ? messagesThreadHref : "/discover";

  const load = useCallback(async () => {
    if (!userId) {
      setLoadFailed(true);
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadFailed(false);
    setInteractionLoading(true);
    try {
      const [data, crushState] = await Promise.all([
        fetchOtherUserProfile(userId),
        fetchProfileCrushState(userId),
      ]);
      setView(mapOtherUserToView(data.user, data.discoverySetting));
      setCrushedOnMe(crushState.crushedOnMe);
      setMyCrush(crushState.myCrush);
    } catch (e) {
      setView(null);
      setCrushedOnMe(false);
      setMyCrush(false);
      setLoadFailed(true);
      toastApiError(e, "Could not load profile. Please try again.");
    } finally {
      setLoading(false);
      setInteractionLoading(false);
    }
  }, [userId]);

  const handleCrushBack = async () => {
    if (!userId || myCrush || crushPending) return;
    setCrushPending(true);
    try {
      await addInteraction("crush", userId);
      setMyCrush(true);
      toastSuccess("You liked them back!");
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
        toastApiError(e, "Could not like back.");
      }
    } finally {
      setCrushPending(false);
    }
  };

  const handlePass = async () => {
    if (!userId || passPending) return;
    setPassPending(true);
    try {
      await addInteraction("reject", userId);
      toastSuccess("Profile passed.");
      router.back();
    } catch (e) {
      toastApiError(e, "Could not update this profile.");
    } finally {
      setPassPending(false);
    }
  };

  const showCrushActions =
    !fromMessages && !interactionLoading && crushedOnMe;
  const canCrushBack = showCrushActions && !myCrush;

  useEffect(() => {
    void load();
  }, [load]);

  const galleryPhotos =
    view && view.photos.length > 1 ? view.photos.slice(1) : [];

  const displayTitle = view?.displayName ?? "Profile";
  const profileHeadline = view
    ? `${view.displayName}${view.age != null ? `, ${view.age}` : ""}`
    : "";

  return (
    <div className={appShell.page}>
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-[420px] w-[420px] rounded-full bg-primary-rose/10 blur-3xl dark:bg-primary-rose/15" />
        <div className="absolute -bottom-32 -right-32 h-[420px] w-[420px] rounded-full bg-secondary-coral/15 blur-3xl dark:bg-secondary-coral/10" />
      </div>

      <div className={appShell.layout}>
        <AppSidebar />

        <main className={appShell.main}>
          <TopBar />

          <div className={appShell.scrollContent}>
            <div className={`${contentWrap} mb-3 max-md:mb-4 flex items-center gap-2.5 sm:gap-3`}>
              <button
                type="button"
                onClick={() => router.push(backHref)}
                className={authForm.backBtn}
                aria-label={fromMessages ? "Back to messages" : "Back"}
              >
                <ChevronLeft size={18} />
              </button>
              <div className="min-w-0 hidden flex-1 md:block">
                <p className="text-[10px] font-black uppercase tracking-[0.22em] text-primary-rose">
                  {fromMessages ? "Your match" : "Member profile"}
                </p>
                <p className="truncate text-sm font-bold text-text-secondary">
                  {loading ? "Loading…" : displayTitle}
                </p>
              </div>
              <p className="min-w-0 flex-1 truncate text-[10px] font-black uppercase tracking-[0.18em] text-primary-rose md:hidden">
                {fromMessages ? "Your match" : "Profile"}
              </p>
            </div>

            {loading ? (
              <ProfileSkeleton />
            ) : loadFailed || !view ? (
              <div className={`${contentWrap} py-24 text-center`}>
                <AlertCircle className="mx-auto mb-3 h-9 w-9 text-[#9A3412]" />
                <h2 className="text-xl font-semibold text-text-primary font-display tracking-tight">
                  Profile unavailable
                </h2>
                <p className="mt-2 text-sm text-text-secondary">
                  We couldn&apos;t load this profile right now.
                </p>
                <button
                  type="button"
                  onClick={() => void load()}
                  className="mt-6 rounded-full bg-brand-gradient px-6 py-2.5 text-xs font-semibold tracking-wide text-[#FFFDF9] shadow-lg shadow-primary-rose/20"
                >
                  Try again
                </button>
              </div>
            ) : (
              <div className={`${contentWrap} space-y-5 pb-8`}>
                {/* Profile header — matches /profile layout */}
                <div className="rounded-[2rem] border border-outline bg-surface/70 p-3.5 shadow-sm backdrop-blur-xl max-md:rounded-[24px] md:p-6">
                  <div className="flex flex-col gap-4 md:flex-row md:items-center md:gap-5">
                    <div className="flex items-start gap-3.5 md:contents">
                      <div className="relative shrink-0">
                        <div className="relative h-[76px] w-[76px] overflow-hidden rounded-[20px] border-[3px] border-surface shadow-xl md:h-36 md:w-36 md:rounded-[32px] md:border-4 md:shadow-2xl">
                          <Image
                            src={view.avatarUrl}
                            alt={view.displayName}
                            fill
                            priority
                            className="object-cover"
                            unoptimized={view.avatarUrl.startsWith("http")}
                          />
                        </div>
                      </div>

                      <div className="min-w-0 flex-1 text-left">
                        <div className="mb-1.5 flex flex-wrap items-center gap-1.5 md:mb-2 md:flex-row md:items-center md:gap-2">
                          <h1
                            className={`${appShell.pageTitle} max-md:text-xl!`}
                          >
                            {profileHeadline}
                          </h1>
                          {view.profileComplete && (
                            <CheckCircle2 className="h-6 w-6 shrink-0 text-[#2D7A4F] dark:text-[#6BCB95] md:h-7 md:w-7" />
                          )}
                        </div>
                        {fromMessages && (
                          <p className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-primary-rose/10 px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-primary-rose md:mb-4 md:px-3 md:py-1 md:text-[10px]">
                            <Heart size={11} className="fill-primary-rose" />
                            Connected match
                          </p>
                        )}
                        {showCrushActions && (
                          <p className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-primary-rose/10 px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-primary-rose md:mb-4 md:px-3 md:py-1 md:text-[10px]">
                            <Heart size={11} className="fill-primary-rose" />
                            {myCrush ? "You liked back" : "Likes you"}
                          </p>
                        )}
                        {view.tags.length > 0 && (
                          <div className="flex flex-wrap justify-start gap-1.5 md:gap-2.5">
                            {view.tags.map((tag) => (
                              <span
                                key={tag}
                                className="rounded-full border border-outline bg-surface-alt/70 px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-text-secondary md:px-3 md:py-1.5 md:text-[10px]"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {fromMessages && (
                      <Link
                        href={messagesThreadHref}
                        className="flex w-full shrink-0 items-center justify-center gap-2 rounded-full border border-outline bg-surface-dim px-5 py-2.5 text-xs font-black text-primary-rose transition-all hover:border-primary-rose/30 hover:bg-surface max-md:mx-0 md:mx-0 md:w-auto"
                      >
                        <MessageCircle size={14} />
                        Open chat
                      </Link>
                    )}

                    {showCrushActions && (
                      <div className="flex w-full shrink-0 items-center justify-end gap-2 md:w-auto">
                        {canCrushBack ? (
                          <>
                            <button
                              type="button"
                              disabled={passPending || crushPending}
                              onClick={() => void handlePass()}
                              className="flex h-10 w-10 items-center justify-center rounded-full border border-outline bg-surface-dim text-text-secondary transition-all hover:bg-surface hover:text-red-500 active:scale-90 disabled:opacity-50"
                              aria-label="Pass"
                            >
                              <X size={18} />
                            </button>
                            <button
                              type="button"
                              disabled={crushPending || passPending}
                              onClick={() => void handleCrushBack()}
                              className="inline-flex h-10 items-center gap-2 rounded-full bg-brand-gradient px-4 text-[10px] font-semibold uppercase tracking-wider text-[#FFFDF9] shadow-md shadow-primary-rose/25 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
                            >
                              <Heart size={16} className="fill-white" />
                              {crushPending ? "Liking…" : "Like back"}
                            </button>
                          </>
                        ) : (
                          <div className="inline-flex h-10 items-center gap-2 rounded-full bg-brand-gradient px-4 text-[10px] font-semibold uppercase tracking-wider text-[#FFFDF9] shadow-md shadow-primary-rose/25">
                            <Heart size={16} className="fill-white" />
                            Liked back
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Photo gallery — full width, stacked above About */}
                {galleryPhotos.length > 0 && (
                  <section className="rounded-[28px] border border-outline bg-surface/80 p-5 shadow-sm backdrop-blur-xl sm:p-6">
                    <div className="mb-4 flex items-center justify-between">
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-text-secondary">
                          Gallery
                        </p>
                        <h2 className="text-lg font-semibold text-text-primary font-display tracking-tight">
                          More photos
                        </h2>
                      </div>
                      <span className="rounded-full bg-primary-rose/10 px-3 py-1 text-[10px] font-black text-primary-rose">
                        {view.photos.length} total
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 sm:gap-3">
                      {galleryPhotos.map((url, index) => (
                        <div
                          key={`${url}-${index}`}
                          className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-outline/80 bg-surface-dim shadow-sm"
                        >
                          <Image
                            src={url}
                            alt={`${view.displayName} — photo ${index + 2}`}
                            fill
                            className="object-cover transition-transform duration-500 hover:scale-105"
                            unoptimized={url.startsWith("http")}
                          />
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                <ProfileEventsSection userId={userId} title="Events" />

                {/* About / details — full width, below gallery */}
                {(view.sections.length > 0 || view.tags.length > 0) && (
                  <section className="rounded-[40px] border border-outline bg-surface/70 p-4 shadow-sm backdrop-blur-xl sm:p-8">
                    <div className="mb-5 sm:mb-6">
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-text-secondary">
                        About
                      </p>
                      <h2 className={`${appShell.pageTitle} mt-1`}>
                        Get to know {view.displayName.split(" ")[0]}
                      </h2>
                      <p className={`${appShell.pageSubtitle} mt-2 max-w-2xl`}>
                        Preferences and details from their Duple Match profile.
                      </p>
                    </div>

                    {view.sections.length > 0 ? (
                      <div className="flex flex-col gap-3 sm:gap-4">
                        {view.sections.map((section) => (
                          <DetailSection
                            key={section.title}
                            title={section.title}
                            items={section.items}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-[24px] border border-outline/80 bg-surface p-4 sm:p-5">
                        <div className="flex flex-wrap gap-2">
                          {view.tags.map((tag) => (
                            <span
                              key={tag}
                              className="inline-flex items-center rounded-full border border-outline bg-surface-alt px-4 py-2 text-xs font-semibold text-text-primary"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </section>
                )}

                {view.sections.length === 0 &&
                  view.tags.length === 0 &&
                  view.photos.length <= 1 && (
                    <div className="w-full rounded-[28px] border border-dashed border-outline bg-surface/50 px-6 py-10 text-center">
                      <PawPrint className="mx-auto mb-3 h-8 w-8 text-text-secondary/40" />
                      <p className="text-sm font-semibold text-text-primary">
                        Limited profile details
                      </p>
                      <p className="mt-1 text-xs text-text-secondary">
                        This member hasn&apos;t added more information yet.
                      </p>
                    </div>
                  )}

                {showCrushActions && canCrushBack && (
                  <div className="flex justify-center gap-3 pt-2 sm:hidden">
                    <button
                      type="button"
                      disabled={passPending || crushPending}
                      onClick={() => void handlePass()}
                      className="flex h-12 w-12 items-center justify-center rounded-full border border-outline bg-surface text-text-secondary shadow-sm disabled:opacity-50"
                      aria-label="Pass"
                    >
                      <X size={20} />
                    </button>
                    <button
                      type="button"
                      disabled={crushPending || passPending}
                      onClick={() => void handleCrushBack()}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-brand-gradient py-3.5 text-sm font-semibold tracking-wide text-[#FFFDF9] shadow-lg shadow-primary-rose/25 disabled:opacity-50"
                    >
                      <Heart size={18} className="fill-white" />
                      {crushPending ? "Liking…" : "Like back"}
                    </button>
                  </div>
                )}

                {fromMessages && (
                  <div className="flex justify-center pt-2 sm:hidden">
                    <Link
                      href={messagesThreadHref}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-gradient py-3.5 text-sm font-semibold tracking-wide text-[#FFFDF9] shadow-lg shadow-primary-rose/25"
                    >
                      <MessageCircle size={18} />
                      Back to conversation
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
