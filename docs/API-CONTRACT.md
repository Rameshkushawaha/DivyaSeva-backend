# DivyaSeva API Contract (v2 — multi-tenant)

Base URL: `/api`. JSON only. Errors: `{ "error": "message" }` (+ `hint` in dev for DB issues).
Auth: `Authorization: Bearer <JWT>`. All mutating staff actions write `audit_logs`; all login attempts write `login_logs`.

## Roles (RBAC)

| Role | Login | Scope |
| --- | --- | --- |
| `super_admin` (users.role) | password (`POST /auth/staff/login`) | everything, any tenant |
| `org_admin` (user_roles) | password | one organization (all its temples) |
| `temple_manager` (user_roles) | password | one temple |
| `pujari` (user_roles) | password | one temple (assigned work) |
| `devotee` (users.role) | OTP (`/auth/request-otp` → `/auth/verify-otp`) | own orders only; self-registers on first OTP |

`req.auth` (set by `optionalAuth`): `{ user, scopes[], isSuperAdmin, hasOrgRole(), hasTempleRole(), templeIdsOf() }`.

## Conventions

- Backend is Express + **TypeScript**, module-wise + layer-wise:
  `X.routes.ts` (mount) → `X.controller.ts` (HTTP) → `X.service.ts` (business + audit) → `X.data.ts` (SQL) → `X.validation.ts` (input checks).
- Services throw `HttpError` (utils: badRequest/forbidden/notFound/conflict).
- Audit: `recordAudit(client|null, req, entry)` in the SAME transaction as the write.
- Multi-tenancy: every tenant-scoped query filters by org/temple ids resolved from `req.auth` (super admin may pass any id).
- Reference numbers: `AR-XXXXXXXX-XXXX` (utils.referenceNo). Money: integer rupees.
- Server-side pricing: amounts ALWAYS computed from DB prices, never trusted from the client.

## Auth — `/api/auth`

| Method & path | Body / notes | Response |
| --- | --- | --- |
| POST `/auth/request-otp` | `{phone, name?}` | `{message, expiresInSeconds, demoOtp?}` (demoOtp when DEMO_OTP_MODE) |
| POST `/auth/verify-otp` | `{phone, code, name?}` — creates account on first login | `{token, user}` |
| POST `/auth/staff/login` | `{phone, password}` | `{token, refreshToken, user}` (user.scopes = roles) |
| POST `/auth/refresh` | `{refreshToken}` | `{token, refreshToken, user}` (rotation) |
| POST `/auth/logout` | `{refreshToken?}` | `{message}` |
| GET `/auth/me` | auth | `{user, scopes:[{role, orgId, orgName, templeId, templeName}]}` |
| PUT `/auth/me` | `{fullName, phone, email?, gender?, birthDate?, birthplace?}` | `{token, user}` |

`user` shape: `{id, fullName, phone, email, gender, birthDate, birthplace, role, scopes}`.

## Public catalog/content — read-only (port SQL 1:1 from v1 `routes/catalog.js`, `routes/content.js`, `routes/home.js`; v2 adds tenant columns)

- GET `/home` → `{pujas, offerings, temples, panchang, faqs}` (port v1; temples = status 'live' only)
- GET `/search?q=` → `{query, pujas, offerings, temples}`
- GET `/pujas?category&q` → `{total, pujas}` (active, incl. platform templates; join temple name/slug where temple_id set)
- GET `/pujas/:slug` → `{puja}`
- GET `/temples?region&q` → `{total, temples}` (public = `status='live'` AND `is_active`)
- GET `/temples/:slug` → `{temple}` (+ nearby pujas/campaigns/causes where v1 did)
- GET `/offerings` → `{total, offerings}`
- GET `/campaigns?category&q` → `{total, campaigns}` (active, upcoming first)
- GET `/campaigns/:slug` → `{campaign, offerings}`
- GET `/donation-causes` → `{total, causes}`; GET `/donation-causes/:slug` → `{cause}`
- GET `/puja-packages` → `{packages}`; GET `/puja-time-slots` → `{slots}`
- GET `/gyan-articles?category&q` → `{total, articles}`; GET `/gyan-articles/:slug` → `{article}`
- GET `/rashifal` → `{signs, faqs, reviews}` (12 signs + latest reading each)
- GET `/faqs?scope=` → `{faqs}`; GET `/reviews?scope=` → `{reviews}`
- GET `/panchang?city=&date=` → `{panchang}` (default today/'Varanasi')
- POST `/contact` `{name, email, message}` → `{message}`

