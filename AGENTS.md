# AGENTS.md — Scaglioni API (NestJS Backend)

Source of truth for the Scaglioni Calzature backend. Read this before adding
modules, routes, entities, migrations, or dependencies.

This service powers the **B2B storefront** and the **admin panel**. Implemented:
**admin login, 2FA, admin profile, dealer applications, dealer approval, dealer
login, dealer profile and dealer addresses**.

---

## 1. Scope

- Admin authentication: email + password, bcryptjs hashing, JWT access token,
  TOTP two-factor authentication.
- Admin profile: read, update, change password.
- Dealer applications: public submission, admin listing, approve/reject.
  Approving a dealer stores login credentials on the dealer row and returns a
  one-time temporary password.
- Dealer login, profile update and address book.
- Website settings: brand/contact details, homepage copy and CTA buttons.
- Website banners: image uploads, active flag and ordering.
- Future admin domains: products, collections, orders, suppliers, production,
  invoices, dashboard stats.
- Public storefront APIs are limited to dealer applications and dealer auth for
  now.

Do not add endpoints that were not requested. Build small, complete slices.

---

## 2. Stack

| Concern        | Choice                                              |
| -------------- | --------------------------------------------------- |
| Runtime        | Node.js (ESM, `"type": "module"`)                   |
| Framework      | NestJS 12                                           |
| Language       | TypeScript (strict, `nodenext`)                     |
| Database       | PostgreSQL via TypeORM                              |
| Validation     | `class-validator` + `class-transformer`             |
| Passwords      | `bcryptjs`                                          |
| Tokens         | `@nestjs/jwt`                                       |
| 2FA            | `otplib` (TOTP)                                     |
| Tests          | Vitest                                              |
| Lint / format  | oxlint + Prettier                                   |
| Config         | `@nestjs/config` with env validation                |

Imports between local files **must use the `.js` extension** (required by
`module: nodenext`).

---

## 3. Commands

```bash
npm install
cp .env.example .env          # then fill DB_PASSWORD and JWT_SECRET
npm run start:dev             # development
npm run start                 # development without watch
npm run build                 # compile
npm run start:prod            # run compiled output
npm run lint                  # oxlint --type-aware
npm run format                # prettier
npm test                      # unit tests
npm run test:e2e              # e2e (requires database)
npm run test:cov              # coverage
```

Create the database before the first boot:

```sql
CREATE DATABASE scaglioni;
```

With `SEED_ADMIN=true`, the first boot creates the admin account from
`ADMIN_EMAIL` / `ADMIN_PASSWORD`, hashed with bcryptjs.

Before finishing any backend task:

1. Always run `npm run build`.
2. Run `npm test` only when the change is complex (auth, database
   transactions, validation rules, shared logic) or when asked.
3. Do not start the dev/prod server as part of routine verification. Starting
   the server slows development; build + tests are enough.

For small changes: **build and done.**

---

## 4. Folder Structure

```text
src/
├── app.module.ts
├── main.ts
├── common/
│   ├── decorators/          # @CurrentAdmin
│   ├── filters/             # global HTTP exception filter
│   ├── guards/              # JwtAuthGuard, future role guards
│   ├── interceptors/        # global success-response envelope
│   ├── interfaces/          # shared request/auth token types
│   └── utils/               # encryption helpers
├── config/
│   └── env.validation.ts    # required env keys
├── database/
│   ├── migrations/          # TypeORM migrations (production)
│   └── seeds/               # long-running seed scripts (future)
├── modules/
│   ├── admin-auth/
│   │   ├── dto/
│   │   │   ├── login-admin.dto.ts
│   │   │   ├── verify-two-factor.dto.ts
│   │   │   ├── enable-two-factor.dto.ts
│   │   │   └── disable-two-factor.dto.ts
│   │   ├── entities/
│   │   │   └── admin.entity.ts
│   │   ├── admin-auth.controller.ts
│   │   ├── admin-auth.module.ts
│   │   ├── admin-auth.service.ts
│   │   ├── admin-auth.service.spec.ts
│   │   ├── admin-auth.controller.spec.ts
│   │   ├── admin-profile.mapper.ts
│   │   └── admin-seed.service.ts
│   ├── admin-profile/
│   │   ├── dto/
│   │   │   ├── update-profile.dto.ts
│   │   │   └── change-password.dto.ts
│   │   ├── admin-profile.controller.ts
│   │   ├── admin-profile.module.ts
│   │   └── admin-profile.service.ts
│   ├── dealers/
│   │   ├── dto/
│   │   │   ├── create-dealer-application.dto.ts
│   │   │   └── list-dealers-query.dto.ts
│   │   ├── entities/dealer.entity.ts
│   │   ├── admin-dealers.controller.ts
│   │   ├── dealer-applications.controller.ts
│   │   ├── dealers.module.ts
│   │   └── dealers.service.ts
│   ├── customers/
│   │   └── entities/customer.entity.ts
│   ├── customer-auth/
│   │   ├── dto/login-customer.dto.ts
│   │   ├── customer-auth.controller.ts
│   │   ├── customer-auth.module.ts
│   │   └── customer-auth.service.ts
│   ├── settings/
│   │   ├── dto/
│   │   │   ├── update-website-settings.dto.ts
│   │   │   └── update-banner.dto.ts
│   │   ├── entities/
│   │   │   ├── website-setting.entity.ts
│   │   │   └── website-banner.entity.ts
│   │   ├── admin-settings.controller.ts
│   │   ├── public-content.controller.ts
│   │   ├── settings.module.ts
│   │   └── settings.service.ts
│   └── group/               # existing scaffold; keep as an example only
└── ...
test/
└── app.e2e-spec.ts
```

