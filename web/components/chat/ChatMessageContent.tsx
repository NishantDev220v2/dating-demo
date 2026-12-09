"use client";

import { useEffect, useState } from "react";
import type { ChatMessage } from "@/lib/hooks/use-chat-messages";
import { fetchAndDecryptChatImage } from "@/lib/e2ee/media";

type Props = {
  msg: ChatMessage;
  isOwn?: boolean;
};

export default function ChatMessageContent({ msg, isOwn }: Props) {
  if (msg.encryptedImage) {
    return <DecryptedChatImage payload={msg.encryptedImage} isOwn={isOwn} />;
  }

  if (msg.type === "image" && msg.imageUrl) {
    return (
      <a
        href={msg.imageUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="block overflow-hidden rounded-2xl"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={msg.imageUrl}
          alt="Shared photo"
          className={`max-h-64 max-w-full object-cover ${
            isOwn ? "rounded-2xl rounded-br-sm" : "rounded-2xl rounded-bl-sm"
          }`}
          loading="lazy"
        />
      </a>
    );
  }

  if (msg.text) {
    return <span>{msg.text}</span>;
  }

  return null;
}

function DecryptedChatImage({
  payload,
  isOwn,
}: {
  payload: NonNullable<ChatMessage["encryptedImage"]>;
  isOwn?: boolean;
}) {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let objectUrl: string | null = null;
    let cancelled = false;

    void fetchAndDecryptChatImage(payload)
      .then((url) => {
        if (cancelled) {
          URL.revokeObjectURL(url);
          return;
        }
        objectUrl = url;
        setSrc(url);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [payload.url, payload.key, payload.iv]);

  if (failed) {
    return <span>Unable to decrypt this photo</span>;
  }

  if (!src) {
    return <span>Loading photo…</span>;
  }

  return (
    <a
      href={src}
      target="_blank"
      rel="noopener noreferrer"
      className="block overflow-hidden rounded-2xl"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt="Shared photo"
        className={`max-h-64 max-w-full object-cover ${
          isOwn ? "rounded-2xl rounded-br-sm" : "rounded-2xl rounded-bl-sm"
        }`}
      />
    </a>
  );
}
