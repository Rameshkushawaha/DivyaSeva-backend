-- =====================================================================
--  DivyaSeva — Temple & Devotion SaaS Platform
--  PostgreSQL Schema (v2.0 — MULTI-TENANT)
--  ------------------------------------------------------------------
--  Evolution of v1 (single-tenant) to a multi-tenant platform:
--
--    * TENANCY MODEL : shared database + shared schema, scoped rows.
--      Every tenant-owned row carries org_id (the client/organization)
--      and/or temple_id. All data-layer queries are filtered by the
--      tenant context resolved from the caller's role (see blueprint
--      document, chapter 2). Platform content (gyan, rashifal,
--      panchang, faqs) stays global.
--    * HIERARCHY     : organizations (clients) 1:N temples;
--      temples own their catalogue, staff, KYC and payment accounts.
--    * RBAC          : users = identity (devotee or super_admin);
--      scoped staff roles live in user_roles (org_admin,
--      temple_manager, pujari).
--    * ONBOARDING    : temple.status state machine
--      draft -> kyc_pending -> kyc_approved -> payment_pending
--      -> ready -> live (+ suspended), enforced by kyc_documents
--      and payment_accounts verification.
--    * AUDIT         : audit_logs (before/after JSONB) + login_logs;
--      gateway_events keeps raw payment-gateway webhooks.
--
--  Conventions (unchanged from v1)
--    * UUID PKs (gen_random_uuid()), unique slugs scoped per org
--      (plain UNIQUE is dropped where two tenants may legally reuse
--      the same slug — enforced via COALESCE unique indexes).
--    * Money: INTEGER rupees. timestamptz everywhere.
--    * CHECK constraints keep statuses/categories closed sets.
--    * Card numbers and gateway secret keys are NEVER stored.
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Nil-UUID constant used by COALESCE unique indexes so that rows with
-- a NULL scope (platform-level) still participate in uniqueness.
-- 00000000-0000-0000-0000-000000000000
CREATE OR REPLACE FUNCTION nil_uuid() RETURNS uuid AS $$
    SELECT '00000000-0000-0000-0000-000000000000'::uuid;
$$ LANGUAGE sql IMMUTABLE;

-- =====================================================================
-- 1) TENANTS — ORGANIZATIONS (CLIENTS) AND PLANS
-- =====================================================================
-- A client = a trust / organization that operates one or more temples.
-- Billing, plan limits and platform settings hang off the organization;
-- every temple row points at exactly one.

CREATE TABLE plans (
    code           VARCHAR(30)  PRIMARY KEY,          -- starter | growth | enterprise
    name           VARCHAR(60)  NOT NULL,
    monthly_price  INTEGER      NOT NULL DEFAULT 0 CHECK (monthly_price >= 0),
    max_temples    SMALLINT     NOT NULL DEFAULT 1 CHECK (max_temples >= 1),
    commission_pct NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (commission_pct BETWEEN 0 AND 100),
    features       JSONB        NOT NULL DEFAULT '{}',
    is_active      BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE organizations (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug          VARCHAR(120) NOT NULL,                 -- url handle, unique per org (global, since orgs are top-level)
    name          VARCHAR(160) NOT NULL,                 -- display name, e.g. "Sanatan Dharma Trust"
    legal_name    VARCHAR(200),                          -- registered entity name (KYC)
    contact_phone VARCHAR(10)  CHECK (contact_phone ~ '^[0-9]{10}$'),
    contact_email VARCHAR(120),
    address       VARCHAR(240),
    city          VARCHAR(80),
    state         VARCHAR(80),
    pincode       VARCHAR(10),
    plan_code     VARCHAR(30)  NOT NULL DEFAULT 'starter' REFERENCES plans(code) ON DELETE RESTRICT,
    status        VARCHAR(12)  NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending','active','suspended')),
    settings      JSONB        NOT NULL DEFAULT '{}',    -- org-wide prefs (language default, theme, notification toggles)
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT uq_organizations_slug UNIQUE (slug)
);
CREATE INDEX idx_organizations_status ON organizations (status);

-- =====================================================================
-- 2) IDENTITY & ROLES (multi-layer)
-- =====================================================================
-- users stays the identity table for EVERYONE (devotees and staff).
--   * users.role        : account type — 'devotee' (self-service OTP
--     login) or 'super_admin' (platform operator). v1's single 'admin'
--     maps to 'super_admin'.
--   * user_roles        : scoped staff roles. A user may be manager of
--     temple A and pujari of temple B — one row per (user, role,
--     org, temple). All tenant authorization reads this table.

