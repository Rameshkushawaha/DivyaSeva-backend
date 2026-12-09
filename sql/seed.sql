-- =====================================================================
--  DivyaSeva — Seed data (extracted from the static DivyaSeva prototype)
--  Idempotent: safe to run multiple times.
-- =====================================================================

-- Booking packages (book-puja.html)
INSERT INTO puja_packages (code, name, default_devotees, sort_order) VALUES ('individual', 'Individual Puja', 1, 1) ON CONFLICT (code) DO NOTHING;
INSERT INTO puja_packages (code, name, default_devotees, sort_order) VALUES ('partner', 'Partner Puja', 2, 2) ON CONFLICT (code) DO NOTHING;
INSERT INTO puja_packages (code, name, default_devotees, sort_order) VALUES ('family', 'Family Puja', 5, 3) ON CONFLICT (code) DO NOTHING;
INSERT INTO puja_packages (code, name, default_devotees, sort_order) VALUES ('joint-family', 'Joint Family Puja', 10, 4) ON CONFLICT (code) DO NOTHING;

-- Preferred puja timings (book-puja.html)
INSERT INTO puja_time_slots (start_time, label, sort_order) VALUES ('07:00', '7:00 AM', 1) ON CONFLICT (start_time) DO NOTHING;
INSERT INTO puja_time_slots (start_time, label, sort_order) VALUES ('09:00', '9:00 AM', 2) ON CONFLICT (start_time) DO NOTHING;
INSERT INTO puja_time_slots (start_time, label, sort_order) VALUES ('11:00', '11:00 AM', 3) ON CONFLICT (start_time) DO NOTHING;
INSERT INTO puja_time_slots (start_time, label, sort_order) VALUES ('17:00', '5:00 PM', 4) ON CONFLICT (start_time) DO NOTHING;

-- Demo admin account (OTP login; role=admin enables the content API)
INSERT INTO users (full_name, phone, email, role) VALUES ('DivyaSeva Admin', '9999999999', 'admin@divyaseva.test', 'admin') ON CONFLICT (phone) DO NOTHING;

-- Temple directory (temples.html)
INSERT INTO temples (slug, name, city, state, region, deity, image, image_fallback, description, detail, is_featured, sort_order)
VALUES ('kashi', 'Kashi Vishwanath Temple', 'Varanasi', 'Uttar Pradesh', 'North', 'Lord Shiva', 'assets/Kashi-Vishwanath-Temple.jpg', 'assets/temple-kashi.svg', 'An iconic Shiva shrine in one of India’s most revered pilgrimage cities.', 'Situated in the spiritual landscape of Varanasi, Kashi Vishwanath is among the most significant temples dedicated to Shiva. The city’s riverfront ghats and longstanding traditions make it a profound place of pilgrimage.', TRUE, 1)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO temples (slug, name, city, state, region, deity, image, image_fallback, description, detail, is_featured, sort_order)
VALUES ('mahakal', 'Mahakaleshwar Temple', 'Ujjain', 'Madhya Pradesh', 'West', 'Lord Shiva', 'assets/Mahakaleshwar-Temple.jpg', NULL, 'A celebrated Jyotirlinga temple in the ancient city of Ujjain.', 'Mahakaleshwar is one of the twelve traditional Jyotirlinga shrines of Lord Shiva. Ujjain is renowned for its ancient spiritual heritage and rituals associated with the Mahakal tradition.', TRUE, 2)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO temples (slug, name, city, state, region, deity, image, image_fallback, description, detail, is_featured, sort_order)
VALUES ('kedarnath', 'Kedarnath Temple', 'Kedarnath', 'Uttarakhand', 'North', 'Lord Shiva', 'assets/Kedarnath-Temple.jpg', NULL, 'A Himalayan Shiva shrine surrounded by breathtaking mountain landscapes.', 'Located high in the Garhwal Himalayas, Kedarnath is a deeply revered Shiva shrine and part of the Char Dham pilgrimage in Uttarakhand. Access is seasonal and travel arrangements should be checked with official sources.', TRUE, 3)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO temples (slug, name, city, state, region, deity, image, image_fallback, description, detail, is_featured, sort_order)
VALUES ('somnath', 'Somnath Temple', 'Veraval', 'Gujarat', 'West', 'Lord Shiva', 'assets/Somnath-Temple.jpg', NULL, 'A majestic seaside shrine celebrated for its heritage and devotion.', 'Somnath sits beside the Arabian Sea in Gujarat and holds an important place in the Jyotirlinga tradition. Its coastal setting and history draw pilgrims from across the country.', FALSE, 4)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO temples (slug, name, city, state, region, deity, image, image_fallback, description, detail, is_featured, sort_order)
VALUES ('meenakshi', 'Meenakshi Amman Temple', 'Madurai', 'Tamil Nadu', 'South', 'Goddess Meenakshi', 'assets/Meenakshi-Amman-Temple.jpg', NULL, 'A masterpiece of Dravidian temple architecture and sacred art.', 'Meenakshi Amman Temple is a major cultural and devotional landmark in Madurai. Its towering gopurams, sculptural details and temple traditions reflect centuries of Tamil architectural heritage.', FALSE, 5)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO temples (slug, name, city, state, region, deity, image, image_fallback, description, detail, is_featured, sort_order)
VALUES ('jagannath', 'Jagannath Temple', 'Puri', 'Odisha', 'East', 'Lord Jagannath', 'assets/Jagannath-Temple.jpg', NULL, 'The famous Puri shrine associated with devotion and the Rath Yatra.', 'The Jagannath Temple in Puri is one of India’s most renowned Vaishnava shrines and a key destination in the Char Dham tradition. The annual Rath Yatra is a major devotional festival.', FALSE, 6)
ON CONFLICT (slug) DO NOTHING;

