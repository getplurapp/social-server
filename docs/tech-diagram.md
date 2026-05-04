# Tech Diagram — React Native Client ↔ Server

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    REACT NATIVE CLIENT                       │
│                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐  │
│  │  User App    │  │  Vendor App  │  │  Shared Layer    │  │
│  │  (Consumer)  │  │  (Business)  │  │  (Auth Storage,  │  │
│  │              │  │              │  │   Device ID,     │  │
│  │              │  │              │  │   Token Refresh) │  │
│  └──────┬───────┘  └──────┬───────┘  └────────┬─────────┘  │
│         │                  │                   │            │
└─────────┼──────────────────┼───────────────────┼────────────┘
          │                  │                   │
          │    X-Device-Id header on all requests│
          │    Authorization: Bearer <token>     │
          ▼                  ▼                   ▼
┌─────────────────────────────────────────────────────────────┐
│                EXPRESS SERVER (:8080)                        │
│  Middleware: CORS → Helmet → JSON → Logger → DeviceId       │
│                                                             │
│  /api/auth/user/*           User authentication             │
│  /api/auth/vendor/*         Vendor authentication           │
│  /api/vendor/users/*        Vendor team management          │
│  /api/vendor/onboarding/*   Vendor registration             │
└───────────┬─────────────────────────────────┬───────────────┘
            │                                 │
     ┌──────┴──────┐                   ┌──────┴──────┐
     │  MongoDB    │                   │    Redis    │
     │  (Sessions, │                   │ (Rate Limit)│
     │   Users,    │                   └─────────────┘
     │   Vendors)  │
     └─────────────┘
            │
     ┌──────┴──────────────────────┐
     │  External Services          │
     │  • Twilio (SMS/OTP)         │
     │  • Postmark (Email)         │
     │  • Stripe (Payments — TBD)  │
     └─────────────────────────────┘
```

> **Demo mode:** when `DEMO_MODE=true`, the server bypasses Twilio and Postmark.
> SMS codes are generated in-process and returned in the response as `data.demoCode`;
> email-driven temp passwords are returned as `data.demoTempPassword` (or nested on
> the user for vendor user creation). Logs include the same values at INFO level.
> Never enable in production.

---

## Screen → API Mapping

### USER APP (Consumer)

```
┌─────────────────────────────────────────────────────────────────────┐
│ SCREEN                    │ API ROUTE                  │ NOTES       │
├───────────────────────────┼────────────────────────────┼─────────────┤
│                           │                            │             │
│ ── SIGNUP FLOW ──────────────────────────────────────────────────── │
│                           │                            │             │
│ Sign Up Form              │ POST /auth/user/signup     │ Creates     │
│ (username, email,         │                            │ PendingUser │
│  fullName, password,      │                            │ (24h TTL)   │
│  phone)                   │                            │             │
│                           │                            │             │
│ Update Phone              │ PATCH /auth/user/signup/   │ Optional:   │
│ (change number before     │       update-phone         │ fix typo    │
│  verification)            │                            │             │
│                           │                            │             │
│ SMS Code Sent Screen      │ POST /auth/user/signup/    │ Triggers    │
│                           │       sms-request          │ Twilio OTP  │
│                           │                            │             │
│ OTP Entry Screen          │ POST /auth/user/signup/    │ Promotes    │
│ (6-digit code)            │       sms-verify           │ PendingUser │
│                           │                            │ → User +    │
│                           │                            │ issues JWT  │
│                           │                            │             │
│ ── LOGIN FLOW ───────────────────────────────────────────────────── │
│                           │                            │             │
│ Login Screen              │ POST /auth/user/login      │ Accepts     │
│ (email/username/phone     │                            │ email, user │
│  + password)              │                            │ or phone    │
│                           │                            │             │
│ ── SESSION ──────────────────────────────────────────────────────── │
│                           │                            │             │
│ (Background — token       │ POST /auth/user/refresh    │ Rotates     │
│  interceptor)             │                            │ refresh tok │
│                           │                            │             │
│ Profile / Home            │ GET  /auth/user/me         │ Auth'd      │
│                           │                            │             │
│ Settings → Logout         │ POST /auth/user/logout     │ Revokes     │
│                           │                            │ device sess │
│                           │                            │             │
│ ── FORGOT PASSWORD ──────────────────────────────────────────────── │
│                           │                            │             │
│ Enter Identifier          │ POST /auth/user/           │ Sends SMS   │
│ (email/username/phone)    │   forgot-password/request  │ silently    │
│                           │                            │ (no error   │
│                           │                            │ if missing) │
│                           │                            │             │
│ OTP Entry                 │ POST /auth/user/           │ Returns     │
│ (6-digit code)            │   forgot-password/verify   │ resetToken  │
│                           │                            │             │
│ New Password Form         │ POST /auth/user/           │ Resets pass │
│                           │   forgot-password/finalize │ & revokes   │
│                           │                            │ all sessions│
│                           │                            │             │
└───────────────────────────┴────────────────────────────┴─────────────┘
```

### VENDOR APP (Business)

```
┌─────────────────────────────────────────────────────────────────────┐
│ SCREEN                    │ API ROUTE                  │ NOTES       │
├───────────────────────────┼────────────────────────────┼─────────────┤
│                           │                            │             │
│ ── ONBOARDING ───────────────────────────────────────────────────── │
│                           │                            │             │
│ Register Company Form     │ POST /vendor/onboarding/   │ Creates     │
│ (companyName, slug,       │       register             │ Vendor +    │
│  ownerName, ownerEmail)   │                            │ Owner User  │
│                           │                            │ Sends email │
│                           │                            │ w/ temp pass│
│                           │                            │             │
│ ── LOGIN FLOW ───────────────────────────────────────────────────── │
│                           │                            │             │
│ Login Screen              │ POST /auth/vendor/login    │ If must-    │
│ (email + password)        │                            │ change-pass │
│                           │                            │ → redirect  │
│                           │                            │             │
│ Set New Password          │ POST /auth/vendor/         │ First login │
│ (for first login or       │       set-password         │ flow; sets  │
│  after temp password)     │                            │ real pass   │
│                           │                            │             │
│ ── SESSION ──────────────────────────────────────────────────────── │
│                           │                            │             │
│ (Background — token       │ POST /auth/vendor/refresh  │ Rotates     │
│  interceptor)             │                            │ refresh tok │
│                           │                            │             │
│ Dashboard / Profile       │ GET  /auth/vendor/me       │ Returns     │
│                           │                            │ user+vendor │
│                           │                            │             │
│ Settings → Logout         │ POST /auth/vendor/logout   │ Revokes     │
│                           │                            │ device sess │
│                           │                            │             │
│ ── FORGOT PASSWORD ──────────────────────────────────────────────── │
│                           │                            │             │
│ Reset Password Screen     │ POST /auth/vendor/         │ Sends email │
│ (enter email)             │       reset-password       │ w/ temp pass│
│                           │                            │ Same flow as│
│                           │                            │ set-password│
│                           │                            │             │
│ ── TEAM MANAGEMENT (ORG_ADMIN only) ─────────────────────────────── │
│                           │                            │             │
│ Team List Screen          │ GET  /vendor/users         │ All staff   │
│                           │                            │ for vendor  │
│                           │                            │             │
│ Add Team Member           │ POST /vendor/users         │ Creates     │
│ (name, email,             │                            │ VendorUser  │
│  permissions[])           │                            │ w/ temp pass│
│                           │                            │             │
│ Edit Team Member          │ PATCH /vendor/users/:id    │ Update name │
│                           │                            │ permissions │
│                           │                            │             │
│ Deactivate Member         │ POST /vendor/users/:id/    │ Soft-delete │
│                           │       deactivate           │             │
│                           │                            │             │
│ Reactivate Member         │ POST /vendor/users/:id/    │ Undo        │
│                           │       reactivate           │             │
│                           │                            │             │
└───────────────────────────┴────────────────────────────┴─────────────┘
```

---

## Auth Token Flow (Both Apps)

```
┌──────────────┐         ┌──────────────┐         ┌──────────────┐
│  RN Client   │         │   Server     │         │   MongoDB    │
└──────┬───────┘         └──────┬───────┘         └──────┬───────┘
       │                        │                        │
       │  Login (credentials    │                        │
       │  + X-Device-Id)        │                        │
       │───────────────────────>│  Validate credentials  │
       │                        │───────────────────────>│
       │                        │<───────────────────────│
       │                        │  Create session doc    │
       │                        │───────────────────────>│
       │  { accessToken,        │                        │
       │    refreshToken }      │                        │
       │<───────────────────────│                        │
       │                        │                        │
       │  API call w/ Bearer    │                        │
       │───────────────────────>│  Verify JWT            │
       │  200 OK                │                        │
       │<───────────────────────│                        │
       │                        │                        │
       │  Access token expired  │                        │
       │                        │                        │
       │  POST /refresh         │                        │
       │  { userId,             │                        │
       │    refreshToken }      │                        │
       │  + X-Device-Id         │                        │
       │───────────────────────>│  Rotate refresh token  │
       │                        │───────────────────────>│
       │  { accessToken,        │                        │
       │    refreshToken (new)} │                        │
       │<───────────────────────│                        │
       │                        │                        │
```

---

## Device ID Contract

The React Native client MUST generate and persist a stable device identifier:

| Platform | Strategy                            | Header           |
|----------|-------------------------------------|------------------|
| iOS      | UUID from Keychain (persists reinstall) | `X-Device-Id` |
| Android  | UUID from EncryptedSharedPreferences    | `X-Device-Id` |

Format: UUID v4, uppercase UUID, or 32-64 char hex string.

Required on: login, refresh, logout, SMS verify, forgot-password finalize.

---

## Permission Model (Vendor)

```
ORG_ADMIN       → Full access: manage team, manage events, scan tickets
EVENT_MANAGER   → Create/edit events, view analytics
SCAN_TICKETS    → Door access: scan/validate tickets only
```

Only `ORG_ADMIN` can access `/vendor/users/*` routes (enforced by `authorize` middleware).
