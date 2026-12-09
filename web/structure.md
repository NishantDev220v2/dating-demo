# Ever Bond Web — Structure & Scope (from EverBond mobile)

This document inventories the **EverBond** React Native app (`../EverBond/src/`) and translates it into **what to build** in `ever_bond_web_app`: routes (pages), shared UI, data layer files, and rough totals.

**Source of truth:** screens under `screens/`, `Match/`, shared `components/`, `navigations/`, `redux/features/`, `api/`, `utils/`, `contexts/`.

---

## 1. High-level counts

| Category | In EverBond (approx.) | Web equivalent (typical) |
|----------|------------------------|---------------------------|
| **Route-level screens** (`.tsx` in `screens/` + `Match/`) | **41** unique UI screens | **~34–45** `page.tsx` files (fewer if you merge steps into one wizard) |
| **Screen style modules** (`styles.ts` / `styles.tsx`) | **~28** | **0–28** (prefer Tailwind in web; optional CSS modules) |
| **Reusable components** (`components/`) | **22** `.tsx` + **1** `.ts` nav helper | **~22–28** components (some merge into one primitive) |
| **Navigation entry files** | **8** | **~4–6** layouts + middleware (Next.js replaces React Navigation) |
| **Redux feature slices** | **23** | **~23** query/hook modules *or* fewer consolidated domain modules |
| **API layer files** | **3** | **3+** (`client`, `endpoints`, typed fetchers) |
| **Utility modules** (`utils/`) | **12** | **~6–10** (fonts/responsive shrink; `color` → tokens; `Icons` → Lucide or SVG sprite) |
| **React contexts** | **1** theme (`contexts/`) + nav contexts | **1–3** (theme, optional auth UI context) |

**Rough “full parity” file estimate (implementation, not boilerplate):**

| Area | Files (order of magnitude) |
|------|----------------------------|
| `app/**/page.tsx` + route `layout.tsx` | **45–55** |
| `components/ui/*` primitives | **10–15** |
| `components/layout/*` + domain components | **20–30** |
| `lib/api/*` + `lib/auth/*` | **8–15** |
| `hooks/*` | **12–25** |
| `types/*` or colocated types | **8–15** |

*Totals depend on whether onboarding is 7 routes vs 1 dynamic wizard and whether chat is one or two routes.*

---

## 2. Route-level screens (inventory)

### 2.1 Excluded from product count (dev / redundant)

| File | Note |
|------|------|
| `screens/Profile/test.tsx` | Dev/test — skip for web |
| `screens/Phone/test.tsx` | Dev/test — skip for web |

### 2.2 Splash & auth (`AuthStack` + splash)

| # | Mobile file | Suggested web route |
|---|-------------|---------------------|
| 1 | `screens/splash/SplashScreen.tsx` | Optional `/` loader or skip (SSR branding) |
| 2 | `screens/welcome/WelcomeScreen.tsx` | `/welcome` or `/` |
| 3 | `screens/Login/LoginScreen.tsx` | `/login` |
| 4 | `screens/EmailLogin/EmailLogin.tsx` | `/login/email` |
| 5 | `screens/Email/EmailScreen.tsx` | `/register/email` or `/email` |
| 6 | `screens/EmailVarify/EmailVarify.tsx` | `/verify/register` |
| 7 | `screens/LoginVerify/loginVerify.tsx` | `/verify/login` |
| 8 | `screens/Phone/PhoneScreen.tsx` | `/login/phone` |
| 9 | `screens/Phone/PhoneOtp.tsx` | `/login/phone/otp` |
| 10 | `screens/LegalAuthScreen.tsx` | `/legal` (auth gate) |
| 11 | `screens/SignUp/signUpScreen.tsx` | `/signup` |

**Subtotal: 11 auth-related flows (+ optional splash).**

### 2.3 Onboarding / incomplete profile (`ProfileStack`)

| # | Mobile file | Suggested web route |
|---|-------------|---------------------|
| 12 | `screens/Profile/ProfileBasicInfo.tsx` | `/onboarding/step-1` or `/onboarding?step=1` |
| 13 | `screens/Profile/ProfileStatus.tsx` | step 2 |
| 14 | `screens/Profile/ProfileReligion.tsx` | step 3 |
| 15 | `screens/Profile/ProfileIntrest.tsx` | step 4 |
| 16 | `screens/Profile/ProfileLooking.tsx` | step 5 |
| 17 | `screens/Profile/ProfileImage.tsx` | step 6 |
| 18 | `screens/Profile/ProfileLocation.tsx` | step 7 |

**Subtotal: 7 onboarding pages (or 1 wizard route + 7 step components).**

