# Mobile API Documentation

**Audience:** EverBond Mobile App developers\
**Scope:** User-facing APIs and realtime workflows currently called or intentionally surfaced by the Web application. Admin APIs are excluded.\
**Evidence:** The request paths, methods, query/body fields, and response properties below are taken from the Web client. The backend implementation is not part of this repository, so server-side validation rules, full response schemas, and most status-specific error payloads cannot be independently verified.

## 1. API Overview

### Base URL and version

The Web client builds API URLs as:

```text
{API origin}/api/v1/{endpoint}
```

The default local origin is `http://127.0.0.1:8080`; deployments must use the environment's configured API origin. Mobile should configure the origin per environment and append `/api/v1` exactly once. Endpoint paths in this document omit the `/api/v1` prefix.

### Authentication mechanism

- Public endpoints are called without a session token: registration/login/OTP, Google auth, public reference lookups, and support queries.
- Protected endpoints receive `Authorization: Bearer <accessToken>`. The Web `/api/v1` proxy reads its HttpOnly cookie and adds this header upstream; a Mobile client must supply the returned access token itself.
- Successful OTP and social-auth responses are expected to contain `data.accessToken`, `data.tokenType`, `data.expiresIn`, and `data.user`.
- The Web stores its token in a seven-day HttpOnly cookie and keeps non-sensitive user metadata in session storage. Mobile should store the access token in platform secure storage, not ordinary preferences.
- **No refresh-token endpoint, refresh request, or automatic token refresh is used in this Web code.** Expiry and renewal policy need backend confirmation; do not invent a refresh request.

### Common request headers

| Header | Use |
|---|---|
| `Authorization: Bearer <accessToken>` | Required for protected API calls. Omitted for public API calls. |
| `Content-Type: application/json` | Used for JSON request bodies. GET requests generally omit it. |
| `Content-Type: multipart/form-data; boundary=...` | For multipart uploads; let the Mobile networking library generate the boundary. Do not set a bare multipart header manually. |

No Web API client sets a custom `Accept`, app-version, or device header. Do not assume one is required.

### Common response and error handling

The shared Web API client expects the usual envelope:

```json
{
  "success": true,
  "message": "Request completed",
  "data": {},
  "error": null
}
```

For most APIs, response payloads described below are the contents of `data`. Some endpoints differ: push-notification toggle reads `{ "status": boolean }` directly, and support submission checks `success` and `message` at the top level. Several mutations only depend on a successful HTTP status and do not consume a response body.

The Web client surfaces `message`; if `error` is an array of objects it joins their first property values. Non-JSON error bodies become an HTTP status-text message. Its API proxy can also return:

```json
{ "success": false, "message": "Please sign in again." }
```

with HTTP `401`, `502` when the upstream cannot be reached, or `504` on an upstream timeout. The shared client uses a 25-second timeout; the Web proxy allows 20 seconds for most endpoints and 45 seconds for chat endpoints.

**Needs Backend Confirmation:** Apart from the concrete Web proxy errors above and special cases explicitly noted below, this repository does not define backend error schemas or endpoint-specific HTTP status codes. `400`, `401`, `403`, `404`, `409`, `413`, `429`, and `5xx` are reasonable classes for Mobile to handle, but the exact codes and response examples must be confirmed against the backend contract. Treat the following error bodies as the Web client's expected envelope shape, not a guarantee for every endpoint:

```json
{
  "success": false,
  "message": "Human-readable error",
  "data": null,
  "error": null
}
```

### Status labels used in this document

- **Implemented & Used by Web:** A Web workflow invokes the endpoint.
- **Implemented but Not Used by Web:** A route is explicitly surfaced in Web configuration, but no Web workflow calls it.
- **Needs Backend Confirmation:** The Web implementation is incomplete or cannot establish the backend's complete contract.
- **Deprecated / No Longer Used:** Not currently identified as a deprecated backend endpoint. Deprecated Web helper aliases are mentioned where relevant; they reuse active endpoints.

## 2. Authentication APIs

All authentication request bodies below are JSON. Registration and login OTP requests are public; verification returns the bearer token that Mobile uses for subsequent protected requests.

The Web exports deprecated helper aliases `requestOtp` and `verifyOtp`; they dispatch to the active register/login and verify endpoints above. They are not separate API routes.

### API: Request registration OTP

**Purpose:** Starts account registration and sends a verification code to the supplied email or phone identifier.\
**Method:** `POST`\
**Endpoint:** `/auth/register`\
**Authentication:** Not required.\
**Headers:** `Content-Type: application/json`.

**Request body (one variant):**

```json
{ "email": "alex@example.com" }
```

or

```json
{ "phoneNumber": "14155550123" }
```

| Field | Type | Required | Description |
|---|---|---:|---|
| `email` | string | Yes for email flow | Trimmed email address. |
| `phoneNumber` | string | Yes for phone flow | Digits-only phone identifier; Web removes non-digits before sending. |

**Success response:** Web requires a successful envelope but does not use its `data` value.\
**Errors:** Common error envelope. Invalid identifier/duplicate account/rate-limit codes need backend confirmation.\
**Workflow:** Call before `POST /auth/verify-register`. Keep the exact identifier for verification.\
**Mobile notes:** Web email validation requires non-empty, max 254 chars, valid email syntax, local part max 64 chars, and a domain extension of at least two characters. Phone formatting is normalized to digits for the API identifier; country-code and phone validation are performed in the UI helper and should be confirmed against Mobile's shared phone validator.\
**Status:** Implemented & Used by Web.

### API: Request login OTP

**Purpose:** Requests an OTP for a registered account.\
**Method:** `POST`\
**Endpoint:** `/auth/login`\
**Authentication:** Not required.\
**Headers:** `Content-Type: application/json`.

```json
{ "identifier": "alex@example.com" }
```

| Field | Type | Required | Description |
|---|---|---:|---|
| `identifier` | string | Yes | Email, or digits-only phone number. The Web normalizes phone values before calling. |

**Success response:** Successful envelope; Web does not consume data.\
**Errors:** Common error envelope; account lookup and OTP throttling responses need backend confirmation.\
**Workflow:** Call before `POST /auth/verify-login`.\
**Status:** Implemented & Used by Web.

### API: Verify registration OTP

**Purpose:** Verifies the registration code and creates/authenticates the new user.\
**Method:** `POST`\
**Endpoint:** `/auth/verify-register`\
**Authentication:** Not required.\
**Headers:** `Content-Type: application/json`.

```json
{ "identifier": "alex@example.com", "otp": "123456" }
```

| Field | Type | Required | Description |
|---|---|---:|---|
| `identifier` | string | Yes | Same normalized identifier used to request the code. |
| `otp` | string | Yes | Web UI requires exactly six entered digits. |

**Success response — Web expected payload:**

```json
{
  "success": true,
  "message": "Verified",
  "data": {
    "user": {
      "id": "user_123",
      "email": "alex@example.com",
      "profileComplete": false,
      "incompleteProfileStep": 1
    },
    "accessToken": "<JWT>",
    "tokenType": "Bearer",
    "expiresIn": "..."
  },
  "error": null
}
```

`user` is an `AuthUser`; optional Web-consumed fields include `email`, `phoneNumber`, `authProvider`, `profileComplete`, `incompleteProfileStep`, `profileCompletionPercentage`, `hasVisitedIceBreaker`, `hasPlayedIceBreaker`, and `guidedTourCompleted`. The example's exact values and expiry representation are illustrative; only the field names/types are established by the Web client.

**Errors:** Common error envelope; invalid/expired OTP codes need backend confirmation.\
**Workflow:** On success save the access token securely, then route to onboarding step 1 unless the returned user is already complete.\
**Status:** Implemented & Used by Web.

### API: Verify login OTP

**Purpose:** Verifies the sign-in code and returns the authenticated user and access token.\
**Method:** `POST`\
**Endpoint:** `/auth/verify-login`\
**Authentication:** Not required.\
**Headers:** `Content-Type: application/json`.

```json
{ "identifier": "alex@example.com", "otp": "123456" }
```

Fields, response envelope, and token handling are the same as `POST /auth/verify-register`.\
**Errors:** Common error envelope; invalid/expired OTP codes need backend confirmation.\
**Workflow:** Call after `POST /auth/login`; store the returned token securely.\
**Status:** Implemented & Used by Web.

### API: Google sign-in

**Purpose:** Exchanges a Google ID token plus the Web-supplied profile claims for EverBond authentication.\
**Method:** `POST`\
**Endpoint:** `/auth/google`\
**Authentication:** Not required.\
**Headers:** `Content-Type: application/json`.

```json
{
  "idToken": "<Google ID token>",
  "user": {
    "email": "alex@example.com",
    "name": "Alex Example",
    "photo": "https://example.test/avatar.jpg"
  }
}
```