## Orders — devotee creates (guest allowed; optionalAuth attaches user)

- POST `/bookings` `{pujaSlug, templeSlug?, packageCode, preferredDate, timeSlotId?, devotees, participants, gotra?, whatsappNumber, callingNumber, aashirwadBox?, addons?: [{offeringSlug, quantity}]}` → `{booking}` (status `pending`; reference AR-…; amounts server-computed; org/temple resolved from the puja row: temple-scoped puja → its temple; platform template → chosen temple via templeSlug; audit `booking.create`)
- GET `/bookings/mine` (auth) → `{bookings}` (with puja/temple/package labels)
- POST `/chadhava-requests` `{campaignSlug, devoteeName, phone, gotra?, intention?, addons?: [{offeringSlug, quantity}]}` → `{request}`; audit `chadhava.create`
- GET `/chadhava-requests/mine` (auth) → `{requests}`
- POST `/donations` `{causeSlug, sevaType, amount, devoteeName, phone, email?, donationDate, panNumber?, country?, state?, city?, landmark?, address?, postalCode?, purpose?}` → `{donation}`; audit `donation.create`
- GET `/donations/mine` (auth) → `{donations}`

## Staff workspace — `/api/staff` (requireStaffRole('org_admin','temple_manager','pujari'); org_admin also allowed; scoped)

- GET `/staff/overview` → `{stats: {assigned, scheduled, in_progress, completed}, upcoming:[…]}` for caller's temples (pujari) / org (org_admin)
- GET `/staff/bookings?status=` → `{bookings}` restricted to caller's temples (manager: their temple(s); pujari: assigned OR unassigned in their temple for managers to assign)
- GET `/staff/bookings/:id` → `{booking, addons}`
- PATCH `/staff/bookings/:id/assign` `{pujariUserId}` (org_admin|temple_manager; pujari must hold role for that temple; audit `booking.assign_pujari`) → `{booking}`
- PATCH `/staff/bookings/:id/performance` `{performedStatus: scheduled|in_progress|performed|completed, performedAt?}` (org_admin|temple_manager|pujari; audit `booking.performance`) → `{booking}`
- PATCH `/staff/bookings/:id/status` `{status: pending|confirmed|cancelled|completed}` (org_admin|temple_manager; audit `booking.status`) → `{booking}`
- Same five endpoints for chadhava: GET `/staff/chadhava`, GET/PATCH `/staff/chadhava/:id/*` (audit `chadhava.*`)

## Payments — `/api/payments`

