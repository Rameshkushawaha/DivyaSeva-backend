-- =====================================================================
--  DivyaSeva — Seed data v2.0 — MULTI-TENANT DEMO PLATFORM
--  ------------------------------------------------------------------
--  Companion to : schema-v2-multitenant.sql (run that FIRST)
--  How to run   : npm run db:setup   (drops + recreates schema, then)
--                 psql "$DATABASE_URL" -f backend/sql/seed-v2-multitenant.sql
--                 (or the same file through scripts/run-sql.js)
--
--  Idempotency
--    * Reference/platform tables use ON CONFLICT DO NOTHING.
--    * Tenant rows use FIXED UUIDs (orgs a0000000-... temples b0000000-...,
--      users c0000000-...) so re-runs collide on PK and are skipped.
--    * kyc_documents has no natural key -> plain INSERTs; the file is
--      meant for a fresh schema (npm run db:setup drops the schema first).
--
--  Demo accounts (phones are the login handles)
--    super admin : 9000000001 / super@divyaseva.in  (super_admin, scrypt
--                  hash pre-computed by the platform team)
--    org admins  : 9000000002 (Sanatan Trust Admin)  — password Org@123
--                  9000000003 (Kashi Devasthanam Admin) — password Org@123
--    manager     : 9000000004 (Temple Manager — Ujjain) — password Manager@123
--    pujaris     : 9000000006..9000000009 — password Pujari@123
--    devotees    : 9999999999 / 9812345678 / 9823456789 — OTP only
--
-- =====================================================================

BEGIN;


-- =====================================================================
-- 1) TENANTS — PLANS + ORGANIZATIONS
-- =====================================================================

INSERT INTO plans (code, name, monthly_price, max_temples, commission_pct, features, is_active) VALUES
('starter',    'Starter Plan',    999,   2, 5.00, '{"max_temples": 2,  "commission_pct": 5, "support": "email"}',     TRUE)
ON CONFLICT (code) DO NOTHING;
INSERT INTO plans (code, name, monthly_price, max_temples, commission_pct, features, is_active) VALUES
('growth',     'Growth Plan',     2499,  10, 3.00, '{"max_temples": 10, "commission_pct": 3, "support": "priority"}',  TRUE)
ON CONFLICT (code) DO NOTHING;
INSERT INTO plans (code, name, monthly_price, max_temples, commission_pct, features, is_active) VALUES
('enterprise', 'Enterprise Plan', 9999,  50, 2.00, '{"max_temples": 50, "commission_pct": 2, "support": "dedicated"}', TRUE)
ON CONFLICT (code) DO NOTHING;

INSERT INTO organizations (id, slug, name, legal_name, contact_phone, contact_email, address, city, state, pincode, plan_code, status, settings) VALUES
('a0000000-0000-4000-8000-000000000001', 'sanatan-dharma-trust', 'Sanatan Dharma Trust',
 'Sanatan Dharma Trust (Registered Public Charitable Trust)', '9800000001', 'contact@sanatandharma.org',
 '12, Ashram Road, Navrangpura', 'Ahmedabad', 'Gujarat', '380009', 'growth', 'active',
 '{"default_language": "en", "notifications": {"email": true, "sms": true}}')
ON CONFLICT DO NOTHING;

INSERT INTO organizations (id, slug, name, legal_name, contact_phone, contact_email, address, city, state, pincode, plan_code, status, settings) VALUES
('a0000000-0000-4000-8000-000000000002', 'kashi-devasthanam', 'Kashi Devasthanam',
 'Kashi Devasthanam (Registered Society)', '9800000002', 'contact@kashidevasthanam.org',
 'Dashashwamedh Ghat Road, Godowlia', 'Varanasi', 'Uttar Pradesh', '221001', 'starter', 'active',
 '{"default_language": "hi", "notifications": {"email": true, "sms": false}}')
ON CONFLICT DO NOTHING;

-- =====================================================================
-- 2) IDENTITY — USERS (fixed UUIDs so roles/bookings/logs can FK them)
--    super=c...0001, org1admin=c...0002, org2admin=c...0003,
--    manager1=c...0004, pujari1=c...0006, pujari2=c...0007,
--    pujari3=c...0008, pujari4=c...0009, demo devotee=c...0000,
--    d2 (Anita)=c...0012, d3 (Rahul)=c...0013
-- =====================================================================

INSERT INTO users (id, full_name, phone, email, role, password_hash, is_active) VALUES
('c0000000-0000-4000-8000-000000000001', 'Platform Super Admin', '9000000001', 'super@divyaseva.in',
 'super_admin', 'scrypt:7d215b0f91884b6d39d42f107d57d507:28e37495360f8ad4c46615357ddbf53e082eb23f29e335f72f6ff67136945d374ea1e16fe87ee593ad65668305cbad2764f9b21bc598086b4a7dfbf664316d10', TRUE)
ON CONFLICT DO NOTHING;

INSERT INTO users (id, full_name, phone, email, role, password_hash, is_active) VALUES
('c0000000-0000-4000-8000-000000000002', 'Sanatan Trust Admin', '9000000002', 'admin@sanatandharma.org',
 'devotee', 'scrypt:3aa67e0e812e0e32960a73fd5fbbc264:962583e2fd93f99a5a09cbed68a9bbcfdc1d95349403f482b4c406c951703739cc1b94f17c3ffab85a87c010379ce626e56e30073c2cd45faed5b09eb2fbc766', TRUE)
ON CONFLICT DO NOTHING;

INSERT INTO users (id, full_name, phone, email, role, password_hash, is_active) VALUES
('c0000000-0000-4000-8000-000000000003', 'Kashi Devasthanam Admin', '9000000003', 'admin@kashidevasthanam.org',
 'devotee', 'scrypt:3aa67e0e812e0e32960a73fd5fbbc264:962583e2fd93f99a5a09cbed68a9bbcfdc1d95349403f482b4c406c951703739cc1b94f17c3ffab85a87c010379ce626e56e30073c2cd45faed5b09eb2fbc766', TRUE)
ON CONFLICT DO NOTHING;

INSERT INTO users (id, full_name, phone, email, role, password_hash, is_active) VALUES
('c0000000-0000-4000-8000-000000000004', 'Temple Manager — Ujjain', '9000000004', 'manager.ujjain@sanatandharma.org',
 'devotee', 'scrypt:9772495a96d7f1739a117c4c084b8a91:726947162c672c489ba6b13a89d242225f704855b751680f5f89eb128ce367c6b0bb48ab423ed8e4f58a71650a40945872821bb8fccdfcecc1eb229cfc989da7', TRUE)
ON CONFLICT DO NOTHING;

INSERT INTO users (id, full_name, phone, email, role, password_hash, is_active) VALUES
('c0000000-0000-4000-8000-000000000006', 'Pandit Ramesh Shastri', '9000000006', 'ramesh.shastri@sanatandharma.org',
 'devotee', 'scrypt:6ba64d01c8352c77c57cae6f92b30512:2d8ca8b352bc0e559607d1d4467143c55685214f7d824e97eb38e1cfe5d785e8f694310b86c9b80ccbd91b897e324fd1e79cf8dc00d4681e4bd38d49539ac797', TRUE)
ON CONFLICT DO NOTHING;

INSERT INTO users (id, full_name, phone, email, role, password_hash, is_active) VALUES
('c0000000-0000-4000-8000-000000000007', 'Pandit Devdatt Joshi', '9000000007', 'devdatt.joshi@sanatandharma.org',
 'devotee', 'scrypt:6ba64d01c8352c77c57cae6f92b30512:2d8ca8b352bc0e559607d1d4467143c55685214f7d824e97eb38e1cfe5d785e8f694310b86c9b80ccbd91b897e324fd1e79cf8dc00d4681e4bd38d49539ac797', TRUE)
ON CONFLICT DO NOTHING;

INSERT INTO users (id, full_name, phone, email, role, password_hash, is_active) VALUES
('c0000000-0000-4000-8000-000000000008', 'Pandit Ashok Tripathi', '9000000008', 'ashok.tripathi@kashidevasthanam.org',
 'devotee', 'scrypt:6ba64d01c8352c77c57cae6f92b30512:2d8ca8b352bc0e559607d1d4467143c55685214f7d824e97eb38e1cfe5d785e8f694310b86c9b80ccbd91b897e324fd1e79cf8dc00d4681e4bd38d49539ac797', TRUE)
ON CONFLICT DO NOTHING;

INSERT INTO users (id, full_name, phone, email, role, password_hash, is_active) VALUES
('c0000000-0000-4000-8000-000000000009', 'Pandit Vivek Mishra', '9000000009', 'vivek.mishra@kashidevasthanam.org',
 'devotee', 'scrypt:6ba64d01c8352c77c57cae6f92b30512:2d8ca8b352bc0e559607d1d4467143c55685214f7d824e97eb38e1cfe5d785e8f694310b86c9b80ccbd91b897e324fd1e79cf8dc00d4681e4bd38d49539ac797', TRUE)
ON CONFLICT DO NOTHING;

-- Devotees: OTP-only, no password hash
INSERT INTO users (id, full_name, phone, email, role, is_active) VALUES
('c0000000-0000-4000-8000-000000000000', 'Demo Devotee', '9999999999', 'devotee@divyaseva.test', 'devotee', TRUE)
ON CONFLICT DO NOTHING;

INSERT INTO users (id, full_name, phone, email, role, is_active) VALUES
('c0000000-0000-4000-8000-000000000012', 'Anita Sharma', '9812345678', 'anita.sharma@example.com', 'devotee', TRUE)
ON CONFLICT DO NOTHING;

INSERT INTO users (id, full_name, phone, email, role, is_active) VALUES
('c0000000-0000-4000-8000-000000000013', 'Rahul Verma', '9823456789', 'rahul.verma@example.com', 'devotee', TRUE)
ON CONFLICT DO NOTHING;

-- =====================================================================
-- 3) TEMPLES + ONBOARDING / KYC
--    t1..t6 = b0000000-0000-4000-8000-00000000000N
--    t1,t2  : org1, live + featured
--    t3     : org1, ready (payment verified, not yet flipped live)
--    t4     : org2, live + featured
--    t5     : org2, payment_pending (KYC ok, QR not verified)
--    t6     : org2, kyc_pending (docs submitted, awaiting review)
-- =====================================================================

INSERT INTO temples (id, org_id, slug, name, city, state, region, deity, image, image_fallback, description, detail, status, onboarding_step, kyc_status, go_live_at, is_featured, sort_order, is_active) VALUES
('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'mahakaleshwar',
 'Mahakaleshwar Temple', 'Ujjain', 'Madhya Pradesh', 'West', 'Lord Shiva',
 'assets/Mahakaleshwar-Temple.jpg', NULL,
 'A celebrated Jyotirlinga temple in the ancient city of Ujjain.',
 'Mahakaleshwar is one of the twelve traditional Jyotirlinga shrines of Lord Shiva. Ujjain is renowned for its ancient spiritual heritage and rituals associated with the Mahakal tradition.',
 'live', 9, 'approved', now(), TRUE, 1, TRUE)
ON CONFLICT DO NOTHING;

INSERT INTO temples (id, org_id, slug, name, city, state, region, deity, image, image_fallback, description, detail, status, onboarding_step, kyc_status, go_live_at, is_featured, sort_order, is_active) VALUES
('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'siddhivinayak',
 'Shree Siddhivinayak Temple', 'Mumbai', 'Maharashtra', 'West', 'Lord Ganesha',
 'assets/Shri-Ganesh-Puja.jpg', NULL,
 'The revered Ganesha shrine of Mumbai, beloved by devotees across the country.',
 'Shree Siddhivinayak stands in Prabhadevi, Mumbai, and is among the best-known Ganesha temples of Maharashtra. Devotees traditionally begin new ventures with a prayer here, and Tuesdays draw especially large gatherings for darshan.',
 'live', 9, 'approved', now(), TRUE, 2, TRUE)
ON CONFLICT DO NOTHING;

INSERT INTO temples (id, org_id, slug, name, city, state, region, deity, image, image_fallback, description, detail, status, onboarding_step, kyc_status, go_live_at, is_featured, sort_order, is_active) VALUES
('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'somnath',
 'Somnath Temple', 'Veraval', 'Gujarat', 'West', 'Lord Shiva',
 'assets/Somnath-Temple.jpg', NULL,
 'A majestic seaside shrine celebrated for its heritage and devotion.',
 'Somnath sits beside the Arabian Sea in Gujarat and holds an important place in the Jyotirlinga tradition. Its coastal setting and history draw pilgrims from across the country.',
 'ready', 8, 'approved', NULL, FALSE, 3, TRUE)
ON CONFLICT DO NOTHING;