| Field | Type | Required | Description |
|---|---|---:|---|
| `idToken` | string | Yes | Google credential returned by the provider. |
| `user.email` | string | Yes | Email claim; Web rejects a missing email before the API call. |
| `user.name` | string | Yes | Display name; Web falls back to `"Google User"`. |
| `user.photo` | string | Yes in serialized Web body | Photo URL; Web sends an empty string when absent. |

**Success response:** Same `data` structure as OTP verification.\
**Errors:** Common error envelope; token verification/account-linking behavior needs backend confirmation.\
**Workflow:** Obtain the Google provider ID token, call this endpoint, save the returned access token.\
**Mobile notes:** Provider SDK and audience/client ID must be configured for Mobile; use the ID token (not an authorization code) as shown by the Web contract.\
**Status:** Implemented & Used by Web.

### API: Apple sign-in

**Purpose:** Backend exchange for an Apple identity token.\
**Method:** `POST`\
**Endpoint:** `/auth/apple`\
**Authentication:** Not required.\
**Headers:** `Content-Type: application/json`.

```json
{
  "identityToken": "<Apple identity token>",
  "user": {
    "email": "alex@example.com",
    "name": "Alex Example",
    "photo": ""
  }
}
```

The response is modeled like the OTP auth payload. Web code contains a handler but its Apple button is commented out, so this endpoint is **implemented but not currently used by the rendered Web UI**. Verify the current backend Apple contract and provider requirements before enabling it on Mobile.\
**Errors:** Needs Backend Confirmation.\
**Status:** Implemented but Not Used by Web.

### API: Logout

**Purpose:** Invalidates/logs out the current authenticated session.\
**Method:** `POST`\
**Endpoint:** `/auth/logout`\
**Authentication:** Required; bearer token.\
**Headers:** `Authorization`, no request body.

**Success response:** Web only requires a successful response; response data is not used.\
**Errors:** Common error envelope. Web clears its local session in a `finally` block even if this request fails.\
**Workflow:** Call when signing out, then delete the token from Mobile secure storage regardless of the API result.\
**Status:** Implemented & Used by Web.

### API: Phone auth route

**Purpose:** A public path listed in the Web proxy allowlist. The Web phone UI uses `/auth/register` and `/auth/login` with `phoneNumber`/`identifier`; it does **not** call an API path `/auth/phone`.\
**Method / endpoint:** `/auth/phone` is allowlisted; method and body are not established.\
**Authentication / headers / response / errors:** Needs Backend Confirmation.\
**Workflow:** Do not call this route based solely on its allowlist entry; use the active OTP workflow above unless backend confirms otherwise.\
**Status:** Implemented but Not Used by Web; Needs Backend Confirmation.

## 3. Reference Data, Profile, and Onboarding APIs

### API: Get gender, marital status, and religion options

**Purpose:** Loads backend-managed choices used by onboarding and profile editing.\
**Method:** `GET`\
**Endpoints:** `/genders`, `/marital-statuses`, `/religions`\
**Authentication:** Not required.\
**Headers:** No required request headers.

**Success response (each endpoint):**

```json
{
  "success": true,
  "message": "OK",
  "data": [
    { "_id": "option_1", "name": "Example" }
  ],
  "error": null
}
```

Web option type is `{ _id: string, name?: string, option?: string }`. Use returned `_id` in profile mutations; labels are not sent in place of IDs.\
**Errors:** Common error envelope.\
**Workflow:** Fetch options before displaying a selectable field; Web caches reference results for 30 minutes.\
**Status:** Implemented & Used by Web.

### API: Get discovery option list

**Purpose:** Loads discovery-preference choices such as “looking for,” languages, or pets.\
**Method:** `GET`\
**Endpoint:** `/discovery/settings/option?category=<category>`\
**Authentication:** Required; bearer token.\
**Query parameters:**

| Parameter | Type | Required | Values used by Web |
|---|---|---:|---|
| `category` | string | Yes | `lookingFor`, `openTo`, `languages`, `familyPlans`, `loveStyle`, `pets`, `drinking`, `smoking` |

**Success response:**

```json
{
  "success": true,
  "message": "OK",
  "data": { "options": [{ "_id": "option_1", "name": "Example", "option": "Example" }] },
  "error": null
}
```

The Web fetches every category for discovery-settings UI; onboarding step 5 uses `lookingFor`. `RefOption` has `_id` and optional `name`/`option`.\
**Errors:** Common error envelope; accepted categories beyond the observed set need backend confirmation.\
**Workflow:** Use option IDs in discovery settings and onboarding step 5. Web caches options for 30 minutes.\
**Status:** Implemented & Used by Web.

### API: Complete profile step 1 — name, email, birth date, gender

**Purpose:** Saves required identity/profile fields during onboarding.\
**Method:** `POST`\
**Endpoint:** `/profile/complete/step-1`\
**Authentication:** Required; bearer token.\
**Headers:** `Authorization`, `Content-Type: application/json`.

```json
{
  "firstName": "Alex",
  "lastName": "Example",
  "email": "alex@example.com",
  "dob": "05-20-1995",
  "gender": "gender_option_id"
}
```

| Field | Type | Required in Web request | Description |
|---|---|---:|---|
| `firstName` | string | Yes | Trimmed; Web requires at least 2 characters and letters, spaces, hyphens, or apostrophes. |
| `lastName` | string | Yes | Trimmed; Web requires a value and letters, spaces, hyphens, or apostrophes. |
| `email` | string | Yes in onboarding UI; optional in helper type | Verified/valid email. |
| `dob` | string | Yes | Web sends `MM-DD-YYYY`; UI validates a real date and age no greater than 120. Minimum permitted age is not visible in the inspected validator; confirm with backend. |
| `gender` | string | Yes | Gender reference `_id`, not display label. |

**Success response:** `data` is modeled as the updated `AuthUser`; Web reads profile completion and onboarding flags.\
**Errors:** Common error envelope.\
**Workflow:** First onboarding mutation after OTP verification; persist returned user flags and advance to step 2.\
**Status:** Implemented & Used by Web.

### API: Complete profile steps 2–5 — choices

**Purpose:** Saves the user's relationship status, religion, interested gender, and discovery intent.\
**Method:** `POST` for each endpoint; authentication required; JSON body.

| Endpoint | Exact request body | Field meaning |
|---|---|---|
| `/profile/complete/step-2` | `{ "maritalStatus": "<option-id>" }` | Required reference ID from `/marital-statuses`. |
| `/profile/complete/step-3` | `{ "religion": "<option-id>" }` | Required reference ID from `/religions`. |
| `/profile/complete/step-4` | `{ "interestedGender": "<option-id>" }` | Required gender reference ID. |
| `/profile/complete/step-5` | `{ "lookingFor": ["<option-id>"] }` | Required list of discovery option IDs; Web requires one or more selected values. |

**Headers:** `Authorization: Bearer ...`, `Content-Type: application/json`.\
**Success response:** Each returns the updated `AuthUser` in `data`; Web updates local profile-completion fields.\
**Errors:** Common error envelope; accepted IDs/cardinality need backend confirmation.\
**Workflow:** Call sequentially as onboarding advances. The Web loads option lists first and maps labels to IDs.\
**Mobile notes:** Persist the current step based on returned `incompleteProfileStep`/`profileComplete`, rather than assuming all users start at step 1.\
**Status:** Implemented & Used by Web.

### API: Sign Cloudinary upload

**Purpose:** Requests a server-signed upload configuration for an avatar or gallery image.\
**Method:** `POST`\
**Endpoint:** `/profile/cloudinary-sign`\
**Authentication:** Required; bearer token.\
**Headers:** JSON.

```json
{ "purpose": "gallery" }
```

`purpose` is `"gallery"` or `"avatar"`.\
**Success response (`data`):**

```json
{
  "cloudName": "example-cloud",
  "apiKey": "public-api-key",
  "timestamp": 1780000000,
  "signature": "<signature>",
  "folder": "..."
}
```

The Web requires these fields to be present. Do not expose or persist the signature longer than needed.\
**Errors:** Common error envelope; Cloudinary signer limits need backend confirmation.\
**Workflow:** Request a signature, then POST the image to the returned Cloudinary cloud name at `https://api.cloudinary.com/v1_1/{cloudName}/image/upload` as multipart fields `file`, `api_key`, `timestamp`, `signature`, and `folder`. The external Cloudinary response must contain `secure_url` and `public_id`; Web converts it to `{ "url": secure_url, "publicId": public_id, "type": resource_type || "image" }` for EverBond API calls.\
**Mobile notes:** Web compresses profile images locally to at most 2 MiB and 1920 px maximum edge. Web uploads directly to Cloudinary, not through the EverBond API proxy. Cloudinary is an external upload service, not another EverBond endpoint.\
**Status:** Implemented & Used by Web.

