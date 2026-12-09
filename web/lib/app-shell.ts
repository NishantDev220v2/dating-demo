/** Shared layout classes for stable mobile viewport + single scroll region. */

export const appShell = {
  page: "app-shell text-text-primary relative overflow-x-hidden bg-page-bg",
  /** Outer shell: sidebar + main column */
  layout:
    "relative z-10 flex h-full min-h-0 flex-1 gap-3 max-md:gap-0 px-3 pt-3 pb-3 max-md:overflow-hidden max-md:p-0",
  main: "flex min-h-0 flex-1 flex-col min-w-0",
  /**
   * Scroll region below TopBar.
   * Desktop: no extra horizontal inset — panels align with the search bar.
   * Mobile: small edge inset for full-bleed pages.
   */
  scrollContent:
    "app-scroll flex-1 min-h-0 px-0 pb-[calc(112px+env(safe-area-inset-bottom))] pt-0 max-md:pt-2 md:pb-3",
  /** List pages with fixed header/footer and scrollable body */
  fixedPageSection:
    "flex min-h-0 flex-1 flex-col overflow-hidden px-0 pt-0 max-md:pt-2 md:pb-3",
  fixedPageShell:
    "flex h-full min-h-0 w-full flex-col overflow-hidden max-md:rounded-[1.75rem] max-md:border max-md:border-outline/90 max-md:bg-surface/85 max-md:shadow-[0_10px_30px_-14px_rgba(34,24,20,0.12)] max-md:backdrop-blur-xl md:bg-transparent",
  fixedPageScrollBody:
    "thin-scrollbar min-h-0 flex-1 overflow-x-hidden overflow-y-scroll overscroll-contain px-4 pt-2 pb-5 max-md:px-4 md:px-0 md:pb-6",
  fixedPageFooter:
    "shrink-0 flex items-center justify-between gap-4 border-t border-outline/80 bg-page-bg/95 px-4 py-3 backdrop-blur-sm max-md:mb-[calc(64px+env(safe-area-inset-bottom))] max-md:px-4 md:px-0",
  /** Split layouts (Messages-style) — no scroll wrapper padding */
  contentArea:
    "relative flex min-h-0 flex-1 flex-col gap-3.5 overflow-hidden md:flex-row md:gap-4",
  /** Standard horizontal inset for page content and panel interiors */
  contentPaddingX: "px-4 md:px-5",
  /** Non-panel pages: full-width block with consistent horizontal padding */
  pageContent: "w-full px-4 md:px-5",
  /** Mobile: standard inset. Desktop (md+): flush minimal layout. */
  minimalContent: "w-full max-md:px-4 md:px-0",
  /** List pages — mobile card shell; desktop unwraps via display:contents */
  responsivePageShell:
    "flex w-full flex-col max-md:overflow-hidden max-md:rounded-[1.75rem] max-md:border max-md:border-outline/90 max-md:bg-surface/85 max-md:shadow-[0_10px_30px_-14px_rgba(34,24,20,0.12)] max-md:backdrop-blur-xl md:contents",
  responsivePageHeader:
    "shrink-0 max-md:px-4 max-md:py-2.5 md:py-2.5",
  responsivePageBody: "max-md:px-4 max-md:pb-4 pt-2 max-md:pt-2",
  /** Premium-style mobile card only */
  mobileCardShell:
    "max-md:rounded-[2rem] max-md:border max-md:border-outline max-md:bg-surface max-md:p-5 max-md:shadow-[0_12px_32px_-16px_rgba(34,24,20,0.14)] md:border-0 md:bg-transparent md:p-0 md:shadow-none",
  /** Rounded content card used on list pages */
  panel:
    "flex w-full flex-col overflow-hidden rounded-[1.75rem] border border-outline/90 bg-surface/85 shadow-[0_12px_36px_-18px_rgba(34,24,20,0.1)] backdrop-blur-xl max-md:rounded-none max-md:border-0 max-md:bg-transparent",
  panelHeader: "shrink-0 px-4 py-2.5 md:px-5 md:py-4",
  panelHeaderBordered:
    "shrink-0 border-b border-outline/80 px-4 py-3 md:px-5 md:py-4 max-md:border-b-0 max-md:py-2.5",
  panelBody: "px-4 pb-4 pt-0 md:px-5 md:pb-5",
  cardGrid:
    "grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4 mt-3",
  /** Event match attendees — 1 col on mobile, scales up on larger screens */
  matchCardGrid:
    "grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3 xl:grid-cols-4 mt-2 md:mt-3",
  tabRow:
    "mb-3 flex gap-4 border-b border-outline/80 app-scroll-x no-scrollbar md:mb-4 md:gap-5",
  pageTitle:
    "font-display text-2xl md:text-[1.75rem] font-semibold tracking-tight text-text-primary",
  pageSubtitle:
    "mt-0.5 text-sm font-sans font-medium leading-snug text-text-secondary md:leading-normal",
  sectionTitle:
    "font-display text-lg md:text-xl font-semibold tracking-tight text-text-primary",
} as const;
