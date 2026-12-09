"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bell,
  LogOut,
  Camera,
  Pencil,
  ChevronRight,
  Crown,
  Sparkles,
  MapPin,
  CheckCircle2,
  Gavel,
  Trash2,
  ImagePlus,
  X,
} from "lucide-react";
import AppSidebar from "@/components/AppSidebar";
import ConfirmActionModal from "@/components/ConfirmActionModal";
import ProfilePhotoGrid from "@/components/ProfilePhotoGrid";
import ProfileEventsSection from "@/components/events/ProfileEventsSection";
import TopBar from "@/components/TopBar";
import { appShell } from "@/lib/app-shell";
import { logoutUser } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { toastApiError, toastSuccess } from "@/lib/toast";
import {
  countProfilePicturesWithUrl,
  deleteUserProfile,
  fetchUserProfile,
  type UserProfile,
} from "@/lib/api/profile";
import { invalidateSidebarCache } from "@/lib/hooks/use-sidebar-data";
import { togglePushNotifications } from "@/lib/api/settings";
import { clearAuthSession, getSetupPathForStep } from "@/lib/auth-session";
import { LEGAL_HELP_PATH, openLegalPage } from "@/lib/legal/routes";
import {
  mapUserProfileToView,
  type ProfileViewModel,
} from "@/lib/profile-mappers";

const PROFILE_UPDATE_SUCCESS_KEY = "everbond_profile_update_success";

type MenuOption = {
  id: string;
  title: string;
  icon: typeof Crown;
  badge?: string;
  toggle?: boolean;
  danger?: boolean;
};

const menuOptions: MenuOption[] = [
  { id: "subscription", title: "Subscription", icon: Crown, badge: "Premium" },
  { id: "terms", title: "Terms & Conditions", icon: Gavel },
  { id: "notifications", title: "Push Notifications", icon: Bell, toggle: true },
  { id: "logout", title: "Log Out", icon: LogOut, danger: true },
  { id: "delete", title: "Delete Account", icon: Trash2, danger: true },
];

const tips = [
  {
    title: "Add Passion Tags",
    desc: "Profiles with passions get 3x more matches.",
  },
  {
    title: "Stay Authentic",
    desc: "A genuine bio increases trust by 40%.",
  },
];