### API: Complete profile step 6 — add onboarding photos

**Purpose:** Associates an uploaded Cloudinary image with the new profile.\
**Method:** `POST`\
**Endpoint:** `/profile/complete/step-6`\
**Authentication:** Required; bearer token.\
**Headers:** JSON.

```json
{
  "pictures": [
    {
      "url": "https://res.cloudinary.com/example/image/upload/photo.jpg",
      "publicId": "folder/photo",
      "type": "image"
    }
  ]
}
```

`pictures` is an array containing one Cloudinary reference per Web call. The Web loops through selected images and calls this endpoint once for each; setup UI has six slots and requires at least one image. Each selected file must be an image.\
**Success response:** `data` is modeled as updated `AuthUser`.\
**Errors:** Common error envelope; maximum count, file constraints, and duplicate behavior require backend confirmation.\
**Workflow:** Sign/upload each image first, then post its metadata here.\
**Status:** Implemented & Used by Web.

### API: Complete profile step 7 — save location

**Purpose:** Saves the user's location coordinates during onboarding.\
**Method:** `POST`\
**Endpoint:** `/profile/complete/step-7`\
**Authentication:** Required; bearer token.\
**Headers:** JSON.

```json
{ "longitude": "-122.4194", "latitude": "37.7749" }
```

Both fields are sent as strings by Web, even though its helper receives numeric coordinates.\
**Success response:** `data` is modeled as updated `AuthUser`.\
**Errors:** Common error envelope.\
**Workflow:** Request device location permission, obtain coordinates, then call this endpoint. Web reports unsupported/denied location permission in the UI.\
**Mobile notes:** Ask for OS location permission only when needed and handle denied/restricted states before submitting.\
**Status:** Implemented & Used by Web.

### API: Get current user's profile

**Purpose:** Loads the signed-in user's profile, completion state, preferences, photos, and push setting.\
**Method:** `GET`\
**Endpoint:** `/profile/get`\
**Authentication:** Required; bearer token.\
**Query parameters:** Optional `_cb` string cache-buster; Web only adds it after profile/photo updates. It has no business meaning.

**Success response (`data`, Web `UserProfile` shape):**

```json
{
  "id": "user_123",
  "firstName": "Alex",
  "lastName": "Example",
  "email": "alex@example.com",
  "phoneNumber": "14155550123",
  "dob": "05-20-1995",
  "age": 31,
  "gender": { "_id": "g1", "name": "..." },
  "maritalStatus": { "_id": "m1", "name": "..." },
  "religion": { "_id": "r1", "name": "..." },
  "location": { "type": "...", "coordinates": [-122.4194, 37.7749] },
  "pictures": [{ "id": "pic1", "url": "https://...", "publicId": "...", "type": "image" }],
  "profilePicture": { "url": "https://..." },
  "isPremium": false,
  "discoverySettings": {
    "lookingFor": [{ "_id": "o1", "option": "..." }],
    "interestedGender": { "_id": "g1", "name": "..." },
    "discoveryRadius": 25
  },
  "profileComplete": true,
  "incompleteProfileStep": 0,
  "profileCompletionPercentage": 100,
  "pushNotificationsEnabled": true,
  "hasVisitedIceBreaker": false,
  "hasPlayedIceBreaker": false,
  "guidedTourCompleted": false
}
```

Fields shown are Web type properties; most are optional. `pictures` entries may use `id` or `_id`; `NamedRef` may be either a string or `{ _id?, name? }`.\
**Errors:** Common error envelope; Web raises a local 404 if `data` is null.\
**Workflow:** Used after login, profile editing, uploads, and profile screen load.\
**Status:** Implemented & Used by Web.

### API: Update basic profile fields or append gallery photos

**Purpose:** Updates profile name/date-of-birth/gender or appends picture metadata. Both operations use the same endpoint.\
**Method:** `PUT`\
**Endpoint:** `/profile/update`\
**Authentication:** Required; bearer token.\
**Headers / request body:** Two observed request forms:

Basic profile edit uses `multipart/form-data` fields:

| Field | Type | Required by Web operation | Description |
|---|---|---:|---|
| `firstName` | string | Yes | Trimmed first name. |
| `lastName` | string | Yes | Trimmed last name. |
| `dob` | string | Yes | Web's `MM-DD-YYYY` format. |
| `gender` | string | Yes | Gender reference ID. |

Gallery append uses JSON:

```json
{
  "pictures": [
    { "url": "https://...", "publicId": "folder/photo", "type": "image" }
  ]
}
```

**Success response:** Web accepts a legacy HTTP `200` response containing a message matching “profile updated successfully” even if it omits `success: true`. It then calls `GET /profile/get` to refresh state.\
**Errors:** Common error envelope. HTTP `413` is rendered as an image-too-large message.\
**Workflow:** For gallery append, upload each image to Cloudinary first; Web sends one `pictures` array entry per `PUT`, then refetches the profile (including retries after stale reads).\
**Mobile notes:** Multipart profile update and JSON gallery update are intentionally distinct forms against the same path. Backend should confirm whether both content types remain supported.\
**Status:** Implemented & Used by Web.

### API: Set main profile picture

**Purpose:** Sets the user's primary avatar after upload.\
**Method:** `POST`\
**Endpoint:** `/profile/profile-picture`\
**Authentication:** Required; bearer token.\
**Headers:** JSON.

```json
{
  "profilePicture": {
    "url": "https://res.cloudinary.com/example/image/upload/avatar.jpg",
    "publicId": "folder/avatar",
    "type": "image"
  }
}
```

**Success response:** `data` may be a `UserProfile`; if missing, Web calls `GET /profile/get`.\
**Errors:** Common error envelope.\
**Workflow:** First sign and upload with purpose `"avatar"` to Cloudinary, then submit the returned metadata.\
**Status:** Implemented & Used by Web.

### API: Delete a gallery picture

**Purpose:** Removes one profile gallery image.\
**Method:** `DELETE`\
**Endpoint:** `/profile/picture/{pictureId}`\
**Authentication:** Required; bearer token.\
**Path parameters:** `pictureId` string, required; picture identifier from profile `pictures[].id` or `pictures[]._id`.\
**Request body:** None.\
**Success response:** Web ignores mutation data and refetches `/profile/get`.\
**Errors:** Common error envelope; missing/foreign picture behavior needs backend confirmation.\
**Status:** Implemented & Used by Web.

### API: Delete account

**Purpose:** Requests account deletion.\
**Method:** `DELETE`\
**Endpoint:** `/profile/delete-profile`\
**Authentication:** Required; bearer token.\
**Request body:** None.\
**Success handling:** Web accepts `data.success === true`, a successful response whose message matches “account deleted successfully,” or HTTP `403` with exact message `"Your account is deleted. Please contact an administrator."` as an already-deleted success. This endpoint has a legacy non-envelope response behavior.\
**Errors:** Other non-2xx responses are raised using `message`; the exact backend error shape needs confirmation.\
**Workflow:** After a successful/recognized already-deleted response, Web returns to the home screen and tells the user the account was deleted.\
**Status:** Implemented & Used by Web.

### API: Guided-tour completion and reset

**Purpose:** Saves whether the current user completed the Web first-time tour.\
**Methods / endpoints:** `PATCH /profile/guided-tour/complete`; `PATCH /profile/guided-tour/reset`.\
**Authentication:** Required; bearer token.\
**Request body:** None.\
**Success response:** `data` modeled as `{ "guidedTourCompleted": boolean }`; Web sets local state to `true` on complete and `false` on reset.\
**Errors:** Common error envelope.\
**Mobile notes:** These are Web guided-tour state APIs; Mobile only needs them if it uses this same user preference.\
**Status:** Implemented & Used by Web.

### API: Application info and legal documents

**Purpose:** These paths are exposed as public in the Web proxy configuration, and `application-info` also appears in the Web endpoint constants. No Web workflow in this repository calls them. Legal paths include `/legals` and `/legals/{id}`.\
**Method, query/body, response, errors:** Not established by Web; do not infer methods or schemas.\
**Authentication:** Public according to the Web proxy allowlist.\
**Workflow / Mobile notes:** No Mobile dependency can be derived from current Web use. Ask backend for the intended contract before implementation.\
**Status:** Needs Backend Confirmation; surfaced in Web configuration but not called by Web.

## 4. Discovery, Preferences, Likes, and User Profiles

### API: Get and save discovery settings

**Purpose:** Reads and updates age/radius/gender/options used to filter discovery.\
**Authentication:** Required; bearer token.

**Get — `GET /discovery/settings`**\
**Request:** No body.\
**Success response (`data`):**