-- Puja catalogue (puja.html) + popular flags from index.html
INSERT INTO pujas (slug, name, category, popular_category, deity, price, duration, image, detail_image, temple_name, description, full_description, is_popular, sort_order)
VALUES ('rudrabhishek', 'Rudrabhishek Puja', 'Wellbeing', NULL, 'Lord Shiva', 1101, '60 min', 'assets/Rudrabhishek-Puja.jpg', 'assets/Rudrabhishek-Puja.jpg', 'Kashi Vishwanath Temple, Varanasi', 'A traditional worship of Lord Shiva for inner calm and wellbeing.', 'Rudrabhishek is a revered Shiva worship in which sacred offerings are made while chanting Vedic mantras. Devotees may choose this prayer with an intention for wellbeing, peace and strength.', TRUE, 1)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO pujas (slug, name, category, popular_category, deity, price, duration, image, detail_image, temple_name, description, full_description, is_popular, sort_order)
VALUES ('ganesh', 'Shri Ganesh Puja', 'Beginnings', NULL, 'Lord Ganesha', 751, '45 min', 'assets/Shri-Ganesh-Puja.jpg', 'assets/Shri-Ganesh-Puja.jpg', 'Shri Ganesh Temple', 'A beloved ritual for auspicious beginnings and removing obstacles.', 'Shri Ganesh Puja honours Lord Ganesha, traditionally invoked at the beginning of a new undertaking. The prayer is a way to seek wisdom, auspicious beginnings and steadiness on the path ahead.', TRUE, 2)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO pujas (slug, name, category, popular_category, deity, price, duration, image, detail_image, temple_name, description, full_description, is_popular, sort_order)
VALUES ('lakshmi', 'Lakshmi Kubera Puja', 'Prosperity', NULL, 'Goddess Lakshmi', 1501, '75 min', 'assets/Lakshmi-Kubera-Puja.jpg', 'assets/Lakshmi-Kubera-Puja.jpg', 'Mahalakshmi Temple, Kolhapur', 'A heartfelt prayer for abundance, gratitude, and harmony at home.', 'Lakshmi Kubera Puja brings prayers to Goddess Lakshmi and Lord Kubera, associated with prosperity and abundance. Devotees offer gratitude and set intentions for balance, generosity and harmony.', TRUE, 3)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO pujas (slug, name, category, popular_category, deity, price, duration, image, detail_image, temple_name, description, full_description, is_popular, sort_order)
VALUES ('navgraha', 'Navgraha Shanti Puja', 'Protection', NULL, 'Navgraha', 2101, '90 min', 'assets/ritual-incense.svg', 'assets/ritual-incense.svg', 'Navgraha Temple', 'A traditional ceremony honoring the nine celestial influences.', 'Navgraha Shanti is a traditional prayer honouring the nine celestial influences. It offers devotees a moment to seek calm, balance and clarity through mantra and ritual.', FALSE, 4)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO pujas (slug, name, category, popular_category, deity, price, duration, image, detail_image, temple_name, description, full_description, is_popular, sort_order)
VALUES ('hanuman', 'Hanuman Chalisa Path', 'Protection', NULL, 'Lord Hanuman', 551, '30 min', 'assets/Hanuman-Chalisa-Path.jpg', 'assets/Hanuman-Chalisa-Path.jpg', 'Sankat Mochan Temple, Varanasi', 'Devotional recitation seeking courage, resilience, and protection.', 'The Hanuman Chalisa is a beloved devotional hymn in praise of Lord Hanuman. Its recitation is associated with courage, devotion and resilience through life’s challenges.', TRUE, 5)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO pujas (slug, name, category, popular_category, deity, price, duration, image, detail_image, temple_name, description, full_description, is_popular, sort_order)
VALUES ('mahamrityunjaya', 'Mahamrityunjaya Jaap', 'Wellbeing', NULL, 'Lord Shiva', 3101, '120 min', 'assets/ritual-kalash.svg', 'assets/shiva-puja.svg', 'Shiva Temple', 'A sacred mantra tradition associated with healing and strength.', 'Mahamrityunjaya Jaap is the devotional chanting of a revered Shiva mantra. The practice offers space for prayer, reflection and intentions for wellbeing and inner strength.', FALSE, 6)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO pujas (slug, name, category, popular_category, deity, price, duration, image, detail_image, temple_name, description, full_description, is_popular, sort_order)
VALUES ('baglamukhi-mahapuja', 'Maa Baglamukhi Mahapuja', 'Protection', 'deity', 'Maa Baglamukhi', 2101, '90 min', 'assets/Maa Baglamukhi Mahapuja.jpg', 'assets/Maa Baglamukhi Mahapuja.jpg', 'Maa Baglamukhi Dham, Ujjain', 'A devotional Baglamukhi worship with space for a personal sankalp.', 'This puja is dedicated to Maa Baglamukhi and offers devotees an opportunity for mantra, ritual worship and personal prayer. The listing is illustrative; ritual details and temple availability are not confirmed.', FALSE, 7)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO pujas (slug, name, category, popular_category, deity, price, duration, image, detail_image, temple_name, description, full_description, is_popular, sort_order)
VALUES ('rin-mukti', 'Rin Mukti Puja', 'Prosperity', 'dosha', 'Lord Shiva', 1501, '60 min', 'assets/Rin-Mukti-Puja.jpg', 'assets/Rin-Mukti-Puja.jpg', 'Shiva Temple, Ujjain', 'A prayerful ritual for devotees reflecting on financial responsibility and balance.', 'Rin Mukti Puja is a devotional observance associated with Lord Shiva. Devotees may use the ritual as a moment for prayer, reflection and a personal intention toward responsible financial balance; no financial outcome is promised.', FALSE, 8)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO pujas (slug, name, category, popular_category, deity, price, duration, image, detail_image, temple_name, description, full_description, is_popular, sort_order)
VALUES ('dhanadhipati-kuber', 'Dhanadhipati Kuber Rajyog Prapti Puja', 'Prosperity', 'deity', 'Lord Kubera', 1801, '75 min', 'assets/Dhanadhipati-Kuber-Rajyog-Prapti-Puja.jpg', 'assets/Dhanadhipati-Kuber-Rajyog-Prapti-Puja.jpg', 'Mahalakshmi Temple', 'A traditional Kubera prayer associated with prosperity and gratitude.', 'This devotional puja honours Lord Kubera, traditionally associated with wealth and abundance. It provides a setting for gratitude and a personal sankalp; this demo listing does not promise material results.', FALSE, 9)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO pujas (slug, name, category, popular_category, deity, price, duration, image, detail_image, temple_name, description, full_description, is_popular, sort_order)
VALUES ('somvar-putra-ratna', 'Somvar Vishesh Putra Ratna Prapti Mahapuja', 'Wellbeing', 'tithis', 'Lord Shiva', 2101, '90 min', 'assets/Somvar-Vishesh-Putra-Ratna-Prapti-Mahapuja.jpg', 'assets/Somvar-Vishesh-Putra-Ratna-Prapti-Mahapuja.jpg', 'Shiva Temple, Varanasi', 'A Monday Shiva observance for family-centred prayer and reflection.', 'This special Monday worship is dedicated to Lord Shiva. Families may take part with a personal prayer and sankalp; the listing is illustrative and does not guarantee any particular outcome.', FALSE, 10)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO pujas (slug, name, category, popular_category, deity, price, duration, image, detail_image, temple_name, description, full_description, is_popular, sort_order)
VALUES ('shatru-vinashak-baglamukhi', 'Shatru Vinashak Tantrik Mahapuja', 'Protection', 'dosha', 'Maa Baglamukhi', 2501, '90 min', 'assets/Shatru-Vinashak-Tantrik-Mahapuja.jpg', 'assets/Shatru-Vinashak-Tantrik-Mahapuja.jpg', 'Maa Baglamukhi Dham, Ujjain', 'A Baglamukhi ritual focused on courage, composure and personal resolve.', 'Dedicated to Maa Baglamukhi, this puja draws on a tantric worship tradition. Devotees may participate with a reflective sankalp for steadiness and discernment. This illustrative listing makes no claims about guaranteed effects.', FALSE, 11)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO pujas (slug, name, category, popular_category, deity, price, duration, image, detail_image, temple_name, description, full_description, is_popular, sort_order)
VALUES ('baglamukhi-lakshmi-dhanvarsha', 'Baglamukhi Lakshmi Dhanvarsha Puja', 'Prosperity', 'deity', 'Maa Baglamukhi and Goddess Lakshmi', 2001, '75 min', 'assets/Baglamukhi-Lakshmi-Dhanvarsha-Puja.jpg', 'assets/Baglamukhi-Lakshmi-Dhanvarsha-Puja.jpg', 'Maa Baglamukhi Dham, Ujjain', 'A combined devotional focus on Baglamukhi and Lakshmi worship.', 'This puja brings together prayers to Maa Baglamukhi and Goddess Lakshmi. It offers devotees a moment to express gratitude and set a personal intention for balance and abundance.', FALSE, 12)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO pujas (slug, name, category, popular_category, deity, price, duration, image, detail_image, temple_name, description, full_description, is_popular, sort_order)
VALUES ('guru-rahu-vimukti', 'Guru-Rahu Nasha Vimukti Puja', 'Wellbeing', 'dosha', 'Guru Brihaspati and Rahu', 1701, '75 min', 'assets/Guru-Rahu-Nasha-Vimukti-Puja.jpg', 'assets/Guru-Rahu-Nasha-Vimukti-Puja.jpg', 'Shree Guru Brihaspati Temple, Varanasi', 'A traditional graha-focused prayer for reflection and spiritual steadiness.', 'This devotional observance honours Guru Brihaspati and Rahu through prayer and ritual. It is presented as a spiritual practice for reflection, not as treatment or a substitute for professional support.', FALSE, 13)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO pujas (slug, name, category, popular_category, deity, price, duration, image, detail_image, temple_name, description, full_description, is_popular, sort_order)
VALUES ('baglamukhi-mirchi-havan', 'Baglamukhi Sarva Siddhi Mirchi Havan', 'Protection', 'deity', 'Maa Baglamukhi', 2201, '90 min', 'assets/Baglamukhi-Sarva-Siddhi-Mirchi-Havan.jpg', 'assets/Baglamukhi-Sarva-Siddhi-Mirchi-Havan.jpg', 'Maa Baglamukhi Dham, Ujjain', 'A havan tradition dedicated to Maa Baglamukhi and personal prayer.', 'This havan is dedicated to Maa Baglamukhi and follows a distinctive ritual tradition. Devotees may offer a personal sankalp as part of the ceremony. Ritual availability and outcomes are not guaranteed.', FALSE, 14)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO pujas (slug, name, category, popular_category, deity, price, duration, image, detail_image, temple_name, description, full_description, is_popular, sort_order)
VALUES ('shukra-mangala-gauri', '11,000 Shukra Mantra Jaap and Mangala Gauri Mahapuja', 'Beginnings', 'festivals', 'Shukra and Maa Mangala Gauri', 1901, '120 min', 'assets/11,000-Shukra-Mantra-Jaap.jpg', 'assets/11,000-Shukra-Mantra-Jaap.jpg', 'Navagraha Temple and Maa Mangala Gauri Temple, Varanasi', 'A combined mantra and puja observance for devotion and personal sankalp.', 'This listing pairs Shukra mantra jaap with worship of Maa Mangala Gauri. The combined observance offers space for prayer and reflection; the description is illustrative and does not imply a guaranteed result.', FALSE, 15)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO pujas (slug, name, category, popular_category, deity, price, duration, image, detail_image, temple_name, description, full_description, is_popular, sort_order)
VALUES ('mahalakshmi-kuber-vyapar', 'Mahalakshmi Kuber Vyapar Vriddhi Puja', 'Prosperity', 'festivals', 'Goddess Mahalakshmi and Lord Kubera', 2001, '75 min', 'assets/Vyapar-Vriddhi-Puja.jpg', 'assets/Vyapar-Vriddhi-Puja.jpg', 'Jageshwar Kuber Mandir, Almora', 'A Lakshmi-Kubera worship for gratitude and intentions around livelihood.', 'This puja honours Goddess Mahalakshmi and Lord Kubera, associated with prosperity. Devotees may take part with gratitude and a personal intention for their work and livelihood; no business or financial outcome is promised.', FALSE, 16)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO pujas (slug, name, category, popular_category, deity, price, duration, image, detail_image, temple_name, description, full_description, is_popular, sort_order)
VALUES ('shiva-baglamukhi-mahashakti', 'Lord Shiva-Maa Baglamukhi Mahashakti Puja', 'Protection', 'deity', 'Lord Shiva and Maa Baglamukhi', 2301, '90 min', 'assets/Mahashakti-Puja.jpg', 'assets/Mahashakti-Puja.jpg', 'Maa Baglamukhi Dham, Ujjain', 'A joint devotional observance honouring Shiva and Maa Baglamukhi.', 'This puja brings prayers to Lord Shiva and Maa Baglamukhi in one devotional observance. It offers a setting for reflection, mantra and personal sankalp. This demo listing does not indicate live temple availability.', FALSE, 17)
ON CONFLICT (slug) DO NOTHING;