INSERT INTO temples (id, org_id, slug, name, city, state, region, deity, image, image_fallback, description, detail, status, onboarding_step, kyc_status, go_live_at, is_featured, sort_order, is_active) VALUES
('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000002', 'kashi-vishwanath',
 'Kashi Vishwanath Temple', 'Varanasi', 'Uttar Pradesh', 'North', 'Lord Shiva',
 'assets/Kashi-Vishwanath-Temple.jpg', 'assets/temple-kashi.svg',
 'An iconic Shiva shrine in one of India’s most revered pilgrimage cities.',
 'Situated in the spiritual landscape of Varanasi, Kashi Vishwanath is among the most significant temples dedicated to Shiva. The city’s riverfront ghats and longstanding traditions make it a profound place of pilgrimage.',
 'live', 9, 'approved', now(), TRUE, 1, TRUE)
ON CONFLICT DO NOTHING;

INSERT INTO temples (id, org_id, slug, name, city, state, region, deity, image, image_fallback, description, detail, status, onboarding_step, kyc_status, go_live_at, is_featured, sort_order, is_active) VALUES
('b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000002', 'sankat-mochan',
 'Sankat Mochan Hanuman Temple', 'Varanasi', 'Uttar Pradesh', 'North', 'Lord Hanuman',
 'assets/Hanuman-Chalisa-Path.jpg', 'assets/hanuman-puja.svg',
 'A cherished Hanuman shrine in Varanasi, associated with courage and protection.',
 'Sankat Mochan Hanuman Temple was founded by Goswami Tulsidas and stands near the Assi river in Varanasi. Devotees gather for Hanuman Chalisa recitals, especially on Tuesdays and Saturdays.',
 'payment_pending', 7, 'approved', NULL, FALSE, 2, TRUE)
ON CONFLICT DO NOTHING;

INSERT INTO temples (id, org_id, slug, name, city, state, region, deity, image, image_fallback, description, detail, status, onboarding_step, kyc_status, go_live_at, is_featured, sort_order, is_active) VALUES
('b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000002', 'tulsi-manas',
 'Tulsi Manas Mandir', 'Varanasi', 'Uttar Pradesh', 'North', 'Lord Rama',
 'assets/temple-kashi.svg', NULL,
 'A marble temple in Varanasi where Tulsidas is said to have composed the Ramcharitmanas.',
 'Tulsi Manas Mandir stands near Durga Kund in Varanasi, close to the Durga temple. Verses from the Ramcharitmanas are inscribed on its walls, and the gardens depict scenes from the Ramayana.',
 'kyc_pending', 5, 'pending', NULL, FALSE, 3, TRUE)
ON CONFLICT DO NOTHING;

-- =====================================================================
-- 4) STAFF ROLES — user_roles (scoped RBAC) + temple_staff rosters
-- =====================================================================

INSERT INTO user_roles (user_id, role, org_id, temple_id, is_active, granted_by) VALUES
('c0000000-0000-4000-8000-000000000002', 'org_admin',      'a0000000-0000-4000-8000-000000000001', NULL,                                      TRUE, 'c0000000-0000-4000-8000-000000000001')
ON CONFLICT DO NOTHING;
INSERT INTO user_roles (user_id, role, org_id, temple_id, is_active, granted_by) VALUES
('c0000000-0000-4000-8000-000000000003', 'org_admin',      'a0000000-0000-4000-8000-000000000002', NULL,                                      TRUE, 'c0000000-0000-4000-8000-000000000001')
ON CONFLICT DO NOTHING;
INSERT INTO user_roles (user_id, role, org_id, temple_id, is_active, granted_by) VALUES
('c0000000-0000-4000-8000-000000000004', 'temple_manager', 'a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', TRUE, 'c0000000-0000-4000-8000-000000000001')
ON CONFLICT DO NOTHING;
INSERT INTO user_roles (user_id, role, org_id, temple_id, is_active, granted_by) VALUES
('c0000000-0000-4000-8000-000000000006', 'pujari',         'a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', TRUE, 'c0000000-0000-4000-8000-000000000001')
ON CONFLICT DO NOTHING;
INSERT INTO user_roles (user_id, role, org_id, temple_id, is_active, granted_by) VALUES
('c0000000-0000-4000-8000-000000000007', 'pujari',         'a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000002', TRUE, 'c0000000-0000-4000-8000-000000000001')
ON CONFLICT DO NOTHING;
INSERT INTO user_roles (user_id, role, org_id, temple_id, is_active, granted_by) VALUES
('c0000000-0000-4000-8000-000000000008', 'pujari',         'a0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000004', TRUE, 'c0000000-0000-4000-8000-000000000001')
ON CONFLICT DO NOTHING;
INSERT INTO user_roles (user_id, role, org_id, temple_id, is_active, granted_by) VALUES
('c0000000-0000-4000-8000-000000000009', 'pujari',         'a0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000004', TRUE, 'c0000000-0000-4000-8000-000000000001')
ON CONFLICT DO NOTHING;

INSERT INTO temple_staff (temple_id, user_id, staff_role, designation, specialization, experience_years, status, is_primary, joined_at) VALUES
('b0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000004', 'temple_manager', 'Temple Office Manager', NULL, NULL, 'active', FALSE, now() - interval '30 days')
ON CONFLICT DO NOTHING;
INSERT INTO temple_staff (temple_id, user_id, staff_role, designation, specialization, experience_years, status, is_primary, joined_at) VALUES
('b0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000006', 'pujari', 'Head Pujari', 'Rudrabhishek, Mahamrityunjaya', 22, 'active', TRUE, now() - interval '30 days')
ON CONFLICT DO NOTHING;
INSERT INTO temple_staff (temple_id, user_id, staff_role, designation, specialization, experience_years, status, is_primary, joined_at) VALUES
('b0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000007', 'pujari', 'Head Pujari', 'Ganesh Atharvashirsha, Sankashti Chaturthi Vrat', 15, 'active', TRUE, now() - interval '20 days')
ON CONFLICT DO NOTHING;
INSERT INTO temple_staff (temple_id, user_id, staff_role, designation, specialization, experience_years, status, is_primary, joined_at) VALUES
('b0000000-0000-4000-8000-000000000004', 'c0000000-0000-4000-8000-000000000008', 'pujari', 'Head Pujari', 'Rudrabhishek, Satyanarayan Katha', 18, 'active', TRUE, now() - interval '25 days')
ON CONFLICT DO NOTHING;
-- invited (not yet accepted) — shows invited vs active in the staff UI
INSERT INTO temple_staff (temple_id, user_id, staff_role, designation, specialization, experience_years, status, is_primary, joined_at) VALUES
('b0000000-0000-4000-8000-000000000004', 'c0000000-0000-4000-8000-000000000009', 'pujari', 'Pujari', 'Hanuman Chalisa Paath, Sundarkand Paath', 11, 'invited', FALSE, NULL)
ON CONFLICT DO NOTHING;

-- =====================================================================
-- 5) KYC DOCUMENTS (plain INSERTs — no natural key; run on fresh schema)
--    t1..t5 : trust_deed + pan_card + id_proof, all approved
--    t6     : trust_deed + pan_card still pending review
-- =====================================================================