```json
{
  "discoverySetting": {
    "_id": "setting_123",
    "ageRange": 30,
    "discoveryRadius": 25,
    "interestedGender": { "_id": "g1", "name": "..." },
    "lookingFor": [{ "_id": "o1", "option": "..." }],
    "openTo": [],
    "languages": [],
    "familyPlans": [],
    "loveStyle": [],
    "pets": [],
    "drinking": [],
    "smoking": []
  }
}
```

Web treats HTTP `404` as “no settings yet” and returns `null`; other errors propagate.

**Save — `POST /discovery/settings`**\
**Headers:** JSON.

```json
{
  "discoveryRadius": 25,
  "ageRange": 30,
  "interestedGender": "gender_option_id",
  "options": {
    "lookingFor": ["option_id"],
    "languages": ["option_id"]
  }
}
```

All fields are optional in the Web request type. `options` maps category names to arrays of option IDs. Success response is modeled as `data.settings` containing a `DiscoverySettingRecord`.\
**Errors:** Common error envelope; supported partial-update semantics and numeric bounds need backend confirmation.\
**Workflow:** Load settings/options, save selected values, then refresh/invalidate the Web's 60-second settings cache.\
**Status:** Implemented & Used by Web.

### API: Search discovery users

**Purpose:** Returns people for the Discover user feed.\
**Method:** `GET`\
**Endpoint:** `/discovery/search-users`\
**Authentication:** Required; bearer token.

| Query parameter | Type | Required | Description |
|---|---|---:|---|
| `page` | number | Optional | Page requested by Web. |
| `limit` | number | Optional | Page size requested by Web. |
| `search` | string | Optional | Search text. |

**Success response (`data`):**

```json
{
  "users": [
    {
      "_id": "user_456",
      "id": "user_456",
      "firstName": "Sam",
      "lastName": "Example",
      "fullName": "Sam Example",
      "age": 29,
      "matchPercentage": 92,
      "distance": 4.5,
      "location": "Nearby (< 5 km)",
      "interests": ["Coffee", "Travel", "Dogs"],
      "profilePicture": { "url": "https://..." },
      "pictures": [{ "url": "https://..." }],
      "gender": { "_id": "g1", "name": "Woman" },
      "maritalStatus": { "name": "Single" }
    }
  ],
  "priority": 1,
  "pagination": {
    "total": 48,
    "page": 1,
    "currentPage": 1,
    "limit": 20,
    "totalPages": 3,
    "hasNextPage": true
  }
}
```

Only `users` is required by the Web response type; most user fields and pagination are optional.\
**Errors:** Common error envelope.\
**Workflow:** Load for Discover; submit a selected user's action to `/interaction`.\
**Sorting & Match Percentage:** The feed is deterministically sorted by `matchPercentage` descending (100% down to 0%). Each user includes a consistent `matchPercentage` (whole number 0-100) reflecting relationship goals, discovery preferences, age alignment, and geographic proximity.\
**Status:** Implemented & Used by Web.

### API: Create an interaction (crush, reject, favorite)

**Purpose:** Records the current user's interaction with another user, optionally in an event context.\
**Method:** `POST`\
**Endpoint:** `/interaction?interactionType={type}`\
**Authentication:** Required; bearer token.

| Query parameter | Type | Required | Allowed values |
|---|---|---:|---|
| `interactionType` | string | Yes | `crush`, `reject`, `favorite` |

**Request body:**

```json
{ "toUserId": "user_456" }
```

When called for an event, Web adds `"eventId": "event_123"`.

| Field | Type | Required | Description |
|---|---|---:|---|
| `toUserId` | string | Yes | Target user's ID. |
| `eventId` | string | Optional | Event context for an interaction originating from event matches. |

**Success response:** Web only requires successful status; response data is unused.\
**Errors:** Common error envelope; repeated interactions, match creation, and event eligibility need backend confirmation.\
**Workflow:** A mutual crush unlocks a chat per the Web UI's user-facing workflow.\
**Status:** Implemented & Used by Web.

### API: List users you crushed / favorited / who crushed you

**Purpose:** Supports Likes, Favorites/Standouts, and incoming-like views. These use the same list response structure.

| Feature | Method and endpoint | Required query |
|---|---|---|
| My crushes | `GET /interaction?interactionType=crush` | `interactionType=crush` |
| Favorites / standouts | `GET /interaction?interactionType=favorite` | `interactionType=favorite` |
| People who crushed me | `GET /interaction/crush-on-me` | None |

All require bearer authentication. Each supports optional `page` number, `limit` number, and `search` string.\
**Success response (`data`):**

```json
{
  "users": [{ "_id": "user_456", "fullName": "Sam Example" }],
  "pagination": {
    "currentPage": 1,
    "totalPages": 1,
    "totalUsers": 1,
    "limit": 50,
    "hasNextPage": false,
    "hasPrevPage": false
  }
}
```

The listed `DiscoveryUser` fields are optional except `_id`; pagination is optional.\
**Errors:** Common error envelope. Web's sidebar/count helper catches count-fetch errors and displays `0`; full list workflows surface load errors.\
**Workflow:** Used by likes screen, Discover state, and profile interaction-state calculation.\
**Mobile notes:** Do not infer missing total counts from one page. Use pagination metadata to load subsequent pages.\
**Status:** Implemented & Used by Web.

### API: Get another user's profile

**Purpose:** Loads the profile and selected discovery preference details for a viewed user.\
**Method:** `GET`\
**Endpoint:** `/user/{userId}`\
**Authentication:** Required; bearer token.\
**Path parameter:** `userId` string, required; Web URL-encodes it.\
**Success response (`data`):**

```json
{
  "user": {
    "_id": "user_456",
    "id": "user_456",
    "firstName": "Sam",
    "lastName": "Example",
    "pictures": [{ "id": "pic_1", "url": "https://..." }]
  },
  "discoverySetting": {
    "lookingFor": [{ "_id": "o1", "option": "..." }],
    "interestedGender": { "_id": "g1", "name": "..." }
  }
}
```

The `user` field is required by Web; `discoverySetting` is optional/null.\
**Errors:** Common error envelope; Web throws a local 404 when `data.user` is missing.\
**Workflow:** Used alongside the crush lists when opening a user profile.\
**Status:** Implemented & Used by Web.

## 5. Chat, E2EE, and Realtime APIs

### API: List chat matches

**Purpose:** Loads mutual-match chats and the chat IDs needed for realtime message subscriptions.\
**Method:** `GET`\
**Endpoint:** `/chat`\
**Authentication:** Required; bearer token.

Optional query parameters: `page` number, `limit` number, and `search` string.

**Success response (`data`):**

```json
{
  "users": [
    {
      "_id": "user_456",
      "id": "user_456",
      "fullName": "Sam Example",
      "chatId": "chat_123",
      "profilePicture": { "url": "https://..." },
      "e2eePublicKey": "<serialized key or null>",
      "e2eeKeyId": "key-id",
      "e2eePublicKeyHistory": [],
      "lastMessage": {
        "text": "Hello",
        "type": "text",
        "timestamp": 1780000000000
      }
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 1,
    "totalUsers": 1,
    "limit": 30,
    "hasNextPage": false,
    "hasPrevPage": false
  }
}
```

Web models `users` and optional pagination; user identity, chat ID, image, key history, and last-message fields are optional in the type. `lastMessage.type` may be `text`, `image`, or `e2ee`.\
**Errors:** Common error envelope.\
**Workflow:** Fetch before subscribing to each `chats/{chatId}/messages` realtime path.\
**Mobile notes:** Web uses 30 records for unread-chat subscriptions, 8 for one Discover preview, and user-selected pagination/search in chat list. These are call-site choices, not guaranteed server defaults.
**Status:** Implemented & Used by Web.

### Realtime API: Firebase Realtime Database chat messages

**Purpose:** Web chat messages are read/written in Firebase RTDB, not via a REST message endpoint.\
**Provider:** Firebase Realtime Database configured by Mobile's Firebase project/environment.\
**Path:** `chats/{chatId}/messages`\
**Authentication:** Web initializes Firebase and reads/writes the RTDB directly; the exact Mobile Firebase authentication and security-rule requirements are **Needs Backend Confirmation**. Do not treat the EverBond bearer token as sufficient Firebase authorization without confirming rules.

**Legacy/plain text entry written by Web:**

```json
{
  "text": "Hello",
  "type": "text",
  "senderId": "user_123",
  "timestamp": 1780000000000
}
```

**Legacy/plain image entry:**

```json
{
  "text": "",
  "imageUrl": "https://...",
  "type": "image",
  "senderId": "user_123",
  "timestamp": 1780000000000
}
```

