// Database architecture and seed data for the Policybazaar-style SQL learning case.
// Future database setup code can read this object to create and hydrate the sql.js database.
window.PolicybazaarSqlSeed = {
  schema: [
    `CREATE TABLE sessions (
      session_id TEXT PRIMARY KEY,
      visitor_id TEXT NOT NULL,
      started_at TEXT NOT NULL,
      device_type TEXT NOT NULL CHECK (device_type IN ('mobile', 'desktop', 'tablet')),
      city_tier TEXT NOT NULL CHECK (city_tier IN ('Tier 1', 'Tier 2', 'Tier 3')),
      acquisition_channel TEXT NOT NULL,
      product_type TEXT NOT NULL CHECK (product_type IN ('term_life', 'health', 'motor')),
      annual_income_lakh REAL,
      age_band TEXT NOT NULL
    );`,
    `CREATE TABLE plans (
      plan_id TEXT PRIMARY KEY,
      insurer_name TEXT NOT NULL,
      product_type TEXT NOT NULL CHECK (product_type IN ('term_life', 'health', 'motor')),
      plan_name TEXT NOT NULL,
      monthly_premium INTEGER NOT NULL,
      coverage_amount INTEGER NOT NULL,
      claim_settlement_ratio REAL NOT NULL,
      cashless_hospitals INTEGER,
      display_rank INTEGER NOT NULL
    );`,
    `CREATE TABLE funnel_events (
      event_id INTEGER PRIMARY KEY,
      session_id TEXT NOT NULL,
      event_name TEXT NOT NULL,
      step_order INTEGER NOT NULL,
      event_time TEXT NOT NULL,
      plan_id TEXT,
      FOREIGN KEY (session_id) REFERENCES sessions(session_id),
      FOREIGN KEY (plan_id) REFERENCES plans(plan_id)
    );`,
    `CREATE TABLE exit_surveys (
      survey_id INTEGER PRIMARY KEY,
      session_id TEXT NOT NULL,
      visitor_id TEXT NOT NULL,
      dropoff_step TEXT NOT NULL,
      reason_category TEXT NOT NULL,
      reason_detail TEXT NOT NULL,
      sentiment TEXT NOT NULL CHECK (sentiment IN ('positive', 'neutral', 'negative')),
      submitted_at TEXT NOT NULL,
      FOREIGN KEY (session_id) REFERENCES sessions(session_id)
    );`
  ],

  seedData: {
    sessions: [
      { session_id: "S001", visitor_id: "V1001", started_at: "2026-01-12T09:05:00+05:30", device_type: "mobile", city_tier: "Tier 1", acquisition_channel: "Organic Search", product_type: "term_life", annual_income_lakh: 18, age_band: "31-40" },
      { session_id: "S002", visitor_id: "V1002", started_at: "2026-01-12T09:18:00+05:30", device_type: "mobile", city_tier: "Tier 2", acquisition_channel: "Paid Search", product_type: "term_life", annual_income_lakh: 9, age_band: "26-30" },
      { session_id: "S003", visitor_id: "V1003", started_at: "2026-01-12T10:02:00+05:30", device_type: "desktop", city_tier: "Tier 1", acquisition_channel: "Direct", product_type: "health", annual_income_lakh: 24, age_band: "41-50" },
      { session_id: "S004", visitor_id: "V1004", started_at: "2026-01-12T10:44:00+05:30", device_type: "mobile", city_tier: "Tier 3", acquisition_channel: "Social", product_type: "motor", annual_income_lakh: 6, age_band: "26-30" },
      { session_id: "S005", visitor_id: "V1005", started_at: "2026-01-12T11:30:00+05:30", device_type: "desktop", city_tier: "Tier 2", acquisition_channel: "Partner", product_type: "health", annual_income_lakh: 14, age_band: "31-40" },
      { session_id: "S006", visitor_id: "V1006", started_at: "2026-01-12T12:15:00+05:30", device_type: "mobile", city_tier: "Tier 2", acquisition_channel: "Organic Search", product_type: "term_life", annual_income_lakh: 11, age_band: "31-40" },
      { session_id: "S007", visitor_id: "V1007", started_at: "2026-01-12T13:05:00+05:30", device_type: "tablet", city_tier: "Tier 1", acquisition_channel: "Email", product_type: "health", annual_income_lakh: 20, age_band: "51-60" },
      { session_id: "S008", visitor_id: "V1008", started_at: "2026-01-12T14:20:00+05:30", device_type: "desktop", city_tier: "Tier 3", acquisition_channel: "Paid Search", product_type: "motor", annual_income_lakh: 5, age_band: "21-25" }
    ],

    plans: [
      { plan_id: "TL-CARE-01", insurer_name: "CareSecure Life", product_type: "term_life", plan_name: "Term Shield Plus", monthly_premium: 820, coverage_amount: 10000000, claim_settlement_ratio: 98.6, cashless_hospitals: null, display_rank: 1 },
      { plan_id: "TL-SAFE-02", insurer_name: "SafeFuture Life", product_type: "term_life", plan_name: "Income Guard", monthly_premium: 760, coverage_amount: 10000000, claim_settlement_ratio: 97.9, cashless_hospitals: null, display_rank: 2 },
      { plan_id: "HL-MEDI-01", insurer_name: "MediSure Health", product_type: "health", plan_name: "Family Health Max", monthly_premium: 1380, coverage_amount: 1500000, claim_settlement_ratio: 96.8, cashless_hospitals: 9200, display_rank: 1 },
      { plan_id: "HL-LIFE-02", insurer_name: "LifeNest Health", product_type: "health", plan_name: "Care Advantage", monthly_premium: 1210, coverage_amount: 1000000, claim_settlement_ratio: 95.4, cashless_hospitals: 7600, display_rank: 2 },
      { plan_id: "MT-DRIVE-01", insurer_name: "DriveSure General", product_type: "motor", plan_name: "Comprehensive Drive", monthly_premium: 540, coverage_amount: 600000, claim_settlement_ratio: 94.7, cashless_hospitals: null, display_rank: 1 },
      { plan_id: "MT-ROAD-02", insurer_name: "RoadTrust General", product_type: "motor", plan_name: "Smart Motor Cover", monthly_premium: 490, coverage_amount: 500000, claim_settlement_ratio: 93.9, cashless_hospitals: null, display_rank: 2 }
    ],

    funnel_events: [
      { event_id: 1, session_id: "S001", event_name: "landing_page_viewed", step_order: 1, event_time: "2026-01-12T09:05:12+05:30", plan_id: null },
      { event_id: 2, session_id: "S001", event_name: "quote_started", step_order: 2, event_time: "2026-01-12T09:06:02+05:30", plan_id: null },
      { event_id: 3, session_id: "S001", event_name: "profile_completed", step_order: 3, event_time: "2026-01-12T09:07:45+05:30", plan_id: null },
      { event_id: 4, session_id: "S001", event_name: "quotes_viewed", step_order: 4, event_time: "2026-01-12T09:08:31+05:30", plan_id: "TL-CARE-01" },
      { event_id: 5, session_id: "S001", event_name: "plan_selected", step_order: 5, event_time: "2026-01-12T09:10:12+05:30", plan_id: "TL-CARE-01" },
      { event_id: 6, session_id: "S001", event_name: "proposal_started", step_order: 6, event_time: "2026-01-12T09:13:03+05:30", plan_id: "TL-CARE-01" },
      { event_id: 7, session_id: "S001", event_name: "payment_success", step_order: 7, event_time: "2026-01-12T09:18:20+05:30", plan_id: "TL-CARE-01" },
      { event_id: 8, session_id: "S002", event_name: "landing_page_viewed", step_order: 1, event_time: "2026-01-12T09:18:10+05:30", plan_id: null },
      { event_id: 9, session_id: "S002", event_name: "quote_started", step_order: 2, event_time: "2026-01-12T09:19:11+05:30", plan_id: null },
      { event_id: 10, session_id: "S002", event_name: "profile_completed", step_order: 3, event_time: "2026-01-12T09:22:48+05:30", plan_id: null },
      { event_id: 11, session_id: "S002", event_name: "quotes_viewed", step_order: 4, event_time: "2026-01-12T09:23:37+05:30", plan_id: "TL-SAFE-02" },
      { event_id: 12, session_id: "S003", event_name: "landing_page_viewed", step_order: 1, event_time: "2026-01-12T10:02:15+05:30", plan_id: null },
      { event_id: 13, session_id: "S003", event_name: "quote_started", step_order: 2, event_time: "2026-01-12T10:03:21+05:30", plan_id: null },
      { event_id: 14, session_id: "S003", event_name: "profile_completed", step_order: 3, event_time: "2026-01-12T10:05:09+05:30", plan_id: null },
      { event_id: 15, session_id: "S003", event_name: "quotes_viewed", step_order: 4, event_time: "2026-01-12T10:06:30+05:30", plan_id: "HL-MEDI-01" },
      { event_id: 16, session_id: "S003", event_name: "plan_selected", step_order: 5, event_time: "2026-01-12T10:08:56+05:30", plan_id: "HL-MEDI-01" },
      { event_id: 17, session_id: "S003", event_name: "proposal_started", step_order: 6, event_time: "2026-01-12T10:11:02+05:30", plan_id: "HL-MEDI-01" },
      { event_id: 18, session_id: "S004", event_name: "landing_page_viewed", step_order: 1, event_time: "2026-01-12T10:44:18+05:30", plan_id: null },
      { event_id: 19, session_id: "S004", event_name: "quote_started", step_order: 2, event_time: "2026-01-12T10:45:42+05:30", plan_id: null },
      { event_id: 20, session_id: "S005", event_name: "landing_page_viewed", step_order: 1, event_time: "2026-01-12T11:30:09+05:30", plan_id: null },
      { event_id: 21, session_id: "S005", event_name: "quote_started", step_order: 2, event_time: "2026-01-12T11:31:17+05:30", plan_id: null },
      { event_id: 22, session_id: "S005", event_name: "profile_completed", step_order: 3, event_time: "2026-01-12T11:34:54+05:30", plan_id: null },
      { event_id: 23, session_id: "S005", event_name: "quotes_viewed", step_order: 4, event_time: "2026-01-12T11:35:43+05:30", plan_id: "HL-LIFE-02" },
      { event_id: 24, session_id: "S005", event_name: "plan_selected", step_order: 5, event_time: "2026-01-12T11:39:29+05:30", plan_id: "HL-LIFE-02" },
      { event_id: 25, session_id: "S005", event_name: "proposal_started", step_order: 6, event_time: "2026-01-12T11:41:50+05:30", plan_id: "HL-LIFE-02" },
      { event_id: 26, session_id: "S006", event_name: "landing_page_viewed", step_order: 1, event_time: "2026-01-12T12:15:21+05:30", plan_id: null },
      { event_id: 27, session_id: "S006", event_name: "quote_started", step_order: 2, event_time: "2026-01-12T12:17:02+05:30", plan_id: null },
      { event_id: 28, session_id: "S006", event_name: "profile_completed", step_order: 3, event_time: "2026-01-12T12:19:30+05:30", plan_id: null },
      { event_id: 29, session_id: "S006", event_name: "quotes_viewed", step_order: 4, event_time: "2026-01-12T12:20:11+05:30", plan_id: "TL-CARE-01" },
      { event_id: 30, session_id: "S006", event_name: "plan_selected", step_order: 5, event_time: "2026-01-12T12:23:09+05:30", plan_id: "TL-CARE-01" },
      { event_id: 31, session_id: "S007", event_name: "landing_page_viewed", step_order: 1, event_time: "2026-01-12T13:05:10+05:30", plan_id: null },
      { event_id: 32, session_id: "S007", event_name: "quote_started", step_order: 2, event_time: "2026-01-12T13:06:18+05:30", plan_id: null },
      { event_id: 33, session_id: "S007", event_name: "profile_completed", step_order: 3, event_time: "2026-01-12T13:08:48+05:30", plan_id: null },
      { event_id: 34, session_id: "S008", event_name: "landing_page_viewed", step_order: 1, event_time: "2026-01-12T14:20:04+05:30", plan_id: null },
      { event_id: 35, session_id: "S008", event_name: "quote_started", step_order: 2, event_time: "2026-01-12T14:21:13+05:30", plan_id: null },
      { event_id: 36, session_id: "S008", event_name: "profile_completed", step_order: 3, event_time: "2026-01-12T14:25:25+05:30", plan_id: null },
      { event_id: 37, session_id: "S008", event_name: "quotes_viewed", step_order: 4, event_time: "2026-01-12T14:26:37+05:30", plan_id: "MT-ROAD-02" },
      { event_id: 38, session_id: "S008", event_name: "plan_selected", step_order: 5, event_time: "2026-01-12T14:29:10+05:30", plan_id: "MT-ROAD-02" },
      { event_id: 39, session_id: "S008", event_name: "proposal_started", step_order: 6, event_time: "2026-01-12T14:32:48+05:30", plan_id: "MT-ROAD-02" },
      { event_id: 40, session_id: "S008", event_name: "payment_success", step_order: 7, event_time: "2026-01-12T14:40:02+05:30", plan_id: "MT-ROAD-02" }
    ],

    exit_surveys: [
      { survey_id: 1, session_id: "S002", visitor_id: "V1002", dropoff_step: "quotes_viewed", reason_category: "Price", reason_detail: "Premium looked higher than expected after comparing term plans.", sentiment: "negative", submitted_at: "2026-01-12T09:28:40+05:30" },
      { survey_id: 2, session_id: "S003", visitor_id: "V1003", dropoff_step: "proposal_started", reason_category: "Documents", reason_detail: "Medical document requirements were unclear.", sentiment: "neutral", submitted_at: "2026-01-12T10:18:11+05:30" },
      { survey_id: 3, session_id: "S004", visitor_id: "V1004", dropoff_step: "quote_started", reason_category: "UX", reason_detail: "Form felt too long on mobile before prices were visible.", sentiment: "negative", submitted_at: "2026-01-12T10:50:23+05:30" },
      { survey_id: 4, session_id: "S005", visitor_id: "V1005", dropoff_step: "proposal_started", reason_category: "Trust", reason_detail: "Wanted to speak with an advisor before submitting family medical details.", sentiment: "neutral", submitted_at: "2026-01-12T11:47:02+05:30" },
      { survey_id: 5, session_id: "S006", visitor_id: "V1006", dropoff_step: "plan_selected", reason_category: "Price", reason_detail: "Needed EMI or annual discount clarity before moving to proposal.", sentiment: "negative", submitted_at: "2026-01-12T12:28:31+05:30" },
      { survey_id: 6, session_id: "S007", visitor_id: "V1007", dropoff_step: "profile_completed", reason_category: "Coverage", reason_detail: "Wanted better explanation of exclusions before comparing health plans.", sentiment: "neutral", submitted_at: "2026-01-12T13:13:20+05:30" }
    ]
  }
};