Rules:

- New feature modules live in `src/modules/<feature>/`.
- One module owns its controller, service, DTOs, entities, and tests.
- Shared, framework-level helpers go in `src/common`.
- No cross-module imports of another module's service unless the module exports
  it and the dependency is intentional.
- Prefer one class per file, kebab-case filenames.

### Module anatomy

```text
<feature>.module.ts       # wiring only
<feature>.controller.ts   # HTTP boundary, validation, status codes
<feature>.service.ts      # business rules + repository access
dto/                      # request/response DTOs
entities/                 # TypeORM entities
```

Controllers stay thin. Services own business logic. Entities are persistence
models, not business models.

---

## 5. API Conventions

- Global prefix: `/api`
- URI versioning: `/api/v1/...` (default version `1`)
- Admin routes: `/api/v1/admin/<resource>`
- Public admin login: `POST /api/v1/admin/auth/login`
- Use plural nouns for resources: `/admin/dealers`, `/admin/orders`.
- Use HTTP verbs correctly:
  - `GET` read
  - `POST` create/actions
  - `PATCH` partial update
  - `DELETE` delete
- Status codes:
  - `200` successful read/action, login
  - `201` created
  - `204` deleted, no body
  - `400` validation
  - `401` unauthenticated
  - `403` authenticated but forbidden
  - `404` not found
  - `409` conflict
- Do not expose implementation errors. Use Nest exceptions:
  `UnauthorizedException`, `NotFoundException`, `ConflictException`,
  `BadRequestException`.
- Auth failures must use a generic message: `Invalid email or password`.
- Never return `passwordHash` or internal tokens in any response.
- Use DTOs for every request body and query. No raw `any` payloads.
- Validate and transform at the boundary with the global `ValidationPipe`
  (`whitelist`, `forbidNonWhitelisted`, `transform`).

### Response envelope

All successful responses are wrapped by `ResponseInterceptor`:

```json
{ "success": true, "data": {} }
```

All errors are wrapped by `AllExceptionsFilter`:

```json
{
  "success": false,
  "error": {
    "statusCode": 401,
    "code": "UNAUTHORIZED",
    "message": "Invalid email or password",
    "details": []
  }
}
```

- `message` is always a single readable string.
- Validation errors put the full list in `details`.
- The dashboard `apiClient.ts` reads this exact shape.

### Admin endpoints

```text
POST  /api/v1/admin/auth/login              public
POST  /api/v1/admin/auth/2fa/verify          public, requires challengeToken
POST  /api/v1/admin/auth/2fa/setup           JWT
POST  /api/v1/admin/auth/2fa/enable          JWT
POST  /api/v1/admin/auth/2fa/disable         JWT
GET   /api/v1/admin/profile                  JWT
PATCH /api/v1/admin/profile                  JWT
POST  /api/v1/admin/profile/change-password  JWT
GET   /api/v1/admin/dealers                  JWT, optional ?status=pending|approved|rejected
GET   /api/v1/admin/dealers/:id              JWT
POST  /api/v1/admin/dealers/:id/approve      JWT
POST  /api/v1/admin/dealers/:id/reject       JWT
POST  /api/v1/admin/dealers/:id/block        JWT
POST  /api/v1/admin/dealers/:id/unblock      JWT
POST  /api/v1/dealer/applications            public
POST  /api/v1/dealer/auth/login              public
GET   /api/v1/dealer/profile                 dealer JWT
PATCH /api/v1/dealer/profile                 dealer JWT
GET   /api/v1/dealer/addresses               dealer JWT
POST  /api/v1/dealer/addresses               dealer JWT
PATCH /api/v1/dealer/addresses/:id           dealer JWT
DELETE /api/v1/dealer/addresses/:id          dealer JWT
GET   /api/v1/admin/settings/website          JWT
PATCH /api/v1/admin/settings/website          JWT
GET   /api/v1/admin/settings/banners          JWT
POST  /api/v1/admin/settings/banners          JWT, multipart image
PATCH /api/v1/admin/settings/banners/:id      JWT
DELETE /api/v1/admin/settings/banners/:id     JWT
GET   /api/v1/content                         public read model
```