-- Chadhava offerings (chadhava cards + wizard services)
INSERT INTO offerings (slug, name, category, price, image, description, sort_order)
VALUES ('belpatra', 'Bel Patra & Jal', 'Rituals', 151, 'assets/ritual-kalash.svg', 'A symbolic water and bilva leaf offering associated with Shiva worship.', 1)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO offerings (slug, name, category, price, image, description, sort_order)
VALUES ('pushpanjali', 'Flower Pushpanjali', 'Flowers', 101, 'assets/ritual-flowers.svg', 'An expression of gratitude through fresh, fragrant flowers.', 2)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO offerings (slug, name, category, price, image, description, sort_order)
VALUES ('deepdaan', 'Deep Daan', 'Rituals', 201, 'assets/ritual-diya.svg', 'An offering of light symbolizing hope, clarity, and devotion.', 3)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO offerings (slug, name, category, price, image, description, sort_order)
VALUES ('prasad', 'Prasad Seva', 'Seva', 251, 'assets/ritual-kalash.svg', 'A traditional gesture of sharing and receiving blessed food.', 4)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO offerings (slug, name, category, price, image, description, sort_order)
VALUES ('rudraksha', 'Rudraksha Arpan', 'Rituals', 351, 'assets/ritual-incense.svg', 'A symbolic offering of sacred beads in reverence to Lord Shiva.', 5)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO offerings (slug, name, category, price, image, description, sort_order)
VALUES ('mala', 'Tulsi Mala Arpan', 'Flowers', 151, 'assets/ritual-flowers.svg', 'An offering associated with devotion to Lord Vishnu and Krishna.', 6)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO offerings (slug, name, category, price, image, description, sort_order)
VALUES ('vidya-kit-seva', 'Vidya Kit Seva', 'Community Seva', 501, 'assets/chadhava-vidya-seva.svg', 'A symbolic contribution toward learning materials for children in Kashi.', 7)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO offerings (slug, name, category, price, image, description, sort_order)
VALUES ('milk-abhishek', 'Milk Abhishek Samagri', 'Temple Rituals', 301, 'assets/chadhava-nagula-seva.svg', 'A symbolic offering of milk and ritual materials for a traditional abhishek.', 8)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO offerings (slug, name, category, price, image, description, sort_order)
VALUES ('fruit-arghya', 'Fruit Arghya Offering', 'Festival Offering', 251, 'assets/chadhava-chhath.svg', 'A symbolic fruit offering for a traditional Surya arghya at Chhath.', 9)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO offerings (slug, name, category, price, image, description, sort_order)
VALUES ('annadaan', 'Annadaan Seva', 'Community Seva', 351, 'assets/chadhava-anna-seva.svg', 'A symbolic contribution toward a nourishing community meal.', 10)
ON CONFLICT (slug) DO NOTHING;

