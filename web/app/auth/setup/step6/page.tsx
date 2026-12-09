"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { authForm } from "@/lib/auth-form-styles";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import AppLogo from "@/components/AppLogo";
import { completeProfileStep6 } from "@/lib/api/profile";
import { ApiError } from "@/lib/api/client";
import { clearAuthSession } from "@/lib/auth-session";
import { compressImageFile } from "@/lib/compress-image";
import { getSetupProgressForRoute } from "@/lib/setup-steps";
import { useSetupDraft, dataUrlToFile, fileToDataUrl, clearSetupDraft } from "@/lib/hooks/use-setup-draft";

const STEP_PROGRESS = getSetupProgressForRoute(6);

const SLOTS = 6;

function validateImageFile(file: File): string | null {
  if (!file.type.startsWith("image/")) {
    return "Please select an image file.";
  }
  return null;
}

export default function PhotoUploadScreen() {
  const router = useRouter();
  const [draft, patchDraft] = useSetupDraft();
  const inputRef = useRef<HTMLInputElement>(null);
  const previewsRef = useRef<(string | null)[]>([]);
  const [activeSlot, setActiveSlot] = useState(0);
  const [files, setFiles] = useState<(File | null)[]>(
    Array.from({ length: SLOTS }, () => null),
  );
  const [previews, setPreviews] = useState<(string | null)[]>(
    Array.from({ length: SLOTS }, () => null),
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPreparing, setIsPreparing] = useState(false);
  const [error, setError] = useState("");

  const uploadedCount = files.filter(Boolean).length;

  useEffect(() => {
    previewsRef.current = previews;
  }, [previews]);

  // Restore photos from draft on mount
  useEffect(() => {
    const saved = draft.step6?.photoDataUrls;
    if (!saved?.length) return;
    const restoredFiles: (File | null)[] = Array.from({ length: SLOTS }, () => null);
    const restoredPreviews: (string | null)[] = Array.from({ length: SLOTS }, () => null);
    saved.forEach((dataUrl, i) => {
      if (i >= SLOTS || !dataUrl) return;
      restoredFiles[i] = dataUrlToFile(dataUrl, `photo-${i + 1}.jpg`);
      restoredPreviews[i] = dataUrl;
    });
    setFiles(restoredFiles);
    setPreviews(restoredPreviews);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Save data URLs to draft whenever previews change
  const savePreviews = useCallback((nextPreviews: (string | null)[]) => {
    // Only save actual data URLs (not blob: URLs which don't survive refresh)
    const dataUrls = nextPreviews.map((p) =>
      p && p.startsWith("data:") ? p : null,
    );
    patchDraft({ step6: { photoDataUrls: dataUrls } });
  }, [patchDraft]);

  useEffect(() => {
    return () => {
      previewsRef.current.forEach((preview) => {
        if (preview && preview.startsWith("blob:")) URL.revokeObjectURL(preview);
      });
    };
  }, []);

  const openPicker = (index: number) => {
    setActiveSlot(index);
    inputRef.current?.click();
  };

  const removeSlot = (index: number) => {
    setError("");
    setFiles((prev) => {
      const next = [...prev];
      next[index] = null;
      return next;
    });
    setPreviews((prev) => {
      const next = [...prev];
      if (next[index] && next[index]!.startsWith("blob:")) URL.revokeObjectURL(next[index]!);
      next[index] = null;
      savePreviews(next);
      return next;
    });
  };

  const onFilesSelected = async (list: FileList | null) => {
    if (!list?.length) return;
    const raw = list[0];
    const validationError = validateImageFile(raw);

    if (validationError) {
      setError(validationError);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
      return;
    }

    setIsPreparing(true);
    setError("");
    try {
      const file = await compressImageFile(raw);
      // Convert to data URL for persistence
      const dataUrl = await fileToDataUrl(file);
      setFiles((prev) => {
        const next = [...prev];
        next[activeSlot] = file;
        return next;
      });
      setPreviews((prev) => {
        const next = [...prev];
        if (next[activeSlot] && next[activeSlot]!.startsWith("blob:")) {
          URL.revokeObjectURL(next[activeSlot]!);
        }
        next[activeSlot] = dataUrl;
        savePreviews(next);
        return next;
      });
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Could not prepare this photo for upload.",
      );
    } finally {
      setIsPreparing(false);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  };

  const handleNext = async () => {
    const toUpload = files.filter((f): f is File => f !== null);
    if (toUpload.length === 0) {
      setError("Please add at least one photo.");
      return;
    }
    setIsSubmitting(true);
    setError("");
    try {
      await completeProfileStep6(toUpload);
      router.push("/auth/setup/step7");
    } catch (e) {
      if (
        e instanceof ApiError &&
        (e.status === 413 ||
          /413|request entity too large|payload too large/i.test(e.message))
      ) {
        setError(
          "Upload was rejected because a photo is still too large for the server. Try a smaller image or upload one photo at a time.",
        );
      } else {
        setError(e instanceof ApiError ? e.message : "Upload failed.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignOutAndExit = async () => {
    setIsSubmitting(true);
    try {
      clearSetupDraft();
      await clearAuthSession();
      router.push("/auth");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="app-shell flex w-full flex-col overflow-hidden overscroll-none bg-background text-text-primary selection:bg-primary-rose/20 selection:text-primary-rose md:flex-row">
      <section className="relative hidden shrink-0 overflow-hidden md:block md:h-full md:min-h-0 md:w-[60%]">
        <Image
          src={authForm.setupHeroImage}
          alt="Photo upload"
          fill
          priority
          className="object-cover object-center"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-linear-to-t from-[#14100E]/85 via-[#14100E]/30 to-[#14100E]/30 md:from-[#14100E]/82 md:via-[#14100E]/25 md:to-[#14100E]/35"
          aria-hidden
        />

        <div className="relative z-10 flex h-full min-h-0 flex-col justify-between p-5 text-[#FBF8F3] md:h-full md:min-h-0 md:p-8 lg:p-10 xl:p-12">
          <div className="flex items-center">
            <AppLogo variant="lockup" tone="light" />
          </div>
          <div className="mt-4 max-w-xl pb-1 md:mt-0 md:pb-2">
            <h1 className="font-display text-3xl font-semibold leading-[1.06] tracking-tight sm:text-4xl md:text-[clamp(2.25rem,4vw,3.5rem)] lg:text-[clamp(2.5rem,3.8vw,4rem)]">
              Show the real <span className="italic font-normal text-[#FBA92A]">you.</span>
            </h1>
            <p className="mt-2 max-w-md font-sans text-sm leading-relaxed text-[#F5EFE6]/85 md:mt-3 md:text-base">
              Authentic, recent photos help build trust from the very beginning.
            </p>
          </div>
        </div>
      </section>

      <section className={authForm.panelScroll}>
        <div className="pointer-events-none absolute -right-24 -top-24 h-48 w-48 rounded-full bg-primary-rose/10 blur-3xl" />
        <div className="pointer-events-none absolute -left-20 -bottom-20 h-44 w-44 rounded-full bg-secondary-coral/15 blur-3xl" />

        <div className={authForm.setupCard}>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => onFilesSelected(e.target.files)}
          />

          <div className={authForm.setupHeader}>
            <div className="mb-3 md:mb-4">
              <div className="mb-1.5 flex items-center justify-between">
                <span className={authForm.progressLabel}>
                  {STEP_PROGRESS.label}
                </span>
                <div className="flex items-center gap-2.5">
                  <span className={authForm.progressMeta}>
                    {STEP_PROGRESS.percent}% Complete
                  </span>
                  <button
                    type="button"
                    onClick={handleSignOutAndExit}
                    disabled={isSubmitting}
                    className="text-[10px] font-bold uppercase tracking-wider text-text-secondary hover:text-[#9A3412] dark:hover:text-[#FB923C] transition-colors"
                    title="Log out and use a different account"
                  >
                    Log Out
                  </button>
                </div>
              </div>
              <div className={authForm.progressTrack}>
                <div
                  className="h-full rounded-full bg-brand-gradient transition-all duration-1000 ease-out"
                  style={{ width: STEP_PROGRESS.width }}
                />
              </div>
            </div>
            <div className="flex flex-col gap-0.5">
              <h2 className={authForm.stepTitle}>Add your recent pics</h2>
              <p className={authForm.stepSubtitle}>
                Show your authentic self to spark better matches.
              </p>
            </div>
          </div>

          <div className={authForm.setupBody}>
            <div className="grid grid-cols-3 gap-1.5 md:gap-2 lg:gap-2.5">
              {Array.from({ length: SLOTS }, (_, index) => {
                const preview = previews[index];
                return (
                  <div key={index} className="relative aspect-3/4">
                    <button
                      type="button"
                      onClick={() => openPicker(index)}
                      className={`group flex h-full w-full items-center justify-center overflow-hidden rounded-xl border-2 border-dashed transition-all md:rounded-2xl ${
                        preview
                          ? "border-primary-rose"
                          : "border-outline bg-surface-dim hover:border-primary-rose/30"
                      }`}
                    >
                      {preview ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={preview}
                          alt={`Photo ${index + 1}`}
                          className="absolute inset-0 h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-surface shadow-sm md:h-10 md:w-10">
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-4 w-4 text-text-secondary group-hover:text-primary-rose md:h-5 md:w-5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M12 4v16m8-8H4"
                            />
                          </svg>
                        </div>
                      )}
                    </button>
                    {preview ? (
                      <button
                        type="button"
                        aria-label={`Remove photo ${index + 1}`}
                        onClick={() => removeSlot(index)}
                        className="absolute bottom-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-[#9A3412] text-[#FFFDF9] shadow-md transition-transform hover:scale-105 md:bottom-2 md:right-2"
                      >
                        <X size={14} strokeWidth={3} />
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>

            <div className={`${authForm.infoBox} mt-3`}>
              <p className={authForm.infoBoxText}>
                {uploadedCount} of {SLOTS} photos selected (at least 1 required).
              </p>
              <p className="mt-1 text-[11px] font-medium text-text-secondary md:text-xs">
                Upload clear recent photos. Large images are optimized automatically
                before upload.
              </p>
            </div>
          </div>

          <div className={authForm.setupFooter}>
            {error && (
              <p className="mb-2 text-center text-[10px] font-semibold text-[#9A3412] dark:text-[#FB923C] md:text-[11px]">
                {error}
              </p>
            )}
            <button
              type="button"
              onClick={handleNext}
              disabled={
                isSubmitting || isPreparing || uploadedCount === 0
              }
              className={`${authForm.btnSetupNext} ${uploadedCount === 0 || isSubmitting || isPreparing ? "pointer-events-none opacity-50" : ""}`}
            >
              {isPreparing
                ? "Preparing…"
                : isSubmitting
                  ? "Uploading…"
                  : "Next"}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4 md:h-5 md:w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={3}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M13 7l5 5m0 0l-5 5m5-5H6"
                />
              </svg>
            </button>
            <div className="mt-3 text-center">
              <Link href="/auth/setup/step5" className={authForm.exitLink}>
                Go Back
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
