"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  ChevronRight,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  Eye,
  Radar,
  Languages,
  Users,
  Heart,
  PawPrint,
  Wine,
  Cigarette,
  X,
  Compass,
  Sun,
  Moon,
  Monitor,
} from "lucide-react";
import AppSidebar from "@/components/AppSidebar";
import { useGuidedTour } from "@/components/GuidedTourProvider";
import TopBar from "@/components/TopBar";
import { appShell } from "@/lib/app-shell";
import { useTheme } from "@/lib/theme/ThemeContext";
import { toastApiError, toastSuccess } from "@/lib/toast";
import {
  DISCOVERY_CATEGORIES,
  fetchAllDiscoveryCategoryOptions,
  fetchDiscoverySettings,
  saveDiscoverySettings,
  type DiscoveryCategory,
} from "@/lib/api/discovery-settings";
import { fetchGenders } from "@/lib/api/reference";
import type { RefOption } from "@/lib/setup-utils";
import {
  buildOptionMapFromSettings,
  interestedGenderFromSettings,
  labelsFromIds,
  optionId,
  optionLabel,
} from "@/lib/settings-mappers";

type PersonalItem = {
  id: string;
  category: DiscoveryCategory;
  icon: LucideIcon;
  title: string;
};

const PERSONAL_ITEMS: PersonalItem[] = [
  { id: "looking", category: "lookingFor", icon: Eye, title: "Looking for" },
  { id: "open", category: "openTo", icon: Radar, title: "Open to.." },
  { id: "languages", category: "languages", icon: Languages, title: "Add languages" },
  { id: "family", category: "familyPlans", icon: Users, title: "Family Plans" },
  { id: "love", category: "loveStyle", icon: Heart, title: "Love style" },
  { id: "pets", category: "pets", icon: PawPrint, title: "Pets" },
  { id: "drinking", category: "drinking", icon: Wine, title: "Drinking" },
  { id: "smoking", category: "smoking", icon: Cigarette, title: "Smoking" },
];

const securityTips = [
  {
    title: "Verify your account",
    desc: "Verified profiles get 2x more quality matches and build trust.",
  },
  {
    title: "Stay on platform",
    desc: "Keep chats inside Duple Match for added security and safety features.",
  },
];

