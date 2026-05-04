# social-server

A TypeScript / Express / MongoDB auth and onboarding backend for a hypothetical social platform with two parallel user types — a consumer mobile app and a separate vendor (business) admin app.

Built as a portfolio project to exercise patterns I'd reach for in real production work: device-bound JWT sessions with rotation, OTP verification, anti-enumeration on password reset, escalating account lockouts, Redis-backed rate limiting, and a clean swap between real providers (Twilio / Postmark) and an in-process demo mode for live UI demos.

---

## Stack

| Layer            | Tech                                                           |
| ---------------- | -------------------------------------------------------------- |
| Runtime          | Node.js, TypeScript 5.9 (strict)                               |
| HTTP             | Express 5, Helmet, CORS                                        |
| Validation       | Zod 4 (per-route schemas via `validate` middleware)            |
| Persistence      | MongoDB (Mongoose 8) with multi-doc transactions               |
| Cache / RL store | Redis (ioredis) via `rate-limit-redis`                         |
| Auth             | JWT (access / refresh / password-reset purposes), bcrypt       |
| Logging          | pino + pino-http (per-request `requestId`, scoped per service) |
| External         | Twilio Verify (SMS OTP), Postmark (email)                      |
| Tests            | Jest 30 + ts-jest — **131 tests across 17 suites**             |

---

## What's implemented

### Two parallel auth systems

- **User (consumer)** — SMS-verified signup, email/username/phone login, 3-step forgot-password (request → OTP → finalize), device-bound reset tokens.
- **Vendor (business)** — invitation-style temp passwords with a `mustChangePassword` first-login flow, ORG_ADMIN-gated team management, vendor org status (active / suspended) gating login.

### Endpoints

```
/health                                       liveness probe

/api/auth/user/signup                         signup → pending user (24h TTL)
/api/auth/user/signup/update-phone            edit pending phone before verify
/api/auth/user/signup/sms-request             trigger Twilio Verify (or demo OTP)
/api/auth/user/signup/sms-verify              promote pending → User in a Mongo txn
/api/auth/user/login                          email / username / phone + password
/api/auth/user/refresh                        rotate refresh token
/api/auth/user/me                             authed profile fetch
/api/auth/user/logout                         revoke this device's session
/api/auth/user/forgot-password/request        anti-enumeration: always 200
/api/auth/user/forgot-password/verify         issues device-bound resetToken JWT
/api/auth/user/forgot-password/finalize       sets new password, revokes all sessions

/api/auth/vendor/login                        branches on mustChangePassword
/api/auth/vendor/set-password                 first-login finalization
/api/auth/vendor/refresh                      rotate refresh token
/api/auth/vendor/me                           authed profile + vendor org
/api/auth/vendor/logout                       revoke this device's session
/api/auth/vendor/reset-password               anti-enumeration: always 200

/api/vendor/onboarding/register               create Vendor + owner in a Mongo txn

/api/vendor/users                             ORG_ADMIN list / create
/api/vendor/users/:id                         ORG_ADMIN update
/api/vendor/users/:id/deactivate              ORG_ADMIN soft-delete (owner protected)
/api/vendor/users/:id/reactivate              ORG_ADMIN undo
```

### Cross-cutting

- **Sessions per device.** Refresh tokens are keyed to `(userId, deviceId)`. Logging out on one device leaves the others alone. Refresh rotates the token; the old one is invalidated.
- **Lockout escalation.** 5 / 8 / 11 / 14 failed login attempts → 1m / 5m / 15m / 60m lockouts. Resets on a successful login.
- **Anti-enumeration.** Forgot-password and vendor reset always return 200 even for unknown identifiers; controllers swallow `USER_NOT_FOUND` so callers can't probe which emails exist.
- **Reset-token device binding.** The password-reset JWT carries the verifying device id — finalizing from a different device is rejected.
- **Rate limiting (Redis).** `authLimiter` (15/h per IP), `userSmsLimiter` (5/24h per IP), separate keyspaces per limiter.
- **Validation.** Every body / param goes through a Zod schema in `validate` middleware before reaching a controller.
- **Uniform response envelope.** `{ ok, status, requestId, code, message, data?, error? }`. Controllers return outcome constants by spreading `...AuthOutcomes.X` so `code` is machine-readable and copy lives in one place.
- **One error path.** Services and middleware throw `AppError.<HttpKind>(code, message, details?)`; a single `errorHandler` middleware builds the envelope and logs once.

### Demo mode