-- Chadhava campaigns (chadhava.html) + per-campaign services
INSERT INTO chadhava_campaigns (slug, name, label, event_date, event_date_label, deity, temple, type, occasion, location, amount, image, alt_text, categories, description, sort_order)
VALUES ('yama-yamuna', 'Yama-Yamuna Chadhava', 'YAMA DWITIYA · 11 NOV', '2026-11-11', 'Wed, 11 Nov 2026 · Kartik Shukla Dwitiya', 'Yama and Yamuna', 'Vishram Ghat', 'Chadhava and Deep Daan', 'Yama Dwitiya', 'Vishram Ghat', 251, 'assets/Yama-Yamuna-Chadhava.jpg', 'Yama-Yamuna Chadhava offering at a riverside temple', ARRAY['ritual','festival']::VARCHAR[], 'The listing combines a Yama-Yamuna ritual with Deep Daan and seva at Vishram Ghat, performed with a personal Sankalp.', 1)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 1 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'yama-yamuna' AND o.slug = 'deepdaan' ON CONFLICT DO NOTHING;
INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 2 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'yama-yamuna' AND o.slug = 'pushpanjali' ON CONFLICT DO NOTHING;
INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 3 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'yama-yamuna' AND o.slug = 'prasad' ON CONFLICT DO NOTHING;
INSERT INTO chadhava_campaigns (slug, name, label, event_date, event_date_label, deity, temple, type, occasion, location, amount, image, alt_text, categories, description, sort_order)
VALUES ('vidya-seva', 'Vidya Seva', 'VIDYA SEVA · 11 NOV', '2026-11-11', 'Wed, 11 Nov 2026', 'Community seva', 'Kashi', 'Education Seva', 'National Education Day', 'Kashi', 751, 'assets/Vidya-Seva.jpg', 'Vidya Seva educational offering', ARRAY['seva','festival']::VARCHAR[], 'Educational kits are listed for distribution to children in Kashi in a devotee’s name.', 2)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 1 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'vidya-seva' AND o.slug = 'vidya-kit-seva' ON CONFLICT DO NOTHING;
INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 2 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'vidya-seva' AND o.slug = 'prasad' ON CONFLICT DO NOTHING;
INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 3 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'vidya-seva' AND o.slug = 'pushpanjali' ON CONFLICT DO NOTHING;
INSERT INTO chadhava_campaigns (slug, name, label, event_date, event_date_label, deity, temple, type, occasion, location, amount, image, alt_text, categories, description, sort_order)
VALUES ('nagula-chavithi', 'Nagula Chavithi Seva', 'NAGULA CHAVITHI · 13 NOV', '2026-11-13', 'Fri, 13 Nov 2026 · Kartika Shukla Chaturthi', 'Vasuki, Karkotak and Rahu', 'Takshak Dham and Shri Rahu Paithani Temple', 'Milk Mahabhishek and Graha Shanti', 'Nagula Chavithi', 'Multiple temples', 501, 'assets/Nagula-Chavithi-Seva.jpg', 'Nagula Chavithi Seva at a temple', ARRAY['ritual','festival']::VARCHAR[], 'The listings feature milk Mahabhishek at three temples for Vasuki and Karkotak, along with Rahu Graha Shanti at Shri Rahu Paithani Temple.', 3)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 1 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'nagula-chavithi' AND o.slug = 'milk-abhishek' ON CONFLICT DO NOTHING;
INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 2 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'nagula-chavithi' AND o.slug = 'pushpanjali' ON CONFLICT DO NOTHING;
INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 3 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'nagula-chavithi' AND o.slug = 'deepdaan' ON CONFLICT DO NOTHING;
INSERT INTO chadhava_campaigns (slug, name, label, event_date, event_date_label, deity, temple, type, occasion, location, amount, image, alt_text, categories, description, sort_order)
VALUES ('saubhagya-chadhava', 'Saubhagya Chadhava', 'SAUBHAGYA LABH · 14 NOV', '2026-11-14', 'Sat, 14 Nov 2026 · Kartika Shukla Panchami', 'Mahalakshmi and Bhavani', 'Mahalakshmi Shaktipeeth and Tuljapur Bhavani Temple', 'Temple Chadhava', 'Saubhagya Labh Panchami', 'Kolhapur and Tuljapur', 1101, 'assets/Saubhagya-Chadhava.jpg', 'Saubhagya Chadhava devotional offering', ARRAY['ritual','festival']::VARCHAR[], 'The campaign lists Chadhava at Mahalakshmi Shaktipeeth in Kolhapur and Tuljapur Bhavani Temple.', 4)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 1 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'saubhagya-chadhava' AND o.slug = 'pushpanjali' ON CONFLICT DO NOTHING;
INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 2 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'saubhagya-chadhava' AND o.slug = 'deepdaan' ON CONFLICT DO NOTHING;
INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 3 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'saubhagya-chadhava' AND o.slug = 'mala' ON CONFLICT DO NOTHING;
INSERT INTO chadhava_campaigns (slug, name, label, event_date, event_date_label, deity, temple, type, occasion, location, amount, image, alt_text, categories, description, sort_order)
VALUES ('anna-seva', 'Anna Seva for Children', 'CHILDREN’S DAY · 14 NOV', '2026-11-14', 'Sat, 14 Nov 2026', 'Community seva', 'Not specified', 'Anna Seva', 'Children’s Day', 'Puri', 351, 'assets/Anna-Seva-for-Children.jpg', 'Anna Seva community meal offering for children', ARRAY['seva','festival']::VARCHAR[], 'A community meal offering of khichdi for children in Puri is listed as a Children’s Day seva.', 5)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 1 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'anna-seva' AND o.slug = 'annadaan' ON CONFLICT DO NOTHING;
INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 2 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'anna-seva' AND o.slug = 'prasad' ON CONFLICT DO NOTHING;
INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 3 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'anna-seva' AND o.slug = 'pushpanjali' ON CONFLICT DO NOTHING;
INSERT INTO chadhava_campaigns (slug, name, label, event_date, event_date_label, deity, temple, type, occasion, location, amount, image, alt_text, categories, description, sort_order)
VALUES ('chhath-chadhava', 'Chhath Chadhava', 'CHHATH · 15 NOV', '2026-11-15', 'Sun, 15 Nov 2026 · Kartik Shukla Shashthi', 'Surya', 'Galta Ji, Deo Surya and Dakshinark', 'Chhath Chadhava', 'Chhath Puja', 'Three Sun temples', 751, 'assets/Chhath-Chadhava.jpg', 'Chhath Chadhava offering by a river', ARRAY['ritual','festival']::VARCHAR[], 'The reference lists offerings at three Sun temples for Chhath’s sunset arghya.', 6)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 1 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'chhath-chadhava' AND o.slug = 'fruit-arghya' ON CONFLICT DO NOTHING;
INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 2 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'chhath-chadhava' AND o.slug = 'deepdaan' ON CONFLICT DO NOTHING;
INSERT INTO campaign_offerings (campaign_id, offering_id, sort_order)
SELECT c.id, o.id, 3 FROM chadhava_campaigns c, offerings o WHERE c.slug = 'chhath-chadhava' AND o.slug = 'pushpanjali' ON CONFLICT DO NOTHING;

