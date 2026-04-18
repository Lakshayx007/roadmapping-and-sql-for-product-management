(() => {
const SQL_JS_CDN = "https://cdn.jsdelivr.net/npm/sql.js@1.10.3/dist/";

const schema = [
  `CREATE TABLE users (
    user_id TEXT PRIMARY KEY,
    city TEXT NOT NULL CHECK (city IN ('Mumbai', 'Delhi', 'Bengaluru', 'Pune', 'Jaipur')),
    age_group TEXT NOT NULL CHECK (age_group IN ('18-30', '31-45', '46-60')),
    visit_count INTEGER NOT NULL CHECK (visit_count BETWEEN 1 AND 6)
  );`,
  `CREATE TABLE plans (
    plan_id TEXT PRIMARY KEY,
    category TEXT NOT NULL CHECK (category IN ('health', 'vehicle', 'life')),
    insurer_name TEXT NOT NULL,
    plan_name TEXT NOT NULL,
    annual_premium INTEGER NOT NULL,
    coverage_amount INTEGER NOT NULL,
    claim_ratio REAL NOT NULL
  );`,
  `CREATE TABLE user_sessions (
    session_id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    session_date TEXT NOT NULL,
    device_type TEXT NOT NULL CHECK (device_type IN ('mobile', 'desktop')),
    funnel_stage TEXT NOT NULL CHECK (funnel_stage IN ('visit', 'compare', 'select', 'purchase')),
    product_category TEXT NOT NULL CHECK (product_category IN ('health', 'vehicle', 'life')),
    plan_id TEXT,
    traffic_source TEXT NOT NULL,
    time_on_page_seconds INTEGER NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(user_id),
    FOREIGN KEY (plan_id) REFERENCES plans(plan_id)
  );`,
  `CREATE TABLE purchases (
    purchase_id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    plan_id TEXT NOT NULL,
    product_category TEXT NOT NULL CHECK (product_category IN ('health', 'vehicle', 'life')),
    purchase_status TEXT NOT NULL CHECK (purchase_status IN ('completed', 'failed', 'abandoned', 'pending')),
    payment_method TEXT NOT NULL CHECK (payment_method IN ('UPI', 'credit_card', 'debit_card', 'net_banking', 'wallet')),
    amount_paid INTEGER NOT NULL,
    purchased_at TEXT NOT NULL,
    FOREIGN KEY (session_id) REFERENCES user_sessions(session_id),
    FOREIGN KEY (user_id) REFERENCES users(user_id),
    FOREIGN KEY (plan_id) REFERENCES plans(plan_id)
  );`
];

const users = Array.from({ length: 40 }, (_, index) => {
  const id = index + 1;
  const cities = ["Mumbai", "Delhi", "Bengaluru", "Pune", "Jaipur"];
  const ageGroups = ["18-30", "31-45", "46-60"];
  const returningVisitCounts = [2, 3, 4, 5, 6];

  return {
    user_id: `U${String(id).padStart(3, "0")}`,
    city: cities[index % cities.length],
    age_group: ageGroups[index % ageGroups.length],
    visit_count: id <= 17 ? returningVisitCounts[index % returningVisitCounts.length] : 1
  };
});

const plans = [
  { plan_id: "HL-001", category: "health", insurer_name: "CareSecure Health", plan_name: "Family Health Max", annual_premium: 16800, coverage_amount: 1000000, claim_ratio: 96.8 },
  { plan_id: "HL-002", category: "health", insurer_name: "MediSure", plan_name: "Health Advantage", annual_premium: 14200, coverage_amount: 750000, claim_ratio: 95.4 },
  { plan_id: "HL-003", category: "health", insurer_name: "LifeNest Health", plan_name: "Senior Care Plus", annual_premium: 22400, coverage_amount: 1500000, claim_ratio: 97.1 },
  { plan_id: "HL-004", category: "health", insurer_name: "Bharat Health", plan_name: "Smart Mediclaim", annual_premium: 11800, coverage_amount: 500000, claim_ratio: 93.9 },
  { plan_id: "HL-005", category: "health", insurer_name: "Trustwell Health", plan_name: "Restore Family", annual_premium: 19600, coverage_amount: 1200000, claim_ratio: 96.2 },
  { plan_id: "VH-001", category: "vehicle", insurer_name: "DriveSure General", plan_name: "Comprehensive Drive", annual_premium: 8200, coverage_amount: 600000, claim_ratio: 94.7 },
  { plan_id: "VH-002", category: "vehicle", insurer_name: "RoadTrust", plan_name: "Smart Motor Cover", annual_premium: 7600, coverage_amount: 500000, claim_ratio: 93.9 },
  { plan_id: "VH-003", category: "vehicle", insurer_name: "AutoGuard", plan_name: "Zero Dep Shield", annual_premium: 10400, coverage_amount: 700000, claim_ratio: 95.6 },
  { plan_id: "VH-004", category: "vehicle", insurer_name: "RapidClaim", plan_name: "City Drive Protect", annual_premium: 6900, coverage_amount: 450000, claim_ratio: 92.8 },
  { plan_id: "VH-005", category: "vehicle", insurer_name: "MotorFirst", plan_name: "Premium Garage Cover", annual_premium: 11600, coverage_amount: 800000, claim_ratio: 96.1 },
  { plan_id: "LF-001", category: "life", insurer_name: "SafeFuture Life", plan_name: "Term Shield Plus", annual_premium: 9800, coverage_amount: 10000000, claim_ratio: 98.6 },
  { plan_id: "LF-002", category: "life", insurer_name: "CareSecure Life", plan_name: "Income Guard", annual_premium: 9200, coverage_amount: 10000000, claim_ratio: 97.9 },
  { plan_id: "LF-003", category: "life", insurer_name: "LifeBridge", plan_name: "Family Term Secure", annual_premium: 12600, coverage_amount: 15000000, claim_ratio: 98.1 },
  { plan_id: "LF-004", category: "life", insurer_name: "FutureNest Life", plan_name: "Pure Protection", annual_premium: 8400, coverage_amount: 7500000, claim_ratio: 96.7 },
  { plan_id: "LF-005", category: "life", insurer_name: "Bharat Life", plan_name: "Smart Term Return", annual_premium: 15400, coverage_amount: 12000000, claim_ratio: 97.2 }
];

function stageFor(index) {
  if (index <= 5) return "purchase";
  if (index <= 14) return "select";
  if (index <= 48) return "compare";
  return "visit";
}

function categoryFor(index) {
  if (index === 1 || index === 3 || (index >= 6 && index <= 43)) return "health";
  if (index === 2 || index === 4 || index === 5 || (index >= 44 && index <= 60)) return "vehicle";
  return "life";
}

function deviceFor(index) {
  return index <= 56 && ![3, 4, 5].includes(index) ? "mobile" : "desktop";
}

function userFor(index) {
  const returningSessionIds = new Set([1, 3, 15, 16, 17, 18, 19, 20, 21, 22, 23]);
  const userIndex = returningSessionIds.has(index) ? index % 17 || 17 : 18 + (index % 23);
  return `U${String(userIndex).padStart(3, "0")}`;
}

function planFor(category, index) {
  const prefix = { health: "HL", vehicle: "VH", life: "LF" }[category];
  return `${prefix}-${String((index % 5) + 1).padStart(3, "0")}`;
}

function timeOnPageFor(index, stage, deviceType) {
  const stageBase = { visit: 42, compare: 118, select: 205, purchase: 315 }[stage];
  const deviceAdjustment = deviceType === "mobile" ? -18 : 46;
  const jitter = (index % 7) * 9;
  return stageBase + deviceAdjustment + jitter;
}

const userSessions = Array.from({ length: 80 }, (_, index) => {
  const id = index + 1;
  const stage = stageFor(id);
  const category = categoryFor(id);
  const deviceType = deviceFor(id);
  const day = String(((id - 1) % 29) + 1).padStart(2, "0");
  const hour = String(9 + (id % 10)).padStart(2, "0");
  const minute = String((id * 7) % 60).padStart(2, "0");

  return {
    session_id: `S${String(id).padStart(3, "0")}`,
    user_id: userFor(id),
    session_date: `2024-03-${day}T${hour}:${minute}:00+05:30`,
    device_type: deviceType,
    funnel_stage: stage,
    product_category: category,
    plan_id: stage === "visit" ? null : planFor(category, id),
    traffic_source: ["organic_search", "paid_search", "direct", "affiliate", "email"][id % 5],
    time_on_page_seconds: timeOnPageFor(id, stage, deviceType)
  };
});

const purchases = [
  ["P001", "S001", "completed", "UPI"],
  ["P002", "S002", "completed", "credit_card"],
  ["P003", "S003", "completed", "net_banking"],
  ["P004", "S004", "completed", "debit_card"],
  ["P005", "S005", "completed", "UPI"],
  ["P006", "S006", "failed", "wallet"],
  ["P007", "S007", "abandoned", "credit_card"],
  ["P008", "S008", "failed", "UPI"],
  ["P009", "S009", "pending", "net_banking"],
  ["P010", "S010", "abandoned", "debit_card"],
  ["P011", "S011", "failed", "UPI"],
  ["P012", "S012", "abandoned", "wallet"],
  ["P013", "S013", "pending", "credit_card"],
  ["P014", "S014", "failed", "net_banking"],
  ["P015", "S029", "abandoned", "UPI"],
  ["P016", "S030", "failed", "debit_card"],
  ["P017", "S044", "pending", "wallet"],
  ["P018", "S045", "abandoned", "credit_card"]
].map(([purchaseId, sessionId, status, paymentMethod], index) => {
  const session = userSessions.find((row) => row.session_id === sessionId);
  const plan = plans.find((row) => row.plan_id === session.plan_id) || plans.find((row) => row.category === session.product_category);
  const day = String((index % 29) + 1).padStart(2, "0");

  return {
    purchase_id: purchaseId,
    session_id: session.session_id,
    user_id: session.user_id,
    plan_id: plan.plan_id,
    product_category: session.product_category,
    purchase_status: status,
    payment_method: paymentMethod,
    amount_paid: plan.annual_premium,
    purchased_at: `2024-03-${day}T${String(11 + (index % 8)).padStart(2, "0")}:${String((index * 11) % 60).padStart(2, "0")}:00+05:30`
  };
});

const tables = {
  users,
  plans,
  user_sessions: userSessions,
  purchases
};

function sqlValue(value) {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "number") return String(value);
  return `'${String(value).replaceAll("'", "''")}'`;
}

function insertRows(tableName, rows) {
  return rows.map((row) => {
    const columns = Object.keys(row);
    const values = columns.map((column) => sqlValue(row[column]));
    return `INSERT INTO ${tableName} (${columns.join(", ")}) VALUES (${values.join(", ")});`;
  });
}

const insertStatements = [
  ...insertRows("users", users),
  ...insertRows("plans", plans),
  ...insertRows("user_sessions", userSessions),
  ...insertRows("purchases", purchases)
];

function loadSqlJsScript() {
  return new Promise((resolve, reject) => {
    if (globalThis.initSqlJs) {
      resolve(globalThis.initSqlJs);
      return;
    }

    const script = document.createElement("script");
    script.src = `${SQL_JS_CDN}sql-wasm.js`;
    script.onload = () => resolve(globalThis.initSqlJs);
    script.onerror = () => reject(new Error("Unable to load sql.js from CDN."));
    document.head.appendChild(script);
  });
}

async function initDB() {
  const initSqlJs = await loadSqlJsScript();
  const SQL = await initSqlJs({
    locateFile: (file) => `${SQL_JS_CDN}${file}`
  });
  const db = new SQL.Database();

  db.run("PRAGMA foreign_keys = ON;");
  [...schema, ...insertStatements].forEach((statement) => db.run(statement));

  return db;
}

const seedData = tables;

if (typeof window !== "undefined") {
  window.PolicybazaarDB = {
    schema,
    insertStatements,
    seedData,
    initDB
  };
  window.initDB = initDB;
  window.policybazaarSeedData = seedData;
}
})();