INSERT INTO kyc_documents (org_id, temple_id, doc_type, doc_number, file_url, status, reviewed_by, reviewed_at, remarks) VALUES
('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'trust_deed', 'REG/2011/UJJAIN/0042', '/uploads/kyc/t1/trust-deed.pdf', 'approved', 'c0000000-0000-4000-8000-000000000001', now() - interval '12 days', 'Verified at onboarding');
INSERT INTO kyc_documents (org_id, temple_id, doc_type, doc_number, file_url, status, reviewed_by, reviewed_at, remarks) VALUES
('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'pan_card', 'AABCS5678L', '/uploads/kyc/t1/pan-card.pdf', 'approved', 'c0000000-0000-4000-8000-000000000001', now() - interval '12 days', 'Verified at onboarding');
INSERT INTO kyc_documents (org_id, temple_id, doc_type, doc_number, file_url, status, reviewed_by, reviewed_at, remarks) VALUES
('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'id_proof', 'MP-ID-778899', '/uploads/kyc/t1/id-proof.pdf', 'approved', 'c0000000-0000-4000-8000-000000000001', now() - interval '12 days', 'Verified at onboarding');

INSERT INTO kyc_documents (org_id, temple_id, doc_type, doc_number, file_url, status, reviewed_by, reviewed_at, remarks) VALUES
('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000002', 'trust_deed', 'MH/REG/2015/1123', '/uploads/kyc/t2/trust-deed.pdf', 'approved', 'c0000000-0000-4000-8000-000000000001', now() - interval '12 days', 'Verified at onboarding');
INSERT INTO kyc_documents (org_id, temple_id, doc_type, doc_number, file_url, status, reviewed_by, reviewed_at, remarks) VALUES
('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000002', 'pan_card', 'AACSD9012M', '/uploads/kyc/t2/pan-card.pdf', 'approved', 'c0000000-0000-4000-8000-000000000001', now() - interval '12 days', 'Verified at onboarding');
INSERT INTO kyc_documents (org_id, temple_id, doc_type, doc_number, file_url, status, reviewed_by, reviewed_at, remarks) VALUES
('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000002', 'id_proof', 'MH-ID-334455', '/uploads/kyc/t2/id-proof.pdf', 'approved', 'c0000000-0000-4000-8000-000000000001', now() - interval '12 days', 'Verified at onboarding');

INSERT INTO kyc_documents (org_id, temple_id, doc_type, doc_number, file_url, status, reviewed_by, reviewed_at, remarks) VALUES
('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000003', 'trust_deed', 'GJ/REG/2008/3321', '/uploads/kyc/t3/trust-deed.pdf', 'approved', 'c0000000-0000-4000-8000-000000000001', now() - interval '10 days', 'Verified at onboarding');
INSERT INTO kyc_documents (org_id, temple_id, doc_type, doc_number, file_url, status, reviewed_by, reviewed_at, remarks) VALUES
('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000003', 'pan_card', 'AACTS3456N', '/uploads/kyc/t3/pan-card.pdf', 'approved', 'c0000000-0000-4000-8000-000000000001', now() - interval '10 days', 'Verified at onboarding');
INSERT INTO kyc_documents (org_id, temple_id, doc_type, doc_number, file_url, status, reviewed_by, reviewed_at, remarks) VALUES
('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000003', 'id_proof', 'GJ-ID-667788', '/uploads/kyc/t3/id-proof.pdf', 'approved', 'c0000000-0000-4000-8000-000000000001', now() - interval '10 days', 'Verified at onboarding');

INSERT INTO kyc_documents (org_id, temple_id, doc_type, doc_number, file_url, status, reviewed_by, reviewed_at, remarks) VALUES
('a0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000004', 'trust_deed', 'UP/REG/2012/7714', '/uploads/kyc/t4/trust-deed.pdf', 'approved', 'c0000000-0000-4000-8000-000000000001', now() - interval '11 days', 'Verified at onboarding');
INSERT INTO kyc_documents (org_id, temple_id, doc_type, doc_number, file_url, status, reviewed_by, reviewed_at, remarks) VALUES
('a0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000004', 'pan_card', 'AABKS7788P', '/uploads/kyc/t4/pan-card.pdf', 'approved', 'c0000000-0000-4000-8000-000000000001', now() - interval '11 days', 'Verified at onboarding');
INSERT INTO kyc_documents (org_id, temple_id, doc_type, doc_number, file_url, status, reviewed_by, reviewed_at, remarks) VALUES
('a0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000004', 'id_proof', 'UP-ID-990011', '/uploads/kyc/t4/id-proof.pdf', 'approved', 'c0000000-0000-4000-8000-000000000001', now() - interval '11 days', 'Verified at onboarding');

INSERT INTO kyc_documents (org_id, temple_id, doc_type, doc_number, file_url, status, reviewed_by, reviewed_at, remarks) VALUES
('a0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000005', 'trust_deed', 'UP/REG/2013/8815', '/uploads/kyc/t5/trust-deed.pdf', 'approved', 'c0000000-0000-4000-8000-000000000001', now() - interval '6 days', 'Verified at onboarding');
INSERT INTO kyc_documents (org_id, temple_id, doc_type, doc_number, file_url, status, reviewed_by, reviewed_at, remarks) VALUES
('a0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000005', 'pan_card', 'AAKSM8899Q', '/uploads/kyc/t5/pan-card.pdf', 'approved', 'c0000000-0000-4000-8000-000000000001', now() - interval '6 days', 'Verified at onboarding');
INSERT INTO kyc_documents (org_id, temple_id, doc_type, doc_number, file_url, status, reviewed_by, reviewed_at, remarks) VALUES
('a0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000005', 'id_proof', 'UP-ID-112233', '/uploads/kyc/t5/id-proof.pdf', 'approved', 'c0000000-0000-4000-8000-000000000001', now() - interval '6 days', 'Verified at onboarding');

-- t6 (tulsi-manas): documents submitted, review pending
INSERT INTO kyc_documents (org_id, temple_id, doc_type, doc_number, file_url, status) VALUES
('a0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000006', 'trust_deed', 'UP/REG/2016/9916', '/uploads/kyc/t6/trust-deed.pdf', 'pending');
INSERT INTO kyc_documents (org_id, temple_id, doc_type, doc_number, file_url, status) VALUES
('a0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000006', 'pan_card', 'AAKTM9900R', '/uploads/kyc/t6/pan-card.pdf', 'pending');

-- =====================================================================
-- 6) PAYMENT ACCOUNTS per temple
--    t1..t4 verified UPI QR; t5 QR uploaded but NOT verified (demo);
--    t4 also has a bank_transfer payout hint for org2.
-- =====================================================================

INSERT INTO payment_accounts (temple_id, org_id, method, provider, upi_vpa, qr_image_url, is_verified, verified_by, verified_at, is_active) VALUES
('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'upi_qr', 'paytm', 'mahakaleshwar@upi', '/assets/qr/t1-qr.png', TRUE, 'c0000000-0000-4000-8000-000000000001', now(), TRUE)
ON CONFLICT (temple_id, method, provider) DO NOTHING;
INSERT INTO payment_accounts (temple_id, org_id, method, provider, upi_vpa, qr_image_url, is_verified, verified_by, verified_at, is_active) VALUES
('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'upi_qr', 'phonepe', 'siddhivinayak@upi', '/assets/qr/t2-qr.png', TRUE, 'c0000000-0000-4000-8000-000000000001', now(), TRUE)
ON CONFLICT (temple_id, method, provider) DO NOTHING;
INSERT INTO payment_accounts (temple_id, org_id, method, provider, upi_vpa, qr_image_url, is_verified, verified_by, verified_at, is_active) VALUES
('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'upi_qr', 'paytm', 'somnath@upi', '/assets/qr/t3-qr.png', TRUE, 'c0000000-0000-4000-8000-000000000001', now(), TRUE)
ON CONFLICT (temple_id, method, provider) DO NOTHING;
INSERT INTO payment_accounts (temple_id, org_id, method, provider, upi_vpa, qr_image_url, is_verified, verified_by, verified_at, is_active) VALUES
('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000002', 'upi_qr', 'razorpay', 'kashivishwanath@upi', '/assets/qr/t4-qr.png', TRUE, 'c0000000-0000-4000-8000-000000000001', now(), TRUE)
ON CONFLICT (temple_id, method, provider) DO NOTHING;
-- pending verification — blocks go-live for t5 (payment_pending demo)
INSERT INTO payment_accounts (temple_id, org_id, method, provider, upi_vpa, qr_image_url, is_verified, is_active) VALUES
('b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000002', 'upi_qr', 'none', 'sankatmochan@upi', '/assets/qr/t5-qr.png', FALSE, TRUE)
ON CONFLICT (temple_id, method, provider) DO NOTHING;
-- bank payout hint (masked only — raw numbers are never stored)
INSERT INTO payment_accounts (temple_id, org_id, method, provider, account_holder, account_number_masked, ifsc_masked, is_verified, verified_by, verified_at, is_active) VALUES
('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000002', 'bank_transfer', 'none', 'Kashi Devasthanam - Kashi Vishwanath Temple', 'XXXXXX1234', 'XBK0X1234', TRUE, 'c0000000-0000-4000-8000-000000000001', now(), TRUE)
ON CONFLICT (temple_id, method, provider) DO NOTHING;

-- =====================================================================
-- 7) CATALOGUE — PACKAGES, TIME SLOTS, PUJAS, OFFERINGS
-- =====================================================================

INSERT INTO puja_packages (code, name, default_devotees, sort_order) VALUES ('individual', 'Individual Puja', 1, 1) ON CONFLICT (code) DO NOTHING;
INSERT INTO puja_packages (code, name, default_devotees, sort_order) VALUES ('partner', 'Partner Puja', 2, 2) ON CONFLICT (code) DO NOTHING;
INSERT INTO puja_packages (code, name, default_devotees, sort_order) VALUES ('family', 'Family Puja', 5, 3) ON CONFLICT (code) DO NOTHING;
INSERT INTO puja_packages (code, name, default_devotees, sort_order) VALUES ('joint-family', 'Joint Family Puja', 10, 4) ON CONFLICT (code) DO NOTHING;

INSERT INTO puja_time_slots (start_time, label, sort_order) VALUES ('07:00', '7:00 AM', 1) ON CONFLICT (start_time) DO NOTHING;
INSERT INTO puja_time_slots (start_time, label, sort_order) VALUES ('09:00', '9:00 AM', 2) ON CONFLICT (start_time) DO NOTHING;
INSERT INTO puja_time_slots (start_time, label, sort_order) VALUES ('11:00', '11:00 AM', 3) ON CONFLICT (start_time) DO NOTHING;
INSERT INTO puja_time_slots (start_time, label, sort_order) VALUES ('17:00', '5:00 PM', 4) ON CONFLICT (start_time) DO NOTHING;

-- Pujas — tenant-scoped (content reused from v1 seed.sql); 2 platform
-- templates keep org_id/temple_id NULL.
-- org1 / t1 (Mahakaleshwar)
INSERT INTO pujas (slug, name, category, popular_category, deity, price, duration, image, detail_image, temple_name, description, full_description, is_popular, sort_order, org_id, temple_id) VALUES
('mahakal-rudrabhishek', 'Mahakaleshwar Rudrabhishek', 'Wellbeing', NULL, 'Lord Shiva', 1101, '60 min',
 'assets/Rudrabhishek-Puja.jpg', 'assets/Rudrabhishek-Puja.jpg', 'Mahakaleshwar Temple, Ujjain',
 'A traditional worship of Lord Shiva for inner calm and wellbeing.',
 'Rudrabhishek is a revered Shiva worship in which sacred offerings are made while chanting Vedic mantras. Devotees may choose this prayer with an intention for wellbeing, peace and strength.',
 TRUE, 1, 'a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001')
ON CONFLICT DO NOTHING;
INSERT INTO pujas (slug, name, category, popular_category, deity, price, duration, image, detail_image, temple_name, description, full_description, is_popular, sort_order, org_id, temple_id) VALUES
('mahakal-mahamrityunjaya', 'Mahamrityunjaya Jaap', 'Wellbeing', NULL, 'Lord Shiva', 3101, '120 min',
 'assets/ritual-kalash.svg', 'assets/shiva-puja.svg', 'Mahakaleshwar Temple, Ujjain',
 'A sacred mantra tradition associated with healing and strength.',
 'Mahamrityunjaya Jaap is the devotional chanting of a revered Shiva mantra. The practice offers space for prayer, reflection and intentions for wellbeing and inner strength.',
 FALSE, 2, 'a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001')
ON CONFLICT DO NOTHING;

-- org1 / t2 (Siddhivinayak)
INSERT INTO pujas (slug, name, category, popular_category, deity, price, duration, image, detail_image, temple_name, description, full_description, is_popular, sort_order, org_id, temple_id) VALUES
('siddhivinayak-ganesh', 'Shri Ganesh Puja', 'Beginnings', NULL, 'Lord Ganesha', 751, '45 min',
 'assets/Shri-Ganesh-Puja.jpg', 'assets/Shri-Ganesh-Puja.jpg', 'Shree Siddhivinayak Temple, Mumbai',
 'A beloved ritual for auspicious beginnings and removing obstacles.',
 'Shri Ganesh Puja honours Lord Ganesha, traditionally invoked at the beginning of a new undertaking. The prayer is a way to seek wisdom, auspicious beginnings and steadiness on the path ahead.',
 TRUE, 1, 'a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000002')
ON CONFLICT DO NOTHING;
INSERT INTO pujas (slug, name, category, popular_category, deity, price, duration, image, detail_image, temple_name, description, full_description, is_popular, sort_order, org_id, temple_id) VALUES
('siddhivinayak-lakshmi-kubera', 'Lakshmi Kubera Puja', 'Prosperity', NULL, 'Goddess Lakshmi', 1501, '75 min',
 'assets/Lakshmi-Kubera-Puja.jpg', 'assets/Lakshmi-Kubera-Puja.jpg', 'Shree Siddhivinayak Temple, Mumbai',
 'A heartfelt prayer for abundance, gratitude, and harmony at home.',
 'Lakshmi Kubera Puja brings prayers to Goddess Lakshmi and Lord Kubera, associated with prosperity and abundance. Devotees offer gratitude and set intentions for balance, generosity and harmony.',
 TRUE, 2, 'a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000002')
ON CONFLICT DO NOTHING;

-- org1 / t3 (Somnath) — live catalogue ready for go-live
INSERT INTO pujas (slug, name, category, popular_category, deity, price, duration, image, detail_image, temple_name, description, full_description, is_popular, sort_order, org_id, temple_id) VALUES
('somnath-rudrabhishek', 'Somnath Rudrabhishek', 'Wellbeing', NULL, 'Lord Shiva', 1101, '60 min',
 'assets/Rudrabhishek-Puja.jpg', 'assets/Rudrabhishek-Puja.jpg', 'Somnath Temple, Veraval',
 'A traditional worship of Lord Shiva for inner calm and wellbeing.',
 'Rudrabhishek is a revered Shiva worship in which sacred offerings are made while chanting Vedic mantras. Devotees may choose this prayer with an intention for wellbeing, peace and strength.',
 FALSE, 1, 'a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000003')
ON CONFLICT DO NOTHING;

-- org2 / t4 (Kashi Vishwanath)
INSERT INTO pujas (slug, name, category, popular_category, deity, price, duration, image, detail_image, temple_name, description, full_description, is_popular, sort_order, org_id, temple_id) VALUES
('kashi-rudrabhishek', 'Rudrabhishek Puja', 'Wellbeing', NULL, 'Lord Shiva', 1101, '60 min',
 'assets/Rudrabhishek-Puja.jpg', 'assets/Rudrabhishek-Puja.jpg', 'Kashi Vishwanath Temple, Varanasi',
 'A traditional worship of Lord Shiva for inner calm and wellbeing.',
 'Rudrabhishek is a revered Shiva worship in which sacred offerings are made while chanting Vedic mantras. Devotees may choose this prayer with an intention for wellbeing, peace and strength.',
 FALSE, 1, 'a0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000004')
ON CONFLICT DO NOTHING;
INSERT INTO pujas (slug, name, category, popular_category, deity, price, duration, image, detail_image, temple_name, description, full_description, is_popular, sort_order, org_id, temple_id) VALUES
('kashi-navgraha-shanti', 'Navgraha Shanti Puja', 'Protection', NULL, 'Navgraha', 2101, '90 min',
 'assets/ritual-incense.svg', 'assets/ritual-incense.svg', 'Kashi Vishwanath Temple, Varanasi',
 'A traditional ceremony honoring the nine celestial influences.',
 'Navgraha Shanti is a traditional prayer honouring the nine celestial influences. It offers devotees a moment to seek calm, balance and clarity through mantra and ritual.',
 FALSE, 2, 'a0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000004')
ON CONFLICT DO NOTHING;

-- Platform templates (library) — org_id/temple_id NULL, temple_name as in v1
INSERT INTO pujas (slug, name, category, popular_category, deity, price, duration, image, detail_image, temple_name, description, full_description, is_popular, sort_order) VALUES
('shri-ganesh-puja', 'Shri Ganesh Puja', 'Beginnings', NULL, 'Lord Ganesha', 751, '45 min',
 'assets/Shri-Ganesh-Puja.jpg', 'assets/Shri-Ganesh-Puja.jpg', 'Shri Ganesh Temple',
 'A beloved ritual for auspicious beginnings and removing obstacles.',
 'Shri Ganesh Puja honours Lord Ganesha, traditionally invoked at the beginning of a new undertaking. The prayer is a way to seek wisdom, auspicious beginnings and steadiness on the path ahead.',
 FALSE, 91)
ON CONFLICT DO NOTHING;
INSERT INTO pujas (slug, name, category, popular_category, deity, price, duration, image, detail_image, temple_name, description, full_description, is_popular, sort_order) VALUES
('hanuman-chalisa-path', 'Hanuman Chalisa Path', 'Protection', NULL, 'Lord Hanuman', 551, '30 min',
 'assets/Hanuman-Chalisa-Path.jpg', 'assets/Hanuman-Chalisa-Path.jpg', 'Sankat Mochan Temple, Varanasi',
 'Devotional recitation seeking courage, resilience, and protection.',
 'The Hanuman Chalisa is a beloved devotional hymn in praise of Lord Hanuman. Its recitation is associated with courage, devotion and resilience through life’s challenges.',
 TRUE, 90)
ON CONFLICT DO NOTHING;

-- Offerings — platform catalogue (org/temple NULL), content from v1
INSERT INTO offerings (slug, name, category, price, image, description, sort_order) VALUES
('belpatra', 'Bel Patra & Jal', 'Rituals', 151, 'assets/ritual-kalash.svg', 'A symbolic water and bilva leaf offering associated with Shiva worship.', 1)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO offerings (slug, name, category, price, image, description, sort_order) VALUES
('pushpanjali', 'Flower Pushpanjali', 'Flowers', 101, 'assets/ritual-flowers.svg', 'An expression of gratitude through fresh, fragrant flowers.', 2)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO offerings (slug, name, category, price, image, description, sort_order) VALUES
('deepdaan', 'Deep Daan', 'Rituals', 201, 'assets/ritual-diya.svg', 'An offering of light symbolizing hope, clarity, and devotion.', 3)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO offerings (slug, name, category, price, image, description, sort_order) VALUES
('prasad', 'Prasad Seva', 'Seva', 251, 'assets/ritual-kalash.svg', 'A traditional gesture of sharing and receiving blessed food.', 4)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO offerings (slug, name, category, price, image, description, sort_order) VALUES
('rudraksha', 'Rudraksha Arpan', 'Rituals', 351, 'assets/ritual-incense.svg', 'A symbolic offering of sacred beads in reverence to Lord Shiva.', 5)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO offerings (slug, name, category, price, image, description, sort_order) VALUES
('mala', 'Tulsi Mala Arpan', 'Flowers', 151, 'assets/ritual-flowers.svg', 'An offering associated with devotion to Lord Vishnu and Krishna.', 6)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO offerings (slug, name, category, price, image, description, sort_order) VALUES
('vidya-kit-seva', 'Vidya Kit Seva', 'Community Seva', 501, 'assets/chadhava-vidya-seva.svg', 'A symbolic contribution toward learning materials for children in Kashi.', 7)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO offerings (slug, name, category, price, image, description, sort_order) VALUES
('milk-abhishek', 'Milk Abhishek Samagri', 'Temple Rituals', 301, 'assets/chadhava-nagula-seva.svg', 'A symbolic offering of milk and ritual materials for a traditional abhishek.', 8)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO offerings (slug, name, category, price, image, description, sort_order) VALUES
('fruit-arghya', 'Fruit Arghya Offering', 'Festival Offering', 251, 'assets/chadhava-chhath.svg', 'A symbolic fruit offering for a traditional Surya arghya at Chhath.', 9)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO offerings (slug, name, category, price, image, description, sort_order) VALUES
('annadaan', 'Annadaan Seva', 'Community Seva', 351, 'assets/chadhava-anna-seva.svg', 'A symbolic contribution toward a nourishing community meal.', 10)
ON CONFLICT (slug) DO NOTHING;

-- =====================================================================
-- 8) CHADHAVA CAMPAIGNS (temple-owned) + CAMPAIGN OFFERINGS
--    event_date = CURRENT_DATE + n so all campaigns are upcoming.
-- =====================================================================

-- org2 / t4
INSERT INTO chadhava_campaigns (slug, name, label, event_date, event_date_label, deity, temple, temple_id, org_id, type, occasion, location, amount, image, alt_text, categories, description, sort_order) VALUES
('yama-yamuna', 'Yama-Yamuna Chadhava', 'YAMA DWITIYA CHADHAVA', CURRENT_DATE + 3, 'Kartik Shukla Dwitiya · Yama Dwitiya',
 'Yama and Yamuna', 'Vishram Ghat', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000002',
 'Chadhava and Deep Daan', 'Yama Dwitiya', 'Vishram Ghat', 251, 'assets/Yama-Yamuna-Chadhava.jpg',
 'Yama-Yamuna Chadhava offering at a riverside temple', ARRAY['ritual','festival']::VARCHAR[],
 'The listing combines a Yama-Yamuna ritual with Deep Daan and seva at Vishram Ghat, performed with a personal Sankalp.', 1)
ON CONFLICT DO NOTHING;

INSERT INTO chadhava_campaigns (slug, name, label, event_date, event_date_label, deity, temple, temple_id, org_id, type, occasion, location, amount, image, alt_text, categories, description, sort_order) VALUES
('vidya-seva', 'Vidya Seva', 'VIDYA SEVA · KASHI', CURRENT_DATE + 7, 'National Education Day',
 'Community seva', 'Kashi', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000002',
 'Education Seva', 'National Education Day', 'Kashi', 751, 'assets/Vidya-Seva.jpg',
 'Vidya Seva educational offering', ARRAY['seva','festival']::VARCHAR[],
 'Educational kits are listed for distribution to children in Kashi in a devotee’s name.', 2)
ON CONFLICT DO NOTHING;

INSERT INTO chadhava_campaigns (slug, name, label, event_date, event_date_label, deity, temple, temple_id, org_id, type, occasion, location, amount, image, alt_text, categories, description, sort_order) VALUES
('anna-seva', 'Anna Seva for Children', 'ANNA SEVA FOR CHILDREN', CURRENT_DATE + 3, 'Children’s Day',
 'Community seva', 'Not specified', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000002',
 'Anna Seva', 'Children’s Day', 'Puri', 351, 'assets/Anna-Seva-for-Children.jpg',
 'Anna Seva community meal offering for children', ARRAY['seva','festival']::VARCHAR[],
 'A community meal offering of khichdi for children in Puri is listed as a Children’s Day seva.', 5)
ON CONFLICT DO NOTHING;

INSERT INTO chadhava_campaigns (slug, name, label, event_date, event_date_label, deity, temple, temple_id, org_id, type, occasion, location, amount, image, alt_text, categories, description, sort_order) VALUES
('chhath-chadhava', 'Chhath Chadhava', 'CHHATH CHADHAVA', CURRENT_DATE + 15, 'Kartik Shukla Shashthi · Chhath Puja',
 'Surya', 'Galta Ji, Deo Surya and Dakshinark', 'b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000002',
 'Chhath Chadhava', 'Chhath Puja', 'Three Sun temples', 751, 'assets/Chhath-Chadhava.jpg',
 'Chhath Chadhava offering by a river', ARRAY['ritual','festival']::VARCHAR[],
 'The reference lists offerings at three Sun temples for Chhath’s sunset arghya.', 6)
ON CONFLICT DO NOTHING;

-- org1 / t1
INSERT INTO chadhava_campaigns (slug, name, label, event_date, event_date_label, deity, temple, temple_id, org_id, type, occasion, location, amount, image, alt_text, categories, description, sort_order) VALUES
('nagula-chavithi', 'Nagula Chavithi Seva', 'NAGULA CHAVITHI SEVA', CURRENT_DATE + 15, 'Kartika Shukla Chaturthi · Nagula Chavithi',
 'Vasuki, Karkotak and Rahu', 'Takshak Dham and Shri Rahu Paithani Temple', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001',
 'Milk Mahabhishek and Graha Shanti', 'Nagula Chavithi', 'Multiple temples', 501, 'assets/Nagula-Chavithi-Seva.jpg',
 'Nagula Chavithi Seva at a temple', ARRAY['ritual','festival']::VARCHAR[],
 'The listings feature milk Mahabhishek at three temples for Vasuki and Karkotak, along with Rahu Graha Shanti at Shri Rahu Paithani Temple.', 3)
ON CONFLICT DO NOTHING;

-- org1 / t2
INSERT INTO chadhava_campaigns (slug, name, label, event_date, event_date_label, deity, temple, temple_id, org_id, type, occasion, location, amount, image, alt_text, categories, description, sort_order) VALUES
('saubhagya-chadhava', 'Saubhagya Chadhava', 'SAUBHAGYA LABH', CURRENT_DATE + 7, 'Kartika Shukla Panchami · Saubhagya Labh Panchami',
 'Mahalakshmi and Bhavani', 'Mahalakshmi Shaktipeeth and Tuljapur Bhavani Temple', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001',
 'Temple Chadhava', 'Saubhagya Labh Panchami', 'Kolhapur and Tuljapur', 1101, 'assets/Saubhagya-Chadhava.jpg',
 'Saubhagya Chadhava devotional offering', ARRAY['ritual','festival']::VARCHAR[],
 'The campaign lists Chadhava at Mahalakshmi Shaktipeeth in Kolhapur and Tuljapur Bhavani Temple.', 4)
ON CONFLICT DO NOTHING;

-- Per-campaign offerings (linked by slug as in v1)
INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 1 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'yama-yamuna' AND o.slug = 'deepdaan'
ON CONFLICT DO NOTHING;
INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 2 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'yama-yamuna' AND o.slug = 'pushpanjali'
ON CONFLICT DO NOTHING;
INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 3 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'yama-yamuna' AND o.slug = 'prasad'
ON CONFLICT DO NOTHING;

INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 1 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'vidya-seva' AND o.slug = 'vidya-kit-seva'
ON CONFLICT DO NOTHING;
INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 2 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'vidya-seva' AND o.slug = 'prasad'
ON CONFLICT DO NOTHING;
INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 3 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'vidya-seva' AND o.slug = 'pushpanjali'
ON CONFLICT DO NOTHING;

INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 1 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'nagula-chavithi' AND o.slug = 'milk-abhishek'
ON CONFLICT DO NOTHING;
INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 2 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'nagula-chavithi' AND o.slug = 'pushpanjali'
ON CONFLICT DO NOTHING;
INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 3 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'nagula-chavithi' AND o.slug = 'deepdaan'
ON CONFLICT DO NOTHING;

INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 1 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'saubhagya-chadhava' AND o.slug = 'pushpanjali'
ON CONFLICT DO NOTHING;
INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 2 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'saubhagya-chadhava' AND o.slug = 'deepdaan'
ON CONFLICT DO NOTHING;
INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 3 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'saubhagya-chadhava' AND o.slug = 'mala'
ON CONFLICT DO NOTHING;

INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 1 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'anna-seva' AND o.slug = 'annadaan'
ON CONFLICT DO NOTHING;
INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 2 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'anna-seva' AND o.slug = 'prasad'
ON CONFLICT DO NOTHING;
INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 3 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'anna-seva' AND o.slug = 'pushpanjali'
ON CONFLICT DO NOTHING;

INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 1 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'chhath-chadhava' AND o.slug = 'fruit-arghya'
ON CONFLICT DO NOTHING;
INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 2 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'chhath-chadhava' AND o.slug = 'deepdaan'
ON CONFLICT DO NOTHING;
INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 3 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'chhath-chadhava' AND o.slug = 'pushpanjali'
ON CONFLICT DO NOTHING;

-- =====================================================================
-- 9) DONATION CAUSES (tenant-owned; content from v1)
--    2 causes on t1/org1, 1 on t2/org1, 1 on t4/org2
-- =====================================================================

INSERT INTO donation_causes (slug, org_id, temple_id, name, category, intention, suggested_amount, image, alt_text, description, detail, sort_order) VALUES
('annadaan', 'a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Annadaan Seva', 'FOOD SEVA',
 'Prasad and meal offering', 501, 'assets/Prasad-Offering.jpg', 'Traditional prasad offering vessel',
 'Set an intention of nourishment and generosity through a symbolic annadaan offering.',
 'Annadaan is a devotional act of sharing food and care. This illustrative seva represents an intention to support nourishment and generosity.', 1)
ON CONFLICT DO NOTHING;

INSERT INTO donation_causes (slug, org_id, temple_id, name, category, intention, suggested_amount, image, alt_text, description, detail, sort_order) VALUES
('temple-care', 'a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'Temple Seva', 'TEMPLE SEVA',
 'Care for sacred spaces', 1101, 'assets/temple-kashi.svg', 'Illustration of a temple seva offering',
 'Choose a donation intention inspired by the care and welcome of a sacred space.',
 'Temple Seva represents a thoughtful intention toward the care and welcome of sacred spaces.', 2)
ON CONFLICT DO NOTHING;

INSERT INTO donation_causes (slug, org_id, temple_id, name, category, intention, suggested_amount, image, alt_text, description, detail, sort_order) VALUES
('deep-daan', 'a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000002', 'Deep Daan', 'LIGHTING SEVA',
 'Temple diya offering', 251, 'assets/Diya-Offering.jpg', 'Lit diya prepared for a temple offering',
 'A symbolic diya offering for hope, clarity, and remembrance.',
 'A diya’s light is a familiar symbol of hope, clarity and remembrance in devotional settings.', 1)
ON CONFLICT DO NOTHING;

INSERT INTO donation_causes (slug, org_id, temple_id, name, category, intention, suggested_amount, image, alt_text, description, detail, sort_order) VALUES
('vidya-seva', 'a0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000004', 'Vidya Seva', 'EDUCATION SEVA',
 'Learning materials for children', 501, 'assets/chadhava-vidya-seva.svg', 'Illustration of books and a school kit for student seva',
 'Set an intention of supporting access to learning and educational materials.',
 'Vidya Seva represents a thoughtful intention toward learning and educational materials for children.', 1)
ON CONFLICT DO NOTHING;

-- =====================================================================
-- 10) SAMPLE BOOKINGS + BOOKING ADDONS
--     NOTE: bookings.preferred_date carries CHECK (preferred_date >=
--     CURRENT_DATE), so the completed booking uses preferred_date =
--     CURRENT_DATE while performed_at sits 2 days in the past.
-- =====================================================================

-- (1) Anita @ t1, family package, confirmed + scheduled with pujari1, paid
INSERT INTO bookings (reference_no, org_id, temple_id, user_id, puja_id, package_code, temple_id_chosen, preferred_date, time_slot_id, devotees, participants, gotra, whatsapp_number, calling_number, aashirwad_box, puja_amount, addons_amount, total_amount, assigned_pujari_id, performed_status, performed_at, status, created_at) VALUES
('DS-BK-2026-0001',
 'a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001',
 'c0000000-0000-4000-8000-000000000012',
 (SELECT id FROM pujas WHERE slug = 'mahakal-rudrabhishek'),
 'family', 'b0000000-0000-4000-8000-000000000001',
 CURRENT_DATE + 2,
 (SELECT id FROM puja_time_slots WHERE start_time = '07:00'),
 5, 'Anita Sharma, Rohit Sharma, Isha Sharma, Vihaan Sharma, Sunita Sharma', 'Kashyap',
 '9812345678', '9812345678', TRUE,
 1101, 351, 1452,
 'c0000000-0000-4000-8000-000000000006', 'scheduled', NULL, 'confirmed',
 now() - interval '2 days')
ON CONFLICT (reference_no) DO NOTHING;

-- (2) Rahul @ t1, individual package, pending + unassigned (no payment yet)
INSERT INTO bookings (reference_no, org_id, temple_id, user_id, puja_id, package_code, temple_id_chosen, preferred_date, time_slot_id, devotees, participants, gotra, whatsapp_number, calling_number, aashirwad_box, puja_amount, addons_amount, total_amount, assigned_pujari_id, performed_status, performed_at, status, created_at) VALUES
('DS-BK-2026-0002',
 'a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001',
 'c0000000-0000-4000-8000-000000000013',
 (SELECT id FROM pujas WHERE slug = 'mahakal-mahamrityunjaya'),
 'individual', 'b0000000-0000-4000-8000-000000000001',
 CURRENT_DATE + 4,
 (SELECT id FROM puja_time_slots WHERE start_time = '11:00'),
 1, 'Rahul Verma', 'Bharadwaj',
 '9823456789', '9823456789', FALSE,
 3101, 0, 3101,
 NULL, 'unassigned', NULL, 'pending',
 now() - interval '6 hours')
ON CONFLICT (reference_no) DO NOTHING;

-- (3) Anita @ t4, partner package, confirmed + in progress with pujari3, paid
INSERT INTO bookings (reference_no, org_id, temple_id, user_id, puja_id, package_code, temple_id_chosen, preferred_date, time_slot_id, devotees, participants, gotra, whatsapp_number, calling_number, aashirwad_box, puja_amount, addons_amount, total_amount, assigned_pujari_id, performed_status, performed_at, status, created_at) VALUES
('DS-BK-2026-0003',
 'a0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000004',
 'c0000000-0000-4000-8000-000000000012',
 (SELECT id FROM pujas WHERE slug = 'kashi-rudrabhishek'),
 'partner', 'b0000000-0000-4000-8000-000000000004',
 CURRENT_DATE + 1,
 (SELECT id FROM puja_time_slots WHERE start_time = '09:00'),
 2, 'Anita Sharma, Rohit Sharma', 'Kashyap',
 '9812345678', '9812345678', TRUE,
 1101, 101, 1202,
 'c0000000-0000-4000-8000-000000000008', 'in_progress', NULL, 'confirmed',
 now() - interval '1 day')
ON CONFLICT (reference_no) DO NOTHING;

-- (4) Demo devotee @ t1, joint family, COMPLETED (performed 2 days ago)
INSERT INTO bookings (reference_no, org_id, temple_id, user_id, puja_id, package_code, temple_id_chosen, preferred_date, time_slot_id, devotees, participants, gotra, whatsapp_number, calling_number, aashirwad_box, puja_amount, addons_amount, total_amount, assigned_pujari_id, performed_status, performed_at, status, created_at) VALUES
('DS-BK-2026-0004',
 'a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001',
 'c0000000-0000-4000-8000-000000000000',
 (SELECT id FROM pujas WHERE slug = 'mahakal-rudrabhishek'),
 'joint-family', 'b0000000-0000-4000-8000-000000000001',
 CURRENT_DATE,  -- preferred_date must be >= CURRENT_DATE (schema CHECK)
 (SELECT id FROM puja_time_slots WHERE start_time = '17:00'),
 10, 'Suresh Patel, Meera Patel, Arjun Patel, Kavya Patel, Ramesh Patel, Gita Patel, Om Patel, Tara Patel, Jaya Patel, Devotee Family', 'Vashishtha',
 '9999999999', '9999999999', TRUE,
 1101, 0, 1101,
 'c0000000-0000-4000-8000-000000000006', 'completed', now() - interval '2 days', 'completed',
 now() - interval '5 days')
ON CONFLICT (reference_no) DO NOTHING;

INSERT INTO booking_addons (booking_id, offering_id, quantity, unit_price)
SELECT b.id, o.id, 1, o.price FROM bookings b, offerings o
WHERE b.reference_no = 'DS-BK-2026-0001' AND o.slug = 'rudraksha'
ON CONFLICT DO NOTHING;
INSERT INTO booking_addons (booking_id, offering_id, quantity, unit_price)
SELECT b.id, o.id, 1, o.price FROM bookings b, offerings o
WHERE b.reference_no = 'DS-BK-2026-0003' AND o.slug = 'pushpanjali'
ON CONFLICT DO NOTHING;

-- =====================================================================
-- 11) CHADHAVA REQUESTS (both at t4/org2)
-- =====================================================================