-- Donation causes (donation.html)
INSERT INTO donation_causes (slug, name, category, intention, suggested_amount, image, alt_text, description, detail, sort_order)
VALUES ('annadaan', 'Annadaan Seva', 'FOOD SEVA', 'Prasad and meal offering', 501, 'assets/Prasad-Offering.jpg', 'Traditional prasad offering vessel', 'Set an intention of nourishment and generosity through a symbolic annadaan offering.', 'Annadaan is a devotional act of sharing food and care. This illustrative seva represents an intention to support nourishment and generosity. No food distribution or donation is arranged by this demo.', 1)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO donation_causes (slug, name, category, intention, suggested_amount, image, alt_text, description, detail, sort_order)
VALUES ('deep-daan', 'Deep Daan', 'LIGHTING SEVA', 'Temple diya offering', 251, 'assets/Diya-Offering.jpg', 'Lit diya prepared for a temple offering', 'A symbolic diya offering for hope, clarity, and remembrance.', 'A diya’s light is a familiar symbol of hope, clarity and remembrance in devotional settings. This listing lets you explore that intention; no lamp is lit and no temple service is confirmed.', 2)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO donation_causes (slug, name, category, intention, suggested_amount, image, alt_text, description, detail, sort_order)
VALUES ('temple-care', 'Temple Seva', 'TEMPLE SEVA', 'Care for sacred spaces', 1101, 'assets/temple-kashi.svg', 'Illustration of Kashi Vishwanath Temple', 'Choose a donation intention inspired by the care and welcome of a sacred space.', 'Temple Seva represents a thoughtful intention toward the care and welcome of sacred spaces. This is a front-end demonstration only; contributions are not transferred to a temple or service provider.', 3)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO donation_causes (slug, name, category, intention, suggested_amount, image, alt_text, description, detail, sort_order)
VALUES ('flower-seva', 'Flower Seva', 'FLOWER SEVA', 'Fresh flower offering', 751, 'assets/Flower-offering.jpg', 'Fresh flowers prepared for a temple offering', 'Offer a gesture of gratitude with flowers, a cherished part of many devotional traditions.', 'Flowers are offered in many devotional traditions as a gesture of gratitude and reverence. This illustrative listing does not arrange flower delivery or a temple offering.', 4)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO donation_causes (slug, name, category, intention, suggested_amount, image, alt_text, description, detail, sort_order)
VALUES ('vidya-seva', 'Vidya Seva', 'EDUCATION SEVA', 'Learning materials for children', 501, 'assets/chadhava-vidya-seva.svg', 'Illustration of books and a school kit for student seva', 'Set an intention of supporting access to learning and educational materials.', 'Vidya Seva represents a thoughtful intention toward learning and educational materials for children. This is a front-end demonstration only; no materials are distributed and no contribution is transferred.', 5)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO donation_causes (slug, name, category, intention, suggested_amount, image, alt_text, description, detail, sort_order)
VALUES ('surya-arghya', 'Surya Arghya Seva', 'FESTIVAL SEVA', 'Chhath devotional offering', 751, 'assets/chadhava-chhath.svg', 'Illustration of Chhath offerings by a river at sunset', 'A symbolic offering inspired by prayers to Surya during Chhath.', 'Surya Arghya Seva is inspired by the devotional offerings made to Surya during Chhath. This listing is illustrative and does not arrange a ritual, temple service or payment.', 6)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO donation_causes (slug, name, category, intention, suggested_amount, image, alt_text, description, detail, sort_order)
VALUES ('rudraksha-seva', 'Rudraksha Seva', 'RITUAL SEVA', 'A symbolic Shiva devotional offering', 351, 'assets/ritual-incense.svg', 'Illustration of sacred rudraksha beads and incense', 'A quiet devotional intention inspired by rudraksha and Shiva worship.', 'Rudraksha beads are associated with devotion to Lord Shiva. This illustrative seva offers a way to explore that devotional intention; no beads are offered or delivered.', 7)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO donation_causes (slug, name, category, intention, suggested_amount, image, alt_text, description, detail, sort_order)
VALUES ('tulsi-mala', 'Tulsi Mala Seva', 'FLOWER SEVA', 'A traditional tulsi mala offering', 251, 'assets/ritual-flowers.svg', 'Illustration of a devotional tulsi mala offering', 'Offer a symbolic tulsi garland as an expression of devotion and gratitude.', 'Tulsi malas are used in devotional traditions as an expression of reverence. This listing is for demonstration only; no mala is offered, delivered or purchased.', 8)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO donation_causes (slug, name, category, intention, suggested_amount, image, alt_text, description, detail, sort_order)
VALUES ('anna-daan', 'Anna Daan', 'ANNA DAAN', 'Prasad and meal offering', 501, 'assets/chadhava-anna-seva.svg', 'Illustration of a community meal offering', 'A devotional intention inspired by sharing food and nourishment.', 'Anna Daan represents the generous act of sharing food. This listing is illustrative only; no food is distributed and no contribution is collected.', 9)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO donation_causes (slug, name, category, intention, suggested_amount, image, alt_text, description, detail, sort_order)
VALUES ('gau-seva', 'Gau Seva', 'GAU SEVA', 'Care and nourishment offering', 501, 'assets/chadhava-anna-seva.svg', 'Illustration representing a community seva offering', 'A symbolic intention inspired by care and service to cows.', 'Gau Seva represents a devotional intention of care and service. This listing is illustrative only; it does not arrange animal care or collect contributions.', 10)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO donation_causes (slug, name, category, intention, suggested_amount, image, alt_text, description, detail, sort_order)
VALUES ('vastra-daan', 'Vastra Daan', 'VASTRA DAAN', 'Clothing seva offering', 501, 'assets/ritual-kalash.svg', 'Illustration of a traditional offering vessel', 'A symbolic intention inspired by sharing clothing with those in need.', 'Vastra Daan represents generosity through clothing. This listing is illustrative only; no clothing is distributed and no contribution is collected.', 11)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO donation_causes (slug, name, category, intention, suggested_amount, image, alt_text, description, detail, sort_order)
VALUES ('vidya-daan', 'Vidya Daan', 'VIDYA DAAN', 'Learning materials offering', 501, 'assets/chadhava-vidya-seva.svg', 'Illustration of books and a school kit', 'An educational seva inspired by access to learning and study materials.', 'Vidya Daan represents a thoughtful intention toward learning and educational materials. This listing is illustrative only; no materials are distributed and no contribution is collected.', 12)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO donation_causes (slug, name, category, intention, suggested_amount, image, alt_text, description, detail, sort_order)
VALUES ('mandir-seva', 'Mandir Seva', 'MANDIR SEVA', 'Care for sacred spaces', 1101, 'assets/temple-kashi.svg', 'Illustration of Kashi Vishwanath Temple', 'A devotional intention inspired by caring for a sacred space.', 'Mandir Seva represents a thoughtful intention toward the care and welcome of sacred spaces. This listing is illustrative only; no temple service is arranged and no contribution is collected.', 13)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO donation_causes (slug, name, category, intention, suggested_amount, image, alt_text, description, detail, sort_order)
VALUES ('daily-puja-seva', 'Daily Puja Seva', 'DAILY PUJA SEVA', 'Daily devotional puja offering', 501, 'assets/ritual-diya.svg', 'Illustration of a traditional diya offering', 'A daily devotional intention inspired by puja and prayer.', 'Daily Puja Seva represents a devotional intention inspired by daily worship. This listing is illustrative only; no puja is arranged and no contribution is collected.', 14)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO donation_causes (slug, name, category, intention, suggested_amount, image, alt_text, description, detail, sort_order)
VALUES ('prasad-seva', 'Prasad Seva', 'PRASAD SEVA', 'Prasad offering', 251, 'assets/Prasad-Offering.jpg', 'Traditional prasad offering vessel', 'A devotional intention inspired by prasad and sharing blessings.', 'Prasad Seva represents an intention inspired by devotional offerings and sharing. This listing is illustrative only; no prasad is distributed and no contribution is collected.', 15)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO donation_causes (slug, name, category, intention, suggested_amount, image, alt_text, description, detail, sort_order)
VALUES ('pushpa-daan', 'Pushpa Daan', 'PUSHPA DAAN', 'Fresh flower offering', 251, 'assets/Flower-offering.jpg', 'Fresh flowers prepared for a temple offering', 'A symbolic flower offering expressing gratitude and reverence.', 'Pushpa Daan represents a gesture of gratitude through flowers. This listing is illustrative only; no flowers are offered or delivered and no contribution is collected.', 16)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO donation_causes (slug, name, category, intention, suggested_amount, image, alt_text, description, detail, sort_order)
VALUES ('jal-daan', 'Jal Daan', 'JAL DAAN', 'Water offering', 251, 'assets/chadhava-chhath.svg', 'Illustration of a devotional offering by a river', 'A symbolic intention inspired by offering water in service and devotion.', 'Jal Daan represents generosity through water and service. This listing is illustrative only; no water is distributed and no contribution is collected.', 17)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO donation_causes (slug, name, category, intention, suggested_amount, image, alt_text, description, detail, sort_order)
VALUES ('aushadhi-daan', 'Aushadhi Daan', 'AUSHADHI DAAN', 'Wellness and care offering', 501, 'assets/ritual-flowers.svg', 'Illustration of a traditional offering arrangement', 'A compassionate intention inspired by sharing health and wellness resources.', 'Aushadhi Daan represents an intention to support health and wellbeing. This listing is illustrative only; no medicines are distributed and no contribution is collected.', 18)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO donation_causes (slug, name, category, intention, suggested_amount, image, alt_text, description, detail, sort_order)
VALUES ('sadhu-seva', 'Sadhu Seva', 'SADHU SEVA', 'Devotional service offering', 501, 'assets/temple-kedarnath.svg', 'Illustration of a sacred Himalayan temple', 'A devotional intention inspired by service and hospitality.', 'Sadhu Seva represents an intention of service and hospitality. This listing is illustrative only; no service is arranged and no contribution is collected.', 19)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO donation_causes (slug, name, category, intention, suggested_amount, image, alt_text, description, detail, sort_order)
VALUES ('puja-samagri-daan', 'Puja Samagri Daan', 'PUJA SAMAGRI DAAN', 'Puja materials offering', 251, 'assets/ritual-kalash.svg', 'Illustration of a traditional puja kalash', 'A symbolic intention inspired by sharing materials for worship.', 'Puja Samagri Daan represents an intention to share materials used in worship. This listing is illustrative only; no materials are distributed and no contribution is collected.', 20)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO donation_causes (slug, name, category, intention, suggested_amount, image, alt_text, description, detail, sort_order)
VALUES ('festival-seva', 'Festival Seva', 'FESTIVAL SEVA', 'Seasonal devotional offering', 501, 'assets/chadhava-chhath.svg', 'Illustration of a festival offering by a river at sunset', 'A devotional intention inspired by seasonal celebrations and traditions.', 'Festival Seva represents a devotional intention inspired by seasonal celebrations. This listing is illustrative only; no festival service is arranged and no contribution is collected.', 21)
ON CONFLICT (slug) DO NOTHING;