### 2.4 Main tabs (`MainStack` bottom tabs)

| # | Mobile file | Suggested web route |
|---|-------------|---------------------|
| 19 | `screens/Home/HomeScreen.tsx` | `/home` or `/` (app shell) |
| 20 | `screens/Like/LikeScreen.tsx` | `/likes` |
| 21 | `screens/Standouts/StandOut.tsx` | `/standouts` |
| 22 | `screens/Chat/ChatScreen.tsx` | `/chat` |
| 23 | `screens/UserProfile/UserProfile.tsx` | `/profile` (tab: own profile shell) |

**Subtotal: 5 tab roots.**

### 2.5 Stack / modal flows (same app shell, pushed in RN)

| # | Mobile file | Suggested web route |
|---|-------------|---------------------|
| 24 | `screens/Notification/Notification.tsx` | `/notifications` |
| 25 | `screens/Search/SearchScreen.tsx` | `/search` |
| 26 | `screens/Search/BrandSearchScreen.tsx` | `/search/brands` |
| 27 | `screens/Setting/SettingScreen.tsx` | `/settings` |
| 28 | `screens/Plans/PlansScreen.tsx` | `/plans` |
| 29 | `screens/Plans/PaymentMethod.tsx` | `/plans/checkout` |
| 30 | `screens/Chat/ChatScreenDetail.tsx` | `/chat/[chatId]` |
| 31 | `screens/ProfileSetting/ProfileSetting.tsx` | `/settings/profile` |
| 32 | `screens/UserEditProfile/UserEditProfile.tsx` | `/profile/edit` |
| 33 | `screens/CompleteProfile/CompleteProfile.tsx` | `/profile/complete` (if separate from onboarding) |
| 34 | `screens/iceBreakerGame/index.tsx` | `/ice-breaker` |
| 35 | `screens/MyProfile/MyProfile.tsx` | `/me` or merge with `/profile` |
| 36 | `screens/LegalScreen.tsx` | `/legal/[slug]` or `/legal` |
| 37 | `Match/MatchResultsScreen.tsx` | `/match` or `/match/result` |
| 38 | `screens/OtherUserProfile/OtherUserProfile.tsx` | `/users/[userId]` |
| 39 | `screens/Report/report.tsx` | `/users/[userId]/report` |
| 40 | `screens/Chat/AIDatePlannerScreen.tsx` | `/chat/ai-planner/[matchedUserId]` |
| 41 | `screens/Home/IceBeakerModal.tsx` | Component embedded in `/home` or small `/ice-breaker/prompt` |

**Subtotal: 18 stack-style pages (last row often a component, not its own URL).**

### 2.6 Screen → page count summary

| Group | Screens |
|-------|---------|
| Auth (+ splash optional) | 11–12 |
| Onboarding | 7 |
| Main tabs | 5 |
| Stack / secondary | ~17–18 |
| **Unique mobile UI screens** | **~40–41** |

**Recommended Next.js route files (`page.tsx`):** **~32–40** if you merge `MyProfile` with `UserProfile` tab, use a single onboarding wizard, and treat `IceBeakerModal` as a component only.

---

## 3. Reusable components (inventory → web)

| # | Mobile path | Web role |
|---|-------------|----------|
| 1 | `components/Buttons/CustomButton.tsx` | `components/ui/Button.tsx` |
| 2 | `components/TextInput/CustomTextInput.tsx` | `components/ui/Input.tsx` (+ `FieldError`) |
| 3 | `components/Header.tsx` | `components/layout/PageHeader.tsx` |
| 4 | `components/MainHeader.tsx` | Merge into shell or `PageHeader` variant |
| 5 | `components/HomeHeader.tsx` | `components/layout/HomeToolbar.tsx` |
| 6 | `components/ChatHeader.tsx` | `components/chat/ChatHeader.tsx` |
| 7 | `components/SettingHeader.tsx` | `components/layout/SettingsHeader.tsx` |
| 8 | `components/SettingHeader1.tsx` | Merge with #7 or variant |
| 9 | `components/discoverySettingHeader.tsx` | `components/discovery/DiscoverySettingsHeader.tsx` |
| 10 | `components/Spacer.tsx` | Use Tailwind `gap` / spacer utility (optional tiny component) |
| 11 | `components/ProgressBar.tsx` | `components/ui/ProgressBar.tsx` |
| 12 | `components/CustomWrapper.tsx` | Layout wrapper → `app` layouts / `Container` |
| 13 | `components/CustomDropdown.tsx` | `components/ui/Dropdown.tsx` or Headless UI |
| 14 | `components/ProfileCarousel.tsx` | `components/profile/PhotoCarousel.tsx` |
| 15 | `components/SwipeCards.tsx` | `components/discovery/SwipeDeck.tsx` (large) |
| 16 | `components/AnimatedIconWrapper.tsx` | `components/discovery/ActionIconButton.tsx` |
| 17 | `components/AIDatePlannerCard.tsx` | `components/chat/AiPlannerCard.tsx` |
| 18 | `components/ErrorModal.tsx` | `components/ui/ErrorDialog.tsx` |
| 19 | `components/SuccessModal.tsx` | `components/ui/SuccessDialog.tsx` |
| 20 | `components/DeleteModal.tsx` | `components/ui/ConfirmDialog.tsx` |
| 21 | `components/LogoutModal.tsx` | `components/ui/ConfirmDialog.tsx` variant |
| 22 | `components/DeleteAccountModal.tsx` | `components/settings/DeleteAccountDialog.tsx` |
| 23 | `components/NavigationService.ts` | **Remove** — use `next/navigation` + optional `lib/navigation.ts` |