-- (1) pending request on the Yama-Yamuna campaign (no payment yet)
INSERT INTO chadhava_requests (reference_no, org_id, temple_id, user_id, campaign_id, assigned_pujari_id, performed_status, performed_at, package_code, devotee_name, phone, gotra, intention, campaign_amount, addons_amount, total_amount, payment_method, status, created_at) VALUES
('DS-CH-2026-0001',
 'a0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000004',
 'c0000000-0000-4000-8000-000000000013',
 (SELECT id FROM chadhava_campaigns WHERE slug = 'yama-yamuna'),
 NULL, 'unassigned', NULL,
 'individual', 'Rahul Verma', '9823456789', 'Bharadwaj',
 'For the health, happiness and prosperity of my family',
 251, 0, 251, NULL, 'pending',
 now() - interval '4 hours')
ON CONFLICT (reference_no) DO NOTHING;

-- (2) confirmed + scheduled with pujari3 on the Vidya Seva campaign
INSERT INTO chadhava_requests (reference_no, org_id, temple_id, user_id, campaign_id, assigned_pujari_id, performed_status, performed_at, package_code, devotee_name, phone, gotra, intention, campaign_amount, addons_amount, total_amount, payment_method, status, created_at) VALUES
('DS-CH-2026-0002',
 'a0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000004',
 'c0000000-0000-4000-8000-000000000012',
 (SELECT id FROM chadhava_campaigns WHERE slug = 'vidya-seva'),
 'c0000000-0000-4000-8000-000000000008', 'scheduled', NULL,
 'family', 'Anita Sharma', '9812345678', 'Kashyap',
 'Vidya seva offered in the name of my children',
 751, 0, 751, 'upi', 'confirmed',
 now() - interval '1 day')
