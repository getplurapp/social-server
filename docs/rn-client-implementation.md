# React Native Client Implementation Guide

This document describes the API contract for a React Native app connecting to the social-server. Use this as a reference when building the client.

---

## Base Configuration

- **Base URL:** `{API_HOST}/api`
- **Content-Type:** `application/json`
- **Required Headers:**
  - `X-Device-Id` — A stable UUID v4 (or 32-64 char hex string) persisted in secure storage (Keychain on iOS, EncryptedSharedPreferences on Android). Must survive app reinstalls.

---

## Response Shape (All Endpoints)

```ts
// Success
{
  ok: true,
  status: number,        // e.g. 200, 201
  requestId?: string,    // Echoed from pino-http req.id
  code: string,          // e.g. "USER_LOGIN_SUCCESS"
  message: string,       // Human-readable
  data?: any,            // Endpoint-specific payload
  meta?: Record<string, unknown>
}

// Error
{
  ok: false,
  status: number,        // e.g. 400, 401, 409
  requestId?: string,
  code: string,          // e.g. "CREDENTIALS_INVALID"
  message: string,
  error?: {
    details?: unknown    // e.g. { fields: ["email", "username"] } for conflicts
  },
  meta?: Record<string, unknown>
}
```

HTTP status codes: 200, 201, 400, 401, 403, 404, 409, 429.

---

## Demo Mode

The server supports a `DEMO_MODE=true` env flag that bypasses Twilio (SMS) and Postmark (email) so the auth flow can be exercised without real provider accounts. When enabled:

- SMS verification codes are generated locally as 6-digit strings, held in process memory keyed by phone number, and **returned in the response** as `data.demoCode` so a UI demo can autofill the OTP input.
- Email-driven temp passwords (vendor onboarding, vendor user creation, vendor password reset) are **returned in the response** as `data.demoTempPassword` (or nested in the user object for vendor user creation).
- Logs include the code/temp password at INFO level for traceability.

Endpoints whose response gains optional demo fields are flagged with **(demo)** below. **Never enable `DEMO_MODE` in production** — the OTP/temp password becomes visible to anyone who can hit the endpoint.

---

## Two Separate Apps (or One App with Role Switch)

The server supports two distinct user types with completely separate auth systems:

1. **User (Consumer)** — SMS-verified signup, phone/email/username login
2. **Vendor (Business)** — Email-based, invited via temp password, team management

---

## USER APP — Screens & API Calls

### 1. Sign Up Screen

**Fields:** username, email, fullName, password, phoneNumber

```
POST /auth/user/signup
Body: { username, email, fullName, password, phoneNumber }
Response.data: { pendingUser: { _id, username, email, phoneNumber, ... } }
```

- Store `pendingUser._id` and `phoneNumber` in local state for the next steps.
- On 409 conflict, check `details.fields` array to show which fields are taken.
- PendingUser expires in 24 hours — user must complete verification before then.

### 2. Update Phone (Optional)

Only needed if user entered wrong number before verification.

```
PATCH /auth/user/signup/update-phone
Body: { pendingUserId: string, phoneNumber: string }
Response.data: { pendingUser }
```

### 3. Request SMS Code **(demo)**

```
POST /auth/user/signup/sms-request
Body: { phoneNumber }
Response: { ok, code: "SMS_SEND_SUCCESS", message }
Response.data (demo mode only): { demoCode: "123456" }
```

- Rate limited. Show countdown timer on retry (expect 429 on spam).
- In demo mode, populate the OTP input with `data.demoCode` (or display it in a banner like "Demo code: 123456").

### 4. Verify SMS Code

**Headers required:** `X-Device-Id`

```
POST /auth/user/signup/sms-verify
Body: { phoneNumber, code: "123456" }
Response.data: { user: {...}, tokens: { accessToken, refreshToken } }
```

- On success: store tokens securely, navigate to home.
- This promotes PendingUser → User and creates a session.

### 5. Login Screen

**Headers required:** `X-Device-Id`

**Fields:** identifier (email, username, OR phone), password

```
POST /auth/user/login
Body: { identifier, password }
Response.data: { user: {...}, tokens: { accessToken, refreshToken } }
```

