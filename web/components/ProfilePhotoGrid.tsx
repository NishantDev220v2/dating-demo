"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import { toastApiError, toastError, toastSuccess } from "@/lib/toast";
import {
  deleteProfileGalleryPicture,
  getProfilePictureId,
  uploadProfileGalleryPictures,
  type ProfilePicture,
  type UserProfile,
} from "@/lib/api/profile";

const SLOTS = 6;

type PhotoSlot = {
  uri: string | null;
  isLocal: boolean;
  id: string | null;
  file: File | null;
};

type ProfilePhotoGridProps = {
  pictures: ProfilePicture[];
  /** Called with fresh profile after upload/delete so parent state updates without a second fetch. */
  onUpdated?: (profile: UserProfile) => void;
  /** After successful multi-photo Submit (e.g. close the modal). */
  afterGalleryUpload?: () => void;
  /** When true, skip outer card chrome (use inside a modal). */
  inModal?: boolean;
};

function slotsFromServer(pictures: ProfilePicture[]): PhotoSlot[] {
  return Array.from({ length: SLOTS }, (_, index) => {
    const picture = pictures[index];
    if (!picture?.url) {
      return { uri: null, isLocal: false, id: null, file: null };
    }
    return {
      uri: picture.url,
      isLocal: false,
      id: getProfilePictureId(picture),
      file: null,
    };
  });
}