ON CONFLICT (reference_no) DO NOTHING;

-- =====================================================================
-- 12) DONATIONS (across t1 and t4 causes)
-- =====================================================================

INSERT INTO donations (reference_no, org_id, temple_id, user_id, cause_id, seva_type, amount, devotee_name, phone, email, donation_date, pan_number, country, state, city, purpose, status, created_at) VALUES
('DS-DN-2026-0001',
 'a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001',
 'c0000000-0000-4000-8000-000000000012',
 (SELECT id FROM donation_causes WHERE slug = 'annadaan' AND org_id = 'a0000000-0000-4000-8000-000000000001'),
 'Annadaan Seva', 501, 'Anita Sharma', '9812345678', 'anita.sharma@example.com', CURRENT_DATE,
 'AAPTS1234F', 'India', 'Gujarat', 'Ahmedabad',
 'Annadaan offered in gratitude on a family birthday', 'confirmed',
 now() - interval '3 days')
ON CONFLICT (reference_no) DO NOTHING;

INSERT INTO donations (reference_no, org_id, temple_id, user_id, cause_id, seva_type, amount, devotee_name, phone, email, donation_date, pan_number, country, state, city, purpose, status, created_at) VALUES
('DS-DN-2026-0002',
 'a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001',
 'c0000000-0000-4000-8000-000000000013',
 (SELECT id FROM donation_causes WHERE slug = 'temple-care' AND org_id = 'a0000000-0000-4000-8000-000000000001'),
 'Temple Seva', 1101, 'Rahul Verma', '9823456789', 'rahul.verma@example.com', CURRENT_DATE,
 NULL, 'India', 'Uttar Pradesh', 'Varanasi',
 'Care of the Mahakaleshwar sanctum', 'confirmed',
 now() - interval '2 days')
ON CONFLICT (reference_no) DO NOTHING;

INSERT INTO donations (reference_no, org_id, temple_id, user_id, cause_id, seva_type, amount, devotee_name, phone, email, donation_date, pan_number, country, state, city, purpose, status, created_at) VALUES
('DS-DN-2026-0003',
 'a0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000004',
 'c0000000-0000-4000-8000-000000000012',
 (SELECT id FROM donation_causes WHERE slug = 'vidya-seva' AND org_id = 'a0000000-0000-4000-8000-000000000002'),
 'Vidya Seva', 751, 'Anita Sharma', '9812345678', NULL, CURRENT_DATE,
 NULL, 'India', 'Gujarat', 'Ahmedabad',
 'Learning kits for children in Kashi', 'pending',
 now() - interval '5 hours')
ON CONFLICT (reference_no) DO NOTHING;

-- =====================================================================
-- 13) PAYMENTS — one 'paid' payment per paid booking/chadhava/donation
--     (exactly one target per payments_target CHECK)
-- =====================================================================

INSERT INTO payments (reference_no, org_id, temple_id, payment_account_id, request_type, booking_id, method, upi_app, amount, gateway_order_id, gateway_payment_id, initiated_at, paid_at, status, created_at) VALUES
('DS-PY-2026-0001',
 'a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001',
 (SELECT id FROM payment_accounts WHERE upi_vpa = 'mahakaleshwar@upi'),
 'booking', (SELECT id FROM bookings WHERE reference_no = 'DS-BK-2026-0001'),
 'upi', 'gpay', 1452,
 'order_demo_001', 'pay_demo_001',
 now() - interval '2 days', now() - interval '2 days' + interval '4 minutes', 'paid',
 now() - interval '2 days')
ON CONFLICT (reference_no) DO NOTHING;

INSERT INTO payments (reference_no, org_id, temple_id, payment_account_id, request_type, booking_id, method, upi_app, amount, gateway_order_id, gateway_payment_id, initiated_at, paid_at, status, created_at) VALUES
('DS-PY-2026-0002',
 'a0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000004',
 (SELECT id FROM payment_accounts WHERE upi_vpa = 'kashivishwanath@upi'),
 'booking', (SELECT id FROM bookings WHERE reference_no = 'DS-BK-2026-0003'),
 'upi', 'phonepe', 1202,
 'order_demo_002', 'pay_demo_002',
 now() - interval '1 day', now() - interval '1 day' + interval '4 minutes', 'paid',
 now() - interval '1 day')
ON CONFLICT (reference_no) DO NOTHING;

INSERT INTO payments (reference_no, org_id, temple_id, payment_account_id, request_type, booking_id, method, upi_app, amount, gateway_order_id, gateway_payment_id, initiated_at, paid_at, status, created_at) VALUES
('DS-PY-2026-0003',
 'a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001',
 (SELECT id FROM payment_accounts WHERE upi_vpa = 'mahakaleshwar@upi'),
 'booking', (SELECT id FROM bookings WHERE reference_no = 'DS-BK-2026-0004'),
 'upi', 'paytm', 1101,
 'order_demo_003', 'pay_demo_003',
 now() - interval '5 days', now() - interval '5 days' + interval '6 minutes', 'paid',
 now() - interval '5 days')
ON CONFLICT (reference_no) DO NOTHING;