CREATE TABLE users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name     VARCHAR(80)  NOT NULL,
    phone         VARCHAR(10)  NOT NULL UNIQUE
                  CHECK (phone ~ '^[0-9]{10}$'),
    email         VARCHAR(120) UNIQUE
                  CHECK (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
    gender        VARCHAR(10)  CHECK (gender IN ('male','female','other')),
    birth_date    DATE,
    birthplace    VARCHAR(120),
    -- platform account type; org/temple-scoped roles live in user_roles
    role          VARCHAR(12)  NOT NULL DEFAULT 'devotee'
                  CHECK (role IN ('devotee','super_admin')),
    -- staff accounts log in with password (+ OTP 2FA optional);
    -- devotees keep the OTP-only flow, so this stays NULL for them
    password_hash VARCHAR(255),
    last_login_at TIMESTAMPTZ,
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- OTP codes (devotee login + staff 2FA + booking intents)
CREATE TABLE otp_codes (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone        VARCHAR(10)  NOT NULL,
    code         VARCHAR(6)   NOT NULL CHECK (code ~ '^[0-9]{6}$'),
    purpose      VARCHAR(20)  NOT NULL DEFAULT 'login'
                 CHECK (purpose IN ('login','booking','chadhava','donation','staff_login')),
    expires_at   TIMESTAMPTZ  NOT NULL,
    consumed_at  TIMESTAMPTZ,
    attempts     SMALLINT     NOT NULL DEFAULT 0,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_otp_phone ON otp_codes (phone, purpose, created_at DESC);

-- Refresh tokens for staff sessions (devotees may keep short JWTs)
CREATE TABLE refresh_tokens (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash  VARCHAR(64) NOT NULL,                  -- sha256 of the token, never plaintext
    expires_at  TIMESTAMPTZ NOT NULL,
    revoked_at  TIMESTAMPTZ,
    ip          INET,
    user_agent  VARCHAR(300),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_refresh_user ON refresh_tokens (user_id, expires_at DESC);

-- =====================================================================
-- 3) TEMPLES (tenant locations) + ONBOARDING / KYC
-- =====================================================================
-- temples.html directory — now tenant-owned. The onboarding state
-- machine (status) is the backbone of the Temple -> KYC -> Pujari ->
-- Payment QR -> Go-Live workflow (blueprint chapter 4).

CREATE TABLE temples (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id          UUID        NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    slug            VARCHAR(120) NOT NULL,             -- unique within its org
    name            VARCHAR(160) NOT NULL,
    city            VARCHAR(80)  NOT NULL,
    state           VARCHAR(80)  NOT NULL,
    region          VARCHAR(10)  NOT NULL CHECK (region IN ('North','West','South','East')),
    deity           VARCHAR(80)  NOT NULL,
    image           VARCHAR(200) NOT NULL,
    image_fallback  VARCHAR(200),
    description     TEXT         NOT NULL,
    detail          TEXT,
    -- onboarding state machine
    status          VARCHAR(20)  NOT NULL DEFAULT 'draft'
                    CHECK (status IN ('draft','profile_pending','kyc_pending','kyc_approved',
                                      'payment_pending','ready','live','suspended')),
    onboarding_step SMALLINT     NOT NULL DEFAULT 0,   -- 0..9, see blueprint chapter 4
    kyc_status      VARCHAR(14)  NOT NULL DEFAULT 'not_submitted'
                    CHECK (kyc_status IN ('not_submitted','pending','approved','rejected')),
    go_live_at      TIMESTAMPTZ,
    is_featured     BOOLEAN      NOT NULL DEFAULT FALSE,
    sort_order      SMALLINT     NOT NULL DEFAULT 0,
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT uq_temples_slug_per_org UNIQUE (org_id, slug)
);
CREATE INDEX idx_temples_org     ON temples (org_id, status);
CREATE INDEX idx_temples_browse  ON temples (is_active, region, sort_order);

-- KYC documents uploaded per temple (or org-level where doc_type says so)
CREATE TABLE kyc_documents (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id       UUID        NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    temple_id    UUID        REFERENCES temples(id)    ON DELETE CASCADE,
    doc_type     VARCHAR(30) NOT NULL
                 CHECK (doc_type IN ('trust_deed','registration_certificate','pan_card',
                                     'address_proof','id_proof','bank_proof','other')),
    doc_number   VARCHAR(60),
    file_url     VARCHAR(300) NOT NULL,                -- object-storage URL (S3/Supabase), never the raw file in DB
    status       VARCHAR(10)  NOT NULL DEFAULT 'pending'
                 CHECK (status IN ('pending','approved','rejected')),
    reviewed_by  UUID        REFERENCES users(id) ON DELETE SET NULL,   -- super_admin review
    reviewed_at  TIMESTAMPTZ,
    remarks      VARCHAR(300),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_kyc_temple ON kyc_documents (temple_id, status);
CREATE INDEX idx_kyc_org    ON kyc_documents (org_id, status);

-- Scoped staff roles (created after temples — FK target must exist).
-- A user may be manager of temple A and pujari of temple B: one row per
-- (user, role, org, temple). All tenant authorization reads this table.
CREATE TABLE user_roles (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role       VARCHAR(20) NOT NULL
               CHECK (role IN ('org_admin','temple_manager','pujari')),
    org_id     UUID        REFERENCES organizations(id) ON DELETE CASCADE,
    temple_id  UUID        REFERENCES temples(id) ON DELETE CASCADE,
    is_active  BOOLEAN     NOT NULL DEFAULT TRUE,
    granted_by UUID        REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- org_admin scopes to the whole org (temple_id NULL);
    -- temple_manager / pujari must scope to exactly one temple
    CONSTRAINT user_roles_scope CHECK (
        (role = 'org_admin' AND org_id IS NOT NULL AND temple_id IS NULL)
     OR (role IN ('temple_manager','pujari') AND org_id IS NOT NULL AND temple_id IS NOT NULL)
    )
);
-- uniqueness even when org/temple are NULL (platform-wide roles)
CREATE UNIQUE INDEX uq_user_roles ON user_roles
    (user_id, role,
     COALESCE(org_id, nil_uuid()),
     COALESCE(temple_id, nil_uuid()));
CREATE INDEX idx_user_roles_user   ON user_roles (user_id);
CREATE INDEX idx_user_roles_temple ON user_roles (temple_id, role) WHERE is_active;

-- =====================================================================
-- 4) STAFF — TEMPLE MANAGERS AND PUJARIS
-- =====================================================================
-- One user can hold different staff roles at different temples.
-- pujari assignment to bookings happens in bookings.assigned_pujari_id.

CREATE TABLE temple_staff (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    temple_id        UUID        NOT NULL REFERENCES temples(id) ON DELETE CASCADE,
    user_id          UUID        NOT NULL REFERENCES users(id)  ON DELETE CASCADE,
    staff_role       VARCHAR(16) NOT NULL
                     CHECK (staff_role IN ('temple_manager','pujari','staff')),
    designation      VARCHAR(80),                       -- "Head Pujari", "Office Manager"
    specialization   VARCHAR(160),                      -- pujari: "Rudrabhishek, Satyanarayan Katha"
    experience_years SMALLINT    CHECK (experience_years BETWEEN 0 AND 80),
    status           VARCHAR(10) NOT NULL DEFAULT 'invited'
                     CHECK (status IN ('invited','active','inactive')),
    is_primary       BOOLEAN     NOT NULL DEFAULT FALSE,-- primary contact for the temple
    joined_at        TIMESTAMPTZ,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_temple_staff UNIQUE (temple_id, user_id)
);
CREATE INDEX idx_staff_temple ON temple_staff (temple_id, staff_role, status);

-- =====================================================================
-- 5) PAYMENT INSTRUMENTS PER TEMPLE (QR / GATEWAY / BANK)
-- =====================================================================
-- Where devotee money ends up. Secrets (gateway key_secret, bank
-- account numbers) are NEVER stored here — only public references and
-- masked hints. payment-management module resolves the live account.

CREATE TABLE payment_accounts (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    temple_id            UUID        REFERENCES temples(id)      ON DELETE CASCADE,
    org_id               UUID        NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    method               VARCHAR(14) NOT NULL
                         CHECK (method IN ('upi_qr','gateway','bank_transfer')),
    provider             VARCHAR(40) NOT NULL DEFAULT 'none'
                         CHECK (provider IN ('none','razorpay','paytm','phonepe','cashfree','other')),
    upi_vpa              VARCHAR(120),                    -- "temple@upi" for static QR
    qr_image_url         VARCHAR(300),                    -- rendered/verified QR image
    account_holder       VARCHAR(120),                    -- bank account display (masked downstream)
    account_number_masked VARCHAR(20) CHECK (account_number_masked ~ '^[Xx0-9*]{6,20}$'),
    ifsc_masked          VARCHAR(15),
    gateway_account_ref  VARCHAR(120),                    -- provider account/link id (public)
    -- gateway key_secret lives in platform secret store / env, never here
    is_verified          BOOLEAN     NOT NULL DEFAULT FALSE,
    verified_by          UUID        REFERENCES users(id) ON DELETE SET NULL,
    verified_at          TIMESTAMPTZ,
    is_active            BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- a temple goes live with exactly one active instrument of each need:
    -- UPI QR OR gateway for collection; bank_transfer optional payout hint
    CONSTRAINT uq_active_qr_per_temple UNIQUE (temple_id, method, provider)
);
CREATE INDEX idx_payacct_temple ON payment_accounts (temple_id, is_active);
CREATE INDEX idx_payacct_org    ON payment_accounts (org_id);

-- =====================================================================
-- 6) CATALOGUE — PUJAS, PACKAGES, TIME SLOTS, OFFERINGS
-- =====================================================================
-- puja_packages / puja_time_slots stay GLOBAL reference data.
-- offerings (prasad, flowers, gau seva...) stay the platform catalogue
-- (super_admin-managed) in v2; per-temple offerings can be enabled later
-- by filling org_id/temple_id.
-- pujas become tenant-scoped:
--     org_id NULL + temple_id NULL  -> platform template (library)
--     org_id set, temple_id NULL    -> org-level template
--     temple_id set                 -> temple's live offering (org_id must match)