export default function ProfilePhotoGrid({
  pictures,
  onUpdated,
  afterGalleryUpload,
  inModal = false,
}: ProfilePhotoGridProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  /** Detect real picture list changes even if array identity is reused. */
  const picturesFingerprint = useMemo(
    () =>
      pictures.map((p) => `${getProfilePictureId(p) ?? "_"}:${p?.url ?? ""}`).join("|"),
    [pictures],
  );

  const [slots, setSlots] = useState<PhotoSlot[]>(() => slotsFromServer(pictures));
  const [activeSlot, setActiveSlot] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [removingIndex, setRemovingIndex] = useState<number | null>(null);

  useEffect(() => {
    setSlots(slotsFromServer(pictures));
  }, [picturesFingerprint]);

  const uploadedCount = slots.filter((slot) => slot.uri).length;
  const photoProgress = Math.round((uploadedCount / SLOTS) * 100);

  const openPicker = (index: number) => {
    setActiveSlot(index);
    inputRef.current?.click();
  };

  const onFileSelected = (list: FileList | null) => {
    if (!list?.length) return;
    const file = list[0];

    setSlots((prev) => {
      const next = [...prev];
      const current = next[activeSlot];
      if (current?.uri?.startsWith("blob:")) {
        URL.revokeObjectURL(current.uri);
      }
      next[activeSlot] = {
        uri: URL.createObjectURL(file),
        isLocal: true,
        id: null,
        file,
      };
      return next;
    });

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const removeSlot = async (index: number) => {
    const slot = slots[index];

    if (!slot.isLocal && slot.id) {
      setRemovingIndex(index);
      try {
        const fresh = await deleteProfileGalleryPicture(slot.id);
        toastSuccess("Photo removed.");
        onUpdated?.(fresh);
      } catch (e) {
        toastApiError(e, "Could not delete photo. Try again.");
        return;
      } finally {
        setRemovingIndex(null);
      }
    }

    setSlots((prev) => {
      const next = [...prev];
      const current = next[index];
      if (current?.uri?.startsWith("blob:")) {
        URL.revokeObjectURL(current.uri);
      }
      next[index] = { uri: null, isLocal: false, id: null, file: null };
      return next;
    });
  };

  const handleSubmit = async () => {
    const localFiles = slots
      .filter((slot) => slot.isLocal && slot.file)
      .map((slot) => slot.file as File);

    const serverCount = slots.filter((slot) => slot.uri && !slot.isLocal).length;

    if (localFiles.length === 0 && serverCount === SLOTS) {
      toastError("You already have 6 photos. Remove one to add another.");
      return;
    }

    if (localFiles.length === 0) {
      if (serverCount === 0) {
        toastError("Add at least one photo.");
      } else {
        toastError("Select at least one new photo to upload.");
      }
      return;
    }

    setSubmitting(true);
    try {
      const fresh = await uploadProfileGalleryPictures(localFiles, {
        serverPictureCountBeforeUpload: serverCount,
      });
      toastSuccess("Photos uploaded successfully.");
      onUpdated?.(fresh);
      afterGalleryUpload?.();
    } catch (e) {
      toastApiError(e, "Could not upload photos. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const shellClass = inModal
    ? "flex min-h-0 flex-1 flex-col overflow-hidden"
    : "rounded-[32px] border border-outline bg-surface/70 p-5 md:p-8 shadow-sm backdrop-blur-xl";

  const scrollArea = (
    <>
      <div className="mb-5">
        <p className="text-sm font-medium text-text-secondary">
          Complete profiles get matched better.
        </p>
        <div className="mt-3 flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-dim border border-outline/50">
            <div
              className="h-full rounded-full bg-brand-gradient transition-all duration-500"
              style={{ width: `${photoProgress}%` }}
            />
          </div>
          <span className="shrink-0 text-xs font-black text-primary-rose">
            {photoProgress}% Complete
          </span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {slots.map((slot, index) => (
          <div key={index} className="relative aspect-[3/4]">
            <button
              type="button"
              onClick={() => openPicker(index)}
              disabled={removingIndex === index}
              className={`flex h-full w-full items-center justify-center overflow-hidden rounded-2xl border-2 transition-all ${
                slot.uri
                  ? "border-primary-rose/30 bg-surface"
                  : "border-dashed border-outline bg-surface-dim hover:border-primary-rose/40"
              } disabled:opacity-60`}
            >
              {slot.uri ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={slot.uri}
                  alt={`Profile photo ${index + 1}`}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : (
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-surface shadow-sm text-text-secondary border border-border">
                  <Plus size={22} strokeWidth={2.5} />
                </span>
              )}
            </button>

            {slot.uri ? (
              <button
                type="button"
                aria-label="Remove photo"
                disabled={removingIndex === index}
                onClick={(e) => {
                  e.stopPropagation();
                  void removeSlot(index);
                }}
                className="absolute bottom-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#9A3412] hover:bg-[#9E3320] text-[#FFFDF9] shadow-md transition-all hover:scale-105 disabled:opacity-50"
              >
                <X size={14} strokeWidth={3} />
              </button>
            ) : null}
          </div>
        ))}
      </div>

      <p className="mt-3 text-center text-[11px] font-medium text-text-secondary">
        {uploadedCount} of {SLOTS} photos · up to 6 total
      </p>
    </>
  );

  const messagesAndSubmit = (
    <>
      <button
        type="button"
        onClick={() => void handleSubmit()}
        disabled={submitting || removingIndex !== null}
        className={`w-full rounded-2xl bg-brand-gradient py-3.5 text-sm font-semibold tracking-wide text-[#FFFDF9] shadow-lg shadow-primary-rose/20 transition-all hover:brightness-[1.03] active:scale-[0.99] disabled:pointer-events-none disabled:opacity-50 ${
          inModal ? "mt-3" : "mt-5"
        }`}
      >
        {submitting ? "Uploading…" : "Submit"}
      </button>
    </>
  );

  return (
    <div className={shellClass}>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => onFileSelected(e.target.files)}
      />

      {inModal ? (
        <>
          <div className="min-h-0 flex-1 overflow-y-auto thin-scrollbar px-4 py-4 sm:px-6 sm:py-5">
            {scrollArea}
          </div>
          <div className="shrink-0 border-t border-border bg-surface px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.08)] sm:px-6">
            {messagesAndSubmit}
          </div>
        </>
      ) : (
        <>
          {scrollArea}
          {messagesAndSubmit}
        </>
      )}
    </div>
  );
}
