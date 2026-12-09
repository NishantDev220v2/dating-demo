"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type ComponentType } from "react";
import { Heart, MapPin } from "lucide-react";

export type DiscoverPhoto = {
  src: string;
  alt: string;
  objectPosition?: string;
};

export type DiscoverInterest = {
  label: string;
  icon: ComponentType<{ className?: string }>;
};

type DiscoverProfileCardProps = {
  name: string;
  age: number;
  tag: string;
  location: string;
  matchPercent: number;
  photos: DiscoverPhoto[];
  interests: DiscoverInterest[];
  className?: string;
};

export default function DiscoverProfileCard({
  name,
  age,
  tag,
  location,
  matchPercent,
  photos,
  interests,
  className = "",
}: DiscoverProfileCardProps) {
  const [photoIndex, setPhotoIndex] = useState(0);
  const tapStart = useRef<{ x: number; y: number } | null>(null);

  const photoCount = photos.length;
  const canGoPrev = photoIndex > 0;
  const canGoNext = photoIndex < photoCount - 1;

  const goTo = useCallback(
    (index: number) => {
      if (index < 0 || index >= photoCount || index === photoIndex) return;
      setPhotoIndex(index);
    },
    [photoCount, photoIndex],
  );

  const goNext = useCallback(() => {
    if (canGoNext) goTo(photoIndex + 1);
  }, [canGoNext, goTo, photoIndex]);

  const goPrev = useCallback(() => {
    if (canGoPrev) goTo(photoIndex - 1);
  }, [canGoPrev, goTo, photoIndex]);

  const onPhotoPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    tapStart.current = { x: e.clientX, y: e.clientY };
  };

  const onPhotoPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!tapStart.current || photoCount <= 1) return;

    const dx = e.clientX - tapStart.current.x;
    const dy = e.clientY - tapStart.current.y;
    tapStart.current = null;

    if (Math.hypot(dx, dy) > 15) return;
    if ((e.target as HTMLElement).closest("[data-photo-nav]")) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    if (relX < rect.width * 0.5) goPrev();
    else goNext();
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") return;

      e.preventDefault();
      if (e.key === "ArrowLeft") goPrev();
      else goNext();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goNext, goPrev]);

  return (
    <div
      className={`group relative min-h-0 overflow-hidden rounded-[20px] shadow-[0_24px_80px_rgba(0,0,0,0.18)] md:rounded-[24px] ${className}`}
      onPointerDown={onPhotoPointerDown}
      onPointerUp={onPhotoPointerUp}
      onPointerCancel={() => {
        tapStart.current = null;
      }}
    >
      <div className="absolute inset-0 overflow-hidden bg-slate-900">
        <div
          className="flex h-full transition-transform duration-300 ease-out motion-reduce:transition-none"
          style={{ transform: `translateX(-${photoIndex * 100}%)` }}
        >
          {photos.map((photo, i) => (
            <div key={`${photo.src}-${i}`} className="relative h-full w-full shrink-0">
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                priority={i === 0}
                sizes="(max-width: 768px) 90vw, 384px"
                className="object-cover select-none"
                style={photo.objectPosition ? { objectPosition: photo.objectPosition } : undefined}
                draggable={false}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/90 via-black/15 to-black/25" />

      {photoCount > 1 && (
        <div className="absolute left-0 right-0 top-0 z-30 flex gap-1 px-3 pt-3 sm:px-4 sm:pt-4">
          {photos.map((_, i) => (
            <button
              key={i}
              type="button"
              data-photo-nav
              aria-label={`View photo ${i + 1}`}
              onClick={() => goTo(i)}
              className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/35"
            >
              <div
                className={`h-full rounded-full bg-white transition-all duration-300 ${
                  i <= photoIndex ? "w-full" : "w-0"
                }`}
              />
            </button>
          ))}
        </div>
      )}

      <div className="pointer-events-none absolute bottom-0 left-0 right-0 z-30 p-4 sm:p-5">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <h2 className="text-3xl font-black text-white sm:text-4xl">{name}</h2>
              <span className="text-2xl font-light text-white/80 sm:text-3xl">{age}</span>
              <span className="rounded-full border border-white/10 bg-white/10 px-2.5 py-0.5 text-xs text-white backdrop-blur-xl">
                {tag}
              </span>
            </div>
            <div className="mt-1.5 flex items-center gap-1.5 text-white/80">
              <MapPin className="h-3 w-3" />
              <p className="text-xs sm:text-sm">{location}</p>
            </div>
          </div>
          <div className="shrink-0 rounded-2xl border border-white/20 bg-white/10 px-3 py-2.5 text-center backdrop-blur-2xl">
            <div className="flex items-center justify-center gap-1 text-pink-400">
              <Heart className="h-3 w-3 fill-pink-400" />
              <span className="text-base font-black">{matchPercent}%</span>
            </div>
            <p className="text-[8px] uppercase tracking-[2px] text-white/60">Match</p>
          </div>
        </div>
        {interests.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {interests.slice(0, 4).map(({ label, icon: Icon }) => (
              <div
                key={label}
                className="flex items-center gap-1 rounded-full border border-white/10 bg-white/10 px-2.5 py-1 text-[11px] text-white backdrop-blur-xl"
              >
                <Icon className="h-3 w-3" />
                {label}
              </div>
            ))}
            {interests.length > 4 && (
              <div className="flex items-center rounded-full border border-white/10 bg-white/10 px-2 py-1 text-[10px] text-white/80 backdrop-blur-xl">
                +{interests.length - 4} more
              </div>
            )}
          </div>
        )}
      </div>

      <p className="sr-only" aria-live="polite">
        Photo {photoIndex + 1} of {photoCount}
      </p>
    </div>
  );
}
