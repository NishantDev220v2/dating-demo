"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Bell,
  CalendarDays,
  Heart,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { NotificationItem } from "@/lib/notifications-mappers";
import {
  getNotificationActionLabel,
  getNotificationHref,
} from "@/lib/notification-navigation";
import { buildMessagesThreadPath } from "@/lib/messages-navigation";

type Props = {
  item: NotificationItem;
  onActivate: () => void;
  onDelete: () => void;
  onMarkRead: () => void;
  onOpenChat: () => void;
};

function TypeIcon({ type }: { type: NotificationItem["type"] }) {
  if (type === "match") {
    return <Sparkles size={11} className="text-primary-rose" strokeWidth={2.5} />;
  }
  if (type === "message") {
    return (
      <MessageSquare size={11} className="text-primary-rose" strokeWidth={2.5} />
    );
  }
  if (type === "verified") {
    return (
      <ShieldCheck size={11} className="text-primary-rose" strokeWidth={2.5} />
    );
  }
  if (type === "event") {
    return (
      <CalendarDays size={11} className="text-primary-rose" strokeWidth={2.5} />
    );
  }
  return <Bell size={11} className="text-primary-rose" strokeWidth={2.5} />;
}

function shouldShowDescription(item: NotificationItem): boolean {
  if (!item.description?.trim()) return false;
  const title = item.title.trim().toLowerCase().replace(/[!?.,]/g, "");
  const desc = item.description.trim().toLowerCase().replace(/[!?.,]/g, "");
  return desc !== title;
}

export default function NotificationCard({
  item,
  onActivate,
  onDelete,
  onMarkRead,
  onOpenChat,
}: Props) {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [item.image]);

  const showDescription = shouldShowDescription(item);
  const profileHref = item.fromUserId
    ? `/users/${encodeURIComponent(item.fromUserId)}`
    : "/discover";

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={onActivate}
      onKeyDown={(e) => {
        if (e.key === "Enter") onActivate();
      }}
      className={`group flex items-start gap-3 px-3 py-3.5 transition-colors hover:bg-surface-alt/60 md:gap-4 md:px-4 md:py-4 ${
        item.unread ? "bg-primary-rose/[0.04] dark:bg-primary-rose/[0.09]" : ""
      }`}
    >
      <div className="relative shrink-0">
        {item.image && !imageError ? (
          <div
            className={`relative h-12 w-12 overflow-hidden rounded-full bg-surface-alt md:h-14 md:w-14 ${
              item.unread ? "ring-2 ring-primary-rose/40" : "ring-1 ring-border"
            }`}
          >
            <Image
              src={item.image}
              alt=""
              fill
              unoptimized
              onError={() => setImageError(true)}
              className={`object-cover ${
                item.type === "event" ? "object-center" : "object-[50%_25%]"
              }`}
            />
          </div>
        ) : (
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-full bg-surface-alt md:h-14 md:w-14 ${
              item.unread ? "ring-2 ring-primary-rose/40" : "ring-1 ring-border"
            }`}
          >
            {item.type === "event" ? (
              <CalendarDays size={20} className="text-primary-rose/60" strokeWidth={2} />
            ) : item.type === "message" ? (
              <MessageSquare size={20} className="text-primary-rose/60" strokeWidth={2} />
            ) : (
              <Heart size={20} className="text-primary-rose/60" strokeWidth={2} />
            )}
          </div>
        )}
        <div className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full border border-surface bg-surface shadow-sm">
          <TypeIcon type={item.type} />
        </div>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <p
            className={`font-sans text-sm leading-snug md:text-[15px] ${
              item.unread ? "font-bold text-text-primary" : "font-semibold text-text-primary"
            }`}
          >
            {item.title}
          </p>
          <span className="shrink-0 pt-0.5 text-[10px] font-medium text-text-secondary">
            {item.time}
          </span>
        </div>

        {showDescription ? (
          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-text-secondary">
            {item.description}
          </p>
        ) : null}

        {item.type === "match" ? (
          <div
            className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold"
            onClick={(e) => e.stopPropagation()}
          >
            <Link
              href={getNotificationHref(item) ?? "/messages"}
              onClick={onMarkRead}
              className="text-primary-rose hover:underline"
            >
              Message now
            </Link>
            <span className="text-outline" aria-hidden>
              ·
            </span>
            <Link
              href={profileHref}
              className="text-text-secondary hover:text-text-primary hover:underline"
            >
              View profile
            </Link>
          </div>
        ) : null}

        {item.type === "like" && getNotificationHref(item) ? (
          <div className="mt-2" onClick={(e) => e.stopPropagation()}>
            <Link
              href={getNotificationHref(item)!}
              onClick={onMarkRead}
              className="text-xs font-semibold text-primary-rose hover:underline"
            >
              {getNotificationActionLabel(item) ?? "View profile"}
            </Link>
          </div>
        ) : null}

        {item.type === "message" ? (
          <div className="mt-2" onClick={(e) => e.stopPropagation()}>
            <Link
              href={buildMessagesThreadPath({
                chatId: item.chatId,
                userId: item.fromUserId,
              })}
              onClick={onOpenChat}
              className="text-xs font-semibold text-primary-rose hover:underline"
            >
              Open chat
            </Link>
          </div>
        ) : null}

        {item.type === "event" && getNotificationHref(item) ? (
          <div className="mt-2" onClick={(e) => e.stopPropagation()}>
            <Link
              href={getNotificationHref(item)!}
              onClick={onMarkRead}
              className="text-xs font-semibold text-primary-rose hover:underline"
            >
              {getNotificationActionLabel(item) ?? "View event"}
            </Link>
          </div>
        ) : null}
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onDelete();
        }}
        className="mt-0.5 shrink-0 rounded-full p-1.5 text-text-secondary/50 transition hover:bg-surface-alt hover:text-[#9A3412] md:text-text-secondary/70"
        aria-label="Delete notification"
      >
        <Trash2 size={15} strokeWidth={2} />
      </button>
    </article>
  );
}