-- Rashifal: zodiac signs + sample readings (rashifal.html)
INSERT INTO zodiac_signs (slug, name_en, name_hi, symbol, sort_order) VALUES ('aries', 'Aries', 'मेष', '♈', 1) ON CONFLICT (slug) DO NOTHING;
INSERT INTO rashifal_readings (sign_id, reading_date, text_en)
SELECT id, NULL, 'Move forward with patience. A small, steady step can bring clarity to a plan.' FROM zodiac_signs WHERE slug = 'aries'
AND NOT EXISTS (SELECT 1 FROM rashifal_readings r WHERE r.sign_id = zodiac_signs.id);
INSERT INTO zodiac_signs (slug, name_en, name_hi, symbol, sort_order) VALUES ('taurus', 'Taurus', 'वृषभ', '♉', 2) ON CONFLICT (slug) DO NOTHING;
INSERT INTO rashifal_readings (sign_id, reading_date, text_en)
SELECT id, NULL, 'Make room for a calm conversation. Practical choices support lasting comfort.' FROM zodiac_signs WHERE slug = 'taurus'
AND NOT EXISTS (SELECT 1 FROM rashifal_readings r WHERE r.sign_id = zodiac_signs.id);
INSERT INTO zodiac_signs (slug, name_en, name_hi, symbol, sort_order) VALUES ('gemini', 'Gemini', 'मिथुन', '♊', 3) ON CONFLICT (slug) DO NOTHING;
INSERT INTO rashifal_readings (sign_id, reading_date, text_en)
SELECT id, NULL, 'Focus on one priority at a time. Listening closely may reveal a helpful idea.' FROM zodiac_signs WHERE slug = 'gemini'
AND NOT EXISTS (SELECT 1 FROM rashifal_readings r WHERE r.sign_id = zodiac_signs.id);
INSERT INTO zodiac_signs (slug, name_en, name_hi, symbol, sort_order) VALUES ('cancer', 'Cancer', 'कर्क', '♋', 4) ON CONFLICT (slug) DO NOTHING;
INSERT INTO rashifal_readings (sign_id, reading_date, text_en)
SELECT id, NULL, 'Give yourself time to recharge. A thoughtful message can strengthen a bond.' FROM zodiac_signs WHERE slug = 'cancer'
AND NOT EXISTS (SELECT 1 FROM rashifal_readings r WHERE r.sign_id = zodiac_signs.id);
INSERT INTO zodiac_signs (slug, name_en, name_hi, symbol, sort_order) VALUES ('leo', 'Leo', 'सिंह', '♌', 5) ON CONFLICT (slug) DO NOTHING;
INSERT INTO rashifal_readings (sign_id, reading_date, text_en)
SELECT id, NULL, 'Share your ideas with generosity. Collaboration can make a good beginning stronger.' FROM zodiac_signs WHERE slug = 'leo'
AND NOT EXISTS (SELECT 1 FROM rashifal_readings r WHERE r.sign_id = zodiac_signs.id);
INSERT INTO zodiac_signs (slug, name_en, name_hi, symbol, sort_order) VALUES ('virgo', 'Virgo', 'कन्या', '♍', 6) ON CONFLICT (slug) DO NOTHING;
INSERT INTO rashifal_readings (sign_id, reading_date, text_en)
SELECT id, NULL, 'A simple routine may help you feel grounded. Leave a little space for flexibility.' FROM zodiac_signs WHERE slug = 'virgo'
AND NOT EXISTS (SELECT 1 FROM rashifal_readings r WHERE r.sign_id = zodiac_signs.id);
INSERT INTO zodiac_signs (slug, name_en, name_hi, symbol, sort_order) VALUES ('libra', 'Libra', 'तुला', '♎', 7) ON CONFLICT (slug) DO NOTHING;
INSERT INTO rashifal_readings (sign_id, reading_date, text_en)
SELECT id, NULL, 'Seek balance without rushing a decision. A quiet pause may help you see both sides.' FROM zodiac_signs WHERE slug = 'libra'
AND NOT EXISTS (SELECT 1 FROM rashifal_readings r WHERE r.sign_id = zodiac_signs.id);
INSERT INTO zodiac_signs (slug, name_en, name_hi, symbol, sort_order) VALUES ('scorpio', 'Scorpio', 'वृश्चिक', '♏', 8) ON CONFLICT (slug) DO NOTHING;
INSERT INTO rashifal_readings (sign_id, reading_date, text_en)
SELECT id, NULL, 'Let steady effort guide you. Protect time for the work and people that matter.' FROM zodiac_signs WHERE slug = 'scorpio'
AND NOT EXISTS (SELECT 1 FROM rashifal_readings r WHERE r.sign_id = zodiac_signs.id);
INSERT INTO zodiac_signs (slug, name_en, name_hi, symbol, sort_order) VALUES ('sagittarius', 'Sagittarius', 'धनु', '♐', 9) ON CONFLICT (slug) DO NOTHING;
INSERT INTO rashifal_readings (sign_id, reading_date, text_en)
SELECT id, NULL, 'Stay curious and keep plans realistic. A new perspective may inspire a useful next step.' FROM zodiac_signs WHERE slug = 'sagittarius'
AND NOT EXISTS (SELECT 1 FROM rashifal_readings r WHERE r.sign_id = zodiac_signs.id);
INSERT INTO zodiac_signs (slug, name_en, name_hi, symbol, sort_order) VALUES ('capricorn', 'Capricorn', 'मकर', '♑', 10) ON CONFLICT (slug) DO NOTHING;
INSERT INTO rashifal_readings (sign_id, reading_date, text_en)
SELECT id, NULL, 'Progress grows through consistency. Recognize what you have already accomplished.' FROM zodiac_signs WHERE slug = 'capricorn'
AND NOT EXISTS (SELECT 1 FROM rashifal_readings r WHERE r.sign_id = zodiac_signs.id);
INSERT INTO zodiac_signs (slug, name_en, name_hi, symbol, sort_order) VALUES ('aquarius', 'Aquarius', 'कुंभ', '♒', 11) ON CONFLICT (slug) DO NOTHING;
INSERT INTO rashifal_readings (sign_id, reading_date, text_en)
SELECT id, NULL, 'Make space for original thinking. Sharing a clear, kind suggestion may help your group.' FROM zodiac_signs WHERE slug = 'aquarius'
AND NOT EXISTS (SELECT 1 FROM rashifal_readings r WHERE r.sign_id = zodiac_signs.id);
INSERT INTO zodiac_signs (slug, name_en, name_hi, symbol, sort_order) VALUES ('pisces', 'Pisces', 'मीन', '♓', 12) ON CONFLICT (slug) DO NOTHING;
INSERT INTO rashifal_readings (sign_id, reading_date, text_en)
SELECT id, NULL, 'Trust a gentle pace today. Creativity and rest can work well side by side.' FROM zodiac_signs WHERE slug = 'pisces'
AND NOT EXISTS (SELECT 1 FROM rashifal_readings r WHERE r.sign_id = zodiac_signs.id);

