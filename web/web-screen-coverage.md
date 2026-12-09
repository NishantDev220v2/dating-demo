# EverBond Web Screen Coverage Plan

This file summarizes how many screens exist in the mobile app (`EverBond`) and how many web screens/routes are needed to cover them.

## Mobile app screen count (source)

- Total unique route-level mobile screens: **40**
- Count includes splash gate screen.
- Count excludes style/helper/test files.

## Mobile flow breakdown

- **Auth flow:** 10 screens  
  (`Welcome`, `Login`, `EmailLogin`, `Email`, `EmailVerify`, `LoginVerify`, `Phone`, `PhoneOtp`, `SignUp`, `LegalAuth`)
- **Profile onboarding:** 7 screens  
  (`ProfileBasicInfo`, `ProfileStatus`, `ProfileReligion`, `ProfileInterest`, `ProfileLooking`, `ProfileImage`, `ProfileLocation`)
- **Main tabs:** 5 screens  
  (`Home`, `Like`, `StandOut`, `Chat`, `UserProfile`)
- **Main stack extras:** 17 screens  
  (`Search`, `BrandSearch`, `ChatDetail`, `AIDatePlanner`, `Notification`, `Setting`, `Plans`, `PaymentMethod`, `ProfileSetting`, `UserEditProfile`, `CompleteProfile`, `MyProfile`, `OtherUserProfile`, `LegalScreen`, `Report`, `IceBreakerGame`, `MatchResults`)
- **Entry gate:** 1 screen  
  (`SplashScreen`)

## Web coverage target

- Recommended web routes/screens for full feature parity: **24**
- Practical range: **22 to 26** (depending on how much flow merging is done)

## Suggested merge strategy for web

- Merge auth method pages into one auth entry UI with selectable methods.
- Merge OTP variants (email/login/phone) into one verify screen.
- Merge onboarding steps into one multi-step wizard route.
- Merge settings/profile settings into one account settings area.
- Keep chat list, chat detail, plans/payment, and profile views as separate routes.

## What to build in web app (high-level)

1. Auth + verification routes
2. Onboarding wizard route
3. Home/discovery/search routes
4. Chat + AI planner routes
5. Likes/standouts/match results routes
6. Account/profile/settings routes
7. Legal/report/notification/supporting routes

## Final answer

To cover all mobile-app screens in web version:

- Mobile screens to cover: **40**
- Web screens/routes needed: **about 24** (recommended), **22–26** range.

## Current implementation status (done now)

### Mobile responsiveness first

- Auth and onboarding pages are built with mobile-first layout.
- Left hero image sections are hidden on small screens in auth flow.
- Card spacing and text sizing are tuned for phone widths first.

### Auth flow web coverage (completed)

- `/welcome` (Welcome screen)
- `/login` (Login entry)
- `/signup` (Signup entry)
- `/login/email` (Email login input)
- `/login/phone` (Phone login input)
- `/login/phone/otp` (Phone OTP verify)
- `/register/email` (Email signup input)
- `/register/phone` (Phone signup input)
- `/auth/email` (shared email/phone input screen)
- `/auth/verify` (shared OTP verify screen)
- `/verify/login` (login verify alias)
- `/verify/register` (register verify alias)
- `/legal` (legal auth gate)
- `/terms` and `/privacy` (legal documents)

### Profile onboarding web coverage (completed)

- `/onboarding/basic-info`
- `/onboarding/status`
- `/onboarding/religion`
- `/onboarding/interest`
- `/onboarding/looking`
- `/onboarding/images`
- `/onboarding/location`
- `/onboarding` redirects to `/onboarding/basic-info`