- On 401: show "Invalid credentials" (server doesn't reveal which field is wrong).
- On 429: account is locked — show "Too many attempts, try again later."

### 6. Get Profile

**Headers required:** `Authorization: Bearer <accessToken>`

```
GET /auth/user/me
Response.data: { user: { _id, username, email, phoneNumber, fullName, createdAt } }
```

### 7. Token Refresh (Background/Interceptor)

**Headers required:** `X-Device-Id`

```
POST /auth/user/refresh
Body: { userId, refreshToken }
Response.data: { accessToken, refreshToken }
```

- Call this when a request returns 401 with expired token.
- Store the NEW refreshToken (old one is invalidated — rotation).
- If refresh fails (401), force logout and redirect to login.

### 8. Logout

**Headers required:** `Authorization: Bearer <accessToken>`, `X-Device-Id`

```
POST /auth/user/logout
Response: { ok, code: "USER_LOGOUT_SUCCESS" }
```

- Clear stored tokens and navigate to login.

### 9. Forgot Password — Request **(demo)**

```
POST /auth/user/forgot-password/request
Body: { identifier }  // email, username, or phone
Response: { ok, code: "USER_PASSWORD_RESET_SMS_SENT" }
Response.data (demo mode, only when user exists): { demoCode: "123456" }
```

- Always returns 200 (even if user not found) to prevent enumeration.
- In demo mode, `data.demoCode` is **only present when the user exists**. The UI can use its presence as a side-channel hint for the demo flow (note: production responses never include this).
- Navigate to OTP entry screen.

### 10. Forgot Password — Verify OTP

**Headers required:** `X-Device-Id`

```
POST /auth/user/forgot-password/verify
Body: { identifier, code: "123456" }
Response.data: { resetToken: "jwt..." }
```

- Store `resetToken` in memory (not persisted) for the next step.

### 11. Forgot Password — Set New Password

**Headers required:** `X-Device-Id`

```
POST /auth/user/forgot-password/finalize
Body: { resetToken, password }
Response: { ok, code: "USER_PASSWORD_RESET_SUCCESS" }
```

- On success: navigate to login screen (all sessions are revoked).
- The resetToken is bound to the device — must be the same device that verified the OTP.

---

## VENDOR APP — Screens & API Calls

### 1. Register Company (Onboarding) **(demo)**

```
POST /vendor/onboarding/register
Body: { companyName, slug, ownerName, ownerEmail }
Response.data: { vendorId, ownerId }
Response.data (demo mode adds): { demoTempPassword: "..." }
```

- `slug` must be lowercase alphanumeric with hyphens (e.g. "my-company").
- A welcome email with a temporary password is sent to ownerEmail.
- Show "Check your email" confirmation screen.
- In demo mode, surface `data.demoTempPassword` on screen (or auto-prefill the login form) so the owner can sign in immediately.

### 2. Login Screen

**Headers required:** `X-Device-Id`

```
POST /auth/vendor/login
Body: { email, password }
```

**Two possible success responses:**

A) Must change password (first login with temp password):

```json
{ "code": "MUST_CHANGE_PASSWORD", "data": { "userId": "..." } }
```

→ Navigate to Set Password screen.

B) Normal login:

```json
{ "code": "LOGIN_SUCCESS", "data": { "user": {...}, "tokens": { accessToken, refreshToken } } }
```

- On 403 `ACCOUNT_DEACTIVATED`: show "Your account has been deactivated."
- On 403 `ORG_SUSPENDED`: show "Your organization has been suspended."

### 3. Set Password (First Login / After Reset)

**Headers required:** `X-Device-Id`

```
POST /auth/vendor/set-password
Body: { userId, newPassword }
Response.data: { user: {...}, tokens: { accessToken, refreshToken } }
```

- Called after login returns `MUST_CHANGE_PASSWORD`.
- On success: store tokens, navigate to dashboard.

### 4. Get Profile

**Headers required:** `Authorization: Bearer <accessToken>`

```
GET /auth/vendor/me
Response.data: { user: { _id, name, email, vendorId, permissions, ... } }
```

- `vendorId` is populated with vendor details (companyName, slug, status).

### 5. Token Refresh

**Headers required:** `X-Device-Id`

```
POST /auth/vendor/refresh
Body: { userId, refreshToken }
Response.data: { accessToken, refreshToken }
```

Same rotation strategy as user app.

