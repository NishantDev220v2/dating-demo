"use client";

import Image from "next/image";
import type { ReactNode } from "react";

type Props = {
  src: string;
  alt: string;
  unoptimized?: boolean;
  className?: string;
  imageClassName?: string;
  children?: ReactNode;
};

export default function ProfileCardPhoto({
  src,
  alt,
  unoptimized,
  className = "",
  imageClassName = "object-cover object-top",
  children,
}: Props) {
  return (
    <div
      className={`relative w-full shrink-0 overflow-hidden bg-surface-dim ${className || "aspect-[7/8]"}`}
    >
      <Image
        src={src}
        alt={alt}
        fill
        unoptimized={unoptimized}
        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
        className={`${imageClassName} transition-transform duration-500 group-hover:scale-[1.02]`}
      />
      <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-t from-black/30 via-black/5 to-transparent" />
      {children ? (
        <div className="pointer-events-none absolute inset-0 z-[2] [&>*]:pointer-events-auto">
          {children}
        </div>
      ) : null}
    </div>
  );
}