-- Gyan articles (gyan.html)
INSERT INTO gyan_articles (slug, title, category, excerpt, image, sort_order)
VALUES ('the-power-of-krishna-mantra', 'The Power of Krishna Mantra', 'mantras', 'Discover the divine energy of Krishna Mantra.', 'assets/Power-of-Krishna-Mantra.jpg', 1)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO gyan_articles (slug, title, category, excerpt, image, sort_order)
VALUES ('significance-of-aarti', 'Significance of Aarti', 'aarti', 'Know the spiritual meaning behind Aarti.', 'assets/Significance-of-Aarti.jpg', 2)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO gyan_articles (slug, title, category, excerpt, image, sort_order)
VALUES ('benefits-of-rudraksha', 'Benefits of Rudraksha', 'stotra', 'Explore the spiritual and health benefits.', 'assets/Benefits-of-Rudraksha.jpg', 3)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO gyan_articles (slug, title, category, excerpt, image, sort_order)
VALUES ('janmashtami-celebrations', 'Janmashtami Celebrations', 'festivals', 'Learn about the joyous celebration of Janmashtami.', 'assets/Janmashtami-Celebrations.jpg', 4)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO gyan_articles (slug, title, category, excerpt, image, sort_order)
VALUES ('the-meaning-of-the-om-mantra', 'The Meaning of the Om Mantra', 'mantras', 'Explore the sound and symbolism at the heart of Om.', 'assets/Meaning-of-Om-Mantra.jpg', 5)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO gyan_articles (slug, title, category, excerpt, image, sort_order)
VALUES ('aarti-a-practice-of-gratitude', 'Aarti: A Practice of Gratitude', 'aarti', 'Learn how the light of a diya becomes a devotional offering.', 'assets/Aarti.jpg', 6)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO gyan_articles (slug, title, category, excerpt, image, sort_order)
VALUES ('the-meaning-of-hanuman-chalisa', 'The Meaning of Hanuman Chalisa', 'chalisa', 'Understand the devotion and courage within this beloved hymn.', 'assets/Meaning-of-Hanuman-Chalisa.jpg', 7)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO gyan_articles (slug, title, category, excerpt, image, sort_order)
VALUES ('why-devotees-recite-the-chalisa', 'Why Devotees Recite the Chalisa', 'chalisa', 'A guide to the verses, rhythm, and spirit of daily recitation.', 'assets/Devotees-Recite-Chalisa.jpg', 8)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO gyan_articles (slug, title, category, excerpt, image, sort_order)
VALUES ('discover-the-shiva-tandava-stotram', 'Discover the Shiva Tandava Stotram', 'stotra', 'Explore the imagery and rhythm of this hymn to Lord Shiva.', 'assets/Shiva-Tandava-Stotram.jpg', 9)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO gyan_articles (slug, title, category, excerpt, image, sort_order)
VALUES ('the-story-and-spirit-of-diwali', 'The Story and Spirit of Diwali', 'festivals', 'Discover the traditions that celebrate light and renewal.', 'assets/Spirit-of-Diwali.jpg', 10)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO gyan_articles (slug, title, category, excerpt, image, sort_order)
VALUES ('the-sacred-legacy-of-kashi', 'The Sacred Legacy of Kashi', 'temples', 'Explore the living traditions of one of India''s oldest cities.', 'assets/Legacy-of-Kashi.jpg', 11)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO gyan_articles (slug, title, category, excerpt, image, sort_order)
VALUES ('somnath-a-story-of-faith', 'Somnath: A Story of Faith', 'temples', 'Learn about the history and devotion surrounding Somnath.', 'assets/Somnath-Temple.jpg', 12)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO gyan_articles (slug, title, category, excerpt, image, sort_order)
VALUES ('lessons-of-courage-from-the-ramayana', 'Lessons of Courage from the Ramayana', 'mythology', 'Reflect on courage, loyalty, and compassion in the epic.', 'assets/Ramayana.jpg', 13)
ON CONFLICT (slug) DO NOTHING;
INSERT INTO gyan_articles (slug, title, category, excerpt, image, sort_order)
VALUES ('stories-and-symbols-of-lord-ganesha', 'Stories and Symbols of Lord Ganesha', 'mythology', 'Discover the meanings behind familiar Ganesha stories.', 'assets/Symbols-of-Lord-Ganesha.jpg', 14)
ON CONFLICT (slug) DO NOTHING;

-- FAQ sections
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'home', 'How can I book a pooja on DivyaSeva?', 'Choose a puja, select a temple and date, then share the devotee details for your sankalp.', 1
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE scope = 'home' AND question = 'How can I book a pooja on DivyaSeva?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'home', 'What is Chadhava and how does it work?', 'Chadhava is a devotional offering arranged at a temple on your behalf.', 2
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE scope = 'home' AND question = 'What is Chadhava and how does it work?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'home', 'Will I receive a video of my pooja?', 'Video availability depends on the selected temple and ritual. Details are shown with each service.', 3
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE scope = 'home' AND question = 'Will I receive a video of my pooja?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'home', 'How and when will I receive the prasad?', 'When offered, prasad delivery details are provided with the relevant puja or offering information.', 4
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE scope = 'home' AND question = 'How and when will I receive the prasad?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'home', 'Can I cancel or reschedule my booking?', 'Please review the cancellation and rescheduling terms for the selected service before booking.', 5
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE scope = 'home' AND question = 'Can I cancel or reschedule my booking?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'puja', 'How can I book a puja on DivyaSeva?</span ><span aria-hidden="true">+', 'Choose a puja, select a package, then share devotee details and your sankalp. This demo saves the request locally in your browser.', 6
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE scope = 'puja' AND question = 'How can I book a puja on DivyaSeva?</span ><span aria-hidden="true">+');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'puja', 'Can I include a devotee name and gotra?</span ><span aria-hidden="true">+', 'Yes. The puja request flow includes fields for devotee details and a personal sankalp. These details stay in this browser demo.', 7
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE scope = 'puja' AND question = 'Can I include a devotee name and gotra?</span ><span aria-hidden="true">+');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'puja', 'Will I receive a puja video or Aashirwad Box?</span ><span aria-hidden="true">+', 'The online puja experience may describe these items, but this demonstration does not perform rituals, share videos or ship items.', 8
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE scope = 'puja' AND question = 'Will I receive a puja video or Aashirwad Box?</span ><span aria-hidden="true">+');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'puja', 'Does submitting a request confirm a temple booking?</span ><span aria-hidden="true">+', 'No. This is an interactive front-end prototype. It does not contact a temple, collect payment or confirm a live puja.', 9
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE scope = 'puja' AND question = 'Does submitting a request confirm a temple booking?</span ><span aria-hidden="true">+');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'puja', 'Are the listed puja prices final?</span ><span aria-hidden="true">+', 'No. All puja and offering amounts shown here are illustrative demo values, not final prices or payment requests.', 10
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE scope = 'puja' AND question = 'Are the listed puja prices final?</span ><span aria-hidden="true">+');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'temples', 'Are the temple listings official?', 'This directory is an informational demonstration. Refer to official temple sources for current and authoritative details.', 11
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE scope = 'temples' AND question = 'Are the temple listings official?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'temples', 'Are opening hours and guidelines current?', 'Details can change and are not verified in this demo. Check with the temple directly before planning a visit.', 12
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE scope = 'temples' AND question = 'Are opening hours and guidelines current?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'temples', 'Can I book a visit from this page?', 'No. The page lets you browse temple information but does not book visits or contact temples.', 13
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE scope = 'temples' AND question = 'Can I book a visit from this page?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'temples', 'How can I find a temple?', 'Use the search field and region filter to narrow the temple directory, then open a card to view its demo details.', 14
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE scope = 'temples' AND question = 'How can I find a temple?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'chadhava', 'What is Chadhava?', 'Chadhava is a devotional offering made with prayer, gratitude, and personal intention. The listings here introduce related traditions.', 15
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE scope = 'chadhava' AND question = 'What is Chadhava?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'chadhava', 'Does choosing an offering arrange a temple ritual?', 'No. This website is a front-end demonstration and does not contact temples or arrange offerings or services.', 16
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE scope = 'chadhava' AND question = 'Does choosing an offering arrange a temple ritual?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'chadhava', 'Are the listed contribution amounts payable?', 'No. Any amounts shown are illustrative demo values. No payment is collected.', 17
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE scope = 'chadhava' AND question = 'Are the listed contribution amounts payable?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'chadhava', 'Will I receive a video or prasad?', 'No video or prasad is provided through this demonstration, and no offering is confirmed.', 18
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE scope = 'chadhava' AND question = 'Will I receive a video or prasad?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'donation', 'What do the listed sevas represent?', 'Each listing describes a devotional intention or symbolic seva for learning and exploration.', 19
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE scope = 'donation' AND question = 'What do the listed sevas represent?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'donation', 'Does selecting a seva make a donation?', 'No. This is a front-end demonstration. It does not submit a donation or transfer money.', 20
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE scope = 'donation' AND question = 'Does selecting a seva make a donation?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'donation', 'Are the suggested amounts final?', 'No. Amounts shown are illustrative demo values, not payment requests or confirmed contribution amounts.', 21
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE scope = 'donation' AND question = 'Are the suggested amounts final?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'donation', 'Will the seva be performed at a temple?', 'No temple is contacted and no ritual or service is arranged or confirmed through this demo.', 22
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE scope = 'donation' AND question = 'Will the seva be performed at a temple?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'rashifal', 'What is Rashifal?', 'Rashifal is a traditional horoscope-style reading associated with a zodiac sign, offered here for general reflection.', 23
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE scope = 'rashifal' AND question = 'What is Rashifal?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'rashifal', 'Are these predictions guaranteed?', 'No. Readings are general and for reflection or entertainment; they do not guarantee future events.', 24
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE scope = 'rashifal' AND question = 'Are these predictions guaranteed?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'rashifal', 'How do I view my sign''s reading?', 'Select a zodiac sign in the Rashifal section to view its corresponding daily demo reading.', 25
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE scope = 'rashifal' AND question = 'How do I view my sign''s reading?');
INSERT INTO faqs (scope, question, answer, sort_order)
SELECT 'rashifal', 'Should I use Rashifal for important decisions?', 'Treat readings as general guidance only, not as professional advice or a substitute for your own judgment.', 26
WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE scope = 'rashifal' AND question = 'Should I use Rashifal for important decisions?');

