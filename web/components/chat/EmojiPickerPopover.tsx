"use client";

import { useEffect, useRef, useState } from "react";
import { Smile, X, Search } from "lucide-react";

const EMOJI_CATEGORIES = [
  {
    name: "Smileys & Romance",
    emojis: [
      "❤️", "💖", "💕", "💘", "😍", "🥰", "😘", "😻", "💋", "💌",
      "😊", "😄", "😁", "😆", "😂", "🤣", "🥹", "🥺", "😉", "😌",
      "🤗", "🤭", "🤫", "😋", "😜", "🤪", "😎", "🥳", "😇", "🤩",
      "😏", "🤤", "😳", "🥵", "🥶", "😱", "🫣", "🫢", "🤔", "🫡"
    ],
  },
  {
    name: "Gestures & Hands",
    emojis: [
      "👋", "✋", "✌️", "🤞", "🫰", "🤟", "🤘", "👌", "🤌", "🤏",
      "👍", "👎", "👏", "🙌", "🫶", "👐", "🤝", "🙏", "💪", "💐",
      "🌹", "🥀", "🌻", "✨", "💫", "⭐", "🌟", "🔥", "💥", "🎉"
    ],
  },
  {
    name: "Dating, Food & Drinks",
    emojis: [
      "🥂", "🍷", "🍸", "🍹", "🍾", "🍻", "🍺", "☕", "🧋", "🍫",
      "🍰", "🎂", "🧁", "🍓", "🍒", "🍕", "🍔", "🍿", "🍩", "🍦",
      "🎬", "🎵", "🎶", "🎤", "🎧", "🎨", "✈️", "🏖️", "🎡", "🎁"
    ],
  },
  {
    name: "Reactions & Fun",
    emojis: [
      "💯", "👑", "💎", "💍", "🕊️", "🐶", "🐱", "🐼", "🐨", "🦋",
      "🌸", "🌈", "☀️", "🌙", "⚡", "🎈", "🧸", "🪄", "🔮", "🎯"
    ],
  },
];

type EmojiPickerPopoverProps = {
  onSelectEmoji: (emoji: string) => void;
  disabled?: boolean;
};

export default function EmojiPickerPopover({
  onSelectEmoji,
  disabled = false,
}: EmojiPickerPopoverProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const popoverRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    if (!isOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [isOpen]);

  // Close on Esc key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const filteredCategories = EMOJI_CATEGORIES.map((cat) => ({
    ...cat,
    emojis: search.trim()
      ? cat.emojis.filter(() => cat.name.toLowerCase().includes(search.toLowerCase()))
      : cat.emojis,
  })).filter((cat) => cat.emojis.length > 0);

  return (
    <div className="relative inline-flex items-center" ref={popoverRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        disabled={disabled}
        aria-label="Pick an emoji"
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-text-secondary transition-all hover:bg-primary-rose/10 hover:text-primary-rose disabled:cursor-not-allowed disabled:opacity-40 ${
          isOpen ? "bg-primary-rose/10 text-primary-rose" : ""
        }`}
      >
        <Smile size={19} strokeWidth={2.2} />
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="Emoji picker"
          className="absolute bottom-12 right-0 sm:left-0 sm:right-auto z-50 w-72 sm:w-80 rounded-2xl bg-surface border border-outline shadow-2xl backdrop-blur-md p-3 animate-in fade-in zoom-in-95 duration-150"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-border/70">
            <span className="font-display text-sm font-semibold text-text-primary">
              Emojis &amp; Reactions
            </span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-md text-text-muted hover:text-text-primary hover:bg-surface-dim transition-colors"
            >
              <X size={14} />
            </button>
          </div>

          {/* Search bar */}
          <div className="relative mb-2.5">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search category..."
              className="w-full bg-surface-dim rounded-xl py-1.5 pl-8 pr-3 text-xs outline-none border border-transparent focus:border-primary-rose/30 font-sans"
            />
          </div>

          {/* Emoji Grid */}
          <div className="max-h-56 overflow-y-auto thin-scrollbar space-y-3 pr-1">
            {filteredCategories.length === 0 ? (
              <p className="py-6 text-center text-xs text-text-muted">No emojis found</p>
            ) : (
              filteredCategories.map((cat) => (
                <div key={cat.name}>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-text-muted mb-1 px-1">
                    {cat.name}
                  </p>
                  <div className="grid grid-cols-7 sm:grid-cols-8 gap-1">
                    {cat.emojis.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => {
                          onSelectEmoji(emoji);
                        }}
                        className="h-8 w-8 flex items-center justify-center rounded-lg text-lg hover:bg-surface-dim hover:scale-125 active:scale-95 transition-all"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