Banner uploads accept `image` as multipart field, JPG/PNG/WEBP up to 5 MB,
and are served from `/uploads/banners/...`. The public content endpoint returns
the settings singleton plus active banners.

Login returns either a session (`requiresTwoFactor: false`) or a short-lived
`challengeToken` (`requiresTwoFactor: true`).

Dealer status values are exactly `pending`, `approved`, `rejected`. Approving a
dealer stores a bcrypt-hashed temporary password and `email_verified = true` on
the dealer and returns that plain password **once** in the response. The
dashboard must show it to the admin immediately; never log it.

Dealer login returns a JWT with `type: "dealer"`. Blocked or non-approved
dealers cannot sign in. The dealer profile and address book are scoped to the
authenticated dealer.

### Pagination and filtering (for future list endpoints)

```text
GET /api/v1/admin/dealers?page=1&limit=25&search=...&status=active
```

- Default `page = 1`, `limit = 25`, maximum `limit = 100`.
- Return `{ data, meta: { page, limit, total, totalPages } }`.
- Sorting/filtering must be allow-listed; never interpolate raw SQL.

### Idempotency (for future writes)

Use idempotency keys for order creation, payments, and supplier submissions.
Never create duplicate orders from retried requests.

---

## 6. Authentication & Security

Current implementation:

- `Admin` entity in `src/modules/admin-auth/entities/admin.entity.ts`
- `admins` table with profile fields (`first_name`, `last_name`, `phone`,
  `location`, `timezone`), unique `email`
- `password_hash` and `two_factor_secret` are `select: false`
- Passwords hashed with **bcryptjs, 12 rounds**
- Login returns a JWT access token, or a 5-minute 2FA challenge token
- JWT payload: `{ sub, email, role, type: "admin" }`
- 2FA challenge payload: `{ sub, type: "2fa" }`
- TOTP secrets are generated with `otplib` and stored **encrypted**
  (AES-256-GCM) using `TWO_FACTOR_ENCRYPTION_KEY`
- `JwtAuthGuard` and `@CurrentAdmin()` protect admin routes
- `admin-profile` module owns profile read/update and password change

2FA flow:

1. `POST /admin/auth/login` with email/password.
2. If `twoFactorEnabled` is false, a session is returned.
3. If true, the response is `{ requiresTwoFactor: true, challengeToken }`.
4. `POST /admin/auth/2fa/verify` with `{ challengeToken, code }` returns the
   session token.
5. Setup: `POST /admin/auth/2fa/setup` returns `{ secret, otpauthUrl }`.
6. Enable: `POST /admin/auth/2fa/enable` with `{ code }`.
7. Disable: `POST /admin/auth/2fa/disable` with `{ password, code }`.

Rules:

- Admin auth only. Do not add dealer/customer auth yet.
- Hash passwords only in the service; never store or log plain text.
- Enforce password bounds: 8–72 characters (bcrypt limit is 72 bytes).
- Normalize email with `trim().toLowerCase()`.
- Use a generic login error.
- JWT secret comes from `JWT_SECRET`; never hardcode it.
- Never log passwords, tokens, TOTP codes, or TOTP secrets.
- Never return `passwordHash` or `twoFactorSecret`.
- Protect every future admin route with `JwtAuthGuard`.
- Role checks come later; add a role guard when roles are introduced.
- CORS is configured through `CORS_ORIGIN`.
- Add `helmet`, rate limiting, and request-id logging before production.

Required/current env keys:

```text
JWT_SECRET
JWT_EXPIRES_IN
TWO_FACTOR_ENCRYPTION_KEY
CORS_ORIGIN
```

---

## 7. Database & TypeORM