INSERT INTO payments (reference_no, org_id, temple_id, payment_account_id, request_type, chadhava_req_id, method, upi_app, amount, gateway_order_id, gateway_payment_id, initiated_at, paid_at, status, created_at) VALUES
('DS-PY-2026-0004',
 'a0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000004',
 (SELECT id FROM payment_accounts WHERE upi_vpa = 'kashivishwanath@upi'),
 'chadhava', (SELECT id FROM chadhava_requests WHERE reference_no = 'DS-CH-2026-0002'),
 'upi', 'gpay', 751,
 'order_demo_004', 'pay_demo_004',
 now() - interval '1 day', now() - interval '1 day' + interval '5 minutes', 'paid',
 now() - interval '1 day')
ON CONFLICT (reference_no) DO NOTHING;

INSERT INTO payments (reference_no, org_id, temple_id, payment_account_id, request_type, donation_id, method, upi_app, amount, gateway_order_id, gateway_payment_id, initiated_at, paid_at, status, created_at) VALUES
('DS-PY-2026-0005',
 'a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001',
 (SELECT id FROM payment_accounts WHERE upi_vpa = 'mahakaleshwar@upi'),
 'donation', (SELECT id FROM donations WHERE reference_no = 'DS-DN-2026-0001'),
 'upi', 'gpay', 501,
 'order_demo_005', 'pay_demo_005',
 now() - interval '3 days', now() - interval '3 days' + interval '2 minutes', 'paid',
 now() - interval '3 days')
ON CONFLICT (reference_no) DO NOTHING;

INSERT INTO payments (reference_no, org_id, temple_id, payment_account_id, request_type, donation_id, method, bank, amount, gateway_order_id, gateway_payment_id, initiated_at, paid_at, status, created_at) VALUES
('DS-PY-2026-0006',
 'a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001',
 (SELECT id FROM payment_accounts WHERE upi_vpa = 'mahakaleshwar@upi'),
 'donation', (SELECT id FROM donations WHERE reference_no = 'DS-DN-2026-0002'),
 'netbanking', 'HDFC Bank', 1101,
 'order_demo_006', 'pay_demo_006',
 now() - interval '2 days', now() - interval '2 days' + interval '9 minutes', 'paid',
 now() - interval '2 days')
ON CONFLICT (reference_no) DO NOTHING;

-- =====================================================================
-- 14) PLATFORM CONTENT — ZODIAC, RASHIFAL, GYAN, REVIEWS, FAQS, PANCHANG
-- =====================================================================

-- Zodiac signs (12)
INSERT INTO zodiac_signs (slug, name_en, name_hi, symbol, sort_order) VALUES ('aries', 'Aries', 'मेष', '♈', 1) ON CONFLICT (slug) DO NOTHING;
INSERT INTO zodiac_signs (slug, name_en, name_hi, symbol, sort_order) VALUES ('taurus', 'Taurus', 'वृषभ', '♉', 2) ON CONFLICT (slug) DO NOTHING;
INSERT INTO zodiac_signs (slug, name_en, name_hi, symbol, sort_order) VALUES ('gemini', 'Gemini', 'मिथुन', '♊', 3) ON CONFLICT (slug) DO NOTHING;
INSERT INTO zodiac_signs (slug, name_en, name_hi, symbol, sort_order) VALUES ('cancer', 'Cancer', 'कर्क', '♋', 4) ON CONFLICT (slug) DO NOTHING;
INSERT INTO zodiac_signs (slug, name_en, name_hi, symbol, sort_order) VALUES ('leo', 'Leo', 'सिंह', '♌', 5) ON CONFLICT (slug) DO NOTHING;
INSERT INTO zodiac_signs (slug, name_en, name_hi, symbol, sort_order) VALUES ('virgo', 'Virgo', 'कन्या', '♍', 6) ON CONFLICT (slug) DO NOTHING;
INSERT INTO zodiac_signs (slug, name_en, name_hi, symbol, sort_order) VALUES ('libra', 'Libra', 'तुला', '♎', 7) ON CONFLICT (slug) DO NOTHING;
INSERT INTO zodiac_signs (slug, name_en, name_hi, symbol, sort_order) VALUES ('scorpio', 'Scorpio', 'वृश्चिक', '♏', 8) ON CONFLICT (slug) DO NOTHING;
INSERT INTO zodiac_signs (slug, name_en, name_hi, symbol, sort_order) VALUES ('sagittarius', 'Sagittarius', 'धनु', '♐', 9) ON CONFLICT (slug) DO NOTHING;
INSERT INTO zodiac_signs (slug, name_en, name_hi, symbol, sort_order) VALUES ('capricorn', 'Capricorn', 'मकर', '♑', 10) ON CONFLICT (slug) DO NOTHING;
INSERT INTO zodiac_signs (slug, name_en, name_hi, symbol, sort_order) VALUES ('aquarius', 'Aquarius', 'कुंभ', '♒', 11) ON CONFLICT (slug) DO NOTHING;
INSERT INTO zodiac_signs (slug, name_en, name_hi, symbol, sort_order) VALUES ('pisces', 'Pisces', 'मीन', '♓', 12) ON CONFLICT (slug) DO NOTHING;

-- Rashifal readings — reading_date NULL (evergreen default reading).
-- UNIQUE (sign_id, reading_date) treats NULLs as distinct, so guard via
-- NOT EXISTS to stay idempotent.
INSERT INTO rashifal_readings (sign_id, reading_date, text_en)
SELECT id, NULL, 'Move forward with patience. A small, steady step can bring clarity to a plan.'
FROM zodiac_signs WHERE slug = 'aries'
AND NOT EXISTS (SELECT 1 FROM rashifal_readings r WHERE r.sign_id = zodiac_signs.id AND r.reading_date IS NULL);
INSERT INTO rashifal_readings (sign_id, reading_date, text_en)
SELECT id, NULL, 'Make room for a calm conversation. Practical choices support lasting comfort.'
FROM zodiac_signs WHERE slug = 'taurus'
AND NOT EXISTS (SELECT 1 FROM rashifal_readings r WHERE r.sign_id = zodiac_signs.id AND r.reading_date IS NULL);
INSERT INTO rashifal_readings (sign_id, reading_date, text_en)
SELECT id, NULL, 'Focus on one priority at a time. Listening closely may reveal a helpful idea.'
FROM zodiac_signs WHERE slug = 'gemini'
AND NOT EXISTS (SELECT 1 FROM rashifal_readings r WHERE r.sign_id = zodiac_signs.id AND r.reading_date IS NULL);
INSERT INTO rashifal_readings (sign_id, reading_date, text_en)
SELECT id, NULL, 'Give yourself time to recharge. A thoughtful message can strengthen a bond.'
FROM zodiac_signs WHERE slug = 'cancer'
AND NOT EXISTS (SELECT 1 FROM rashifal_readings r WHERE r.sign_id = zodiac_signs.id AND r.reading_date IS NULL);
INSERT INTO rashifal_readings (sign_id, reading_date, text_en)
SELECT id, NULL, 'Share your ideas with generosity. Collaboration can make a good beginning stronger.'
FROM zodiac_signs WHERE slug = 'leo'
AND NOT EXISTS (SELECT 1 FROM rashifal_readings r WHERE r.sign_id = zodiac_signs.id AND r.reading_date IS NULL);
INSERT INTO rashifal_readings (sign_id, reading_date, text_en)
SELECT id, NULL, 'A simple routine may help you feel grounded. Leave a little space for flexibility.'
FROM zodiac_signs WHERE slug = 'virgo'
AND NOT EXISTS (SELECT 1 FROM rashifal_readings r WHERE r.sign_id = zodiac_signs.id AND r.reading_date IS NULL);
INSERT INTO rashifal_readings (sign_id, reading_date, text_en)
SELECT id, NULL, 'Seek balance without rushing a decision. A quiet pause may help you see both sides.'
FROM zodiac_signs WHERE slug = 'libra'
AND NOT EXISTS (SELECT 1 FROM rashifal_readings r WHERE r.sign_id = zodiac_signs.id AND r.reading_date IS NULL);
INSERT INTO rashifal_readings (sign_id, reading_date, text_en)
SELECT id, NULL, 'Let steady effort guide you. Protect time for the work and people that matter.'
FROM zodiac_signs WHERE slug = 'scorpio'
AND NOT EXISTS (SELECT 1 FROM rashifal_readings r WHERE r.sign_id = zodiac_signs.id AND r.reading_date IS NULL);
INSERT INTO rashifal_readings (sign_id, reading_date, text_en)
SELECT id, NULL, 'Stay curious and keep plans realistic. A new perspective may inspire a useful next step.'
FROM zodiac_signs WHERE slug = 'sagittarius'
AND NOT EXISTS (SELECT 1 FROM rashifal_readings r WHERE r.sign_id = zodiac_signs.id AND r.reading_date IS NULL);
INSERT INTO rashifal_readings (sign_id, reading_date, text_en)
SELECT id, NULL, 'Progress grows through consistency. Recognize what you have already accomplished.'
FROM zodiac_signs WHERE slug = 'capricorn'
AND NOT EXISTS (SELECT 1 FROM rashifal_readings r WHERE r.sign_id = zodiac_signs.id AND r.reading_date IS NULL);
INSERT INTO rashifal_readings (sign_id, reading_date, text_en)
SELECT id, NULL, 'Make space for original thinking. Sharing a clear, kind suggestion may help your group.'
FROM zodiac_signs WHERE slug = 'aquarius'
AND NOT EXISTS (SELECT 1 FROM rashifal_readings r WHERE r.sign_id = zodiac_signs.id AND r.reading_date IS NULL);
INSERT INTO rashifal_readings (sign_id, reading_date, text_en)
SELECT id, NULL, 'Trust a gentle pace today. Creativity and rest can work well side by side.'
FROM zodiac_signs WHERE slug = 'pisces'
AND NOT EXISTS (SELECT 1 FROM rashifal_readings r WHERE r.sign_id = zodiac_signs.id AND r.reading_date IS NULL);

-- Gyan articles (14, from v1)
INSERT INTO gyan_articles (slug, title, category, excerpt, image, sort_order) VALUES
('the-power-of-krishna-mantra', 'The Power of Krishna Mantra', 'mantras', 'Discover the divine energy of Krishna Mantra.', 'assets/Power-of-Krishna-Mantra.jpg', 1)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO gyan_articles (slug, title, category, excerpt, image, sort_order) VALUES
('significance-of-aarti', 'Significance of Aarti', 'aarti', 'Know the spiritual meaning behind Aarti.', 'assets/Significance-of-Aarti.jpg', 2)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO gyan_articles (slug, title, category, excerpt, image, sort_order) VALUES
('benefits-of-rudraksha', 'Benefits of Rudraksha', 'stotra', 'Explore the spiritual and health benefits.', 'assets/Benefits-of-Rudraksha.jpg', 3)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO gyan_articles (slug, title, category, excerpt, image, sort_order) VALUES
('janmashtami-celebrations', 'Janmashtami Celebrations', 'festivals', 'Learn about the joyous celebration of Janmashtami.', 'assets/Janmashtami-Celebrations.jpg', 4)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO gyan_articles (slug, title, category, excerpt, image, sort_order) VALUES
('the-meaning-of-the-om-mantra', 'The Meaning of the Om Mantra', 'mantras', 'Explore the sound and symbolism at the heart of Om.', 'assets/Meaning-of-Om-Mantra.jpg', 5)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO gyan_articles (slug, title, category, excerpt, image, sort_order) VALUES
('aarti-a-practice-of-gratitude', 'Aarti: A Practice of Gratitude', 'aarti', 'Learn how the light of a diya becomes a devotional offering.', 'assets/Aarti.jpg', 6)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO gyan_articles (slug, title, category, excerpt, image, sort_order) VALUES
('the-meaning-of-hanuman-chalisa', 'The Meaning of Hanuman Chalisa', 'chalisa', 'Understand the devotion and courage within this beloved hymn.', 'assets/Meaning-of-Hanuman-Chalisa.jpg', 7)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO gyan_articles (slug, title, category, excerpt, image, sort_order) VALUES
('why-devotees-recite-the-chalisa', 'Why Devotees Recite the Chalisa', 'chalisa', 'A guide to the verses, rhythm, and spirit of daily recitation.', 'assets/Devotees-Recite-Chalisa.jpg', 8)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO gyan_articles (slug, title, category, excerpt, image, sort_order) VALUES
('discover-the-shiva-tandava-stotram', 'Discover the Shiva Tandava Stotram', 'stotra', 'Explore the imagery and rhythm of this hymn to Lord Shiva.', 'assets/Shiva-Tandava-Stotram.jpg', 9)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO gyan_articles (slug, title, category, excerpt, image, sort_order) VALUES
('the-story-and-spirit-of-diwali', 'The Story and Spirit of Diwali', 'festivals', 'Discover the traditions that celebrate light and renewal.', 'assets/Spirit-of-Diwali.jpg', 10)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO gyan_articles (slug, title, category, excerpt, image, sort_order) VALUES
('the-sacred-legacy-of-kashi', 'The Sacred Legacy of Kashi', 'temples', 'Explore the living traditions of one of India''s oldest cities.', 'assets/Legacy-of-Kashi.jpg', 11)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO gyan_articles (slug, title, category, excerpt, image, sort_order) VALUES
('somnath-a-story-of-faith', 'Somnath: A Story of Faith', 'temples', 'Learn about the history and devotion surrounding Somnath.', 'assets/Somnath-Temple.jpg', 12)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO gyan_articles (slug, title, category, excerpt, image, sort_order) VALUES
('lessons-of-courage-from-the-ramayana', 'Lessons of Courage from the Ramayana', 'mythology', 'Reflect on courage, loyalty, and compassion in the epic.', 'assets/Ramayana.jpg', 13)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO gyan_articles (slug, title, category, excerpt, image, sort_order) VALUES
('stories-and-symbols-of-lord-ganesha', 'Stories and Symbols of Lord Ganesha', 'mythology', 'Discover the meanings behind familiar Ganesha stories.', 'assets/Symbols-of-Lord-Ganesha.jpg', 14)
ON CONFLICT (slug) DO NOTHING;