-- Sample reviews & ratings sections
INSERT INTO reviews (scope, author_name, author_city, rating, comment, is_sample, sort_order)
SELECT 'temples', 'Priya Sharma', 'Delhi', 5, '“The Rudrabhishek pooja was performed beautifully and I received the video on time. The prasad was also delivered safely. A truly divine experience!”', TRUE, 1
WHERE NOT EXISTS (SELECT 1 FROM reviews WHERE scope = 'temples' AND author_name = 'Priya Sharma');
INSERT INTO reviews (scope, author_name, author_city, rating, comment, is_sample, sort_order)
SELECT 'temples', 'Amit Verma', 'Mumbai', 5, '“Very authentic and well-organized pooja service. The sankalp was done with proper Vedic rituals and the whole process was very smooth.”', TRUE, 2
WHERE NOT EXISTS (SELECT 1 FROM reviews WHERE scope = 'temples' AND author_name = 'Amit Verma');
INSERT INTO reviews (scope, author_name, author_city, rating, comment, is_sample, sort_order)
SELECT 'temples', 'Neha Rathi', 'Bengaluru', 5, '“I offered chadhava at Tirupati through DivyaSeva and it felt so blessed. The video and prasad made me feel truly connected to the temple.”', TRUE, 3
WHERE NOT EXISTS (SELECT 1 FROM reviews WHERE scope = 'temples' AND author_name = 'Neha Rathi');
INSERT INTO reviews (scope, author_name, author_city, rating, comment, is_sample, sort_order)
SELECT 'chadhava', 'Sample devotee', 'Demo review', 5, '“The Chadhava descriptions made it easy to learn about the traditions behind each symbolic offering.”', TRUE, 4
WHERE NOT EXISTS (SELECT 1 FROM reviews WHERE scope = 'chadhava' AND author_name = 'Sample devotee');
INSERT INTO reviews (scope, author_name, author_city, rating, comment, is_sample, sort_order)
SELECT 'chadhava', 'Sample devotee', 'Demo review', 5, '“I could browse the different offering categories and explore their meaning at my own pace.”', TRUE, 5
WHERE NOT EXISTS (SELECT 1 FROM reviews WHERE scope = 'chadhava' AND author_name = 'Sample devotee');
INSERT INTO reviews (scope, author_name, author_city, rating, comment, is_sample, sort_order)
SELECT 'chadhava', 'Sample devotee', 'Demo review', 5, '“The page clearly explains that listings are illustrative and do not confirm a temple service.”', TRUE, 6
WHERE NOT EXISTS (SELECT 1 FROM reviews WHERE scope = 'chadhava' AND author_name = 'Sample devotee');
INSERT INTO reviews (scope, author_name, author_city, rating, comment, is_sample, sort_order)
SELECT 'donation', 'Sample donor', 'Demo review', 5, '“The seva descriptions helped me compare the different devotional intentions before choosing one.”', TRUE, 7
WHERE NOT EXISTS (SELECT 1 FROM reviews WHERE scope = 'donation' AND author_name = 'Sample donor');
INSERT INTO reviews (scope, author_name, author_city, rating, comment, is_sample, sort_order)
SELECT 'donation', 'Sample donor', 'Demo review', 5, '“The suggested amounts and seva information are easy to find and understand.”', TRUE, 8
WHERE NOT EXISTS (SELECT 1 FROM reviews WHERE scope = 'donation' AND author_name = 'Sample donor');
INSERT INTO reviews (scope, author_name, author_city, rating, comment, is_sample, sort_order)
SELECT 'donation', 'Sample donor', 'Demo review', 5, '“I appreciate that the page explains these are illustrative offerings and not confirmed donations.”', TRUE, 9
WHERE NOT EXISTS (SELECT 1 FROM reviews WHERE scope = 'donation' AND author_name = 'Sample donor');
INSERT INTO reviews (scope, author_name, author_city, rating, comment, is_sample, sort_order)
SELECT 'rashifal', 'Sample reader', 'Demo review', 5, '“The daily reflections are easy to read and offer a gentle prompt for the day.”', TRUE, 10
WHERE NOT EXISTS (SELECT 1 FROM reviews WHERE scope = 'rashifal' AND author_name = 'Sample reader');
INSERT INTO reviews (scope, author_name, author_city, rating, comment, is_sample, sort_order)
SELECT 'rashifal', 'Sample reader', 'Demo review', 5, '“I like that the horoscope is presented as a reflective guide, not a promise of what will happen.”', TRUE, 11
WHERE NOT EXISTS (SELECT 1 FROM reviews WHERE scope = 'rashifal' AND author_name = 'Sample reader');
INSERT INTO reviews (scope, author_name, author_city, rating, comment, is_sample, sort_order)
SELECT 'rashifal', 'Sample reader', 'Demo review', 5, '“The sign-by-sign layout makes the daily reading simple to browse.”', TRUE, 12
WHERE NOT EXISTS (SELECT 1 FROM reviews WHERE scope = 'rashifal' AND author_name = 'Sample reader');

-- Today's Panchang (index.html card, per city)
INSERT INTO panchang_entries (entry_date, city, tithi, nakshatra, sunrise, sunset, muhurat)
VALUES (CURRENT_DATE, 'New Delhi', 'Shukla Ashtami', 'Rohini', '06:48 AM', '05:42 PM', '10:32 AM - 12:05 PM')
ON CONFLICT (entry_date, city) DO NOTHING;
INSERT INTO panchang_entries (entry_date, city, tithi, nakshatra, sunrise, sunset, muhurat)
VALUES (CURRENT_DATE, 'Varanasi', 'Shukla Ashtami', 'Rohini', '06:48 AM', '05:42 PM', '10:32 AM - 12:05 PM')
ON CONFLICT (entry_date, city) DO NOTHING;
INSERT INTO panchang_entries (entry_date, city, tithi, nakshatra, sunrise, sunset, muhurat)
VALUES (CURRENT_DATE, 'Mumbai', 'Shukla Ashtami', 'Rohini', '06:48 AM', '05:42 PM', '10:32 AM - 12:05 PM')
ON CONFLICT (entry_date, city) DO NOTHING;
INSERT INTO panchang_entries (entry_date, city, tithi, nakshatra, sunrise, sunset, muhurat)
VALUES (CURRENT_DATE, 'Bengaluru', 'Shukla Ashtami', 'Rohini', '06:48 AM', '05:42 PM', '10:32 AM - 12:05 PM')
ON CONFLICT (entry_date, city) DO NOTHING;
INSERT INTO panchang_entries (entry_date, city, tithi, nakshatra, sunrise, sunset, muhurat)
VALUES (CURRENT_DATE, 'Chennai', 'Shukla Ashtami', 'Rohini', '06:48 AM', '05:42 PM', '10:32 AM - 12:05 PM')
ON CONFLICT (entry_date, city) DO NOTHING;