Messages are appended with Firebase `push`, observed through realtime value listeners, and sorted by `timestamp` in the Web UI. Reading is not paginated by the Web hook.\
**E2EE envelope written when E2EE is enabled:**

```json
{
  "v": 2,
  "alg": "A256GCM",
  "type": "e2ee",
  "senderId": "user_123",
  "timestamp": 1780000000000,
  "iv": "<base64>",
  "ct": "<base64>",
  "peerKid": "<key-id>",
  "senderKid": "<key-id>"
}
```

`v` can be `1` or `2`; `peerKid` and `senderKid` are optional for older envelopes. The encrypted body is either `{ "t": "text", "text": "..." }` or an encrypted-image payload. The Web uses ECDH-derived chat keys and AES-GCM; encryption happens on-device.\
**Workflow:** Fetch `/chat`, obtain peer keys as required, sync local E2EE identity if enabled, then observe/push message entries in RTDB. Unsubscribe on chat switch/unmount.\
**Mobile notes:** Preserve existing message formats and encryption compatibility. Do not send chat text through an invented REST endpoint. Confirm Firebase app credentials/auth rules and backward-compatible decryption with backend/mobile owners.
**Status:** Implemented & Used by Web.

### Realtime API: Firebase presence

**Purpose:** Publishes online status and observes other users' online status.\
**Provider/path:** Firebase RTDB `presence/{userId}`.\
**Value written by Web:** `{ "online": true|false, "lastSeen": <epoch milliseconds> }`.\
**Authentication:** Same Firebase caveat as chat; rule requirements need backend confirmation.

Web publishes on connection and visibility changes, writes an offline value on disconnect, and heartbeats every 45 seconds while visible. It considers a user online when `online` is true and `lastSeen` is less than five minutes old; a missing/zero `lastSeen` with `online: true` is treated as online.\
**Mobile notes:** Use RTDB listeners and equivalent app foreground/background lifecycle handling; do not assume a REST presence endpoint.\
**Status:** Implemented & Used by Web.

### API: Upload regular chat image

**Purpose:** Uploads a chat image and returns a URL to place in a Firebase message.\
**Method:** `POST`\
**Endpoint:** `/chat/media`\
**Authentication:** Required; bearer token.\
**Content type:** `multipart/form-data`.

| Part | Type | Required | Description |
|---|---|---:|---|
| `chatId` | string | Yes | Destination chat ID from `/chat`. |
| `image` | file | Yes | Compressed chat image. |

**Success response (`data`):** `{ "url": "https://...", "publicId": "..." }`. Web requires `url`.\
**Errors:** Common error envelope; upload size/type limits need backend confirmation.\
**Workflow:** Upload first, then append Firebase `image` message with returned URL.\
**Mobile notes:** Let the networking library set the multipart boundary. Web compresses before upload; exact chat compression dimensions/size are not specified in the API helper.\
**Status:** Implemented & Used by Web.

### API: Upload encrypted chat image ciphertext

**Purpose:** Uploads already-encrypted image bytes for E2EE chat.\
**Method:** `POST`\
**Endpoint:** `/chat/media-cipher`\
**Authentication:** Required; bearer token.\
**Content type:** `multipart/form-data`.

| Part | Type | Required | Description |
|---|---|---:|---|
| `chatId` | string | Yes | Destination chat ID. |
| `image` | binary file | Yes | Ciphertext blob; Web names the file `message.bin`. |

**Success response (`data`):** `{ "url": "https://...", "publicId": "..." }`.\
**Workflow:** Encrypt image bytes locally, upload ciphertext, then include the returned URL/public ID and locally held key/IV in the encrypted image body written to Firebase.\
**Mobile notes:** Do not upload plaintext to this endpoint. Web uses AES-GCM with a random 32-byte key and 12-byte IV for image bytes.\
**Errors:** Common error envelope; server retention/size constraints need backend confirmation.\
**Status:** Implemented & Used by Web when E2EE image messaging is enabled.

### APIs: E2EE identity lifecycle

All require bearer authentication.

| Purpose | Method / endpoint | Request body | Web-expected response |
|---|---|---|---|
| Publish/rotate public key | `PUT /profile/e2ee-key` | `{ "publicKey": <JWK>, "keyId": "<optional-id>" }` | Web does not inspect response data. |
| Fetch identity and backup state | `GET /profile/e2ee-identity` | None | `data` includes required `backupSecret`; optional `keyId`, `e2eePublicKey`, `history[]`, and `backup`. |
| Store encrypted identity backup | `PUT /profile/e2ee-identity-backup` | `{ "backup": { "v": 1, "keyId": "...", "publicKey": "...", "iv": "...", "ct": "..." } }` | Web does not inspect response data. |
| Reset remote identity | `POST /profile/e2ee-identity/reset` | None | Web does not inspect response data. |

`history[]` entries may contain `keyId`, `publicKey`, and `retiredAt`. The backup object fields are all serialized strings except numeric `v: 1`.\
**Backup Derivation & Encryption Format (Aligned with Web):**
1. HKDF-SHA256 from `backupSecret` (decoded 32-byte raw): `salt = "everbond-e2ee-backup-salt-v1"`, `info = "everbond-identity-backup-v1"`, key length = 256 bits for AES-256-GCM.
2. AES-256-GCM encryption with 12-byte random IV (`iv` base64).
3. Plaintext: JSON string of `{ current: { keyId, publicJwk, privateJwk }, history: [...] }`.
4. Ciphertext `ct`: Base64 of `(ciphertext || 16-byte authentication tag)`.\
**Errors:** Common error envelope; key rotation, recovery, and backup-secret security semantics need backend confirmation. Attempting to overwrite an active registered key without backup returns `409 Conflict`.\
**Workflow:** When E2EE is enabled, Web obtains/syncs identity before encrypting and publishes public key material; backup/reset are separate lifecycle operations.\
**Mobile notes:** Private keys and backup secrets must be protected using platform-secure storage. Never upload raw private keys; Web sends a public JWK and encrypted backup only. When generating a key, Mobile must upload both `PUT /profile/e2ee-key` and `PUT /profile/e2ee-identity-backup`.\
**Status:** Implemented & Used by Web E2EE workflow.

### API: AI date suggestions

**Purpose:** Loads date/conversation/playlist/outfit suggestions for a matched user.\
**Method:** `GET`\
**Endpoint:** `/ai-suggestions/match/{matchedUserId}`\
**Authentication:** Required; bearer token.

| Parameter | Type | Required | Description |
|---|---|---:|---|
| Path `matchedUserId` | string | Yes | Other user's ID. |
| Query `weatherCategory` | string | Optional | Weather category; Web helper supports it but current chat screen call omits it. |

**Success response (`data`, Web model):**

```json
{
  "users": {
    "user1": { "id": "user_123", "name": "Alex", "location": "..." },
    "user2": { "id": "user_456", "name": "Sam", "location": "..." }
  },
  "locationProximity": "...",
  "weather": { "category": "...", "description": "..." },
  "suggestions": {
    "dateIdeas": [{ "theme": "...", "description": "...", "why": "..." }],
    "conversationTopics": ["..."],
    "playlistThemes": [{ "theme": "...", "description": "..." }],
    "outfitSuggestions": [{ "occasion": "...", "suggestion": "...", "vibe": "..." }],
    "overallVibe": "..."
  },
  "metadata": { "generatedAt": "...", "tokensUsed": 0 }
}
```

All response properties are optional in the Web type.\
**Errors:** Common error envelope.\
**Workflow:** Called from an active chat with the selected match's user ID.\
**Status:** Implemented & Used by Web.

## 6. Events APIs

All event endpoints require bearer authentication. Event response properties below mirror the Web types: event fields include `id`, `name`, `description`, `category`, ISO `startsAt`, `location`, `city`, `state`, `coverImage`, optional `eventLink`, `distanceMiles`, counts, and optional `myStatus`. Categories used are `Concert`, `Party`, `Social Gathering`, `Show`, `Networking Event`, `Sports`, and `Food & Drink`.

### API: List events

**Method:** `GET` — **Endpoint:** `/events`\
**Query parameters:** `search` string; `category` (one category above; Web omits `"all"`); `dateFilter` (`today`, `week`, `month`; `"all"` is a UI selection omitted from the request); `distanceFilter` (`5`, `10`, `25`; `"all"` is a UI selection omitted from the request); `onlyMy` boolean serialized as `"true"` when true; `page` and `limit` numbers. All optional.\
**Success response (`data`):**

```json
{
  "events": [
    {
      "id": "event_123",
      "name": "Example event",
      "description": "...",
      "category": "Concert",
      "startsAt": "2026-10-06T18:00:00.000Z",
      "location": "...",
      "city": "...",
      "state": "...",
      "coverImage": "https://...",
      "distanceMiles": 4,
      "interestedCount": 12,
      "goingCount": 20,
      "myStatus": "interested"
    }
  ],
  "locationLabel": "...",
  "pagination": { "total": 1, "page": 1, "limit": 20, "pages": 1 }
}
```