function includesSearch(query: string, ...values: Array<string | number | undefined>) {
  if (!query) return true;
  return values.some((value) =>
    String(value ?? "")
      .toLowerCase()
      .includes(query),
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { prepareGuidedTourRestart } = useGuidedTour();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [restartingTour, setRestartingTour] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [search, setSearch] = useState("");

  const [distance, setDistance] = useState(20);
  const [age, setAge] = useState(25);
  const [interestedGenderId, setInterestedGenderId] = useState("");
  const [interestedGenderName, setInterestedGenderName] = useState("Select");
  const [optionMap, setOptionMap] = useState<Record<string, string[]>>({});

  const [genders, setGenders] = useState<RefOption[]>([]);
  const [categoryOptions, setCategoryOptions] = useState<
    Record<string, RefOption[]>
  >({});

  const [activeItem, setActiveItem] = useState<PersonalItem | null>(null);
  const [draftIds, setDraftIds] = useState<string[]>([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [showGenderPicker, setShowGenderPicker] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    try {
      const [settings, genderList, optionsByCategory] = await Promise.all([
        fetchDiscoverySettings(),
        fetchGenders(),
        fetchAllDiscoveryCategoryOptions(),
      ]);

      setGenders(genderList);
      setCategoryOptions(optionsByCategory);

      if (settings) {
        if (settings.discoveryRadius != null) {
          setDistance(Math.round(settings.discoveryRadius / 1000));
        }
        if (settings.ageRange != null) setAge(settings.ageRange);
        setOptionMap(buildOptionMapFromSettings(settings));
        const gender = interestedGenderFromSettings(settings);
        if (gender) {
          setInterestedGenderId(gender.id);
          const fromList = genderList.find((g) => g._id === gender.id);
          setInterestedGenderName(
            fromList?.name ?? gender.name ?? "Selected",
          );
        }
      } else {
        const empty: Record<string, string[]> = {};
        DISCOVERY_CATEGORIES.forEach((c) => {
          empty[c] = [];
        });
        setOptionMap(empty);
      }
    } catch (e) {
      setLoadFailed(true);
      toastApiError(e, "Could not load settings. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const personalWithValues = useMemo(
    () =>
      PERSONAL_ITEMS.map((item) => ({
        ...item,
        value: labelsFromIds(
          optionMap[item.category] ?? [],
          categoryOptions[item.category] ?? [],
        ),
      })),
    [optionMap, categoryOptions],
  );

  const normalizedSearch = search.trim().toLowerCase();
  const filteredPersonalWithValues = useMemo(
    () =>
      personalWithValues.filter((item) =>
        includesSearch(normalizedSearch, item.title, item.value),
      ),
    [normalizedSearch, personalWithValues],
  );
  const filteredSecurityTips = useMemo(
    () =>
      securityTips.filter((tip) =>
        includesSearch(normalizedSearch, tip.title, tip.desc),
      ),
    [normalizedSearch],
  );
  const showDistanceSection = includesSearch(
    normalizedSearch,
    "maximum distance",
    "distance",
    `${distance} km`,
  );
  const showAgeSection = includesSearch(
    normalizedSearch,
    "age range",
    "age",
    `${age}+`,
  );
  const showInterestedInSection = includesSearch(
    normalizedSearch,
    "interested in",
    "gender",
    interestedGenderName,
  );
  const showPremiumCard = includesSearch(
    normalizedSearch,
    "amoura gold",
    "everbond gold",
    "premium",
    "gold",
    "unlimited rewinds",
    "see who likes you",
    "travel anywhere",
    "unlock all features",
  );
  const showGuidedTourSection = includesSearch(
    normalizedSearch,
    "guided tour",
    "tour",
    "walkthrough",
    "help",
    "restart tour",
  );
  const showAppearanceSection = includesSearch(
    normalizedSearch,
    "appearance",
    "theme",
    "dark",
    "light",
    "mode",
    "color",
    "system",
  );
  const hasSearchResults =
    !normalizedSearch ||
    showDistanceSection ||
    showAgeSection ||
    showInterestedInSection ||
    filteredPersonalWithValues.length > 0 ||
    filteredSecurityTips.length > 0 ||
    showPremiumCard ||
    showAppearanceSection ||
    showGuidedTourSection;

  const openDrawer = (item: PersonalItem) => {
    setActiveItem(item);
    setDraftIds(optionMap[item.category] ?? []);
    setIsDrawerOpen(true);
  };

  const toggleDraftOption = (id: string) => {
    setDraftIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const confirmDrawer = () => {
    if (!activeItem) return;
    setOptionMap((prev) => ({
      ...prev,
      [activeItem.category]: draftIds,
    }));
    setIsDrawerOpen(false);
    setActiveItem(null);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveDiscoverySettings({
        ageRange: age,
        discoveryRadius: distance * 1000,
        ...(interestedGenderId ? { interestedGender: interestedGenderId } : {}),
        options: optionMap,
      });
      toastSuccess("Discovery preferences saved.");
    } catch (e) {
      toastApiError(e, "Failed to save settings. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleRestartGuidedTour = async () => {
    setRestartingTour(true);
    try {
      await prepareGuidedTourRestart();
      toastSuccess("Restarting guided tour…");
      router.push("/discover");
    } catch (e) {
      toastApiError(e, "Could not restart the guided tour.");
    } finally {
      setRestartingTour(false);
    }
  };

  const drawerOptions = activeItem
    ? categoryOptions[activeItem.category] ?? []
    : [];

  return (
    <div className={appShell.page}>
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-[420px] w-[420px] rounded-full bg-primary-rose/10 blur-3xl dark:bg-primary-rose/15" />
        <div className="absolute -bottom-32 -right-32 h-[420px] w-[420px] rounded-full bg-secondary-coral/15 blur-3xl dark:bg-secondary-coral/10" />
      </div>

      <div className={appShell.layout}>
        <AppSidebar />

        <main className={appShell.main}>
          <TopBar
            placeholder="Search settings..."
            searchValue={search}
            onSearchChange={setSearch}
          />

          <div className={appShell.scrollContent}>
            {loading ? (
              <p className="py-24 text-center text-sm text-text-secondary">
                Loading settings…
              </p>
            ) : !hasSearchResults ? (
              <div className="py-24 text-center">
                <p className="text-lg font-black font-sans text-text-primary">
                  No settings found
                </p>
                <p className="mt-2 text-sm font-medium text-text-secondary">
                  Try a different keyword like age, distance, gender, languages, or pets.
                </p>
              </div>
            ) : (
              <div className={`${appShell.minimalContent} grid grid-cols-1 min-[1100px]:grid-cols-[1fr_280px] gap-3`}>
                <div className="space-y-3 min-w-0">
                  <div className="rounded-[2rem] border border-outline bg-surface/70 p-4 sm:p-6 shadow-sm backdrop-blur-xl">
                    <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between md:mb-4">
                      <div>
                        <h2 className={appShell.pageTitle}>
                          Discovery Preferences
                        </h2>
                        <p className={appShell.pageSubtitle}>
                          Personalize your match flow
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleSave()}
                        disabled={saving}
                        className="px-6 py-2.5 rounded-full bg-brand-gradient text-white text-xs font-black shadow-lg shadow-primary-rose/20 hover:scale-[1.03] active:scale-[0.97] transition-all disabled:opacity-50"
                      >
                        {saving ? "Saving…" : "Save Changes"}
                      </button>
                    </div>

                    <div className="space-y-5 md:space-y-8">
                      {showDistanceSection ? (
                      <div>
                        <div className="mb-2 md:mb-5 flex items-center justify-between">
                          <h3 className="font-black text-sm uppercase tracking-widest text-text-primary">
                            Maximum Distance
                          </h3>
                          <span className="text-lg font-black text-primary-rose font-sans">
                            {distance} km
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={distance}
                          onChange={(e) => setDistance(parseInt(e.target.value, 10))}
                          className="w-full h-1.5 bg-surface-dim rounded-full appearance-none cursor-pointer accent-primary-rose"
                        />
                      </div>
                      ) : null}

                      {showAgeSection ? (
                      <div className="pt-4 md:pt-6 border-t border-outline/50">
                        <div className="mb-2 md:mb-4 flex items-center justify-between">
                          <h3 className="font-black text-sm uppercase tracking-widest text-text-primary">
                            Age Range
                          </h3>
                          <span className="text-lg font-black text-primary-rose font-sans">
                            {age}+
                          </span>
                        </div>
                        <input
                          type="range"
                          min={18}
                          max={100}
                          value={age}
                          onChange={(e) => setAge(parseInt(e.target.value, 10))}
                          className="w-full h-1.5 bg-surface-dim rounded-full appearance-none cursor-pointer accent-primary-rose"
                        />
                      </div>
                      ) : null}

                      {showInterestedInSection ? (
                      <div className="pt-4 md:pt-6 border-t border-outline/50">
                        <button
                          type="button"
                          onClick={() => setShowGenderPicker(true)}
                          className="w-full flex items-center justify-between p-4 rounded-3xl bg-surface-dim/50 border border-outline/50 hover:bg-surface hover:border-primary-rose/20 transition-all group"
                        >
                          <span className="font-black text-sm uppercase tracking-widest text-text-primary">
                            Interested In
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-black text-primary-rose">
                              {interestedGenderName}
                            </span>
                            <ChevronRight
                              size={16}
                              className="text-text-secondary opacity-30 group-hover:opacity-100 group-hover:translate-x-1 transition-all"
                            />
                          </div>
                        </button>
                      </div>
                      ) : null}
                    </div>
                  </div>

                  {filteredPersonalWithValues.length > 0 ? (
                  <div className="rounded-[2rem] border border-outline bg-surface/70 p-4 sm:p-6 shadow-sm backdrop-blur-xl">
                    <h3 className="text-lg md:text-xl font-semibold font-display tracking-tight mb-4 md:mb-6">
                      Personal Details
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {filteredPersonalWithValues.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => openDrawer(item)}
                          className="flex items-center justify-between p-3.5 rounded-3xl border border-outline bg-surface-dim/30 transition-all hover:bg-surface hover:border-primary-rose/20 group text-left"
                        >
                          <div className="flex items-center gap-4 min-w-0">
                            <div className="h-9 w-9 rounded-xl bg-primary-rose/10 text-primary-rose flex items-center justify-center transition-transform group-hover:scale-110 shrink-0">
                              <item.icon size={16} />
                            </div>
                            <div className="min-w-0">
                              <p className="text-[10px] font-black text-text-secondary uppercase tracking-[2px]">
                                {item.title}
                              </p>
                              <p className="text-xs font-bold text-text-primary mt-0.5 truncate">
                                {item.value}
                              </p>
                            </div>
                          </div>
                          <ChevronRight
                            size={14}
                            className="text-text-secondary opacity-20 group-hover:opacity-100 group-hover:translate-x-1 transition-all shrink-0"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                  ) : null}

                  {showAppearanceSection ? (
                  <div className="rounded-[2rem] border border-outline bg-surface/70 p-4 sm:p-6 shadow-sm backdrop-blur-xl">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary-rose/10 text-primary-rose">
                          {theme === "dark" ? <Moon size={20} /> : theme === "light" ? <Sun size={20} /> : <Monitor size={20} />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h2 className="font-sans text-base font-black text-text-primary">
                            Appearance
                          </h2>
                          <p className="mt-1 text-xs font-medium leading-relaxed text-text-secondary">
                            Choose between light theme, dark theme, or sync with your system preference.
                          </p>
                        </div>
                      </div>

                      <div className="flex rounded-2xl border border-outline bg-surface-dim p-1 gap-1 shrink-0 self-start sm:self-center">
                        {(
                          [
                            { key: "light", label: "Light", icon: Sun },
                            { key: "dark", label: "Dark", icon: Moon },
                            { key: "system", label: "System", icon: Monitor },
                          ] as const
                        ).map(({ key, label, icon: Icon }) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setTheme(key)}
                            className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
                              theme === key
                                ? "bg-surface text-primary-rose shadow-sm"
                                : "text-text-secondary hover:text-text-primary"
                            }`}
                          >
                            <Icon size={14} />
                            <span>{label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  ) : null}

                  {showGuidedTourSection ? (
                  <div className="rounded-[2rem] border border-outline bg-surface/70 p-4 sm:p-6 shadow-sm backdrop-blur-xl">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary-rose/10 text-primary-rose">
                          <Compass size={20} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h2 className="font-sans text-base font-black text-text-primary">
                            Guided tour
                          </h2>
                          <p className="mt-1 text-xs font-medium leading-relaxed text-text-secondary">
                            Replay the walkthrough of Discover, Events, Likes, Messages, and more.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleRestartGuidedTour()}
                        disabled={restartingTour}
                        className="shrink-0 rounded-full border border-primary-rose/25 bg-primary-rose/10 px-5 py-2.5 text-xs font-black text-primary-rose transition hover:bg-primary-rose/15 disabled:opacity-50 sm:self-center"
                      >
                        {restartingTour ? "Starting…" : "Restart guided tour"}
                      </button>
                    </div>
                  </div>
                  ) : null}
                </div>

                <aside className="hidden min-[1100px]:block space-y-6">
                  {showPremiumCard ? (
                  <Link
                    href="/premium"
                    className="block rounded-[36px] overflow-hidden bg-surface border border-outline shadow-xl relative group transition-transform hover:scale-[1.02]"
                  >
                    <div className="h-44 relative">
                      <Image
                        src="/images/discoverypage.png"
                        alt="Gold"
                        fill
                        className="object-cover transition-transform duration-1000 group-hover:scale-110"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#221814]/85 via-[#221814]/25 to-transparent" />
                      <div className="absolute bottom-4 left-6">
                        <h3 className="text-2xl font-semibold text-[#FFFDF9] font-display tracking-tight">
                          Duple Match Gold
                        </h3>
                      </div>
                    </div>
                    <div className="p-6">
                      <p className="text-sm text-text-secondary font-medium leading-relaxed mb-6">
                        Unlock unlimited likes, priority visibility, and advanced
                        filtering tools.
                      </p>
                      <div className="space-y-3 mb-6">
                        {[
                          "Unlimited Rewinds",
                          "See Who Likes You",
                          "Travel Anywhere",
                        ].map((item) => (
                          <div
                            key={item}
                            className="flex items-center gap-3 text-xs font-bold"
                          >
                            <CheckCircle2 className="w-4 h-4 text-primary-rose" />
                            {item}
                          </div>
                        ))}
                      </div>
                      <span className="block w-full text-center bg-brand-gradient text-[#FFFDF9] font-semibold tracking-wide py-3.5 rounded-2xl shadow-lg shadow-primary-rose/20">
                        Unlock All Features
                      </span>
                    </div>
                  </Link>
                  ) : null}

                  {filteredSecurityTips.length > 0 ? (
                  <div className="rounded-[32px] bg-surface/50 border border-outline p-6 backdrop-blur-xl">
                    <div className="flex items-center gap-2.5 text-primary-rose mb-5">
                      <ShieldCheck size={20} className="fill-primary-rose/20" />
                      <h4 className="font-black font-sans uppercase tracking-widest text-xs">
                        Security Tips
                      </h4>
                    </div>
                    <div className="space-y-4">
                      {filteredSecurityTips.map((tip) => (
                        <div
                          key={tip.title}
                          className="bg-surface border border-outline rounded-2xl p-4 shadow-sm"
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
                  ) : null}
                </aside>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Category options drawer */}
      <div
        className={`fixed inset-0 z-[100] transition-opacity duration-300 ${isDrawerOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"}`}
      >
        <div
          className="absolute inset-0 bg-overlay backdrop-blur-md"
          onClick={() => setIsDrawerOpen(false)}
        />
        <div
          className={`absolute top-0 right-0 h-full w-full max-w-md bg-surface border-l border-border shadow-2xl transition-transform duration-500 transform ${isDrawerOpen ? "translate-x-0" : "translate-x-full"} flex flex-col rounded-l-[40px] overflow-hidden`}
        >
          {activeItem && (
            <>
              <div className="px-8 py-8 border-b border-border flex items-center justify-between bg-surface-alt/50">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-2xl bg-primary-rose/10 text-primary-rose flex items-center justify-center">
                    <activeItem.icon size={22} />
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold font-display tracking-tight text-text-primary">
                      {activeItem.title}
                    </h2>
                    <p className="text-[10px] font-semibold text-text-muted uppercase tracking-[0.2em] mt-0.5">
                      Configure Preference
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(false)}
                  className="h-10 w-10 rounded-full bg-surface-alt flex items-center justify-center text-text-muted hover:text-primary-rose transition-all"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto thin-scrollbar p-8">
                {drawerOptions.length === 0 ? (
                  <p className="text-sm text-text-secondary text-center py-8">
                    No options available for this category.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {drawerOptions.map((opt) => {
                      const id = optionId(opt);
                      const selected = draftIds.includes(id);
                      const label = optionLabel(opt);
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => toggleDraftOption(id)}
                          className={`w-full flex items-center justify-between p-5 rounded-[24px] border transition-all duration-300 ${
                            selected
                              ? "bg-primary-rose/10 border-primary-rose shadow-sm"
                              : "bg-surface-alt/50 border-border hover:bg-surface hover:border-primary-rose/30"
                          }`}
                        >
                          <span
                            className={`text-sm font-bold text-left ${selected ? "text-primary-rose" : "text-text-primary"}`}
                          >
                            {label}
                          </span>
                          {selected && (
                            <div className="h-6 w-6 rounded-full bg-brand-gradient flex items-center justify-center shadow-lg shadow-primary-rose/20">
                              <CheckCircle2 size={12} className="text-white fill-white" />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="p-8 border-t border-border bg-surface-alt/50">
                <button
                  type="button"
                  onClick={confirmDrawer}
                  className="w-full bg-brand-gradient text-[#FFFDF9] py-4 rounded-2xl text-sm font-semibold tracking-wide shadow-lg shadow-primary-rose/20 hover:brightness-[1.03] active:scale-[0.98] transition-all"
                >
                  Confirm Selection
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Gender picker drawer */}
      <div
        className={`fixed inset-0 z-[100] transition-opacity duration-300 ${showGenderPicker ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"}`}
      >
        <div
          className="absolute inset-0 bg-overlay backdrop-blur-md"
          onClick={() => setShowGenderPicker(false)}
        />
        <div
          className={`absolute top-0 right-0 h-full w-full max-w-md bg-surface border-l border-border shadow-2xl transition-transform duration-500 transform ${showGenderPicker ? "translate-x-0" : "translate-x-full"} flex flex-col rounded-l-[40px] overflow-hidden`}
        >
          <div className="px-8 py-8 border-b border-border flex items-center justify-between bg-surface-alt/50">
            <h2 className="text-xl font-semibold font-display tracking-tight text-text-primary">
              Interested In
            </h2>
            <button
              type="button"
              onClick={() => setShowGenderPicker(false)}
              className="h-10 w-10 rounded-full bg-surface-alt flex items-center justify-center text-text-muted hover:text-primary-rose transition-all"
            >
              <X size={20} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto thin-scrollbar p-8 space-y-3">
            {genders.map((gender) => {
              const id = gender._id ?? "";
              const selected = interestedGenderId === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setInterestedGenderId(id);
                    setInterestedGenderName(gender.name ?? "Selected");
                    setShowGenderPicker(false);
                  }}
                  className={`w-full flex items-center justify-between p-5 rounded-[24px] border transition-all ${
                    selected
                      ? "bg-primary-rose/10 border-primary-rose"
                      : "bg-surface-alt/50 border-border hover:border-primary-rose/30"
                  }`}
                >
                  <span
                    className={`text-sm font-bold ${selected ? "text-primary-rose" : "text-text-primary"}`}
                  >
                    {gender.name}
                  </span>
                  {selected && (
                    <CheckCircle2 size={16} className="text-primary-rose" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
