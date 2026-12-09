/** Shared Duple Match auth / setup form styling (Warm Terracotta & Linen). */

export const authForm = {
  setupHeroImage: "/images/amoura-setup-hero.jpg",
  panel:
    "app-scroll thin-scrollbar relative flex min-h-0 w-full flex-1 flex-col overflow-y-auto overscroll-contain bg-[radial-gradient(circle_at_15%_18%,rgba(194,89,63,0.09),transparent_34%),radial-gradient(circle_at_85%_82%,rgba(221,161,94,0.11),transparent_36%),linear-gradient(155deg,#FBF8F3_0%,#F6F0E6_60%,#F2EAE0_100%)] dark:bg-[radial-gradient(circle_at_15%_18%,rgba(217,114,84,0.09),transparent_34%),radial-gradient(circle_at_85%_82%,rgba(227,178,121,0.07),transparent_36%),linear-gradient(155deg,#181310_0%,#14100E_100%)] px-4 py-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:px-6 md:h-full md:w-[40%] md:flex-none md:py-8 lg:px-10",
  panelInner:
    "mx-auto flex w-full min-h-min max-w-[440px] flex-col justify-center md:max-w-[460px] lg:max-w-[480px]",
  panelScroll:
    "visible-scrollbar relative flex h-full min-h-0 w-full max-w-full flex-1 flex-col items-center overflow-x-hidden overflow-y-scroll overscroll-contain bg-[radial-gradient(circle_at_15%_18%,rgba(194,89,63,0.09),transparent_34%),radial-gradient(circle_at_85%_82%,rgba(221,161,94,0.11),transparent_36%),linear-gradient(155deg,#FBF8F3_0%,#F6F0E6_60%,#F2EAE0_100%)] dark:bg-[radial-gradient(circle_at_15%_18%,rgba(217,114,84,0.09),transparent_34%),radial-gradient(circle_at_85%_82%,rgba(227,178,121,0.07),transparent_36%),linear-gradient(155deg,#181310_0%,#14100E_100%)] px-4 py-3 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:px-6 md:h-full md:min-h-0 md:w-[40%] md:flex-none md:py-5 lg:px-10",
  card: "w-full max-w-[440px] md:max-w-[460px] lg:max-w-[480px]",
  setupCard:
    "mx-auto flex w-full min-w-0 max-w-[497px] flex-col",
  setupHeader: "shrink-0 px-4 pb-2 pt-3 md:px-5 md:pb-3 md:pt-4",
  setupBody:
    "relative px-4 py-2 md:px-5 md:py-3",
  setupFooter:
    "relative shrink-0 bg-transparent px-4 pb-3 pt-2 md:px-5 md:pb-4 md:pt-3",
  label:
    "ml-2 text-[10px] font-bold uppercase tracking-[0.2em] text-text-secondary md:text-[11px]",
  hint: "ml-2 text-[10px] text-text-secondary md:text-[11px]",
  title:
    "font-display text-2xl font-semibold tracking-tight text-text-primary sm:text-3xl md:text-[34px]",
  subtitle:
    "mt-2.5 font-sans text-sm leading-relaxed text-text-secondary md:text-base",
  stepTitle:
    "font-display text-2xl font-semibold tracking-tight text-text-primary md:text-[1.7rem]",
  stepSubtitle:
    "mt-0.5 font-sans text-[11px] font-medium leading-snug text-text-secondary md:text-xs",
  progressLabel:
    "text-[10px] font-bold uppercase tracking-[0.14em] text-primary-rose",
  progressMeta:
    "text-[10px] font-bold uppercase tracking-[0.14em] text-text-secondary",
  progressTrack: "h-2 w-full overflow-hidden rounded-full bg-surface-alt",
  progressFill: "h-full rounded-full bg-brand-gradient transition-all duration-1000 ease-out",
  backBtn:
    "group flex h-8 w-8 items-center justify-center rounded-full border border-outline bg-surface text-text-secondary shadow-2xs transition-all hover:border-primary-rose/35 hover:bg-primary-rose/8 hover:text-primary-rose md:h-9 md:w-9",
  inputBase:
    "h-[50px] w-full rounded-full border px-5 text-sm font-semibold text-text-primary outline-none transition-all placeholder:text-text-muted md:h-[58px] md:px-6 md:text-base",
  setupInputBase:
    "h-[46px] w-full rounded-full border px-4 text-sm font-medium text-text-primary outline-none transition-all placeholder:text-text-muted md:h-[52px] md:px-5",
  inputDefault:
    "border-outline bg-surface/85 dark:bg-surface/75 focus:bg-surface focus:border-primary-rose/55 focus:ring-4 focus:ring-primary-rose/10",
  inputError:
    "border-[#9A3412] bg-[#FCF0EC] dark:bg-[#2E1915] focus:ring-4 focus:ring-[#9A3412]/12",
  inputSuccess:
    "border-[#2D7A4F] bg-[#F0F6F1]/70 dark:bg-[#17281E] focus:ring-4 focus:ring-[#2D7A4F]/12",
  selectBase:
    "h-[50px] w-full appearance-none rounded-full border px-5 pr-10 text-sm font-semibold text-text-primary outline-none transition-all md:h-[58px] md:px-6 md:pr-10 md:text-base",
  setupSelectBase:
    "h-[46px] w-full appearance-none rounded-full border px-4 pr-10 text-sm font-medium text-text-primary outline-none transition-all md:h-[52px] md:px-5 md:pr-10",
  selectDefault:
    "border-outline bg-surface/85 dark:bg-surface/75 focus:bg-surface focus:border-primary-rose/55 focus:ring-4 focus:ring-primary-rose/10",
  btnPrimary:
    "flex h-[50px] w-full items-center justify-center gap-3 rounded-full bg-brand-gradient text-sm font-bold text-[#FFFDF9] shadow-[0_12px_34px_-10px_rgba(194,89,63,0.45)] transition-all hover:opacity-95 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-none disabled:bg-surface-alt disabled:text-text-muted disabled:border disabled:border-outline/70 disabled:shadow-none md:h-[58px] md:text-base",
  btnSetupNext:
    "flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-gradient text-sm font-bold text-[#FFFDF9] shadow-[0_10px_28px_-8px_rgba(194,89,63,0.4)] transition-all hover:opacity-95 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-none disabled:bg-surface-alt disabled:text-text-muted disabled:border disabled:border-outline/70 disabled:shadow-none md:h-[56px] md:gap-3 md:text-base",
  btnSecondary:
    "flex h-12 w-full items-center justify-center gap-3 rounded-2xl border border-outline bg-surface px-5 text-sm font-semibold text-text-primary shadow-2xs transition hover:bg-surface-alt active:scale-[0.99] md:h-[52px] md:text-base",
  infoBox:
    "rounded-2xl border border-outline bg-surface/75 px-4 py-3 text-left md:rounded-3xl md:px-5 md:py-4",
  infoBoxTitle:
    "mb-1 text-[9.5px] font-bold uppercase tracking-[0.12em] text-primary-rose md:text-[10.5px]",
  infoBoxText: "text-[10.5px] leading-relaxed text-text-secondary md:text-[11.5px]",
  otpInput:
    "aspect-square w-full rounded-xl border text-center text-lg font-bold text-text-primary outline-none transition-all focus:ring-4 md:rounded-2xl md:text-xl",
  otpDefault:
    "border-outline bg-surface text-text-primary focus:border-primary-rose/55 focus:bg-surface focus:ring-primary-rose/10",
  otpError:
    "border-[#9A3412] bg-[#FCF0EC] dark:bg-[#2E1915] text-[#9A3412] dark:text-[#FB923C] focus:ring-[#9A3412]/12",
  optionBtn: (active: boolean) =>
    `group flex w-full items-center justify-between rounded-full border px-3 py-2.5 text-left transition-all duration-200 active:scale-[0.99] md:px-4 md:py-3 ${
      active
        ? "border-primary-rose/50 bg-primary-rose/8 shadow-2xs"
        : "border-outline bg-surface/85 hover:border-primary-rose/35 hover:bg-surface"
    }`,
  optionLabel: (active: boolean) =>
    `pr-2 text-xs font-semibold leading-snug transition-colors md:text-sm ${
      active ? "text-primary-rose" : "text-text-primary group-hover:text-primary-rose"
    }`,
  optionRadio: (active: boolean) =>
    `flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors md:h-6 md:w-6 ${
      active ? "border-primary-rose" : "border-outline group-hover:border-primary-rose"
    }`,
  exitLink:
    "text-[9px] font-bold uppercase tracking-[0.18em] text-text-secondary transition-colors hover:text-primary-rose md:text-[10px]",
  scrollHint:
    "border-t border-dashed border-outline pt-2 text-center text-[10px] font-medium text-text-secondary",
} as const;