### 6. Logout

**Headers required:** `Authorization: Bearer <accessToken>`, `X-Device-Id`

```
POST /auth/vendor/logout
Response: { ok, code: "LOGOUT_SUCCESS" }
```

### 7. Reset Password (Forgot) **(demo)**

```
POST /auth/vendor/reset-password
Body: { email }
Response: { ok, code: "RESET_PASSWORD_SENT" }
Response.data (demo mode, only when user exists): { demoTempPassword: "..." }
```

- Always returns 200 (prevents email enumeration).
- Sends email with temp password → user logs in and hits Set Password flow.
- In demo mode, `data.demoTempPassword` is only present when the email matches a real user. The UI can read it to autofill the login form.

### 8. Team Management (ORG_ADMIN only)

**All require:** `Authorization: Bearer <accessToken>`

#### List Team Members

```
GET /vendor/users
Response.data: { users: [...] }
```

#### Create Team Member **(demo)**

```
POST /vendor/users
Body: { name, email, permissions: ["EVENT_MANAGER"] }
Response.data: { user: {...} }
Response.data (demo mode adds the field on the user): { user: { ..., demoTempPassword: "..." } }
```

- Sends welcome email with temp password to new user.
- Permissions: `ORG_ADMIN`, `EVENT_MANAGER`, `SCAN_TICKETS`
- In demo mode, the temp password is included on the returned user so an admin UI can copy it (or display "Share this with the new member: …").

#### Update Team Member

```
PATCH /vendor/users/:userId
Body: { name?, permissions? }
Response.data: { user: {...} }
```

#### Deactivate Team Member

```
POST /vendor/users/:userId/deactivate
Response: { ok, code: "USER_DEACTIVATED" }
```

#### Reactivate Team Member

```
POST /vendor/users/:userId/reactivate
Response: { ok, code: "USER_REACTIVATED" }
```

---

## Client Architecture Recommendations

### HTTP Layer

```ts
// Axios interceptor pseudocode
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401 && !error.config._retry) {
      error.config._retry = true
      const { accessToken, refreshToken } = await refreshTokens()
      error.config.headers.Authorization = `Bearer ${accessToken}`
      return api(error.config)
    }
    return Promise.reject(error)
  },
)
```

### Secure Storage

| Data         | Storage                         | Notes                        |
| ------------ | ------------------------------- | ---------------------------- |
| accessToken  | In-memory (Zustand/state)       | Short-lived, don't persist   |
| refreshToken | Keychain / EncryptedSharedPrefs | Persists across app restarts |
| deviceId     | Keychain / EncryptedSharedPrefs | Must survive reinstalls      |
| userId       | AsyncStorage or SecureStore     | Needed for refresh call      |

### Device ID Generation

```ts
import * as Crypto from 'expo-crypto'
// or
import { randomUUID } from 'expo-crypto'

// Generate once on first launch, persist forever
const deviceId = await Crypto.randomUUID()
await SecureStore.setItemAsync('deviceId', deviceId)
```

### Error Handling Pattern

```ts
try {
  const res = await api.post('/auth/user/login', body)
  // res.data.data.tokens
} catch (err) {
  const { code, message, error } = err.response.data
  const details = error?.details
  switch (code) {
    case 'CREDENTIALS_INVALID':
      showError('Invalid email or password')
      break
    case 'ACCOUNT_LOCKED':
      showError('Too many attempts. Try again later.')
      break
    case 'USER_CONFLICT':
      // details.fields tells you which: ["email"], ["username"], etc.
      highlightConflictingFields(details?.fields)
      break
  }
}
```

---

## Rate Limits

| Endpoint Group                      | Limit    | Window |
| ----------------------------------- | -------- | ------ |
| Auth (login, signup, verify, reset) | Strict   | Per IP |
| SMS (sms-request, update-phone)     | Stricter | Per IP |

When you receive 429, show a countdown or "try again in X minutes" message.

---

## Security Checklist for RN Client

- [ ] Never log tokens or passwords to console
- [ ] Store refresh token in platform-secure storage only
- [ ] Pin SSL certificate in production (optional but recommended)
- [ ] Clear all auth state on logout AND on refresh failure
- [ ] Device ID must be generated once and never change
- [ ] Don't expose raw error messages to users (use `code` for switching logic)
