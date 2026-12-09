"use client";

import { X } from "lucide-react";
import type {
  EventCategory,
  EventDateFilter,
  EventDistanceFilter,
  EventPrivacySettings,
} from "@/lib/events/types";
import { EVENT_CATEGORIES } from "@/lib/events/constants";

export type EventsPanel = "filters" | "privacy" | null;

type ChipProps = {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
};

function Chip({ active, onClick, children }: ChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[11px] font-bold transition-all ${
        active
          ? "bg-primary-rose text-[#FFFDF9] shadow-sm shadow-primary-rose/20"
          : "border border-outline/80 bg-surface text-text-secondary hover:border-primary-rose/35 hover:text-text-primary"
      }`}
    >
      {children}
    </button>
  );
}

type ChipRowProps<T extends string> = {
  label: string;
  value: T;
  options: { key: T; label: string }[];
  onChange: (key: T) => void;
};

function ChipRow<T extends string>({
  label,
  value,
  options,
  onChange,
}: ChipRowProps<T>) {
  return (
    <div>
      <p className="mb-2 text-[10px] font-black uppercase tracking-[0.18em] text-text-secondary">
        {label}
      </p>
      <div className="app-scroll-x no-scrollbar -mx-1 flex gap-1.5 px-1 pb-0.5">
        {options.map((opt) => (
          <Chip
            key={opt.key}
            active={value === opt.key}
            onClick={() => onChange(opt.key)}
          >
            {opt.label}
          </Chip>
        ))}
      </div>
    </div>
  );
}

type PrivacyToggleProps = {
  title: string;
  description: string;
  checked: boolean;
  onChange: () => void;
};

function PrivacyToggle({
  title,
  description,
  checked,
  onChange,
}: PrivacyToggleProps) {
  return (
    <button
      type="button"
      onClick={onChange}
      className="flex w-full items-center justify-between gap-4 rounded-2xl border border-outline/70 bg-surface px-4 py-3.5 text-left transition-colors hover:border-primary-rose/20 hover:bg-surface-dim/40"
    >
      <span className="min-w-0">
        <span className="block text-sm font-bold text-text-primary">{title}</span>
        <span className="mt-0.5 block text-xs font-medium leading-relaxed text-text-secondary">
          {description}
        </span>
      </span>
      <span
        role="presentation"
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
          checked ? "bg-primary-rose" : "bg-outline/80"
        }`}
      >
        <span
          className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${
            checked ? "left-6" : "left-1"
          }`}
        />
      </span>
    </button>
  );
}

const DATE_OPTIONS: { key: EventDateFilter; label: string }[] = [
  { key: "all", label: "Any time" },
  { key: "today", label: "Today" },
  { key: "week", label: "This week" },
  { key: "month", label: "This month" },
];

const DISTANCE_OPTIONS: { key: EventDistanceFilter; label: string }[] = [
  { key: "all", label: "Anywhere" },
  { key: "5", label: "5 mi" },
  { key: "10", label: "10 mi" },
  { key: "25", label: "25 mi" },
];

const CATEGORY_OPTIONS: { key: EventCategory | "all"; label: string }[] = [
  { key: "all", label: "All" },
  ...EVENT_CATEGORIES.map((c) => ({ key: c, label: c })),
];

type EventsFiltersPanelProps = {
  category: EventCategory | "all";
  dateFilter: EventDateFilter;
  distanceFilter: EventDistanceFilter;
  onCategoryChange: (v: EventCategory | "all") => void;
  onDateChange: (v: EventDateFilter) => void;
  onDistanceChange: (v: EventDistanceFilter) => void;
  onClear: () => void;
  onClose: () => void;
  activeCount: number;
};

export function EventsFiltersPanel({
  category,
  dateFilter,
  distanceFilter,
  onCategoryChange,
  onDateChange,
  onDistanceChange,
  onClear,
  onClose,
  activeCount,
}: EventsFiltersPanelProps) {
  return (
    <div className="mt-2.5 overflow-hidden rounded-2xl border border-outline/80 bg-surface-dim/50 sm:mt-4">
      <div className="flex items-center justify-between gap-3 border-b border-outline/60 px-4 py-3">
        <div>
          <p className="text-xs font-black text-text-primary">Filter events</p>
          {activeCount > 0 && (
            <p className="text-[10px] font-semibold text-primary-rose">
              {activeCount} active
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {activeCount > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="text-[10px] font-black uppercase tracking-wider text-text-secondary hover:text-primary-rose"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-outline/80 bg-surface text-text-secondary hover:text-text-primary"
            aria-label="Close filters"
          >
            <X size={14} />
          </button>
        </div>
      </div>
      <div className="space-y-4 p-4">
        <ChipRow
          label="Category"
          value={category}
          options={CATEGORY_OPTIONS}
          onChange={onCategoryChange}
        />
        <ChipRow
          label="When"
          value={dateFilter}
          options={DATE_OPTIONS}
          onChange={onDateChange}
        />
        <ChipRow
          label="Distance"
          value={distanceFilter}
          options={DISTANCE_OPTIONS}
          onChange={onDistanceChange}
        />
      </div>
    </div>
  );
}

type EventsPrivacyPanelProps = {
  privacy: EventPrivacySettings;
  onUpdate: (patch: Partial<EventPrivacySettings>) => void;
  onClose: () => void;
};

export function EventsPrivacyPanel({
  privacy,
  onUpdate,
  onClose,
}: EventsPrivacyPanelProps) {
  return (
    <div className="mt-2.5 overflow-hidden rounded-2xl border border-outline/80 bg-surface-dim/50 sm:mt-4">
      <div className="flex items-center justify-between gap-3 border-b border-outline/60 px-4 py-3">
        <div>
          <p className="text-xs font-black text-text-primary">Event privacy</p>
          <p className="text-[10px] font-medium text-text-secondary">
            Demo settings · saved on this device
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded-full border border-outline/80 bg-surface text-text-secondary hover:text-text-primary"
          aria-label="Close privacy"
        >
          <X size={14} />
        </button>
      </div>
      <div className="space-y-2 p-3">
        <PrivacyToggle
          title="Public participation"
          description="Let others see events you're interested in or attending."
          checked={privacy.publicParticipation}
          onChange={() =>
            onUpdate({ publicParticipation: !privacy.publicParticipation })
          }
        />
        <PrivacyToggle
          title="Event Match visibility"
          description="Show your profile to others browsing the same event."
          checked={privacy.showInEventMatch}
          onChange={() =>
            onUpdate({ showInEventMatch: !privacy.showInEventMatch })
          }
        />
      </div>
    </div>
  );
}

export function countActiveEventFilters(opts: {
  category: EventCategory | "all";
  dateFilter: EventDateFilter;
  distanceFilter: EventDistanceFilter;
}): number {
  let n = 0;
  if (opts.category !== "all") n += 1;
  if (opts.dateFilter !== "all") n += 1;
  if (opts.distanceFilter !== "all") n += 1;
  return n;
}