`DEMO_MODE=true` swaps Twilio / Postmark for in-process implementations:

- SMS OTPs are generated locally, held in a `Map<phone, code>`, and **returned in the response** as `data.demoCode`.
- Vendor temp passwords (onboarding, user creation, password reset) are returned as `data.demoTempPassword`.
- A reviewer can drive the entire signup → login → password-reset flow from a UI without provisioning a single external account.

---

## Layout

```
src/
  config/         AppConfig, db, redis, cors, helmet
  controllers/    thin: parse req → service call → ctx.res.ok({...Outcome, data})
  services/       business logic; classes own deps via field initializers
  repositories/   Mongoose data access; subclass a generic BaseRepository<T>
  models/         Mongoose schemas
  middleware/     authenticate, authenticateVendor, authorize, validate,
                  device, rateLimiter, responseHandler, errorHandler
  schemas/        Zod request schemas
  constants/      outcome codes/messages (AuthOutcomes, VendorAuthOutcomes, ...)
  utils/          AppError, ApiResponse, hash, token, normalize, email helpers
  logger/         pino setup + scoped per-service / per-middleware factories
  routes/

tests/            Jest specs mirroring src/, plus __fixtures__ and __mocks__

docs/
  tech-diagram.md              architecture, screen ↔ API map, token flow
  rn-client-implementation.md  full API contract for a React Native client
```

---

## Run it

Create a `.env` at the repo root:

```env
PORT=8080
NODE_ENV=development

MONGO_URI=mongodb://localhost:27017/social-server
REDIS_URL=redis://localhost:6379

ACCESS_TOKEN_SECRET=change-me
REFRESH_TOKEN_SECRET=change-me
PASSWORD_RESET_TOKEN_SECRET=change-me

# Demo mode bypasses Twilio + Postmark for live UI demos.
# Never enable in production — OTPs and temp passwords are returned in API responses.
DEMO_MODE=true

# Required only when DEMO_MODE is not "true":
# TWILIO_ACCOUNT_SID=
# TWILIO_AUTH_TOKEN=
# TWILIO_SERVICE_SID=
# POSTMARK_SERVER_TOKEN=
# POSTMARK_FROM_EMAIL=
```

```bash
npm install
npm run dev          # nodemon + ts-node
npm test             # 131 tests
npm run test:coverage
npm run build && npm start
```

---

## Notable design decisions

- **Class-based services with constructor wiring** rather than a DI framework. Classes own their collaborators via `private readonly = new Foo()`; tests reach in with `(service as any).fooRepo` and override the auto-mocked methods. Simple, no library lock-in, still trivially testable.
- **Outcome constants over inline strings.** Controllers spread `...AuthOutcomes.USER_LOGIN_SUCCESS` into the response — codes stay machine-readable, messages stay editable in one place, and tests assert on `code` not `message`.
- **Provider-by-config for SMS/email.** `SmsService` and `EmailService` are facades that branch on `AppConfig.demoMode`. Call sites never change. The OTP / temp-password leak is opt-in and surfaced through typed return values (`{ demoCode? }`, `{ demoTempPassword? }`) so the boundary is explicit at every layer.
- **Multi-doc transactions where the invariant matters.** Vendor onboarding (Vendor + owner User) and user signup-verify (User created + PendingUser deleted) both run inside `mongoose.startSession()` transactions and roll back on failure.
- **pino with scoped loggers.** `createServiceLog('SmsService')` adds context once per service instead of decorating every log call. `pino-http` attaches a `requestId` that gets echoed in every response envelope, making cross-system tracing trivial.
- **Anti-enumeration is a controller concern, not a service one.** Services raise `USER_NOT_FOUND` honestly; the forgot-password and vendor reset controllers selectively swallow it. Keeps the service layer easy to reason about and reuse.

---

## Testing

```
Test Suites: 17 passed, 17 total
Tests:       131 passed, 131 total
```

Coverage includes every service method (success + each error branch), all middleware (auth, vendor auth, authorize, device, validate, errorHandler), and every util (hash, token, appError, normalize, email). Service tests use Jest auto-mocks for repositories and external services; the few that need MongoDB transactions mock `mongoose.startSession` to avoid a real DB. Demo-mode behavior has its own test cases on `SmsService`, `EmailService`, and the auth services that propagate it.

---

## Roadmap

- Social feed + posts (the rate limiter slot is in place; routes are not)
- Stripe integration (test keys wired into env, no endpoints yet)
- Push notifications for vendor team events
- Containerized deploy (Dockerfile + GH Action)

---