**Errors:** Common error envelope.\
**Workflow/mobile notes:** Web sends filters and pagination, but does not specify defaults/sort order. Use server pagination; response may include a location label.
**Status:** Implemented & Used by Web.

### API: Get event details

**Method:** `GET` — **Endpoint:** `/events/{eventId}`\
**Path parameter:** `eventId` string, required.\
**Body:** None.\
**Success response:** `data: { "event": <EverBondEvent> }`.\
**Errors:** Common error envelope; Web handles absent event as null.\
**Workflow:** Called when opening event details and again after participation update.\
**Status:** Implemented & Used by Web.

### API: Set event participation

**Method:** `PATCH` — **Endpoint:** `/events/{eventId}/participation`\
**Path parameter:** `eventId` string, required.\
**Body:** `{ "status": "interested" }`, where status is `interested`, `going`, or `not_interested`.\
**Success response:** `data: { "status": "interested" | "going" | "not_interested" | null }`.\
**Errors:** Common error envelope; transition/eligibility rules need backend confirmation.\
**Workflow:** Called when user changes event attendance; Web refreshes the event afterward.\
**Status:** Implemented & Used by Web.

### API: Get my event participation

**Method:** `GET` — **Endpoint:** `/events/participation/me`\
**Body/query:** None.\
**Success response:** `data: { "participation": { "<eventId>": "going" } }`; values use participation status enum.\
**Errors:** Common error envelope.\
**Workflow:** Hydrates the user's event participation map.\
**Status:** Implemented & Used by Web.

### API: Get event attendees or recommendations

**Method:** `GET` — **Endpoint:** `/events/{eventId}/attendees`\
**Path parameter:** `eventId` string, required.\
**Query:** Optional `status`: `going`, `interested`, or `recommended`.\
**Success response:** `data: { "attendees": [ { "id": "...", "eventId": "...", "firstName": "...", "age": 29, "distanceMiles": 4, "image": "https://...", "status": "going", "mutualInterests": [], "matchScore": 0, "recommended": false, "connected": false } ] }`.\
**Errors:** Common error envelope.\
**Workflow:** The event detail and event-match screens call this endpoint. Web submits `going` for event details and the selected tab value in matches.\
**Status:** Implemented & Used by Web.

### API: Get a user's event profile

**Method:** `GET` — **Endpoint:** `/events/users/{userId}/profile`\
**Path parameter:** `userId` string, required.\
**Success response (`data`):** `{ "upcoming": [<EverBondEvent>], "past": [<EverBondEvent>], "hidden": false }`; `hidden` is optional.\
**Errors:** Common error envelope.\
**Workflow:** Used by profile event section.\
**Status:** Implemented & Used by Web.

### API: Get/update event privacy

**Get:** `GET /events/privacy/settings` (no body).\
**Update:** `PATCH /events/privacy/settings` with a partial JSON object:

```json
{ "publicParticipation": false, "showInEventMatch": true }
```

Each field is boolean; update accepts `Partial<EventPrivacySettings>` in Web, so either may be omitted.\
**Success response (`data`):** `{ "publicParticipation": true, "showInEventMatch": true }`. Web has a fallback default with both values true if data is absent.\
**Errors:** Common error envelope.\
**Workflow:** Load when initializing participation state; PATCH when the user changes privacy settings.\
**Mobile notes:** Confirm server defaults if no data exists; Web's fallback is UI behavior, not proof of backend defaults.\
**Status:** Implemented & Used by Web.

## 7. Notifications and Push Settings

### API: List notifications

**Purpose:** Loads persistent backend notifications.\
**Method:** `GET` — **Endpoint:** `/notification`\
**Authentication:** Required; bearer token.\
**Optional query:** `page` number, `limit` number, `readStatus` boolean (`true` or `false` serialized as text).

**Success response (`data`):**

```json
{
  "notifications": [
    {
      "_id": "notification_123",
      "message": "You have a new match",
      "eventType": "MATCH",
      "data": { "fromUserId": "user_456", "chatId": "chat_123" },
      "isRead": false,
      "createdAt": "2026-10-06T12:00:00.000Z"
    }
  ],
  "pagination": { "page": 1, "limit": 10, "total": 1, "pages": 1 }
}
```

Web normalizes that pagination to `{ currentPage, totalPages, total, limit, hasNextPage }`. Notification event types modeled by Web: `NEW_MESSAGE`, `CRUSH`, `FAVORITE`, `REJECT`, `MATCH`, `EVENT_NEARBY`, `EVENT_APPROACHING`, `EVENT_UPDATED`, `EVENT_MATCH`, `EVENT_CONNECTION`. `data` may contain user/chat/event IDs, event name, user profile, or deeplink. `isRead` and `readStatus` both appear in the Web type.\
**Errors:** Common error envelope.\
**Workflow:** Load pages for notification screen. Web's unread badge obtains count by requesting page 1, limit 1, `readStatus=false`, then reads normalized total; its badge helper falls back to zero if that call fails.\
**Mobile notes:** Paginate via returned counts; do not assume live updates from this REST list. Message unread activity is Firebase-backed (see chat realtime API).
**Status:** Implemented & Used by Web.

### API: Mark notifications read

**Method:** `PATCH` — **Endpoint:** `/notification/read`\
**Authentication:** Required; bearer token.\
**Body:** `{ "notificationIds": ["notification_123"] }`; array of notification ID strings.\
**Success response:** Web does not inspect response data.\
**Errors:** Common error envelope.\
**Workflow:** Call after selecting/reading notification(s); reload or update local read state after success.\
**Status:** Implemented & Used by Web.

### API: Delete notifications

**Method:** `DELETE` — **Endpoint:** `/notification`\
**Authentication:** Required; bearer token.\
**Body:** `{ "notificationIds": ["notification_123"] }`.\
**Success response:** Web does not inspect response data.\
**Errors:** Common error envelope.\
**Workflow:** Called for individual delete and clear-all actions; Web confirms clear-all with the user.\
**Status:** Implemented & Used by Web.

### API: Toggle push-notification setting

**Method:** `PATCH` — **Endpoint:** `/settings/push-notifications`\
**Authentication:** Required; bearer token.\
**Headers/body:** JSON `{}`. The endpoint toggles the current value; Web does not send a target boolean.\
**Success response:** Direct JSON, not the common envelope:

```json
{ "status": true, "message": "..." }
```

Web reads `status` as the new enabled state.\
**Errors:** Non-2xx is converted to the common message handling; `401` also invalidates Web session state.\
**Workflow:** Read initial `pushNotificationsEnabled` from `GET /profile/get`, then call only when the user toggles.\
**Mobile notes:** This backend preference is distinct from requesting OS push permission or registering a device token. Web code does not call an FCM/APNs registration API. Whether Mobile push-token registration exists needs backend confirmation; obtain OS permission separately and do not invent an endpoint.\
**Status:** Implemented & Used by Web.

## 8. Subscription APIs

All endpoints below are called with bearer authentication. Currency fields modeled by Web support `usd`, `gbp`, and `eur`.

### API: Get Stripe configuration

**Method:** `GET` — **Endpoint:** `/subscription-plan/stripe-config`\
**Success response (`data`):** `{ "publishableKey": "pk_..." }`.\
**Errors:** Common error envelope.\
**Workflow:** Load before Stripe checkout.\
**Status:** Implemented & Used by Web.

### API: List subscription plans

**Method:** `GET` — **Endpoint:** `/subscription-plan`\
**Success response (`data`):** Array of plans:

```json
[
  {
    "_id": "plan_123",
    "planName": "Premium",
    "price": 9.99,
    "pricesByCurrency": { "usd": 9.99, "gbp": 7.99, "eur": 8.99 },
    "billingCycle": "monthly",
    "planType": "paid",
    "features": [{ "messaging": true }],
    "stripePriceIds": { "usd": "price_...", "gbp": "price_...", "eur": "price_..." },
    "isActive": true
  }
]
```

Web plan fields: `_id`, `planName`, `price`, optional currency price map, `billingCycle`, `planType`, optional `features`, legacy `stripePriceId`, currency-specific `stripePriceIds`, `isActive`. `billingCycle` and `planType` accept arbitrary strings in addition to known values (`monthly`/`annual`/`none`; `free`/`paid`).\
**Errors:** Common error envelope.\
**Status:** Implemented & Used by Web.

### API: Get current subscription