/** Auth landing (/auth) — same split layout and tokens as email/phone/verify. */
export const authEntry = {
  root:
    "flex h-[100dvh] max-h-[100dvh] min-h-0 w-full flex-col overflow-hidden md:flex-row",
  hero:
    "relative hidden h-full min-h-0 w-[60%] shrink-0 overflow-hidden md:block",
  panel: authForm.panel,
  panelInner: authForm.panelInner,
  /** Optional card wrapper (legacy signup screen). */
  shell:
    "w-full rounded-[22px] border border-outline bg-surface p-5 shadow-[0_12px_36px_-14px_rgba(34,24,20,0.14)] sm:p-6 md:p-7",
  /** ~10–15% larger than authForm.title; scales up from 375px / 431px. */
  title:
    "font-display text-2xl font-semibold tracking-tight text-text-primary max-[374px]:text-[1.5rem] min-[375px]:text-[1.65rem] min-[431px]:text-[1.85rem] min-[431px]:leading-tight md:text-[2.35rem]",
  subtitle: authForm.subtitle,
  methodBtn:
    "flex w-full items-center justify-center rounded-full border border-outline bg-surface font-bold text-text-primary shadow-[0_4px_16px_-6px_rgba(34,24,20,0.1)] transition-all hover:border-primary-rose/50 hover:bg-surface-alt/70 hover:shadow-[0_12px_28px_-10px_rgba(194,89,63,0.2)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 max-[374px]:h-12 max-[374px]:min-h-[46px] max-[374px]:gap-2.5 max-[374px]:px-4 max-[374px]:text-[13px] min-[375px]:h-[52px] min-[375px]:gap-3 min-[375px]:px-5 min-[375px]:text-[15px] min-[431px]:h-[54px] min-[431px]:gap-3.5 min-[431px]:px-6 min-[431px]:text-base md:h-[58px] md:px-7 md:text-[17px]",
  methodIcon:
    "shrink-0 text-primary-rose max-[374px]:h-[18px] max-[374px]:w-[18px] min-[375px]:h-5 min-[375px]:w-5 min-[431px]:h-[22px] min-[431px]:w-[22px] md:h-6 md:w-6",
  backLink:
    "font-bold text-text-secondary transition-colors hover:text-primary-rose max-[374px]:text-sm min-[375px]:text-[15px] min-[431px]:text-base",
  legal:
    "text-center font-medium leading-relaxed text-text-secondary max-[374px]:text-[11px] min-[375px]:text-xs min-[431px]:text-[13px] md:leading-relaxed",
  legalLink:
    "font-semibold text-text-primary underline decoration-outline underline-offset-2 transition-colors hover:text-primary-rose hover:decoration-primary-rose/40",
  socialDivider:
    "flex items-center max-[374px]:gap-2.5 max-[374px]:py-1.5 min-[375px]:gap-3 min-[375px]:py-2 min-[431px]:gap-4 min-[431px]:py-2.5",
  socialDividerLine: "flex-1 bg-outline/90 max-[374px]:h-px min-[375px]:h-[1.5px] min-[431px]:h-0.5",
  socialDividerText:
    "shrink-0 font-bold uppercase tracking-[0.14em] text-text-secondary max-[374px]:text-[10px] min-[375px]:text-[11px] min-[431px]:text-xs",
  socialHint: "text-center text-[10px] leading-snug text-text-secondary md:text-[11px]",
  sectionHeader:
    "text-center max-[374px]:mb-5 min-[375px]:mb-6 min-[431px]:mb-7 md:mb-8",
  sectionFooter:
    "flex flex-col items-center border-t border-outline/80 max-[374px]:mt-6 max-[374px]:gap-3 max-[374px]:pt-5 min-[375px]:mt-7 min-[375px]:gap-3.5 min-[375px]:pt-6 min-[431px]:mt-8 min-[431px]:gap-4 min-[431px]:pt-7 md:pt-8",
  methodStack:
    "flex flex-col max-[374px]:gap-3 min-[375px]:gap-3.5 min-[431px]:gap-4 md:gap-[1.125rem]",
  content:
    "mx-auto w-full max-[374px]:max-w-[min(100%,20rem)] min-[375px]:max-w-[21.25rem] min-[431px]:max-w-[23.75rem] md:max-w-[25rem] lg:max-w-[26.25rem]",
} as const;

/** Split auth screens (email, phone, verify) — scrollable form column. */
export const authSplit = {
  root: authEntry.root,
  hero: authEntry.hero,
  formPanel: `${authForm.panel} md:items-center md:justify-center`,
  formInner: authForm.panelInner,
  entryPanelInner: `mx-auto flex w-full min-h-min max-w-none flex-1 flex-col items-center justify-center px-4 py-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:px-6 md:min-h-full md:px-10 md:py-8 lg:px-14`,
} as const;

export function inputClass(error?: boolean, success?: boolean, setup?: boolean) {
  const base = setup ? authForm.setupInputBase : authForm.inputBase;
  if (error) return `${base} ${authForm.inputError}`;
  if (success) return `${base} ${authForm.inputSuccess}`;
  return `${base} ${authForm.inputDefault}`;
}

export function selectClass(error?: boolean, setup?: boolean) {
  const base = setup ? authForm.setupSelectBase : authForm.selectBase;
  if (error) return `${base} ${authForm.inputError}`;
  return `${base} ${authForm.selectDefault}`;
}

export function otpClass(error?: boolean) {
  if (error) return `${authForm.otpInput} ${authForm.otpError}`;
  return `${authForm.otpInput} ${authForm.otpDefault}`;
}