CREATE TABLE puja_packages (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code              VARCHAR(30) NOT NULL UNIQUE,
    name              VARCHAR(60) NOT NULL,
    default_devotees  SMALLINT    NOT NULL CHECK (default_devotees BETWEEN 1 AND 99),
    sort_order        SMALLINT    NOT NULL DEFAULT 0,
    is_active         BOOLEAN     NOT NULL DEFAULT TRUE
);

CREATE TABLE puja_time_slots (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    start_time  TIME        NOT NULL UNIQUE,
    label       VARCHAR(20) NOT NULL,
    sort_order  SMALLINT    NOT NULL DEFAULT 0,
    is_active   BOOLEAN     NOT NULL DEFAULT TRUE
);

CREATE TABLE pujas (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug             VARCHAR(120) NOT NULL,            -- unique per org (platform templates share the nil-org space)
    name             VARCHAR(200) NOT NULL,
    category         VARCHAR(30)  NOT NULL
                     CHECK (category IN ('Wellbeing','Prosperity','Protection','Beginnings')),
    popular_category VARCHAR(20)
                     CHECK (popular_category IN ('deity','dosha','tithis','festivals')),
    deity            VARCHAR(120) NOT NULL,
    price            INTEGER      NOT NULL CHECK (price >= 0),
    duration         VARCHAR(20)  NOT NULL,
    image            VARCHAR(200) NOT NULL,
    detail_image     VARCHAR(200),
    temple_name      VARCHAR(200) NOT NULL,            -- display string for the card
    description      TEXT         NOT NULL,
    full_description TEXT,
    is_popular       BOOLEAN      NOT NULL DEFAULT FALSE,
    sort_order       SMALLINT     NOT NULL DEFAULT 0,
    is_active        BOOLEAN      NOT NULL DEFAULT TRUE,
    org_id           UUID REFERENCES organizations(id) ON DELETE CASCADE,
    temple_id        UUID REFERENCES temples(id)       ON DELETE CASCADE,
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT pujas_scope CHECK (
        temple_id IS NULL OR (org_id IS NOT NULL)
    )
);
-- slug uniqueness within each org; platform templates (org NULL) form one namespace
CREATE UNIQUE INDEX uq_pujas_slug_per_org ON pujas
    (COALESCE(org_id, nil_uuid()), slug);