**Subtotal: ~22 UI modules to port or merge into ~18–24 web files.**

---

## 4. Data & domain layer (from `redux/features/`)

Each slice roughly maps to **hooks + API functions + types** on the web.

| # | Slice file | Domain |
|---|------------|--------|
| 1 | `AuthSlice.ts` | Register, login, OTP, social login, logout, delete account |
| 2 | `userProfileSlice.ts` | Current user profile get/update |
| 3 | `profileSlice.ts` | Genders, marital statuses, religions, intents |
| 4 | `profileStepPostSlice.ts` | Onboarding steps 1–5, 7 + picture delete |
| 5 | `profileUploadSlice.ts` | Step 6 multi-picture upload |
| 6 | `singleProfilePictureSlice.ts` | Single profile picture upload |
| 7 | `searchUsersSlice.ts` | Discovery list, reject/crush/favorite, user by id |
| 8 | `searchSlice.ts` | Search users pagination variant |
| 9 | `DiscoverySlice.ts` | Discovery options (lookingFor) |
| 10 | `DiscoverySettingSlice.ts` | Discovery settings CRUD + categories |
| 11 | `crushSlice.ts` | Crushes / crush-on-me lists |
| 12 | `MatchSlice.ts` | Chat inbox list |
| 13 | `notificationsSlice.ts` | Notifications list / read / delete API |
| 14 | `notificationSlice.ts` | Local **FCM / push token** state (web: Web Push or omit if not used) |
| 15 | `PlanSlice.ts` | Subscription plans |
| 16 | `postIosSubscription.ts` | iOS subscription post |
| 17 | `androidSubscription.ts` | Android subscription post |
| 18 | `brandSlice.ts` | Brands listing |
| 19 | `reportSlice.ts` | Report reasons, report, block |
| 20 | `legalSlice.ts` | Legal documents |
| 21 | `settingsSlice.ts` | Push notification settings |
| 22 | `IceBreaker.ts` | Ice breaker random / play / dismiss |
| 23 | `aiSlice.ts` | AI date suggestions for match |

**Suggested web layout:**

- `lib/api/client.ts` — base URL, `Authorization`, error parsing  
- `lib/api/endpoints.ts` — path constants (mirror mobile)  
- `lib/api/services/*.ts` — **~8–12** files grouping the above (auth, profile, discovery, interaction, chat, notifications, plans, misc)  
- `hooks/*.ts` — thin React Query wrappers **~15–25** files *or* fewer grouped hooks  

---

## 5. Utilities & theme

| Mobile util | Web note |
|-------------|----------|
| `color.ts` | `tailwind.config` + `design.md` tokens |
| `fonts.ts`, `fontMap.ts`, `fontSize.ts` | `next/font` + Tailwind `fontSize` |
| `responsive.ts`, `spacing.ts`, `scalingUtils.ts` | Tailwind breakpoints; drop RN % helpers |
| `Icons.tsx` | `lucide-react`, `@heroicons/react`, or SVG components |
| `toast.ts` | `sonner` / `react-hot-toast` |
| `useBackButtonHandler.ts`, `BackHandlerService.ts` | Browser `popstate` / Next.js back links only if needed |
| `NotificationEmitter.ts` | Replace with event bus or omit if using Query invalidation |

---

## 6. Recommended `ever_bond_web_app` folder tree

Below is a **practical target tree** (numbers in brackets are **indicative file counts** for a full port, not strict).