-- Reviews — platform-scope samples (org_id/temple_id NULL), texts from v1
INSERT INTO reviews (scope, author_name, author_city, rating, comment, is_sample, sort_order)
SELECT 'temples', 'Priya Sharma', 'Delhi', 5, '“The Rudrabhishek pooja was performed beautifully and I received the video on time. The prasad was also delivered safely. A truly divine experience!”', TRUE, 1
WHERE NOT EXISTS (SELECT 1 FROM reviews r WHERE r.scope = 'temples' AND r.author_name = 'Priya Sharma' AND r.comment LIKE '%Rudrabhishek%');
INSERT INTO reviews (scope, author_name, author_city, rating, comment, is_sample, sort_order)
SELECT 'temples', 'Amit Verma', 'Mumbai', 5, '“Very authentic and well-organized pooja service. The sankalp was done with proper Vedic rituals and the whole process was very smooth.”', TRUE, 2
WHERE NOT EXISTS (SELECT 1 FROM reviews r WHERE r.scope = 'temples' AND r.author_name = 'Amit Verma');
INSERT INTO reviews (scope, author_name, author_city, rating, comment, is_sample, sort_order)
SELECT 'temples', 'Neha Rathi', 'Bengaluru', 5, '“I offered chadhava at Tirupati through DivyaSeva and it felt so blessed. The video and prasad made me feel truly connected to the temple.”', TRUE, 3
WHERE NOT EXISTS (SELECT 1 FROM reviews r WHERE r.scope = 'temples' AND r.author_name = 'Neha Rathi');
INSERT INTO reviews (scope, author_name, author_city, rating, comment, is_sample, sort_order)
SELECT 'chadhava', 'Sample devotee', 'Demo review', 5, '“The Chadhava descriptions made it easy to learn about the traditions behind each symbolic offering.”', TRUE, 4
WHERE NOT EXISTS (SELECT 1 FROM reviews r WHERE r.scope = 'chadhava' AND r.comment LIKE '%traditions behind each symbolic offering%');
INSERT INTO reviews (scope, author_name, author_city, rating, comment, is_sample, sort_order)
SELECT 'chadhava', 'Sample devotee', 'Demo review', 5, '“I could browse the different offering categories and explore their meaning at my own pace.”', TRUE, 5
WHERE NOT EXISTS (SELECT 1 FROM reviews r WHERE r.scope = 'chadhava' AND r.comment LIKE '%offering categories%');
INSERT INTO reviews (scope, author_name, author_city, rating, comment, is_sample, sort_order)
SELECT 'chadhava', 'Sample devotee', 'Demo review', 5, '“The page clearly explains that listings are illustrative and do not confirm a temple service.”', TRUE, 6
WHERE NOT EXISTS (SELECT 1 FROM reviews r WHERE r.scope = 'chadhava' AND r.comment LIKE '%illustrative and do not confirm%');
INSERT INTO reviews (scope, author_name, author_city, rating, comment, is_sample, sort_order)
SELECT 'donation', 'Sample donor', 'Demo review', 5, '“The seva descriptions helped me compare the different devotional intentions before choosing one.”', TRUE, 7
WHERE NOT EXISTS (SELECT 1 FROM reviews r WHERE r.scope = 'donation' AND r.comment LIKE '%compare the different devotional intentions%');
INSERT INTO reviews (scope, author_name, author_city, rating, comment, is_sample, sort_order)
SELECT 'donation', 'Sample donor', 'Demo review', 5, '“The suggested amounts and seva information are easy to find and understand.”', TRUE, 8
WHERE NOT EXISTS (SELECT 1 FROM reviews r WHERE r.scope = 'donation' AND r.comment LIKE '%easy to find and understand%');
INSERT INTO reviews (scope, author_name, author_city, rating, comment, is_sample, sort_order)
SELECT 'donation', 'Sample donor', 'Demo review', 5, '“I appreciate that the page explains these are illustrative offerings and not confirmed donations.”', TRUE, 9
WHERE NOT EXISTS (SELECT 1 FROM reviews r WHERE r.scope = 'donation' AND r.comment LIKE '%illustrative offerings and not confirmed donations%');
INSERT INTO reviews (scope, author_name, author_city, rating, comment, is_sample, sort_order)
SELECT 'rashifal', 'Sample reader', 'Demo review', 5, '“The daily reflections are easy to read and offer a gentle prompt for the day.”', TRUE, 10
WHERE NOT EXISTS (SELECT 1 FROM reviews r WHERE r.scope = 'rashifal' AND r.comment LIKE '%gentle prompt for the day%');
INSERT INTO reviews (scope, author_name, author_city, rating, comment, is_sample, sort_order)
SELECT 'rashifal', 'Sample reader', 'Demo review', 5, '“I like that the horoscope is presented as a reflective guide, not a promise of what will happen.”', TRUE, 11
WHERE NOT EXISTS (SELECT 1 FROM reviews r WHERE r.scope = 'rashifal' AND r.comment LIKE '%reflective guide%');
INSERT INTO reviews (scope, author_name, author_city, rating, comment, is_sample, sort_order)
SELECT 'rashifal', 'Sample reader', 'Demo review', 5, '“The sign-by-sign layout makes the daily reading simple to browse.”', TRUE, 12
WHERE NOT EXISTS (SELECT 1 FROM reviews r WHERE r.scope = 'rashifal' AND r.comment LIKE '%sign-by-sign layout%');