CREATE INDEX idx_pujas_temple   ON pujas (temple_id, is_active, sort_order);
CREATE INDEX idx_pujas_category ON pujas (category, is_active);
CREATE INDEX idx_pujas_popular  ON pujas (is_popular, sort_order);

CREATE TABLE offerings (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug        VARCHAR(120) NOT NULL UNIQUE,
    name        VARCHAR(160) NOT NULL,
    category    VARCHAR(40)  NOT NULL,
    price       INTEGER      NOT NULL CHECK (price >= 0),
    image       VARCHAR(200) NOT NULL,
    description TEXT         NOT NULL,
    -- NULL = platform catalogue item; set both to make it temple-owned
    org_id      UUID REFERENCES organizations(id) ON DELETE CASCADE,
    temple_id   UUID REFERENCES temples(id)       ON DELETE CASCADE,
    is_active   BOOLEAN      NOT NULL DEFAULT TRUE,
    sort_order  SMALLINT     NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT offerings_scope CHECK (
        temple_id IS NULL OR (org_id IS NOT NULL)
    )
);

-- =====================================================================
-- 7) CHADHAVA CAMPAIGNS (dated, temple-owned)
-- =====================================================================
CREATE TABLE chadhava_campaigns (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug             VARCHAR(120) NOT NULL,
    name             VARCHAR(200) NOT NULL,
    label            VARCHAR(80)  NOT NULL,
    event_date       DATE,
    event_date_label VARCHAR(120),
    deity            VARCHAR(120),
    temple           VARCHAR(200) NOT NULL,            -- display string (kept from v1)
    temple_id        UUID        NOT NULL REFERENCES temples(id) ON DELETE CASCADE,
    org_id           UUID        NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    type             VARCHAR(120),
    occasion         VARCHAR(120),
    location         VARCHAR(160),
    amount           INTEGER      NOT NULL CHECK (amount >= 0),
    image            VARCHAR(200) NOT NULL,
    alt_text         VARCHAR(200),
    categories       VARCHAR(20)[] NOT NULL DEFAULT '{}'
                     CHECK (categories <@ ARRAY['ritual','seva','festival']::VARCHAR[]),
    description      TEXT         NOT NULL,
    is_active        BOOLEAN      NOT NULL DEFAULT TRUE,
    sort_order       SMALLINT     NOT NULL DEFAULT 0,
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT uq_campaigns_slug_per_org UNIQUE (org_id, slug)
);
CREATE INDEX idx_campaigns_org    ON chadhava_campaigns (org_id, temple_id, event_date);
CREATE INDEX idx_campaigns_date   ON chadhava_campaigns (event_date);
CREATE INDEX idx_campaigns_cats   ON chadhava_campaigns USING GIN (categories);