```text
ever_bond_web_app/
├── design.md
├── structure.md                 # this file
├── app/
│   ├── layout.tsx               # root (exists)
│   ├── page.tsx                 # marketing / redirect (exists)
│   ├── globals.css
│   │
│   ├── (marketing)/             # optional landing [+1–3 pages]
│   │
│   ├── (auth)/                  # auth layout: centered, no app chrome
│   │   ├── layout.tsx
│   │   ├── welcome/page.tsx
│   │   ├── login/page.tsx
│   │   ├── login/email/page.tsx
│   │   ├── register/email/page.tsx
│   │   ├── verify/register/page.tsx
│   │   ├── verify/login/page.tsx
│   │   ├── login/phone/page.tsx
│   │   ├── login/phone/otp/page.tsx
│   │   ├── signup/page.tsx
│   │   └── legal/page.tsx
│   │
│   ├── onboarding/              # OR (auth)/onboarding/…
│   │   ├── layout.tsx           # wizard shell + progress
│   │   └── [step]/page.tsx      # 1 dynamic route OR step-1 … step-7 [7 pages]
│   │
│   └── (app)/                   # authenticated app shell
│       ├── layout.tsx           # sidebar + top bar (lg+) or bottom nav (sm)
│       ├── home/page.tsx
│       ├── likes/page.tsx
│       ├── standouts/page.tsx
│       ├── chat/page.tsx
│       ├── chat/[chatId]/page.tsx
│       ├── chat/ai-planner/[matchedUserId]/page.tsx
│       ├── profile/page.tsx
│       ├── profile/edit/page.tsx
│       ├── profile/complete/page.tsx
│       ├── me/page.tsx          # optional if separate from profile tab
│       ├── notifications/page.tsx
│       ├── search/page.tsx
│       ├── search/brands/page.tsx
│       ├── settings/page.tsx
│       ├── settings/profile/page.tsx
│       ├── plans/page.tsx
│       ├── plans/checkout/page.tsx
│       ├── ice-breaker/page.tsx
│       ├── match/page.tsx
│       ├── legal/[id]/page.tsx
│       ├── users/[userId]/page.tsx
│       └── users/[userId]/report/page.tsx
│
├── components/
│   ├── ui/                      # [~10–15] Button, Input, Dialog, Dropdown, ProgressBar, Avatar, Badge…
│   ├── layout/                  # [~5–8] AppShell, Sidebar, TopBar, MobileNav, PageHeader, HomeToolbar
│   ├── auth/                    # [~3–6] social buttons, OTP inputs
│   ├── discovery/               # [~3–5] SwipeDeck, DiscoverySettingsHeader, action buttons
│   ├── profile/                 # [~4–8] PhotoCarousel, profile sections, onboarding step sections
│   ├── chat/                    # [~3–6] ChatHeader, thread, AiPlannerCard
│   ├── settings/              # [~2–4] DeleteAccountDialog, toggles
│   └── marketing/             # [existing] HeroSection, etc.
│
├── lib/
│   ├── api/
│   │   ├── client.ts
│   │   ├── endpoints.ts
│   │   └── services/            # [~8–12] auth, profile, discovery, interaction, chat, …
│   ├── auth/
│   │   └── session.ts           # token / cookie strategy
│   └── utils/
│       └── cn.ts                # classnames helper
│
├── hooks/                       # [~12–25] useAuth, useProfile, useDiscovery, …
├── types/                       # [~8–15] api responses, User, Chat, …
└── middleware.ts                # optional: auth gate, redirects
```

---

## 7. Phased build order (suggested)

1. **Foundation:** `lib/api/client`, `endpoints`, root + `(auth)` + `(app)` layouts, `components/ui` (Button, Input, Dialog).  
2. **Auth parity:** all auth routes + session storage.  
3. **Onboarding:** 7 steps + profile reference data.  
4. **Discovery:** `/home` + SwipeDeck + interaction mutations.  
5. **Social:** `/likes`, `/standouts`, `/users/[id]`, report/block.  
6. **Chat:** list + thread; AI planner when discovery works.  
7. **Settings & plans:** notifications, settings, subscriptions.  
8. **Polish:** ice breaker, match result, brand search, legal.

---

## 8. Quick reference — what to create (minimum checklist)

| Artifact | Qty (full parity, approximate) |
|----------|--------------------------------|
| `app/**/page.tsx` | **~35–45** |
| `app/**/layout.tsx` | **~4–8** |
| `components/**/*` | **~35–55** (ui + layout + domain) |
| `lib/api/**/*` | **~12–20** |
| `hooks/*` | **~15–25** |
| `types/*` | **~8–15** |
| Config / middleware | **~2–5** |

---

*Generated from static analysis of `EverBond/src/screens`, `components`, `navigations`, `redux/features`, `api`, and `utils`. Adjust counts if you merge routes or share more primitives.*
