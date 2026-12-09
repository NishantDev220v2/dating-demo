"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Camera,
  ChevronLeft,
  Mail,
  User,
} from "lucide-react";
import AppSidebar from "@/components/AppSidebar";
import TopBar from "@/components/TopBar";
import { appShell } from "@/lib/app-shell";
import { toastApiError, toastError } from "@/lib/toast";
import { invalidateSidebarCache } from "@/lib/hooks/use-sidebar-data";
import {
  fetchUserProfile,
  updateUserProfile,
  uploadUserProfilePicture,
} from "@/lib/api/profile";
import { fetchGenders } from "@/lib/api/reference";
import { authForm, inputClass, selectClass } from "@/lib/auth-form-styles";
import {
  dobInputToApiFormat,
  dobToInputValue,
} from "@/lib/profile-edit-utils";
import type { RefOption } from "@/lib/setup-utils";

const FALLBACK_AVATAR = "/images/discoverypage.png";
const PROFILE_UPDATE_SUCCESS_KEY = "everbond_profile_update_success";

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <label className={authForm.label}>{children}</label>;
}

function SelectChevron() {
  return (
    <div className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-text-secondary">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        className="h-4 w-4"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
      </svg>
    </div>
  );
}

export default function EditProfilePage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  const [completionPercent, setCompletionPercent] = useState(0);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [pendingPhoto, setPendingPhoto] = useState<File | null>(null);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [dob, setDob] = useState("");
  const [genderId, setGenderId] = useState("");
  const [genders, setGenders] = useState<RefOption[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    try {
      const [profile, genderList] = await Promise.all([
        fetchUserProfile(),
        fetchGenders(),
      ]);

      setGenders(genderList);
      setFirstName(profile.firstName?.trim() ?? "");
      setLastName(profile.lastName?.trim() ?? "");
      setEmail(profile.email?.trim() ?? "");
      setDob(dobToInputValue(profile.dob));
      const genderRef = profile.gender;
      const gid =
        typeof genderRef === "string" ? genderRef : (genderRef?._id ?? "");
      setGenderId(gid);
      setCompletionPercent(profile.profileCompletionPercentage ?? 0);
      setAvatarPreview(
        profile.profilePicture?.url ?? profile.pictures?.[0]?.url ?? null,
      );
      setPendingPhoto(null);
    } catch (e) {
      setLoadFailed(true);
      toastApiError(e, "Could not load profile. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const avatarSrc = useMemo(() => {
    if (pendingPhoto) return URL.createObjectURL(pendingPhoto);
    return avatarPreview ?? FALLBACK_AVATAR;
  }, [avatarPreview, pendingPhoto]);

  useEffect(() => {
    return () => {
      if (pendingPhoto && avatarSrc.startsWith("blob:")) {
        URL.revokeObjectURL(avatarSrc);
      }
    };
  }, [avatarSrc, pendingPhoto]);

  const displayName = [firstName, lastName].filter(Boolean).join(" ") || "Your profile";
  const hasRemoteAvatar =
    avatarSrc.startsWith("blob:") || avatarSrc.startsWith("http");

  const handlePhotoPick = (file: File | undefined) => {
    if (!file?.type.startsWith("image/")) {
      toastError("Please choose an image file.");
      return;
    }
    setPendingPhoto(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    if (!firstName.trim() || !lastName.trim()) {
      toastError("First and last name are required.");
      setSaving(false);
      return;
    }
    if (!dob) {
      toastError("Date of birth is required.");
      setSaving(false);
      return;
    }
    if (!genderId) {
      toastError("Please select a gender.");
      setSaving(false);
      return;
    }

    try {
      if (pendingPhoto) {
        await uploadUserProfilePicture(pendingPhoto);
      }

      await updateUserProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        dob: dobInputToApiFormat(dob),
        gender: genderId,
      });

      invalidateSidebarCache();

      if (typeof window !== "undefined") {
        sessionStorage.setItem(PROFILE_UPDATE_SUCCESS_KEY, "1");
      }
      setPendingPhoto(null);
      router.push("/profile");
    } catch (err) {
      toastApiError(err, "Could not update profile. Please try again.");
    } finally {
      setSaving(false);
    }
  };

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
            <div className={`mb-4 flex items-center gap-3 ${appShell.contentPaddingX}`}>
              <Link
                href="/profile"
                className={authForm.backBtn}
                aria-label="Back to profile"
              >
                <ChevronLeft size={18} />
              </Link>
              <div className="min-w-0 flex-1">
                <p className={authForm.progressLabel}>Account</p>
                <h1 className={`${appShell.pageTitle} truncate`}>
                  Edit Profile
                </h1>
              </div>
              {!loading && firstName ? (
                <button
                  type="submit"
                  form="edit-profile-form"
                  disabled={saving}
                  className="shrink-0 px-5 py-2.5 rounded-full bg-brand-gradient text-[#FFFDF9] text-xs font-semibold tracking-wide shadow-lg shadow-primary-rose/20 hover:brightness-[1.03] active:scale-[0.97] transition-all disabled:opacity-50"
                >
                  {saving ? "Saving…" : "Save changes"}
                </button>
              ) : null}
            </div>

            {loading ? (
              <div className={`${appShell.minimalContent} space-y-5 animate-pulse`}>
                <div className="rounded-[40px] border border-outline bg-surface/70 h-52" />
                <div className="rounded-[40px] border border-outline bg-surface/70 h-80" />
              </div>
            ) : loadFailed && !firstName ? (
              <div className={`${appShell.minimalContent} py-24 text-center`}>
                <AlertCircle className="mx-auto mb-3 h-8 w-8 text-[#9A3412]" />
                <p className="text-sm text-text-secondary font-medium">
                  Could not load profile.
                </p>
                <button
                  type="button"
                  onClick={() => void load()}
                  className="mt-5 rounded-full bg-brand-gradient px-6 py-2.5 text-xs font-semibold tracking-wide text-[#FFFDF9] shadow-lg shadow-primary-rose/20"
                >
                  Retry
                </button>
              </div>
            ) : (
              <form
                id="edit-profile-form"
                onSubmit={(e) => void handleSubmit(e)}
                className={`${appShell.minimalContent} space-y-3 md:space-y-6`}
              >
                  {/* Photo + completion */}
                  <div className="rounded-[40px] border border-outline bg-surface/70 p-5 sm:p-8 shadow-sm backdrop-blur-xl">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-6 sm:gap-8">
                      <div className="relative mx-auto sm:mx-0 shrink-0">
                        <div className="relative h-32 w-32 sm:h-36 sm:w-36 rounded-[28px] sm:rounded-[32px] overflow-hidden border-4 border-surface shadow-2xl bg-surface-dim">
                          {hasRemoteAvatar ? (
                            <Image
                              src={avatarSrc}
                              alt={displayName}
                              fill
                              unoptimized
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-text-secondary">
                              <User size={44} />
                            </div>
                          )}
                          {pendingPhoto ? (
                            <span className="absolute top-2 left-2 rounded-full bg-primary-rose px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#FFFDF9] shadow">
                              New
                            </span>
                          ) : null}
                        </div>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="absolute -bottom-3 -right-3 flex h-11 w-11 items-center justify-center rounded-full bg-brand-gradient text-[#FFFDF9] border-4 border-surface shadow-lg transition-transform hover:scale-110"
                          aria-label="Change photo"
                        >
                          <Camera size={18} />
                        </button>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(ev) =>
                            handlePhotoPick(ev.target.files?.[0])
                          }
                        />
                      </div>

                      <div className="flex-1 text-center sm:text-left min-w-0">
                        <h2 className="text-xl sm:text-2xl font-semibold font-display tracking-tight truncate">
                          {displayName}
                        </h2>
                        <p className="mt-1 text-sm text-text-secondary font-medium truncate">
                          {email || "No email on file"}
                        </p>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="mt-4 inline-flex items-center gap-2 rounded-full border border-outline bg-surface-dim px-4 py-2 text-xs font-semibold text-primary-rose hover:bg-surface transition-colors"
                        >
                          <Camera size={14} />
                          {pendingPhoto ? "Change selected photo" : "Upload new photo"}
                        </button>
                      </div>
                    </div>

                    <div className="mt-6 pt-6 border-t border-outline/50">
                      <div className="flex items-end justify-between mb-3">
                        <div>
                          <p className="text-[10px] uppercase tracking-[0.22em] text-text-muted font-semibold mb-1">
                            Completion
                          </p>
                          <h3 className="text-lg font-semibold font-display tracking-tight">
                            Profile strength
                          </h3>
                        </div>
                        <span className="text-xl font-semibold text-primary-rose">
                          {completionPercent}%
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-surface-dim rounded-full overflow-hidden border border-outline/50 p-0.5">
                        <div
                          className="h-full bg-brand-gradient rounded-full transition-all duration-500"
                          style={{
                            width: `${Math.min(100, completionPercent)}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Basic details */}
                  <div className="rounded-[40px] border border-outline bg-surface/70 p-5 sm:p-8 shadow-sm backdrop-blur-xl">
                    <div className="mb-6">
                      <h2 className="text-lg md:text-xl font-semibold font-display tracking-tight">
                        Basic details
                      </h2>
                      <p className="mt-1 text-sm text-text-secondary font-medium">
                        Name, birthday, and gender
                      </p>
                    </div>

                    <div className="space-y-5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div className="space-y-1.5">
                          <FieldLabel>First name</FieldLabel>
                          <input
                            value={firstName}
                            onChange={(e) => setFirstName(e.target.value)}
                            className={inputClass()}
                            placeholder="First name"
                            required
                            minLength={3}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <FieldLabel>Last name</FieldLabel>
                          <input
                            value={lastName}
                            onChange={(e) => setLastName(e.target.value)}
                            className={inputClass()}
                            placeholder="Last name"
                            required
                            minLength={3}
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <FieldLabel>Email</FieldLabel>
                        <div className="relative">
                          <Mail
                            size={16}
                            className="absolute left-5 top-1/2 -translate-y-1/2 text-text-secondary/60 pointer-events-none"
                          />
                          <input
                            value={email}
                            readOnly
                            className={`${inputClass()} !pl-12 cursor-not-allowed opacity-70`}
                          />
                        </div>
                        <p className={authForm.hint}>
                          Email cannot be changed here.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div className="space-y-1.5">
                          <FieldLabel>Date of birth</FieldLabel>
                          <input
                            type="date"
                            value={dob}
                            max={new Date().toISOString().slice(0, 10)}
                            onChange={(e) => setDob(e.target.value)}
                            className={`${inputClass()} [color-scheme:light]`}
                            required
                          />
                        </div>
                        <div className="space-y-1.5">
                          <FieldLabel>Gender</FieldLabel>
                          <div className="relative">
                            <select
                              value={genderId}
                              onChange={(e) => setGenderId(e.target.value)}
                              className={selectClass()}
                              required
                            >
                              <option value="">Select gender</option>
                              {genders.map((g) => (
                                <option key={g._id} value={g._id}>
                                  {g.name}
                                </option>
                              ))}
                            </select>
                            <SelectChevron />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
              </form>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