CREATE TABLE campaign_offerings (
    campaign_id UUID      NOT NULL REFERENCES chadhava_campaigns(id) ON DELETE CASCADE,
    offering_id UUID      NOT NULL REFERENCES offerings(id) ON DELETE CASCADE,
    sort_order  SMALLINT  NOT NULL DEFAULT 0,
    PRIMARY KEY (campaign_id, offering_id)
);

-- =====================================================================
-- 8) DONATIONS (temple-owned causes)
-- =====================================================================
CREATE TABLE donation_causes (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug             VARCHAR(120) NOT NULL,
    org_id           UUID        NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    temple_id        UUID        NOT NULL REFERENCES temples(id) ON DELETE CASCADE,
    name             VARCHAR(160) NOT NULL,
    category         VARCHAR(40)  NOT NULL,
    intention        VARCHAR(160) NOT NULL,
    suggested_amount INTEGER      NOT NULL CHECK (suggested_amount >= 0),
    image            VARCHAR(200) NOT NULL,
    alt_text         VARCHAR(200),
    description      TEXT         NOT NULL,
    detail           TEXT,
    is_active        BOOLEAN      NOT NULL DEFAULT TRUE,
    sort_order       SMALLINT     NOT NULL DEFAULT 0,
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT uq_causes_slug_per_org UNIQUE (org_id, slug)
);
CREATE INDEX idx_causes_temple ON donation_causes (temple_id, is_active, sort_order);
CREATE INDEX idx_causes_org    ON donation_causes (org_id);

