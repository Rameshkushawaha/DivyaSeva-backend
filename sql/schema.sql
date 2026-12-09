-- =====================================================================
--  DivyaSeva — Temple & Devotion Platform
--  PostgreSQL Schema (v1.0)
--  ------------------------------------------------------------------
--  Converts the static DivyaSeva (Aaradhya) front-end prototype into a
--  dynamic application. Every table below maps 1:1 to a feature that
--  already exists in the static site (see comments on each table).
--
--  Conventions
--    * UUID primary keys (gen_random_uuid()) — safe to expose, no
--      enumeration leaks, standard for modern APIs.
--    * slug (unique, human-readable) used in URLs, replacing the ?id=
--      query strings of the static pages.
--    * Money columns: INTEGER rupees (site prices are whole rupees).
--    * created_at/updated_at timestamptz everywhere for auditing.
--    * CHECK constraints keep statuses/categories closed sets so the
--      API can trust them.
-- =====================================================================

-- Needed on PostgreSQL < 18 for gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- =====================================================================
-- 1) USERS & AUTH
-- =====================================================================
-- The static site stores a "demo profile" in localStorage
-- (aaradhya_profile_v1): name, phone, email, gender, birthDate,
-- birthplace, and gates every booking behind a name + 10-digit mobile
-- + OTP screen. users is the real backend for that profile.