- POST `/payments/select` `{requestType: booking|chadhava|donation, referenceNo, method: upi|card|netbanking, upiApp?}` → `{payment: {referenceNo, method, amount, status:'selected'}, upi?: {vpa, qrImageUrl, note}}` (UPI details come from the temple's verified `payment_accounts`; 409 if none verified; audit `payment.select`)
- POST `/payments/mock-confirm` `{referenceNo}` (only when `DEMO_PAYMENTS=true`; marks payment `paid`, target `confirmed`; audit `payment.paid(demo)`) → `{payment, status}`
- POST `/payments/webhook/:provider` — raw body logged to `gateway_events`, HMAC check stub (`PAYMENT_WEBHOOK_SECRET`), sets `paid` + target `confirmed` (audit `payment.webhook`) → `{received: true}`
- GET `/payments/mine` (auth) → `{payments}`
- GET `/payments/:referenceNo` → `{payment}` (lookup for the status page)

## Org admin — `/api/org` (org_admin of the org OR manager of the temple; super admin any)

- GET `/org/overview` → `{temples:{live, ready, kycPending, total}, orders:{bookingsPending, bookingsTotal, chadhavaPending, donationsConfirmed}, revenue:{month, total}, recent:[…]}` scoped to org(s)
- GET `/org/temples` → `{temples}` (all onboarding states, own org)
- POST `/org/temples` `{name, slug, city, state, region, deity, image?, description, detail?}` → `{temple}` (status draft; audit `temple.create`)
- PUT `/org/temples/:id` — profile update; audit `temple.update` → `{temple}`
- GET `/org/temples/:id` → `{temple, kycDocuments, paymentAccounts, staff, goLive:{steps:[{key,label,done}], canGoLive}}` (computed readiness)
- POST `/org/temples/:id/kyc` `{documents: [{docType, docNumber?, fileUrl}]}` → sets temple kyc_pending (audit `temple.kyc.submit`) → `{temple}`
- GET `/org/staff` → `{staff}` (users + roles of the org)
- POST `/org/staff` `{fullName, phone, email?, role: temple_manager|pujari, templeId, password, designation?, specialization?, experienceYears?}` → creates user + user_roles + temple_staff (audit `staff.create`) → `{staff}`
- PATCH `/org/staff/:userId` `{isActive?}` → `{staff}` (de/activate; audit `staff.update`)
- GET `/org/pujas` (incl. drafts) / POST `/org/pujas` `{templeId, slug, name, category, deity, price, duration, image, templeName, description, fullDescription?, isPopular?}` / PUT `/org/pujas/:id` / DELETE `/org/pujas/:id` (soft delete is_active=false; audits `puja.*`)
- GET/POST/PUT/DELETE `/org/campaigns` (same pattern; templeId required; audits `campaign.*`)
- GET/POST/PUT/DELETE `/org/causes` (same pattern; audits `cause.*`)
- GET `/org/payment-accounts?templeId=` → `{accounts}`
- POST `/org/payment-accounts` `{templeId, method: upi_qr|gateway|bank_transfer, provider?, upiVpa?, qrImageUrl?, accountHolder?, accountNumberMasked?, ifscMasked?}` → `{account}` (is_verified false until super admin verifies; audit `payment_account.create`)

## Super admin — `/api/superadmin` (requireSuperAdmin)

- GET `/superadmin/overview` → platform stats `{orgs, temples, liveTemples, devotees, bookings, donations, revenueMonth}`
- GET `/superadmin/organizations` → `{organizations}` (+ temple counts); POST `/superadmin/organizations` `{slug, name, legalName?, contactPhone?, contactEmail?, address?, city?, state?, pincode?, planCode}` → `{organization}` (audit `organization.create`)
- PATCH `/superadmin/organizations/:id` `{status?, planCode?}` → `{organization}` (audit `organization.update`)
- GET `/superadmin/users?q=&role=` → `{users}` (+ scopes); POST `/superadmin/users` `{fullName, phone, email?, role: super_admin|devotee, password?}` → `{user}` (audit `user.create`)
- PATCH `/superadmin/users/:id` `{isActive?}` → `{user}` (audit `user.update`)
- PATCH `/superadmin/users/:id/roles` `{grant?: {role, orgId, templeId?}, revoke?: roleId}` → `{scopes}` (audit `user.role.grant|revoke`)
- GET `/superadmin/temples?status=&orgId=` → `{temples}`; GET `/superadmin/temples/:id` → `{temple, kycDocuments, paymentAccounts, staff}`
- PATCH `/superadmin/kyc/:documentId` `{approve: boolean, remarks?}` → sets doc status; when all docs approved → temple kyc_approved (audit `temple.kyc.review`) → `{document, temple}`
- PATCH `/superadmin/payment-accounts/:id/verify` `{approve: boolean}` → is_verified; temple payment_pending→ready when a verified instrument exists (audit `payment_account.verify`) → `{account, temple}`
- PATCH `/superadmin/temples/:id/go-live` → temple ready→live, go_live_at=now (audit `temple.go_live`) → `{temple}`
- PATCH `/superadmin/temples/:id/status` `{status: suspended|draft}` → `{temple}` (audit `temple.status`)
- GET `/superadmin/audit-logs?orgId=&action=&limit=50` → `{logs}`; GET `/superadmin/login-logs?phone=&limit=50` → `{logs}`

## Statuses

- temple: `draft → profile_pending → kyc_pending → kyc_approved → payment_pending → ready → live` (+ `suspended`), onboarding_step 0-9
- booking/chadhava: `pending|confirmed|cancelled|completed`; performance: `unassigned|scheduled|in_progress|performed|completed`
- donation: `pending|confirmed|cancelled`; payment: `selected|initiated|paid|failed|refunded`