**Method:** `GET` — **Endpoint:** `/subscription-plan/current`\
**Success response (`data`):** `CurrentSubscription | null`, with optional `planName`, `status`, period/payment dates and status, `stripePlanId`, nested `plan.planType`/`plan.planName`, and `planType`.\
**Errors:** Common error envelope.\
**Workflow:** Load with plans to display current entitlement/checkout state.\
**Status:** Implemented & Used by Web.

### API: Upgrade subscription

**Method:** `POST` — **Endpoint:** `/subscription-plan/upgrade`\
**Headers:** JSON.\
**Request body:**

```json
{
  "newPlanId": "plan_123",
  "paymentMethodId": "pm_123",
  "countryCode": "US"
}
```

| Field | Type | Required by Web | Description |
|---|---|---:|---|
| `newPlanId` | string | Yes | Selected plan ID. |
| `paymentMethodId` | string | Yes | Stripe payment method ID created by checkout UI. |
| `countryCode` | string | Sent by Web | ISO 3166-1 alpha-2 country code; defaults to `"US"` if missing. Used for currency selection. |

**Success response (`data`):** Optional `subscriptionId`, `planName`, `status`, `clientSecret`, `stripePlanId`.\
**Errors:** Common error envelope; payment failure/error codes need backend confirmation.\
**Workflow:** Fetch plans and Stripe config, collect payment method via Stripe SDK, then call upgrade. Web's Stripe Elements/React UI is web-specific; Mobile needs Stripe's supported native SDK while preserving these backend fields.\
**Status:** Implemented & Used by Web.

### API: Cancel subscription

**Method:** `POST` — **Endpoint:** `/subscription-plan/cancel`\
**Authentication:** Required; bearer token.\
**Body:** None.\
**Success response:** Web only requires successful status.\
**Errors:** Common error envelope; immediate vs end-of-period cancellation behavior needs backend confirmation.\
**Workflow:** Called from premium settings after user confirmation; refresh subscription state afterward.\
**Status:** Implemented & Used by Web.

## 9. Ice-Breaker APIs

All require bearer authentication.

### API: Get random ice-breaker set

**Method:** `GET` — **Endpoint:** `/ice-breaker/random`\
**Success response (`data`):**

```json
{
  "_id": "set_123",
  "set": "...",
  "questions": [
    {
      "_id": "question_1",
      "category": "...",
      "question": "Example question?",
      "options": [
        { "_id": "answer_1", "option": "Example", "optionReferralId": "ref_1" }
      ]
    }
  ]
}
```

Web requires `_id` on the set; question `category` and set `set` are optional.\
**Errors:** Common error envelope; Web treats a missing set ID as not found.\
**Workflow:** Fetch when presenting the game, then submit selected answers. Web displays at most three questions.\
**Status:** Implemented & Used by Web.

### API: Submit ice-breaker answers

**Method:** `POST` — **Endpoint:** `/ice-breaker/play`\
**Request body:**

```json
{
  "setId": "set_123",
  "questions": [
    { "questionId": "question_1", "optionReferralId": "ref_1" }
  ]
}
```

`questions` is an array of answer records; Web's body type requires all three field types as strings.\
**Success response:** Web only requires a successful response; it marks `hasVisitedIceBreaker` and `hasPlayedIceBreaker` true locally.\
**Errors:** Common error envelope; answer count and duplicate-submission rules need backend confirmation.\
**Workflow:** Send selected option referral IDs from the fetched question set.\
**Status:** Implemented & Used by Web.

### API: Dismiss ice-breaker

**Method:** `PATCH` — **Endpoint:** `/ice-breaker/dismiss`\
**Request body:** None.\
**Success response:** Web only requires successful status; locally sets `hasVisitedIceBreaker=true`.\
**Errors:** Common error envelope.\
**Workflow:** Use when a first-time user dismisses without playing.\
**Status:** Implemented & Used by Web.

## 10. Support API

### API: Submit support query

**Purpose:** Sends a message from the public Support page.\
**Method:** `POST` — **Endpoint:** `/support-queries`\
**Authentication:** Not required.\
**Headers:** `Content-Type: application/json`.

```json
{
  "name": "Alex Example",
  "email": "alex@example.com",
  "topic": "Technical Support",
  "message": "I need help with my account."
}
```

| Field | Type | Required | Description |
|---|---|---:|---|
| `name` | string | Yes | Trimmed; Web requires at least 2 characters. |
| `email` | string | Yes | Trimmed valid email. |
| `topic` | string | Yes | One of `Account Issues`, `Matching & Discovery`, `Events`, `Messages & Chat`, `Technical Support`, `Privacy & Data Requests`, `Billing & Premium`, `Feedback & Suggestions`, `Account Delete Request`, `Other`. |
| `subject` | string | Conditional | Sent only when `topic` is `Other`; Web requires at least 2 trimmed characters. |
| `message` | string | Yes | Trimmed; Web requires at least 10 characters. |

**Success response:** Web directly parses JSON and requires top-level `{ "success": true }`; it reads top-level `message` on failure.\
**Errors:** HTTP error with a JSON `message` is displayed. Exact validation status/schema needs backend confirmation.\
**Workflow:** Public form can be submitted without signing in.\
**Status:** Implemented & Used by Web.

## 11. APIs Not Currently Called by Web

The following paths are explicitly exposed in Web code but have no observed user workflow calling them. They are included to prevent accidental assumptions.

| Endpoint | Evidence in Web | Method/body/response | Status |
|---|---|---|---|
| `/application-info` | Constant in `lib/api/endpoints.ts`; no call site. | Unknown. | Implemented but Not Used by Web; Needs Backend Confirmation. |
| `/auth/phone` | Public-path allowlist entry; no API call. Phone auth instead uses `/auth/register` and `/auth/login`. | Unknown. | Implemented but Not Used by Web; Needs Backend Confirmation. |
| `/legals` and `/legals/{id}` | Public-path allowlist entries; legal Web pages are static/page routes and do not call these APIs. | Unknown. | Implemented but Not Used by Web; Needs Backend Confirmation. |
| `/auth/apple` | API wrapper exists, but the rendered Apple sign-in button is commented out. | POST body is documented above from the wrapper; backend usage/response needs confirmation. | Implemented but Not Used by Web. |

The public allowlist means the Web proxy will forward these paths without an access-token cookie; it does not prove endpoint method/schema or that the backend currently serves them.

## 12. Authentication and Token Lifecycle

1. For email/phone signup, call `POST /auth/register` with `email` or digit-normalized `phoneNumber`.
2. For login, call `POST /auth/login` with `identifier`.
3. Submit the six-digit code to the matching verify endpoint.
4. For social login, obtain a provider ID/identity token and call the matching social endpoint.
5. Save `data.accessToken` using OS secure storage. The Web-only `/api/auth/session` cookie bridge is not a Mobile API and must not be used as a backend contract.
6. Send `Authorization: Bearer <accessToken>` for protected endpoints. `tokenType` is returned by the backend; Web proxy specifically forwards it as Bearer.
7. On logout, call `POST /auth/logout`, then clear local credentials even if the request fails.
8. On `401`, stop protected work and return the user to authentication. The Web invalidates its in-memory session cache; it does not refresh the token.

**Refresh lifecycle: Needs Backend Confirmation.** No refresh token, refresh API path, or renewal behavior is implemented in this Web repository. Confirm access-token expiry, revocation, and reauthentication policy with backend before release.

## 13. Common Mobile Implementation Notes

- **Envelope handling:** Unwrap `data` for shared API responses, but preserve the push-settings direct `{status}` and support-query top-level response shapes. Some successful mutations have no meaningful response data.
- **Validation:** Mirror Web client-side checks for user experience, but backend validation remains authoritative. IDs for genders, marital statuses, religions, and discovery choices come from lookup APIs.
- **Pagination:** Send `page`/`limit` only where documented; use endpoint-provided pagination metadata. Web has no universal page size.
- **Uploads:** Profile media is signed then sent directly to Cloudinary; gallery/avatar metadata is subsequently sent to EverBond. Chat media is multipart to EverBond and chat records are written to Firebase.
- **Realtime:** Messages, unread message state, and presence use Firebase RTDB; the REST notification API does not replace realtime chat subscriptions. Firebase credentials, user authentication, security rules, and push-token registration need confirmation.
- **Push:** `/settings/push-notifications` toggles a preference with an empty body; it does not register an APNs/FCM device token.
- **Downloads:** Encrypted chat-image URLs are downloaded as binary and decrypted locally; regular image URLs are displayed normally. The Web does not define a separate EverBond download endpoint.
- **No polling/WebSocket contract:** No WebSocket/EventSource API is used. Firebase RTDB listeners provide realtime chat/presence updates.
- **Timeouts:** Web client timeout is 25 seconds; proxy upstream timeout is 20 seconds (45 seconds for `chat` paths). Mobile timeout policy can differ but should handle slow uploads and AI requests without treating timeouts as successful mutations.