CREATE TABLE donations (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference_no    VARCHAR(24)  NOT NULL UNIQUE,
    org_id          UUID        NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
    temple_id       UUID        NOT NULL REFERENCES temples(id)       ON DELETE RESTRICT,
    user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
    cause_id        UUID         NOT NULL REFERENCES donation_causes(id) ON DELETE RESTRICT,
    seva_type       VARCHAR(60)  NOT NULL,
    amount          INTEGER      NOT NULL CHECK (amount > 0),
    devotee_name    VARCHAR(80)  NOT NULL,
    phone           VARCHAR(10)  NOT NULL CHECK (phone ~ '^[0-9]{10}$'),
    email           VARCHAR(120),
    donation_date   DATE         NOT NULL,
    pan_number      VARCHAR(10),
    country         VARCHAR(60)  NOT NULL DEFAULT 'India',
    state           VARCHAR(80),
    city            VARCHAR(80),
    landmark        VARCHAR(160),
    address         VARCHAR(240),
    postal_code     VARCHAR(10),
    purpose         VARCHAR(240),
    status          VARCHAR(15)  NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending','confirmed','cancelled')),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_donations_user   ON donations (user_id, created_at DESC);
CREATE INDEX idx_donations_cause  ON donations (cause_id);
CREATE INDEX idx_donations_temple ON donations (temple_id, created_at DESC);
CREATE INDEX idx_donations_org    ON donations (org_id, created_at DESC);

-- =====================================================================
-- 9) BOOKINGS — PUJA / CHADHAVA REQUESTS (with pujari assignment)
-- =====================================================================
CREATE TABLE bookings (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference_no      VARCHAR(24)  NOT NULL UNIQUE,
    org_id            UUID        NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
    temple_id         UUID        NOT NULL REFERENCES temples(id) ON DELETE RESTRICT,
    user_id           UUID REFERENCES users(id) ON DELETE SET NULL,
    puja_id           UUID         NOT NULL REFERENCES pujas(id) ON DELETE RESTRICT,
    package_code      VARCHAR(30)  NOT NULL REFERENCES puja_packages(code) ON DELETE RESTRICT,
    temple_id_chosen  UUID REFERENCES temples(id) ON DELETE SET NULL,  -- devotional preference (may equal temple_id)
    preferred_date    DATE         NOT NULL CHECK (preferred_date >= CURRENT_DATE),
    time_slot_id      UUID REFERENCES puja_time_slots(id) ON DELETE SET NULL,
    devotees          SMALLINT     NOT NULL DEFAULT 1 CHECK (devotees BETWEEN 1 AND 99),
    participants      VARCHAR(240) NOT NULL,
    gotra             VARCHAR(80),
    whatsapp_number   VARCHAR(15) NOT NULL,
    calling_number    VARCHAR(15) NOT NULL,
    aashirwad_box     BOOLEAN      NOT NULL DEFAULT FALSE,
    puja_amount       INTEGER      NOT NULL DEFAULT 0,
    addons_amount     INTEGER      NOT NULL DEFAULT 0,
    total_amount      INTEGER      NOT NULL DEFAULT 0,
    -- pujari workflow
    assigned_pujari_id UUID REFERENCES users(id) ON DELETE SET NULL,
    performed_status   VARCHAR(12) NOT NULL DEFAULT 'unassigned'
                       CHECK (performed_status IN ('unassigned','scheduled','in_progress',
                                                   'performed','completed')),
    performed_at      TIMESTAMPTZ,
    status            VARCHAR(15)  NOT NULL DEFAULT 'pending'
                      CHECK (status IN ('pending','confirmed','cancelled','completed')),
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_bookings_user    ON bookings (user_id, created_at DESC);
CREATE INDEX idx_bookings_temple  ON bookings (temple_id, preferred_date);
CREATE INDEX idx_bookings_org     ON bookings (org_id, created_at DESC);
CREATE INDEX idx_bookings_pujari  ON bookings (assigned_pujari_id, performed_status);
CREATE INDEX idx_bookings_puja    ON bookings (puja_id, preferred_date);

CREATE TABLE booking_addons (
    id          UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id  UUID    NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    offering_id UUID    NOT NULL REFERENCES offerings(id) ON DELETE RESTRICT,
    quantity    SMALLINT NOT NULL CHECK (quantity BETWEEN 1 AND 99),
    unit_price  INTEGER NOT NULL CHECK (unit_price >= 0),
    UNIQUE (booking_id, offering_id)
);

CREATE TABLE chadhava_requests (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference_no     VARCHAR(24)  NOT NULL UNIQUE,
    org_id           UUID        NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
    temple_id        UUID        NOT NULL REFERENCES temples(id) ON DELETE RESTRICT,
    user_id          UUID REFERENCES users(id) ON DELETE SET NULL,
    campaign_id      UUID         NOT NULL REFERENCES chadhava_campaigns(id) ON DELETE RESTRICT,
    assigned_pujari_id UUID REFERENCES users(id) ON DELETE SET NULL,
    performed_status VARCHAR(12)  NOT NULL DEFAULT 'unassigned'
                     CHECK (performed_status IN ('unassigned','scheduled','in_progress',
                                                 'performed','completed')),
    performed_at     TIMESTAMPTZ,
    package_code     VARCHAR(30)  NOT NULL DEFAULT 'individual',
    devotee_name     VARCHAR(80)  NOT NULL,
    phone            VARCHAR(10)  NOT NULL CHECK (phone ~ '^[0-9]{10}$'),
    gotra            VARCHAR(80),
    intention        TEXT,
    campaign_amount  INTEGER      NOT NULL DEFAULT 0,
    addons_amount    INTEGER      NOT NULL DEFAULT 0,
    total_amount     INTEGER      NOT NULL DEFAULT 0,
    payment_method   VARCHAR(15)
                     CHECK (payment_method IN ('upi','card','netbanking')),
    status           VARCHAR(15)  NOT NULL DEFAULT 'pending'
                     CHECK (status IN ('pending','confirmed','cancelled','completed')),
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_chadhava_req_user     ON chadhava_requests (user_id, created_at DESC);
CREATE INDEX idx_chadhava_req_campaign ON chadhava_requests (campaign_id);
CREATE INDEX idx_chadhava_req_temple   ON chadhava_requests (temple_id, created_at DESC);
CREATE INDEX idx_chadhava_req_pujari   ON chadhava_requests (assigned_pujari_id, performed_status);

CREATE TABLE chadhava_request_addons (
    id          UUID     PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id  UUID     NOT NULL REFERENCES chadhava_requests(id) ON DELETE CASCADE,
    offering_id UUID     NOT NULL REFERENCES offerings(id) ON DELETE RESTRICT,
    quantity    SMALLINT NOT NULL CHECK (quantity BETWEEN 1 AND 99),
    unit_price  INTEGER  NOT NULL CHECK (unit_price >= 0),
    UNIQUE (request_id, offering_id)
);

-- =====================================================================
-- 10) PAYMENTS (gateway-ready) + GATEWAY EVENT LOG
-- =====================================================================
CREATE TABLE payments (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference_no       VARCHAR(24)  NOT NULL UNIQUE,
    org_id             UUID REFERENCES organizations(id) ON DELETE SET NULL,
    temple_id          UUID REFERENCES temples(id)       ON DELETE SET NULL,
    payment_account_id UUID REFERENCES payment_accounts(id) ON DELETE SET NULL,
    request_type       VARCHAR(10)  NOT NULL
                       CHECK (request_type IN ('booking','chadhava','donation')),
    booking_id          UUID REFERENCES bookings(id)         ON DELETE CASCADE,
    chadhava_req_id     UUID REFERENCES chadhava_requests(id) ON DELETE CASCADE,
    donation_id         UUID REFERENCES donations(id)        ON DELETE CASCADE,
    CONSTRAINT payments_target CHECK (
        (booking_id IS NOT NULL)::int
      + (chadhava_req_id IS NOT NULL)::int
      + (donation_id IS NOT NULL)::int = 1
    ),
    method             VARCHAR(15)  NOT NULL
                       CHECK (method IN ('upi','card','netbanking')),
    upi_app            VARCHAR(30),
    bank               VARCHAR(60),
    card_last4         VARCHAR(4) CHECK (card_last4 ~ '^[0-9]{4}$'),
    amount             INTEGER      NOT NULL CHECK (amount >= 0),
    -- gateway linkage (Razorpay-style; provider-agnostic columns)
    gateway_order_id   VARCHAR(80),
    gateway_payment_id VARCHAR(80),
    gateway_signature  VARCHAR(200),                     -- verification hash, not a secret
    initiated_at       TIMESTAMPTZ,
    paid_at            TIMESTAMPTZ,
    status             VARCHAR(12)  NOT NULL DEFAULT 'selected'
                       CHECK (status IN ('selected','initiated','paid','failed','refunded')),
    created_at         TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_payments_lookup  ON payments (request_type, created_at DESC);
CREATE INDEX idx_payments_org     ON payments (org_id, created_at DESC);
CREATE INDEX idx_payments_gateway ON payments (gateway_order_id);

-- Raw webhook/event log — reconcile and replay safely
CREATE TABLE gateway_events (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider        VARCHAR(40)  NOT NULL,
    event_type      VARCHAR(60)  NOT NULL,             -- payment.captured, refund.processed ...
    order_id        VARCHAR(80),
    payment_id      VARCHAR(80),
    payload         JSONB        NOT NULL,             -- raw event body
    signature_valid BOOLEAN      NOT NULL DEFAULT FALSE,
    status          VARCHAR(12)  NOT NULL DEFAULT 'received'
                    CHECK (status IN ('received','processed','ignored','failed')),
    processed_at    TIMESTAMPTZ,
    received_at     TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_gateway_events_order ON gateway_events (order_id, received_at DESC);
CREATE INDEX idx_gateway_events_status ON gateway_events (status) WHERE status = 'received';

-- =====================================================================
-- 11) CONTENT (platform-level, shared across tenants)
-- =====================================================================
CREATE TABLE zodiac_signs (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug       VARCHAR(30) NOT NULL UNIQUE,
    name_en    VARCHAR(30) NOT NULL,
    name_hi    VARCHAR(30) NOT NULL,
    symbol     VARCHAR(8)  NOT NULL,
    sort_order SMALLINT    NOT NULL DEFAULT 0
);

CREATE TABLE rashifal_readings (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sign_id      UUID   NOT NULL REFERENCES zodiac_signs(id) ON DELETE CASCADE,
    reading_date DATE   NULL,
    text_en      TEXT   NOT NULL,
    text_hi      TEXT,
    UNIQUE (sign_id, reading_date)
);

CREATE TABLE gyan_articles (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug         VARCHAR(160) NOT NULL UNIQUE,
    title        VARCHAR(200) NOT NULL,
    category     VARCHAR(20)  NOT NULL
                 CHECK (category IN ('mantras','aarti','chalisa','stotra','festivals','temples','mythology')),
    excerpt      TEXT         NOT NULL,
    image        VARCHAR(200) NOT NULL,
    sort_order   SMALLINT     NOT NULL DEFAULT 0,
    is_published BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_gyan_category ON gyan_articles (category, is_published);

CREATE TABLE reviews (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scope        VARCHAR(12) NOT NULL
                 CHECK (scope IN ('temples','chadhava','donation','rashifal','puja','platform')),
    org_id       UUID REFERENCES organizations(id) ON DELETE CASCADE,
    temple_id    UUID REFERENCES temples(id) ON DELETE CASCADE,
    author_name  VARCHAR(80) NOT NULL,
    author_city  VARCHAR(80),
    rating       SMALLINT    NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment      TEXT        NOT NULL,
    is_sample    BOOLEAN     NOT NULL DEFAULT TRUE,
    is_approved  BOOLEAN     NOT NULL DEFAULT TRUE,
    sort_order   SMALLINT    NOT NULL DEFAULT 0,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_reviews_scope ON reviews (scope, is_approved, sort_order);
CREATE INDEX idx_reviews_temple ON reviews (temple_id) WHERE temple_id IS NOT NULL;

CREATE TABLE faqs (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scope      VARCHAR(12) NOT NULL
               CHECK (scope IN ('home','puja','temples','chadhava','donation','rashifal')),
    org_id     UUID REFERENCES organizations(id) ON DELETE CASCADE,  -- NULL = platform FAQ
    temple_id  UUID REFERENCES temples(id) ON DELETE CASCADE,        -- temple-specific FAQ
    question   TEXT    NOT NULL,
    answer     TEXT    NOT NULL,
    sort_order SMALLINT NOT NULL DEFAULT 0,
    is_active  BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE INDEX idx_faqs_scope ON faqs (scope, is_active, sort_order);

CREATE TABLE panchang_entries (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entry_date    DATE        NOT NULL,
    city          VARCHAR(60) NOT NULL,
    samvat_label  VARCHAR(80) NOT NULL DEFAULT 'Vikram Samvat 2082, Shubh Paksha',
    tithi         VARCHAR(80),
    nakshatra     VARCHAR(80),
    sunrise       VARCHAR(20),
    sunset        VARCHAR(20),
    muhurat       VARCHAR(40),
    UNIQUE (entry_date, city)
);

CREATE TABLE contact_messages (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id     UUID REFERENCES organizations(id) ON DELETE SET NULL,  -- NULL = platform contact
    temple_id  UUID REFERENCES temples(id) ON DELETE SET NULL,        -- temple-specific enquiry
    name       VARCHAR(80)  NOT NULL,
    email      VARCHAR(120) NOT NULL,
    message    TEXT         NOT NULL CHECK (length(message) <= 1000),
    is_read    BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- =====================================================================
-- 12) AUDIT & LOGGING (who did what, when — mandatory per requirements)
-- =====================================================================
-- One row per mutating business action. The service layer writes the
-- before/after snapshot inside the same transaction as the change.

CREATE TABLE audit_logs (
    id          BIGSERIAL    PRIMARY KEY,
    actor_id    UUID        REFERENCES users(id) ON DELETE SET NULL,   -- NULL = system/webhook actor
    actor_phone VARCHAR(10),
    actor_roles VARCHAR(120),                                          -- "org_admin@org-x, temple_manager@temple-y"
    org_id      UUID        REFERENCES organizations(id) ON DELETE SET NULL,
    temple_id   UUID        REFERENCES temples(id)       ON DELETE SET NULL,
    action      VARCHAR(60) NOT NULL,       -- e.g. temple.kyc.approve, puja.create, booking.assign_pujari
    entity_type VARCHAR(60) NOT NULL,       -- e.g. temple, puja, booking, payment_account
    entity_id   UUID,
    changes     JSONB,                      -- {"before": {...}, "after": {...}} (field-level diff)
    ip          INET,
    user_agent  VARCHAR(300),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_audit_org    ON audit_logs (org_id, created_at DESC);
CREATE INDEX idx_audit_temple ON audit_logs (temple_id, created_at DESC);
CREATE INDEX idx_audit_actor  ON audit_logs (actor_id, created_at DESC);
CREATE INDEX idx_audit_entity ON audit_logs (entity_type, entity_id);

-- Every authentication attempt (success and failure) for traceability
CREATE TABLE login_logs (
    id             BIGSERIAL   PRIMARY KEY,
    user_id        UUID       REFERENCES users(id) ON DELETE SET NULL,
    phone          VARCHAR(15),
    role_attempted VARCHAR(30),
    method         VARCHAR(10) NOT NULL CHECK (method IN ('otp','password','refresh')),
    success        BOOLEAN     NOT NULL,
    failure_reason VARCHAR(80),          -- expired | wrong_code | locked | inactive ...
    ip             INET,
    user_agent     VARCHAR(300),
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_login_phone ON login_logs (phone, created_at DESC);
CREATE INDEX idx_login_user  ON login_logs (user_id, created_at DESC);

-- =====================================================================
-- 13) updated_at TRIGGERS (all mutable tables)
-- =====================================================================
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_orgs_updated        BEFORE UPDATE ON organizations       FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_users_updated       BEFORE UPDATE ON users               FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_kyc_updated         BEFORE UPDATE ON kyc_documents       FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_staff_updated       BEFORE UPDATE ON temple_staff        FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_payacct_updated     BEFORE UPDATE ON payment_accounts    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_temples_updated     BEFORE UPDATE ON temples             FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_pujas_updated       BEFORE UPDATE ON pujas               FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_offerings_updated   BEFORE UPDATE ON offerings           FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_campaigns_updated   BEFORE UPDATE ON chadhava_campaigns  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_causes_updated      BEFORE UPDATE ON donation_causes     FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_bookings_updated    BEFORE UPDATE ON bookings            FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_chadhava_updated    BEFORE UPDATE ON chadhava_requests   FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_donations_updated   BEFORE UPDATE ON donations           FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_payments_updated    BEFORE UPDATE ON payments            FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_gyan_updated        BEFORE UPDATE ON gyan_articles       FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- =====================================================================
-- 14) OPTIONAL HARDENING — ROW LEVEL SECURITY (enable at go-live)
-- =====================================================================
-- Defense-in-depth below the application layer. Enable per tenant-
-- scoped table after setting `SET app.org_id = '<uuid>'` on every
-- connection from the tenant-resolved request context. Example:

-- ALTER TABLE pujas ENABLE ROW LEVEL SECURITY;
-- CREATE POLICY pujas_org_isolation ON pujas
--     USING (org_id IS NULL OR org_id::text = current_setting('app.org_id', true));

-- =====================================================================
-- END OF SCHEMA v2
-- =====================================================================