- PostgreSQL only.
- `synchronize` is enabled **only outside production**.
- Production must use migrations; never rely on `synchronize`.
- Table names: plural snake_case (`admins`, `dealer_orders`).
- Column names: snake_case in the database (`password_hash`,
  `last_login_at`); camelCase in TypeScript.
- Timestamps: use `timestamptz` for `created_at`, `updated_at`, and
  business timestamps.
- Every entity has a primary key. Prefer integer identity for internal
  tables; use UUIDs when IDs are exposed externally if needed.
- Unique constraints belong in the database, not only in service checks.
- Add indexes only for real query patterns (lookup, filter, sort, foreign key).
- Use foreign keys and `onDelete` behavior deliberately.
- Use transactions for multi-step writes.
- Avoid N+1 queries: use relations, `QueryBuilder`, or batched queries.
- Do not put business logic in entities.
- Do not use raw SQL unless there is a measured reason; when required, use
  parameterized queries.
- Money: use integer minor units or `numeric` with explicit precision; never
  floating point.
- Soft deletes only when the domain requires auditability; otherwise delete.

### Production migrations

When the first real table changes are shipped:

1. Switch `synchronize` off in production (already the default).
2. Add TypeORM migrations under `src/database/migrations`.
3. Run migrations in deploy.
4. Never edit an applied migration; add a new one.

---

## 8. Configuration

- Configuration is loaded by `@nestjs/config` from `.env`.
- `src/config/env.validation.ts` fails fast if required keys are missing.
- Copy `.env.example` to `.env` and fill real values.
- Never commit `.env`.
- Required for the current app:

```text
DB_HOST DB_PORT DB_USERNAME DB_PASSWORD DB_DATABASE
JWT_SECRET
TWO_FACTOR_ENCRYPTION_KEY
```

`TWO_FACTOR_ENCRYPTION_KEY` encrypts TOTP secrets at rest. Use a long random
value and keep it stable; changing it invalidates existing 2FA secrets.

Admin seed (development convenience):

```text
SEED_ADMIN=true
ADMIN_EMAIL=giulia@scaglioni.it
ADMIN_PASSWORD=scaglioni2026
ADMIN_NAME=Giulia Conti
```

`ADMIN_NAME` is split into `firstName` / `lastName`. The seed runs on boot only
when `SEED_ADMIN=true` and creates the admin if it does not exist. Change the
demo password before production.

Dealer seed (development convenience):

```text
SEED_DEALERS=true
```

When enabled and the `dealers` table is empty, the API seeds eight Indian dealer
applications across `pending`, `approved` and `rejected` so the dashboard can be
tested without submitting the public form. Approved seed dealers use the
password `dealer12345` for development login.

---

## 9. Testing

- Unit tests use Vitest and mock repositories/JWT/config.
- Test the success path and every rejection path for auth.
- Add e2e tests for critical flows when a test database is available.
- Do not hit the real database in unit tests.
- Keep tests close to the module (`<feature>.service.spec.ts`).

Minimum for a new module:

- service unit tests
- controller/e2e test for the public route
- validation failure case

---

## 10. Admin Roadmap (do not build ahead of request)

1. **Auth** — admin login (done)
2. **2FA** — TOTP setup, enable, disable, login challenge (done)
3. **Admin profile** — read, update, change password (done)
4. **Dealers** — public application, admin list, approve/reject, customer creation, customer login (done)
5. Products and collections
6. Orders and size grids
7. Suppliers and production
8. Invoices and exports
9. Dashboard stats

Each step is a separate module with its own DTOs, services, entities, and
tests.

---

## 11. Definition of Done

A backend change is done only when:

- the route/DTO/entity/service are in the correct module
- inputs are validated with DTOs
- errors use proper Nest exceptions
- secrets and hashes are never returned or logged
- database changes are safe for production (migrations considered)
- unit tests cover success and failure paths for complex changes
- `npm run build` passes
- tests pass when they were required for the change
- this file is updated if conventions changed

---

## 12. Agent Rules

1. Read this file before touching code.
2. Follow the existing feature-module pattern; do not invent a new structure.
3. Keep changes small and scoped.
4. Do not add APIs beyond the current request.
5. Do not add dependencies unless required by the feature.
6. Use ESM `.js` import extensions.
7. Prefer explicit types; no `any`.
8. Never commit secrets.
9. Do not start the dev/prod server just to verify a change. Run `npm run
   build`; run tests only for complex changes.
10. Update this document when conventions or structure change.