## 14. Mobile Developer API Checklist

“Mobile Required” means needed to reproduce a Web user workflow, not that every user must call every feature.

| # | Feature | API | Method | Authentication | Mobile Required | Status |
|---:|---|---|---|---|---|---|
| 1 | Registration | `/auth/register` | POST | No | Yes | Implemented & Used by Web |
| 2 | Login | `/auth/login` | POST | No | Yes | Implemented & Used by Web |
| 3 | Signup OTP | `/auth/verify-register` | POST | No | Yes | Implemented & Used by Web |
| 4 | Login OTP | `/auth/verify-login` | POST | No | Yes | Implemented & Used by Web |
| 5 | Google auth | `/auth/google` | POST | No | If offering Google sign-in | Implemented & Used by Web |
| 6 | Apple auth | `/auth/apple` | POST | No | Optional; confirm before enabling | Implemented but Not Used by Web |
| 7 | Logout | `/auth/logout` | POST | Yes | Yes | Implemented & Used by Web |
| 8 | Phone auth path | `/auth/phone` | Unknown | Public allowlist | No until confirmed | Needs Backend Confirmation; allowlisted but not called |
| 9 | Reference data | `/genders`, `/marital-statuses`, `/religions` | GET | No | Yes | Implemented & Used by Web |
| 10 | Discovery option data | `/discovery/settings/option?category=...` | GET | Yes | Yes | Implemented & Used by Web |
| 11 | Onboarding step 1 | `/profile/complete/step-1` | POST | Yes | Yes | Implemented & Used by Web |
| 12 | Onboarding steps 2–5 | `/profile/complete/step-2` through `step-5` | POST | Yes | Yes | Implemented & Used by Web |
| 13 | Cloudinary signing | `/profile/cloudinary-sign` | POST | Yes | For profile image upload | Implemented & Used by Web |
| 14 | Onboarding photos | `/profile/complete/step-6` | POST | Yes | For onboarding photos | Implemented & Used by Web |
| 15 | Onboarding location | `/profile/complete/step-7` | POST | Yes | For location-based workflow | Implemented & Used by Web |
| 16 | Current profile | `/profile/get` | GET | Yes | Yes | Implemented & Used by Web |
| 17 | Profile update/gallery append | `/profile/update` | PUT | Yes | Yes | Implemented & Used by Web |
| 18 | Main avatar | `/profile/profile-picture` | POST | Yes | If allowing avatar changes | Implemented & Used by Web |
| 19 | Delete gallery picture | `/profile/picture/{pictureId}` | DELETE | Yes | If allowing photo deletion | Implemented & Used by Web |
| 20 | Delete account | `/profile/delete-profile` | DELETE | Yes | If exposing account deletion | Implemented & Used by Web |
| 21 | Guided-tour state | `/profile/guided-tour/complete`, `/profile/guided-tour/reset` | PATCH | Yes | Only if using same tour state | Implemented & Used by Web |
| 22 | Application info | `/application-info` | Unknown | Public allowlist | No until confirmed | Needs Backend Confirmation; configured but not called |
| 23 | Legal documents | `/legals`, `/legals/{id}` | Unknown | Public allowlist | No; confirm if Mobile needs dynamic legal docs | Needs Backend Confirmation; configured but not called |
| 24 | Discovery settings | `/discovery/settings` | GET, POST | Yes | Yes | Implemented & Used by Web |
| 25 | Discover feed | `/discovery/search-users` | GET | Yes | Yes | Implemented & Used by Web |
| 26 | User interaction | `/interaction?interactionType=...` | POST | Yes | Yes | Implemented & Used by Web |
| 27 | Likes/favorites/incoming likes | `/interaction`, `/interaction/crush-on-me` | GET | Yes | If reproducing Likes/Standouts | Implemented & Used by Web |
| 28 | Other user profile | `/user/{userId}` | GET | Yes | Yes | Implemented & Used by Web |
| 29 | Chat list/matches | `/chat` | GET | Yes | Yes | Implemented & Used by Web |
| 30 | Chat messages | Firebase `chats/{chatId}/messages` | Realtime read/write | Firebase auth/rules TBD | Yes | Implemented & Used by Web; Needs Backend Confirmation for Mobile Firebase auth |
| 31 | Presence | Firebase `presence/{userId}` | Realtime read/write | Firebase auth/rules TBD | Optional realtime UX | Implemented & Used by Web; Needs Backend Confirmation for Mobile Firebase auth |
| 32 | Regular chat image | `/chat/media` | POST multipart | Yes | If sending chat images | Implemented & Used by Web |
| 33 | Encrypted chat image | `/chat/media-cipher` | POST multipart | Yes | If E2EE image messages enabled | Implemented & Used by Web |
| 34 | E2EE key publish | `/profile/e2ee-key` | PUT | Yes | If E2EE enabled | Implemented & Used by Web |
| 35 | E2EE identity fetch | `/profile/e2ee-identity` | GET | Yes | If E2EE enabled | Implemented & Used by Web |
| 36 | E2EE backup | `/profile/e2ee-identity-backup` | PUT | Yes | If E2EE backup enabled | Implemented & Used by Web |
| 37 | E2EE identity reset | `/profile/e2ee-identity/reset` | POST | Yes | If resetting E2EE identity | Implemented & Used by Web |
| 38 | AI date suggestions | `/ai-suggestions/match/{matchedUserId}` | GET | Yes | Optional chat feature | Implemented & Used by Web |
| 39 | Events list/details | `/events`, `/events/{eventId}` | GET | Yes | If including Events | Implemented & Used by Web |
| 40 | Event participation | `/events/{eventId}/participation` | PATCH | Yes | If including Events | Implemented & Used by Web |
| 41 | My participation | `/events/participation/me` | GET | Yes | If including Events | Implemented & Used by Web |
| 42 | Event attendees | `/events/{eventId}/attendees` | GET | Yes | If including event matches | Implemented & Used by Web |
| 43 | Profile events | `/events/users/{userId}/profile` | GET | Yes | If showing profile events | Implemented & Used by Web |
| 44 | Event privacy | `/events/privacy/settings` | GET, PATCH | Yes | If including Events/privacy | Implemented & Used by Web |
| 45 | Notifications | `/notification` | GET | Yes | Yes | Implemented & Used by Web |
| 46 | Mark notifications read | `/notification/read` | PATCH | Yes | Yes | Implemented & Used by Web |
| 47 | Delete notifications | `/notification` | DELETE | Yes | Yes | Implemented & Used by Web |
| 48 | Push preference | `/settings/push-notifications` | PATCH | Yes | If exposing push toggle | Implemented & Used by Web |
| 49 | Stripe config | `/subscription-plan/stripe-config` | GET | Yes | If offering premium checkout | Implemented & Used by Web |
| 50 | Subscription plans | `/subscription-plan` | GET | Yes | If offering premium | Implemented & Used by Web |
| 51 | Current subscription | `/subscription-plan/current` | GET | Yes | If offering premium | Implemented & Used by Web |
| 52 | Upgrade subscription | `/subscription-plan/upgrade` | POST | Yes | If offering premium checkout | Implemented & Used by Web |
| 53 | Cancel subscription | `/subscription-plan/cancel` | POST | Yes | If offering cancellation | Implemented & Used by Web |
| 54 | Ice-breaker set | `/ice-breaker/random` | GET | Yes | If onboarding/game included | Implemented & Used by Web |
| 55 | Ice-breaker submit | `/ice-breaker/play` | POST | Yes | If onboarding/game included | Implemented & Used by Web |
| 56 | Ice-breaker dismiss | `/ice-breaker/dismiss` | PATCH | Yes | If onboarding/game included | Implemented & Used by Web |
| 57 | Support query | `/support-queries` | POST | No | If including in-app support | Implemented & Used by Web |

## 15. Backend Confirmation Items

Before Mobile release, confirm these contracts directly with the backend owner:

1. Access-token expiry, refresh/renewal (no refresh flow is present in Web).
2. Endpoint-specific validation constraints and error status/body schemas.
3. Whether public `application-info`, `auth/phone`, and `legals` endpoints are active, their methods, and schemas.
4. Whether Apple sign-in should be enabled; its Web button is currently not rendered.
5. Firebase Mobile app configuration, authentication strategy, RTDB security rules, and whether rules authorize `chats/{chatId}/messages` and `presence/{userId}`.
6. Whether Mobile push registration has an API and what device-token lifecycle is expected; Web only toggles a user preference.
7. `profile/update` support for both multipart basic-profile fields and JSON picture metadata, and legacy success responses.
8. Upload size/type limits, event filters/sort/default pagination, subscription cancellation/payment edge cases, and E2EE recovery/rotation semantics.