export default function ProfilePage() {
  const router = useRouter();

  const [view, setView] = useState<ProfileViewModel | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [togglingPush, setTogglingPush] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showPhotosModal, setShowPhotosModal] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    try {
      const data = await fetchUserProfile();
      setProfile(data);
      setView(mapUserProfileToView(data));
      if (typeof data.pushNotificationsEnabled === "boolean") {
        setNotificationsEnabled(data.pushNotificationsEnabled);
      }
    } catch (e) {
      setProfile(null);
      setView(null);
      setLoadFailed(true);
      toastApiError(e, "Could not load profile. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const showSuccess = sessionStorage.getItem(PROFILE_UPDATE_SUCCESS_KEY);
    if (!showSuccess) return;

    sessionStorage.removeItem(PROFILE_UPDATE_SUCCESS_KEY);
    toastSuccess("Profile updated successfully.");
  }, []);

  const completionPercent = view?.completionPercent ?? 0;
  const editHref = useMemo(() => {
    if (!view?.profileComplete && view?.incompleteProfileStep != null) {
      return getSetupPathForStep(view.incompleteProfileStep);
    }
    return "/profile/edit";
  }, [view]);

  const handleMenuClick = async (id: string) => {
    if (id === "subscription") {
      router.push("/premium");
      return;
    }

    if (id === "terms") {
      openLegalPage(LEGAL_HELP_PATH);
      return;
    }

    if (id === "logout") {
      setShowLogoutModal(true);
      return;
    }

    if (id === "delete") {
      setShowDeleteModal(true);
    }
  };

  const closeLogoutModal = () => {
    if (actionLoading) return;
    setShowLogoutModal(false);
  };

  const closeDeleteModal = () => {
    if (actionLoading) return;
    setShowDeleteModal(false);
  };

  const confirmLogout = async () => {
    setActionLoading(true);
    try {
      await logoutUser();
      setShowLogoutModal(false);
      router.replace("/");
    } catch (e) {
      toastApiError(e, "Could not log out. Try again.");
    } finally {
      setActionLoading(false);
    }
  };

  const confirmDeleteAccount = async () => {
    if (actionLoading) return;
    setActionLoading(true);
    try {
      await deleteUserProfile();
    } catch (e) {
      toastApiError(e, "Could not delete account. Try again.");
      setActionLoading(false);
      return;
    }

    setShowDeleteModal(false);
    await clearAuthSession();
    invalidateSidebarCache();
    toastSuccess("Your account has been deleted.");
    window.location.href = "/";
  };

  const handlePhotosUpdated = useCallback((fresh: UserProfile) => {
    invalidateSidebarCache();
    setProfile(fresh);
    setView(mapUserProfileToView(fresh));
  }, []);

  const photoCount = countProfilePicturesWithUrl(profile?.pictures);

  const handlePushToggle = async () => {
    setTogglingPush(true);
    try {
      const enabled = await togglePushNotifications();
      setNotificationsEnabled(enabled);
    } catch (e) {
      toastApiError(e, "Could not update notification settings.");
    } finally {
      setTogglingPush(false);
    }
  };

  const displayTitle = view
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
            {loading ? (
              <p className="py-24 text-center text-sm text-text-secondary">
                Loading profile…
              </p>
            ) : loadFailed && !view ? (
              <div className="py-24 text-center">
                <p className="text-sm text-text-secondary">
                  Could not load profile.
                </p>
                <button
                  type="button"
                  onClick={() => void loadProfile()}
                  className="mt-3 text-xs font-bold text-primary-rose"
                >
                  Retry
                </button>
              </div>
            ) : view ? (
              <div className={`${appShell.minimalContent} grid grid-cols-1 min-[1100px]:grid-cols-[1fr_280px] gap-3`}>
                <div className="space-y-3 min-w-0">
                  <div className="rounded-[2rem] border border-outline bg-surface/70 p-4 sm:p-6 shadow-sm backdrop-blur-xl">
                    <div className="flex flex-col md:flex-row gap-4 md:gap-5 items-center md:items-start">
                      <div className="relative">
                        <div className="h-36 w-36 rounded-[32px] overflow-hidden border-4 border-surface shadow-2xl relative">
                          <Image
                            src={view.avatarUrl}
                            alt={view.displayName}
                            fill
                            className="object-cover"
                            unoptimized={view.avatarUrl.startsWith("http")}
                          />
                        </div>
                        <Link
                          href={editHref}
                          className="absolute -bottom-3 -right-3 h-11 w-11 rounded-full bg-brand-gradient text-[#FFFDF9] flex items-center justify-center border-4 border-surface shadow-lg shadow-primary-rose/20 transition-transform hover:scale-110"
                        >
                          <Camera size={18} />
                        </Link>
                      </div>

                      <div className="flex-1 text-center md:text-left">
                        <div className="flex flex-col md:flex-row md:items-center gap-3 mb-2">
                          <h2 className={appShell.pageTitle}>
                            {displayTitle}
                          </h2>
                          {view.profileComplete && (
                            <CheckCircle2 className="w-7 h-7 text-[#2D7A4F] dark:text-[#6BCB95] mx-auto md:mx-0" />
                          )}
                        </div>
                        {view.locationLabel && (
                          <div className="flex items-center justify-center md:justify-start gap-2 text-text-secondary font-bold text-[13px] uppercase tracking-widest mb-4 md:mb-6">
                            <MapPin size={14} className="text-primary-rose" />
                            {view.locationLabel}
                          </div>
                        )}
                        {view.tags.length > 0 && (
                          <div className="flex flex-wrap justify-center md:justify-start gap-2.5">
                            {view.tags.map((tag) => (
                              <span
                                key={tag}
                                className="px-3 py-1.5 rounded-full bg-surface-alt/80 border border-outline text-[10px] font-semibold text-text-secondary uppercase tracking-wider transition-all hover:border-primary-rose/30 hover:text-text-primary"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <Link
                        href={editHref}
                        className="shrink-0 flex items-center gap-2 px-5 py-2.5 rounded-full bg-surface-dim border border-outline text-xs font-black text-primary-rose hover:bg-surface transition-all"
                      >
                        <Pencil size={14} /> Edit Profile
                      </Link>
                    </div>
                  </div>

                  <div className="rounded-[2rem] border border-outline bg-surface/70 p-4 sm:p-6 shadow-sm backdrop-blur-xl">
                    <div className="flex items-end justify-between mb-4">
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.22em] text-text-muted font-semibold mb-1">
                          Status
                        </p>
                        <h3 className="text-xl font-semibold font-display tracking-tight text-text-primary">Profile Strength</h3>
                      </div>
                      <span className="text-2xl font-black text-primary-rose">
                        {completionPercent}%
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-surface-dim rounded-full overflow-hidden border border-outline/50 p-0.5">
                      <div
                        className="h-full bg-brand-gradient rounded-full transition-all"
                        style={{ width: `${Math.min(100, completionPercent)}%` }}
                      />
                    </div>
                    {!view.profileComplete && (
                      <Link
                        href={getSetupPathForStep(view.incompleteProfileStep)}
                        className="mt-4 inline-flex text-xs font-bold text-primary-rose hover:underline"
                      >
                        Complete your profile to stand out →
                      </Link>
                    )}
                  </div>

                  {profile?.id ? (
                    <ProfileEventsSection
                      userId={profile.id}
                      title="My events"
                      showPast
                    />
                  ) : null}

                  <button
                    type="button"
                    onClick={() => setShowPhotosModal(true)}
                    className="flex w-full items-center justify-between gap-4 rounded-[32px] border border-outline bg-surface/70 p-5 text-left shadow-sm backdrop-blur-xl transition-all hover:border-primary-rose/25 hover:bg-surface md:p-6"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary-rose/10 text-primary-rose">
                        <ImagePlus size={22} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-semibold font-sans text-sm text-text-primary">
                          Profile photos
                        </h3>
                        <p className="mt-0.5 text-xs font-medium text-text-secondary">
                          {photoCount} of 6 added · tap to manage
                        </p>
                      </div>
                    </div>
                    <ChevronRight
                      size={20}
                      className="shrink-0 text-text-secondary opacity-40"
                    />
                  </button>

                  <div className="grid grid-cols-1 gap-3">
                    {menuOptions.map((item) => {
                      const RowTag = item.toggle ? "div" : "button";
                      return (
                      <RowTag
                        key={item.id}
                        {...(item.toggle
                          ? {}
                          : {
                              type: "button" as const,
                              disabled:
                                actionLoading &&
                                (item.id === "logout" || item.id === "delete"),
                              onClick: () => void handleMenuClick(item.id),
                            })}
                        className={`flex items-center justify-between p-4 rounded-[28px] border transition-all group ${
                          item.danger
                            ? "bg-red-500/10 border-red-500/20 hover:bg-red-500/15"
                            : "bg-surface/70 border-outline hover:border-primary-rose/20 hover:bg-surface"
                        } disabled:opacity-50`}
                      >
                        <div className="flex items-center gap-4">
                          <div
                            className={`h-12 w-12 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110 ${
                              item.danger
                                ? "bg-surface text-red-500 shadow-sm"
                                : "bg-primary-rose/10 text-primary-rose"
                            }`}
                          >
                            <item.icon size={22} />
                          </div>
                          <span
                            className={`font-semibold font-sans text-sm ${
                              item.danger ? "text-red-500" : "text-text-primary"
                            }`}
                          >
                            {item.title}
                          </span>
                        </div>

                        <div className="flex items-center gap-3">
                          {item.badge && (
                            <span className="px-3 py-1 rounded-full bg-primary-rose/10 text-primary-rose text-[10px] font-black uppercase tracking-wider">
                              {view.isPremium ? item.badge : "Upgrade"}
                            </span>
                          )}
                          {item.toggle ? (
                            <div
                              role="switch"
                              aria-checked={notificationsEnabled}
                              aria-label="Toggle push notifications"
                              tabIndex={0}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (!togglingPush) void handlePushToggle();
                              }}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  if (!togglingPush) void handlePushToggle();
                                }
                              }}
                              className={`w-12 h-6 rounded-full relative transition-colors duration-300 cursor-pointer ${
                                togglingPush ? "opacity-50" : ""
                              } ${
                                notificationsEnabled
                                  ? "bg-primary-rose"
                                  : "bg-text-secondary/20"
                              }`}
                            >
                              <div
                                className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all duration-300 ${
                                  notificationsEnabled ? "right-1" : "left-1"
                                }`}
                              />
                            </div>
                          ) : (
                            <ChevronRight
                              size={18}
                              className="text-text-secondary opacity-30 group-hover:opacity-100 group-hover:translate-x-1 transition-all"
                            />
                          )}
                        </div>
                      </RowTag>
                      );
                    })}
                  </div>
                </div>

                <aside className="hidden min-[1100px]:block space-y-6">
                  <div
                    onClick={() => router.push("/premium")}
                    className="rounded-[36px] overflow-hidden bg-surface border border-outline shadow-xl relative group cursor-pointer transition-transform hover:scale-[1.02]"
                  >
                    <div className="h-44 relative">
                      <Image
                        src="/images/discoverypage.png"
                        alt="Duple Match Gold"
                        fill
                        className="object-cover transition-transform duration-1000 group-hover:scale-110"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#221814]/85 via-[#221814]/25 to-transparent" />
                      <div className="absolute bottom-4 left-6">
                        <h3 className="text-2xl font-semibold text-[#FFFDF9] font-display tracking-tight drop-shadow-md">
                          Duple Match Gold
                        </h3>
                      </div>
                    </div>
                    <div className="p-6">
                      <p className="text-sm text-text-secondary font-medium leading-relaxed mb-6">
                        Double your visibility and unlock premium features like
                        &quot;See Who Likes You&quot;.
                      </p>
                      <div className="space-y-3 mb-6">
                        {[
                          "Unlimited Distance",
                          "See Who Likes You",
                          "5 Super Likes/Day",
                        ].map((item) => (
                          <div
                            key={item}
                            className="flex items-center gap-3 text-xs font-bold text-text-primary"
                          >
                            <CheckCircle2 className="w-4 h-4 text-primary-rose" />
                            {item}
                          </div>
                        ))}
                      </div>
                      <button
                        type="button"
                        className="w-full bg-brand-gradient text-[#FFFDF9] font-semibold tracking-wide py-3.5 rounded-2xl shadow-lg shadow-primary-rose/20 active:scale-[0.98] transition-all hover:brightness-[1.03]"
                      >
                        {view.isPremium ? "Manage Plan" : "Upgrade"}
                      </button>
                    </div>
                  </div>

                  <div className="rounded-[32px] bg-surface/50 border border-outline p-6 backdrop-blur-xl">
                    <div className="flex items-center gap-2.5 text-primary-rose mb-5">
                      <Sparkles size={20} className="fill-primary-rose/20" />
                      <h4 className="font-black font-sans uppercase tracking-widest text-xs">
                        Profile Tips
                      </h4>
                    </div>
                    <div className="space-y-4">
                      {tips.map((tip) => (
                        <div
                          key={tip.title}
                          className="bg-surface border border-outline rounded-2xl p-4 shadow-sm transition-all hover:border-primary-rose/10"
                        >
                          <h5 className="font-black text-sm mb-1 font-sans">
                            {tip.title}
                          </h5>
                          <p className="text-[11px] text-text-secondary font-medium leading-relaxed">
                            {tip.desc}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </aside>
              </div>
            ) : null}
          </div>
        </main>
      </div>

      <ConfirmActionModal
        open={showLogoutModal}
        variant="logout"
        loading={actionLoading}
        error=""
        onClose={closeLogoutModal}
        onConfirm={() => void confirmLogout()}
      />
      <ConfirmActionModal
        open={showDeleteModal}
        variant="delete"
        loading={actionLoading}
        error=""
        onClose={closeDeleteModal}
        onConfirm={() => void confirmDeleteAccount()}
      />

      {showPhotosModal ? (
        <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-4">
          <button
            type="button"
            aria-label="Close"
            className="absolute inset-0 bg-overlay backdrop-blur-sm"
            onClick={() => setShowPhotosModal(false)}
          />
          <div
            className="relative z-10 flex max-h-[min(92dvh,640px)] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] border border-border bg-surface shadow-2xl sm:max-h-[90vh] sm:rounded-[32px]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-photos-modal-title"
          >
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-outline bg-surface-alt/50 px-4 py-3.5 sm:px-6">
              <h2
                id="profile-photos-modal-title"
                className="font-semibold font-display text-lg text-text-primary sm:text-xl"
              >
                Complete Profile
              </h2>
              <button
                type="button"
                onClick={() => setShowPhotosModal(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-alt text-text-muted transition-colors hover:text-primary-rose"
              >
                <X size={20} />
              </button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
              <ProfilePhotoGrid
                pictures={profile?.pictures ?? []}
                onUpdated={handlePhotosUpdated}
                afterGalleryUpload={() => setShowPhotosModal(false)}
                inModal
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