-- FAQs — platform-level (org_id NULL), questions/answers from v1
-- (the v1 accordion markup "</span ><span aria-hidden=\"true\">+" was
--  stripped from puja-scope questions; demo-only phrasing softened)
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'home', 'How can I book a pooja on DivyaSeva?', 'Choose a puja, select a temple and date, then share the devotee details for your sankalp.', 1
WHERE NOT EXISTS (SELECT 1 FROM faqs f WHERE f.scope = 'home' AND f.question = 'How can I book a pooja on DivyaSeva?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'home', 'What is Chadhava and how does it work?', 'Chadhava is a devotional offering arranged at a temple on your behalf.', 2
WHERE NOT EXISTS (SELECT 1 FROM faqs f WHERE f.scope = 'home' AND f.question = 'What is Chadhava and how does it work?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'home', 'Will I receive a video of my pooja?', 'Video availability depends on the selected temple and ritual. Details are shown with each service.', 3
WHERE NOT EXISTS (SELECT 1 FROM faqs f WHERE f.scope = 'home' AND f.question = 'Will I receive a video of my pooja?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'home', 'How and when will I receive the prasad?', 'When offered, prasad delivery details are provided with the relevant puja or offering information.', 4
WHERE NOT EXISTS (SELECT 1 FROM faqs f WHERE f.scope = 'home' AND f.question = 'How and when will I receive the prasad?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'home', 'Can I cancel or reschedule my booking?', 'Please review the cancellation and rescheduling terms for the selected service before booking.', 5
WHERE NOT EXISTS (SELECT 1 FROM faqs f WHERE f.scope = 'home' AND f.question = 'Can I cancel or reschedule my booking?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'puja', 'How can I book a puja on DivyaSeva?', 'Choose a puja, select a package, then share devotee details and your sankalp.', 6
WHERE NOT EXISTS (SELECT 1 FROM faqs f WHERE f.scope = 'puja' AND f.question = 'How can I book a puja on DivyaSeva?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'puja', 'Can I include a devotee name and gotra?', 'Yes. The puja request flow includes fields for devotee details and a personal sankalp.', 7
WHERE NOT EXISTS (SELECT 1 FROM faqs f WHERE f.scope = 'puja' AND f.question = 'Can I include a devotee name and gotra?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'puja', 'Will I receive a puja video or Aashirwad Box?', 'Video and Aashirwad Box availability depends on the selected temple and puja; details are shown with each service.', 8
WHERE NOT EXISTS (SELECT 1 FROM faqs f WHERE f.scope = 'puja' AND f.question = 'Will I receive a puja video or Aashirwad Box?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'puja', 'Does submitting a request confirm a temple booking?', 'Submitting a request creates a booking that the temple confirms after review; payment completes the booking.', 9
WHERE NOT EXISTS (SELECT 1 FROM faqs f WHERE f.scope = 'puja' AND f.question = 'Does submitting a request confirm a temple booking?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'puja', 'Are the listed puja prices final?', 'The puja price shown is the base amount; packages and addons are itemised before payment.', 10
WHERE NOT EXISTS (SELECT 1 FROM faqs f WHERE f.scope = 'puja' AND f.question = 'Are the listed puja prices final?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'temples', 'Are the temple listings official?', 'Listings are managed by each temple organisation. Refer to official temple sources for current and authoritative details.', 11
WHERE NOT EXISTS (SELECT 1 FROM faqs f WHERE f.scope = 'temples' AND f.question = 'Are the temple listings official?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'temples', 'Are opening hours and guidelines current?', 'Details can change. Check with the temple directly before planning a visit.', 12
WHERE NOT EXISTS (SELECT 1 FROM faqs f WHERE f.scope = 'temples' AND f.question = 'Are opening hours and guidelines current?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'temples', 'Can I book a visit from this page?', 'Browsing is open to everyone; puja bookings and chadhava offerings for the listed temples are made from their puja and chadhava pages.', 13
WHERE NOT EXISTS (SELECT 1 FROM faqs f WHERE f.scope = 'temples' AND f.question = 'Can I book a visit from this page?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'temples', 'How can I find a temple?', 'Use the search field and region filter to narrow the temple directory, then open a card to view its details.', 14
WHERE NOT EXISTS (SELECT 1 FROM faqs f WHERE f.scope = 'temples' AND f.question = 'How can I find a temple?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'chadhava', 'What is Chadhava?', 'Chadhava is a devotional offering made with prayer, gratitude, and personal intention. The listings here introduce related traditions.', 15
WHERE NOT EXISTS (SELECT 1 FROM faqs f WHERE f.scope = 'chadhava' AND f.question = 'What is Chadhava?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'chadhava', 'Does choosing an offering arrange a temple ritual?', 'Choosing an offering adds it to your chadhava request; the temple performs it with your sankalp.', 16
WHERE NOT EXISTS (SELECT 1 FROM faqs f WHERE f.scope = 'chadhava' AND f.question = 'Does choosing an offering arrange a temple ritual?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'chadhava', 'Are the listed contribution amounts payable?', 'The campaign amount covers the listed offerings; it is collected only when you confirm a chadhava request.', 17
WHERE NOT EXISTS (SELECT 1 FROM faqs f WHERE f.scope = 'chadhava' AND f.question = 'Are the listed contribution amounts payable?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'chadhava', 'Will I receive a video or prasad?', 'Video and prasad availability depends on the temple and campaign; details are shown with each campaign.', 18
WHERE NOT EXISTS (SELECT 1 FROM faqs f WHERE f.scope = 'chadhava' AND f.question = 'Will I receive a video or prasad?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'donation', 'What do the listed sevas represent?', 'Each listing describes a devotional intention or symbolic seva for learning and exploration.', 19
WHERE NOT EXISTS (SELECT 1 FROM faqs f WHERE f.scope = 'donation' AND f.question = 'What do the listed sevas represent?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'donation', 'Does selecting a seva make a donation?', 'Selecting a seva starts the donation flow; the amount is transferred only after you confirm payment.', 20
WHERE NOT EXISTS (SELECT 1 FROM faqs f WHERE f.scope = 'donation' AND f.question = 'Does selecting a seva make a donation?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'donation', 'Are the suggested amounts final?', 'Suggested amounts are guidance; you can enter any contribution amount you wish.', 21
WHERE NOT EXISTS (SELECT 1 FROM faqs f WHERE f.scope = 'donation' AND f.question = 'Are the suggested amounts final?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'donation', 'Will the seva be performed at a temple?', 'Donations are directed to the cause of the selected temple organisation.', 22
WHERE NOT EXISTS (SELECT 1 FROM faqs f WHERE f.scope = 'donation' AND f.question = 'Will the seva be performed at a temple?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'rashifal', 'What is Rashifal?', 'Rashifal is a traditional horoscope-style reading associated with a zodiac sign, offered here for general reflection.', 23
WHERE NOT EXISTS (SELECT 1 FROM faqs f WHERE f.scope = 'rashifal' AND f.question = 'What is Rashifal?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'rashifal', 'Are these predictions guaranteed?', 'No. Readings are general and for reflection or entertainment; they do not guarantee future events.', 24
WHERE NOT EXISTS (SELECT 1 FROM faqs f WHERE f.scope = 'rashifal' AND f.question = 'Are these predictions guaranteed?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'rashifal', 'How do I view my sign''s reading?', 'Select a zodiac sign in the Rashifal section to view its corresponding daily reading.', 25
WHERE NOT EXISTS (SELECT 1 FROM faqs f WHERE f.scope = 'rashifal' AND f.question = 'How do I view my sign''s reading?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'rashifal', 'Should I use Rashifal for important decisions?', 'Treat readings as general guidance only, not as professional advice or a substitute for your own judgment.', 26
WHERE NOT EXISTS (SELECT 1 FROM faqs f WHERE f.scope = 'rashifal' AND f.question = 'Should I use Rashifal for important decisions?');

-- Panchang — next 7 days for Varanasi and Ujjain (v1-style values)
INSERT INTO panchang_entries (entry_date, city, tithi, nakshatra, sunrise, sunset, muhurat) VALUES (CURRENT_DATE,     'Varanasi', 'Shukla Ashtami',     'Rohini',     '06:48 AM', '05:42 PM', '10:32 AM - 12:05 PM') ON CONFLICT (entry_date, city) DO NOTHING;
INSERT INTO panchang_entries (entry_date, city, tithi, nakshatra, sunrise, sunset, muhurat) VALUES (CURRENT_DATE,     'Ujjain',   'Shukla Ashtami',     'Rohini',     '06:48 AM', '05:42 PM', '10:32 AM - 12:05 PM') ON CONFLICT (entry_date, city) DO NOTHING;
INSERT INTO panchang_entries (entry_date, city, tithi, nakshatra, sunrise, sunset, muhurat) VALUES (CURRENT_DATE + 1, 'Varanasi', 'Shukla Navami',      'Mrigashira', '06:49 AM', '05:41 PM', '10:31 AM - 12:04 PM') ON CONFLICT (entry_date, city) DO NOTHING;
INSERT INTO panchang_entries (entry_date, city, tithi, nakshatra, sunrise, sunset, muhurat) VALUES (CURRENT_DATE + 1, 'Ujjain',   'Shukla Navami',      'Mrigashira', '06:49 AM', '05:41 PM', '10:31 AM - 12:04 PM') ON CONFLICT (entry_date, city) DO NOTHING;
INSERT INTO panchang_entries (entry_date, city, tithi, nakshatra, sunrise, sunset, muhurat) VALUES (CURRENT_DATE + 2, 'Varanasi', 'Shukla Dashami',     'Ardra',      '06:50 AM', '05:40 PM', '10:30 AM - 12:03 PM') ON CONFLICT (entry_date, city) DO NOTHING;
INSERT INTO panchang_entries (entry_date, city, tithi, nakshatra, sunrise, sunset, muhurat) VALUES (CURRENT_DATE + 2, 'Ujjain',   'Shukla Dashami',     'Ardra',      '06:50 AM', '05:40 PM', '10:30 AM - 12:03 PM') ON CONFLICT (entry_date, city) DO NOTHING;
INSERT INTO panchang_entries (entry_date, city, tithi, nakshatra, sunrise, sunset, muhurat) VALUES (CURRENT_DATE + 3, 'Varanasi', 'Shukla Ekadashi',    'Punarvasu',  '06:51 AM', '05:39 PM', '10:29 AM - 12:02 PM') ON CONFLICT (entry_date, city) DO NOTHING;
INSERT INTO panchang_entries (entry_date, city, tithi, nakshatra, sunrise, sunset, muhurat) VALUES (CURRENT_DATE + 3, 'Ujjain',   'Shukla Ekadashi',    'Punarvasu',  '06:51 AM', '05:39 PM', '10:29 AM - 12:02 PM') ON CONFLICT (entry_date, city) DO NOTHING;
INSERT INTO panchang_entries (entry_date, city, tithi, nakshatra, sunrise, sunset, muhurat) VALUES (CURRENT_DATE + 4, 'Varanasi', 'Shukla Dwadashi',    'Pushya',     '06:52 AM', '05:38 PM', '10:28 AM - 12:01 PM') ON CONFLICT (entry_date, city) DO NOTHING;
INSERT INTO panchang_entries (entry_date, city, tithi, nakshatra, sunrise, sunset, muhurat) VALUES (CURRENT_DATE + 4, 'Ujjain',   'Shukla Dwadashi',    'Pushya',     '06:52 AM', '05:38 PM', '10:28 AM - 12:01 PM') ON CONFLICT (entry_date, city) DO NOTHING;
INSERT INTO panchang_entries (entry_date, city, tithi, nakshatra, sunrise, sunset, muhurat) VALUES (CURRENT_DATE + 5, 'Varanasi', 'Shukla Trayodashi',  'Ashlesha',   '06:53 AM', '05:37 PM', '10:27 AM - 12:00 PM') ON CONFLICT (entry_date, city) DO NOTHING;
INSERT INTO panchang_entries (entry_date, city, tithi, nakshatra, sunrise, sunset, muhurat) VALUES (CURRENT_DATE + 5, 'Ujjain',   'Shukla Trayodashi',  'Ashlesha',   '06:53 AM', '05:37 PM', '10:27 AM - 12:00 PM') ON CONFLICT (entry_date, city) DO NOTHING;
INSERT INTO panchang_entries (entry_date, city, tithi, nakshatra, sunrise, sunset, muhurat) VALUES (CURRENT_DATE + 6, 'Varanasi', 'Shukla Chaturdashi', 'Magha',      '06:54 AM', '05:36 PM', '10:26 AM - 11:59 AM') ON CONFLICT (entry_date, city) DO NOTHING;
INSERT INTO panchang_entries (entry_date, city, tithi, nakshatra, sunrise, sunset, muhurat) VALUES (CURRENT_DATE + 6, 'Ujjain',   'Shukla Chaturdashi', 'Magha',      '06:54 AM', '05:36 PM', '10:26 AM - 11:59 AM') ON CONFLICT (entry_date, city) DO NOTHING;

-- =====================================================================
-- 15) AUDIT & LOGIN LOGS (dashboards + traceability samples)
-- =====================================================================

INSERT INTO audit_logs (actor_id, actor_phone, actor_roles, org_id, temple_id, action, entity_type, entity_id, changes, ip, user_agent, created_at) VALUES
('c0000000-0000-4000-8000-000000000001', '9000000001', 'super_admin',
 'a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001',
 'temple.kyc.approve', 'temple', 'b0000000-0000-4000-8000-000000000001',
 '{"after": {"kyc_status": "approved"}}',
 '10.0.0.10', 'DivyaSeva-AdminConsole/1.0', now() - interval '12 days');

INSERT INTO audit_logs (actor_id, actor_phone, actor_roles, org_id, temple_id, action, entity_type, entity_id, changes, ip, user_agent, created_at) VALUES
('c0000000-0000-4000-8000-000000000002', '9000000002', 'org_admin@sanatan-dharma-trust',
 'a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001',
 'temple.go_live', 'temple', 'b0000000-0000-4000-8000-000000000001',
 '{"after": {"status": "live"}}',
 '10.0.0.21', 'DivyaSeva-AdminConsole/1.0', now() - interval '10 days');

INSERT INTO audit_logs (actor_id, actor_phone, actor_roles, org_id, temple_id, action, entity_type, entity_id, changes, ip, user_agent, created_at) VALUES
('c0000000-0000-4000-8000-000000000003', '9000000003', 'org_admin@kashi-devasthanam',
 'a0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000004',
 'temple.go_live', 'temple', 'b0000000-0000-4000-8000-000000000004',
 '{"after": {"status": "live"}}',
 '10.0.0.31', 'DivyaSeva-AdminConsole/1.0', now() - interval '9 days');

INSERT INTO audit_logs (actor_id, actor_phone, actor_roles, org_id, temple_id, action, entity_type, entity_id, changes, ip, user_agent, created_at) VALUES
('c0000000-0000-4000-8000-000000000001', '9000000001', 'super_admin',
 'a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001',
 'payment_account.verify', 'payment_account',
 (SELECT pa.id FROM payment_accounts pa WHERE pa.upi_vpa = 'mahakaleshwar@upi' LIMIT 1),
 '{"after": {"is_verified": true}}',
 '10.0.0.10', 'DivyaSeva-AdminConsole/1.0', now() - interval '11 days');

INSERT INTO audit_logs (actor_id, actor_phone, actor_roles, org_id, temple_id, action, entity_type, entity_id, changes, ip, user_agent, created_at) VALUES
('c0000000-0000-4000-8000-000000000002', '9000000002', 'org_admin@sanatan-dharma-trust',
 'a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001',
 'puja.create', 'puja',
 (SELECT p.id FROM pujas p WHERE p.slug = 'mahakal-rudrabhishek' LIMIT 1),
 '{"after": {"name": "Mahakaleshwar Rudrabhishek", "price": 1101}}',
 '10.0.0.21', 'DivyaSeva-AdminConsole/1.0', now() - interval '15 days');

INSERT INTO audit_logs (actor_id, actor_phone, actor_roles, org_id, temple_id, action, entity_type, entity_id, changes, ip, user_agent, created_at) VALUES
('c0000000-0000-4000-8000-000000000004', '9000000004', 'temple_manager@mahakaleshwar',
 'a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001',
 'booking.assign_pujari', 'booking',
 (SELECT b.id FROM bookings b WHERE b.reference_no = 'DS-BK-2026-0001' LIMIT 1),
 '{"after": {"assigned_pujari_id": "c0000000-0000-4000-8000-000000000006", "performed_status": "scheduled"}}',
 '10.0.0.44', 'DivyaSeva-StaffConsole/1.0', now() - interval '1 day');

INSERT INTO audit_logs (actor_id, actor_phone, actor_roles, org_id, temple_id, action, entity_type, entity_id, changes, ip, user_agent, created_at) VALUES
('c0000000-0000-4000-8000-000000000003', '9000000003', 'org_admin@kashi-devasthanam',
 'a0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000006',
 'temple.kyc.submit', 'temple', 'b0000000-0000-4000-8000-000000000006',
 '{"after": {"kyc_status": "pending"}}',
 '10.0.0.31', 'DivyaSeva-AdminConsole/1.0', now() - interval '2 days');

INSERT INTO login_logs (user_id, phone, role_attempted, method, success, failure_reason, ip, user_agent, created_at) VALUES
('c0000000-0000-4000-8000-000000000012', '9812345678', 'devotee', 'otp', TRUE, NULL,
 '192.168.1.24', 'Mozilla/5.0 (iPhone) DivyaSevaApp/1.2', now() - interval '2 hours');

INSERT INTO login_logs (user_id, phone, role_attempted, method, success, failure_reason, ip, user_agent, created_at) VALUES
('c0000000-0000-4000-8000-000000000004', '9000000004', 'temple_manager', 'password', TRUE, NULL,
 '10.0.0.44', 'DivyaSeva-StaffConsole/1.0', now() - interval '5 hours');

INSERT INTO login_logs (user_id, phone, role_attempted, method, success, failure_reason, ip, user_agent, created_at) VALUES
('c0000000-0000-4000-8000-000000000002', '9000000002', 'org_admin', 'password', FALSE, 'wrong_password',
 '10.0.0.21', 'DivyaSeva-AdminConsole/1.0', now() - interval '1 day');

INSERT INTO login_logs (user_id, phone, role_attempted, method, success, failure_reason, ip, user_agent, created_at) VALUES
('c0000000-0000-4000-8000-000000000013', '9823456789', 'devotee', 'otp', FALSE, 'expired',
 '192.168.1.31', 'Mozilla/5.0 (Android) DivyaSevaApp/1.2', now() - interval '3 hours');

COMMIT;

-- =====================================================================
-- END OF SEED v2 — demo multi-tenant platform
-- =====================================================================