CREATE TABLE users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name     VARCHAR(80)  NOT NULL,
    phone         VARCHAR(10)  NOT NULL UNIQUE
                  CHECK (phone ~ '^[0-9]{10}$'),          -- 10-digit mobile, same rule as the static forms
    email         VARCHAR(120) UNIQUE
                  CHECK (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
    gender        VARCHAR(10)  CHECK (gender IN ('male','female','other')),
    birth_date    DATE,
    birthplace    VARCHAR(120),                            -- profile-details form field
    role          VARCHAR(10)  NOT NULL DEFAULT 'devotee'
                  CHECK (role IN ('devotee','admin')),     -- admin powers the content API
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- OTP codes for the "Request OTP -> Verify & Continue" login dialogs.
-- In production swap the plaintext code for a hash and add an SMS
-- gateway; the schema does not change.
CREATE TABLE otp_codes (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone        VARCHAR(10)  NOT NULL,
    code         VARCHAR(6)   NOT NULL CHECK (code ~ '^[0-9]{6}$'),
    purpose      VARCHAR(20)  NOT NULL DEFAULT 'login'
                 CHECK (purpose IN ('login','booking','chadhava','donation')),
    expires_at   TIMESTAMPTZ  NOT NULL,
    consumed_at  TIMESTAMPTZ,
    attempts     SMALLINT     NOT NULL DEFAULT 0,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_otp_phone ON otp_codes (phone, purpose, created_at DESC);

-- =====================================================================
-- 2) CATALOG — TEMPLES, PUJAS, PACKAGES, TIME SLOTS, OFFERINGS
-- =====================================================================

-- temples.html directory: name, city, state, region filter
-- (All/North/West/South/East), deity search + detail dialog.
CREATE TABLE temples (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug         VARCHAR(120) NOT NULL UNIQUE,
    name         VARCHAR(160) NOT NULL,
    city         VARCHAR(80)  NOT NULL,
    state        VARCHAR(80)  NOT NULL,
    region       VARCHAR(10)  NOT NULL CHECK (region IN ('North','West','South','East')),
    deity        VARCHAR(80)  NOT NULL,
    image        VARCHAR(200) NOT NULL,                    -- card image (jpg or svg illustration)
    image_fallback VARCHAR(200),                           -- data-fallback used by the card component
    description  TEXT         NOT NULL,                   -- card text
    detail       TEXT,                                    -- detail-dialog text
    is_featured  BOOLEAN      NOT NULL DEFAULT FALSE,     -- shown in home "Temples worth discovering."
    sort_order   SMALLINT     NOT NULL DEFAULT 0,
    is_active    BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Booking packages shown in book-puja.html + puja-details.html.
-- individual=1, partner=2, family=5, joint-family=10 devotees.
CREATE TABLE puja_packages (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code              VARCHAR(30) NOT NULL UNIQUE,         -- individual | partner | family | joint-family
    name              VARCHAR(60) NOT NULL,                -- "Individual Puja"
    default_devotees  SMALLINT    NOT NULL CHECK (default_devotees BETWEEN 1 AND 99),
    sort_order        SMALLINT    NOT NULL DEFAULT 0,
    is_active         BOOLEAN     NOT NULL DEFAULT TRUE
);

-- Preferred puja timings of book-puja.html: 07:00/09:00/11:00/17:00.
CREATE TABLE puja_time_slots (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    start_time  TIME        NOT NULL UNIQUE,
    label       VARCHAR(20) NOT NULL,                      -- "7:00 AM"
    sort_order  SMALLINT    NOT NULL DEFAULT 0,
    is_active   BOOLEAN     NOT NULL DEFAULT TRUE
);

-- puja.html catalogue: 16 pujas with category chips
-- (All/Wellbeing/Prosperity/Protection/New beginnings), live keyword
-- search, deity, price, duration, temple, card + detail descriptions.
-- popular_category powers the home "Popular Puja" filter tabs
-- (deity/dosha/tithis/festivals).
CREATE TABLE pujas (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug             VARCHAR(120) NOT NULL UNIQUE,
    name             VARCHAR(200) NOT NULL,
    category         VARCHAR(30)  NOT NULL
                     CHECK (category IN ('Wellbeing','Prosperity','Protection','Beginnings')),
    popular_category VARCHAR(20)
                     CHECK (popular_category IN ('deity','dosha','tithis','festivals')),
    deity            VARCHAR(120) NOT NULL,
    price            INTEGER      NOT NULL CHECK (price >= 0),   -- dakshina per devotee
    duration         VARCHAR(20)  NOT NULL,                      -- "60 min"
    image            VARCHAR(200) NOT NULL,
    detail_image     VARCHAR(200),
    temple_name      VARCHAR(200) NOT NULL,              -- display string, e.g. "Kashi Vishwanath Temple, Varanasi"
    description      TEXT         NOT NULL,              -- short card text
    full_description TEXT,                               -- "About the puja" tab on puja-details.html
    is_popular       BOOLEAN      NOT NULL DEFAULT FALSE,-- shows in home Popular Puja grid
    sort_order       SMALLINT     NOT NULL DEFAULT 0,
    is_active        BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_pujas_category ON pujas (category, is_active);
CREATE INDEX idx_pujas_popular  ON pujas (is_popular, sort_order);

-- Optional link "this puja is associated with one of the 6 directory
-- temples" (many pujas use custom names, so it stays nullable).
ALTER TABLE pujas
    ADD COLUMN temple_id UUID REFERENCES temples(id) ON DELETE SET NULL;

-- Chadhava seva items (chadhava.html cards + "+ Add" services inside
-- the puja/chadhava booking wizards): 10 items with category, price.
CREATE TABLE offerings (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug        VARCHAR(120) NOT NULL UNIQUE,
    name        VARCHAR(160) NOT NULL,
    category    VARCHAR(40)  NOT NULL,                   -- Rituals | Flowers | Seva | Community Seva | Temple Rituals | Festival Offering
    price       INTEGER      NOT NULL CHECK (price >= 0),
    image       VARCHAR(200) NOT NULL,
    description TEXT         NOT NULL,
    is_active   BOOLEAN      NOT NULL DEFAULT TRUE,
    sort_order  SMALLINT     NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- =====================================================================
-- 3) CHADHAVA CAMPAIGNS (dated festival offerings)
-- =====================================================================
-- chadhava.html "All Chadhavas": dated campaign cards with occasion,
-- temple/location, scheduled date + countdown, categories
-- (ritual/seva/festival) and the wizard gate behind login.

CREATE TABLE chadhava_campaigns (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug             VARCHAR(120) NOT NULL UNIQUE,
    name             VARCHAR(200) NOT NULL,
    label            VARCHAR(80)  NOT NULL,              -- badge text "YAMA DWITIYA · 11 NOV"
    event_date       DATE,                                -- drives the live countdown
    event_date_label VARCHAR(120),                       -- "Wed, 11 Nov 2026 · Kartik Shukla Dwitiya"
    deity            VARCHAR(120),
    temple           VARCHAR(200) NOT NULL,
    type             VARCHAR(120),                       -- "Chadhava and Deep Daan"
    occasion         VARCHAR(120),                       -- "Yama Dwitiya"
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
    updated_at       TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_campaigns_date ON chadhava_campaigns (event_date);
CREATE INDEX idx_campaigns_cats ON chadhava_campaigns USING GIN (categories);

-- Which extra services each campaign offers in its wizard
-- (the campaignOfferingIds map in script.js).
CREATE TABLE campaign_offerings (
    campaign_id UUID      NOT NULL REFERENCES chadhava_campaigns(id) ON DELETE CASCADE,
    offering_id UUID      NOT NULL REFERENCES offerings(id) ON DELETE CASCADE,
    sort_order  SMALLINT  NOT NULL DEFAULT 0,
    PRIMARY KEY (campaign_id, offering_id)
);

-- =====================================================================
-- 4) DONATIONS
-- =====================================================================
-- donation.html: 19 seva causes with category, intention, suggested
-- amount, imagery and long detail text; donation-checkout.html runs
-- the 4-step flow (type+amount -> donor details -> review -> payment).

CREATE TABLE donation_causes (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug             VARCHAR(120) NOT NULL UNIQUE,
    name             VARCHAR(160) NOT NULL,
    category         VARCHAR(40)  NOT NULL,              -- "FOOD SEVA", "TEMPLE SEVA"...
    intention        VARCHAR(160) NOT NULL,              -- "Prasad and meal offering"
    suggested_amount INTEGER      NOT NULL CHECK (suggested_amount >= 0),
    image            VARCHAR(200) NOT NULL,
    alt_text         VARCHAR(200),
    description      TEXT         NOT NULL,              -- card text
    detail           TEXT,                               -- detail page text
    is_active        BOOLEAN      NOT NULL DEFAULT TRUE,
    sort_order       SMALLINT     NOT NULL DEFAULT 0,
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- One submitted donation (replaces the "demo intention" of the static
-- checkout, which never persisted anything).
CREATE TABLE donations (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference_no    VARCHAR(24)  NOT NULL UNIQUE,       -- AR-XXXXXXXX-XXXX
    user_id         UUID REFERENCES users(id) ON DELETE SET NULL,   -- logged-in donor, if any
    cause_id        UUID         NOT NULL REFERENCES donation_causes(id) ON DELETE RESTRICT,
    seva_type       VARCHAR(60)  NOT NULL,              -- seva-type choice on step 1
    amount          INTEGER      NOT NULL CHECK (amount > 0),
    devotee_name    VARCHAR(80)  NOT NULL,
    phone           VARCHAR(10)  NOT NULL CHECK (phone ~ '^[0-9]{10}$'),
    email           VARCHAR(120),
    donation_date   DATE         NOT NULL,
    pan_number      VARCHAR(10),                        -- optional, tax receipts
    country         VARCHAR(60)  NOT NULL DEFAULT 'India',
    state           VARCHAR(80),
    city            VARCHAR(80),                        -- incl. "Other" city free text
    landmark        VARCHAR(160),
    address         VARCHAR(240),
    postal_code     VARCHAR(10),
    purpose         VARCHAR(240),                       -- "reason / purpose" field
    status          VARCHAR(15)  NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending','confirmed','cancelled')),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_donations_user  ON donations (user_id, created_at DESC);
CREATE INDEX idx_donations_cause ON donations (cause_id);

-- =====================================================================
-- 5) BOOKINGS — PUJA, CHADHAVA, OFFERING REQUESTS
-- =====================================================================
-- The static wizard (book-puja -> fill-details -> review-booking ->
-- payment-method) kept everything in sessionStorage. bookings persists
-- the whole flow server-side with a reference number.

CREATE TABLE bookings (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference_no   VARCHAR(24)  NOT NULL UNIQUE,        -- AR-XXXXXXXX-XXXX
    user_id        UUID REFERENCES users(id) ON DELETE SET NULL,  -- login-gated flow
    puja_id        UUID         NOT NULL REFERENCES pujas(id) ON DELETE RESTRICT,
    package_code   VARCHAR(30)  NOT NULL REFERENCES puja_packages(code) ON DELETE RESTRICT,
    temple_id      UUID REFERENCES temples(id) ON DELETE SET NULL, -- chosen in booking form
    preferred_date DATE         NOT NULL CHECK (preferred_date >= CURRENT_DATE),
    time_slot_id   UUID REFERENCES puja_time_slots(id) ON DELETE SET NULL,
    devotees       SMALLINT     NOT NULL DEFAULT 1 CHECK (devotees BETWEEN 1 AND 99),
    participants   VARCHAR(240) NOT NULL,               -- participant name(s)
    gotra          VARCHAR(80),                         -- optional
    whatsapp_number  VARCHAR(15) NOT NULL,
    calling_number   VARCHAR(15) NOT NULL,
    aashirwad_box  BOOLEAN      NOT NULL DEFAULT FALSE, -- "Aashirwad Box: yes/no"
    puja_amount    INTEGER      NOT NULL DEFAULT 0,     -- price * devotees
    addons_amount  INTEGER      NOT NULL DEFAULT 0,     -- sum of booking_addons
    total_amount   INTEGER      NOT NULL DEFAULT 0,
    status         VARCHAR(15)  NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending','confirmed','cancelled','completed')),
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_bookings_user ON bookings (user_id, created_at DESC);
CREATE INDEX idx_bookings_puja ON bookings (puja_id, preferred_date);

-- Optional additional services selected in the wizard
-- (offerings with +/- quantity steppers, max 99 each).
CREATE TABLE booking_addons (
    id          UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id  UUID    NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    offering_id UUID    NOT NULL REFERENCES offerings(id) ON DELETE RESTRICT,
    quantity    SMALLINT NOT NULL CHECK (quantity BETWEEN 1 AND 99),
    unit_price  INTEGER NOT NULL CHECK (unit_price >= 0),  -- price snapshot at booking time
    UNIQUE (booking_id, offering_id)
);

-- chadhava-booking.html wizard result: campaign + devotee details +
-- optional services + demo payment choice. The static site saved this
-- one request to localStorage — now it reaches the database.
CREATE TABLE chadhava_requests (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference_no     VARCHAR(24)  NOT NULL UNIQUE,
    user_id          UUID REFERENCES users(id) ON DELETE SET NULL,
    campaign_id      UUID         NOT NULL REFERENCES chadhava_campaigns(id) ON DELETE RESTRICT,
    package_code     VARCHAR(30)  NOT NULL DEFAULT 'individual',
    devotee_name     VARCHAR(80)  NOT NULL,
    phone            VARCHAR(10)  NOT NULL CHECK (phone ~ '^[0-9]{10}$'),
    gotra            VARCHAR(80),
    intention        TEXT,                                -- prayer intention / sankalp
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

CREATE TABLE chadhava_request_addons (
    id          UUID     PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id  UUID     NOT NULL REFERENCES chadhava_requests(id) ON DELETE CASCADE,
    offering_id UUID     NOT NULL REFERENCES offerings(id) ON DELETE RESTRICT,
    quantity    SMALLINT NOT NULL CHECK (quantity BETWEEN 1 AND 99),
    unit_price  INTEGER  NOT NULL CHECK (unit_price >= 0),
    UNIQUE (request_id, offering_id)
);

-- =====================================================================
-- 6) PAYMENTS (demo / gateway-ready)
-- =====================================================================
-- payment-method.html lets the devotee choose UPI / Card / Netbanking.
-- No real gateway is wired (same as the static site); payments records
-- the chosen method and amount so a regulated gateway can be plugged
-- in later without schema changes. Card numbers are never stored.

CREATE TABLE payments (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference_no  VARCHAR(24)  NOT NULL UNIQUE,
    request_type  VARCHAR(10)  NOT NULL
                  CHECK (request_type IN ('booking','chadhava','donation')),
    booking_id       UUID REFERENCES bookings(id)         ON DELETE CASCADE,
    chadhava_req_id  UUID REFERENCES chadhava_requests(id) ON DELETE CASCADE,
    donation_id      UUID REFERENCES donations(id)        ON DELETE CASCADE,
    -- exactly one target row
    CONSTRAINT payments_target CHECK (
        (booking_id IS NOT NULL)::int
      + (chadhava_req_id IS NOT NULL)::int
      + (donation_id IS NOT NULL)::int = 1
    ),
    method        VARCHAR(15)  NOT NULL
                  CHECK (method IN ('upi','card','netbanking')),
    upi_app       VARCHAR(30),                          -- when method = upi
    bank          VARCHAR(60),                          -- when method = netbanking
    -- card details are NEVER persisted (PCI) — only a masked hint
    card_last4    VARCHAR(4) CHECK (card_last4 ~ '^[0-9]{4}$'),
    amount        INTEGER      NOT NULL CHECK (amount >= 0),
    status        VARCHAR(12)  NOT NULL DEFAULT 'selected'
                  CHECK (status IN ('selected','initiated','paid','failed','refunded')),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_payments_lookup ON payments (request_type, created_at DESC);

-- =====================================================================
-- 7) CONTENT — RASHIFAL, GYAN, REVIEWS, FAQS, PANCHANG, CONTACT
-- =====================================================================

-- rashifal.html: 12 zodiac sign cards. Sign names carry Hindi labels
-- for the language switcher; readings are date-keyed so the admin can
-- publish a fresh reading per sign per day (falls back to the most
-- recent one).
CREATE TABLE zodiac_signs (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug       VARCHAR(30) NOT NULL UNIQUE,               -- aries ... pisces
    name_en    VARCHAR(30) NOT NULL,
    name_hi    VARCHAR(30) NOT NULL,                      -- "मेष"
    symbol     VARCHAR(8)  NOT NULL,                      -- ♈
    sort_order SMALLINT    NOT NULL DEFAULT 0
);

CREATE TABLE rashifal_readings (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sign_id     UUID   NOT NULL REFERENCES zodiac_signs(id) ON DELETE CASCADE,
    reading_date DATE  NULL,                             -- NULL = evergreen default reading
    text_en     TEXT   NOT NULL,
    text_hi     TEXT,
    UNIQUE (sign_id, reading_date)
);

-- gyan.html: knowledge articles with categories
-- (mantras/aarti/chalisa/stotra/festivals/temples/mythology) and the
-- search box that filters by title + text.
CREATE TABLE gyan_articles (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug        VARCHAR(160) NOT NULL UNIQUE,
    title       VARCHAR(200) NOT NULL,
    category    VARCHAR(20)  NOT NULL
                CHECK (category IN ('mantras','aarti','chalisa','stotra','festivals','temples','mythology')),
    excerpt     TEXT         NOT NULL,                   -- card body text
    image       VARCHAR(200) NOT NULL,
    sort_order  SMALLINT     NOT NULL DEFAULT 0,
    is_published BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_gyan_category ON gyan_articles (category, is_published);

-- Sample "Reviews & Ratings" sections (temples/chadhava/donation/
-- rashifal pages). scope + nullable temple_id let reviews attach to
-- the platform or a specific temple; real devotee reviews land in the
-- same table once moderation is added.
CREATE TABLE reviews (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scope      VARCHAR(12) NOT NULL
               CHECK (scope IN ('temples','chadhava','donation','rashifal','puja','platform')),
    temple_id  UUID REFERENCES temples(id) ON DELETE CASCADE,
    author_name  VARCHAR(80) NOT NULL,
    author_city  VARCHAR(80),
    rating     SMALLINT    NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment    TEXT        NOT NULL,
    is_sample  BOOLEAN     NOT NULL DEFAULT TRUE,         -- demo reviews shipped with the seed
    is_approved BOOLEAN    NOT NULL DEFAULT TRUE,
    sort_order SMALLINT    NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_reviews_scope ON reviews (scope, is_approved, sort_order);

-- FAQ accordions on index/puja/temples/chadhava/donation/rashifal.
CREATE TABLE faqs (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scope      VARCHAR(12) NOT NULL
               CHECK (scope IN ('home','puja','temples','chadhava','donation','rashifal')),
    question   TEXT    NOT NULL,
    answer     TEXT    NOT NULL,
    sort_order SMALLINT NOT NULL DEFAULT 0,
    is_active  BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE INDEX idx_faqs_scope ON faqs (scope, is_active, sort_order);

-- Home "Today's Panchang" card (city select, tithi, nakshatra,
-- sunrise/sunset, shubh muhurat). One row per city per date lets the
-- admin maintain the values; the API falls back to the latest row.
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

-- contact.html form (name/email/message) — the static demo showed
-- "your message was not sent"; here it is actually stored.
CREATE TABLE contact_messages (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name       VARCHAR(80)  NOT NULL,
    email      VARCHAR(120) NOT NULL,
    message    TEXT         NOT NULL CHECK (length(message) <= 1000),
    is_read    BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- =====================================================================
-- 8) AUDITING
-- =====================================================================
-- Keeps updated_at honest on mutable rows.
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated       BEFORE UPDATE ON users              FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_temples_updated     BEFORE UPDATE ON temples            FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_pujas_updated       BEFORE UPDATE ON pujas              FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_offerings_updated   BEFORE UPDATE ON offerings          FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_campaigns_updated   BEFORE UPDATE ON chadhava_campaigns FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_causes_updated      BEFORE UPDATE ON donation_causes    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_bookings_updated    BEFORE UPDATE ON bookings           FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_chadhava_updated    BEFORE UPDATE ON chadhava_requests  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_donations_updated   BEFORE UPDATE ON donations          FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_payments_updated    BEFORE UPDATE ON payments           FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_gyan_updated        BEFORE UPDATE ON gyan_articles      FOR EACH ROW EXECUTE FUNCTION set_updated_at();
