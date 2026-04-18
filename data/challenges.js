(() => {
const availableTables = ["user_sessions", "purchases", "plans", "users"];

const challenges = [
  {
    id: 1,
    title: "Where are users dropping off?",
    businessQuestion: "Which funnel stage has the most users, and where does the audience shrink most sharply?",
    tables: ["user_sessions"],
    concepts: ["COUNT", "GROUP BY", "ORDER BY"],
    rowCountHint: "did you forget a funnel stage?",

    hints: [
      "Hint 1: Think about what table tracks every visit. You want to count how many different users reached each stage.",
      "Hint 2: You need COUNT(DISTINCT user_id) - not COUNT(*). Why? Because one user can have multiple sessions.",
      "Hint 3: SELECT funnel_stage, COUNT(DISTINCT user_id) AS users FROM user_sessions - now add GROUP BY and ORDER BY."
    ],

    solution: `SELECT funnel_stage,
       COUNT(DISTINCT user_id) AS users_at_stage
FROM   user_sessions
GROUP BY funnel_stage
ORDER BY users_at_stage DESC;`,

    lineByLine: [
      { line: "SELECT funnel_stage,", explanation: "We want to see each stage name." },
      { line: "COUNT(DISTINCT user_id) AS users_at_stage", explanation: "Count unique users. DISTINCT means we do not double-count someone who visited twice." },
      { line: "FROM user_sessions", explanation: "This table has one row per visit." },
      { line: "GROUP BY funnel_stage", explanation: "Group all the rows with the same stage together before counting." },
      { line: "ORDER BY users_at_stage DESC", explanation: "Show the biggest numbers first." }
    ],

    pmInsight: {
      finding: "The largest drop-off should appear before users move from comparing plans to selecting one.",
      decision: "Use the drop-off stage as the Reach input for any feature targeting that part of the journey.",
      riceImpact: "Reach comes from the number of users who reached the leaking stage but did not continue.",
      roadmapMove: "Prioritize discovery around the biggest funnel leak before designing new features."
    },

    validationFn: (results) => results.length === 4 && results[0].funnel_stage !== undefined
  },
  {
    id: 2,
    title: "Does device type affect conversion?",
    businessQuestion: "Are mobile users converting at a lower rate than desktop users?",
    tables: ["user_sessions", "purchases"],
    concepts: ["LEFT JOIN", "COUNT", "CASE", "ROUND", "GROUP BY"],
    rowCountHint: "did you group by both device values?",

    hints: [
      "Hint 1: Start with sessions by device, then connect completed purchases back to those sessions.",
      "Hint 2: Use a LEFT JOIN so sessions with no purchase still remain in the denominator.",
      "Hint 3: Count distinct sessions, then divide completed purchase sessions by total sessions for each device_type."
    ],

    solution: `SELECT s.device_type,
       COUNT(DISTINCT s.session_id) AS sessions,
       COUNT(DISTINCT CASE
         WHEN p.purchase_status = 'completed' THEN p.session_id
       END) AS purchases,
       ROUND(
         100.0 * COUNT(DISTINCT CASE
           WHEN p.purchase_status = 'completed' THEN p.session_id
         END) / COUNT(DISTINCT s.session_id),
         1
       ) AS conversion_rate
FROM   user_sessions s
LEFT JOIN purchases p
       ON s.session_id = p.session_id
GROUP BY s.device_type
ORDER BY conversion_rate DESC;`,

    lineByLine: [
      { line: "SELECT s.device_type,", explanation: "Split the result into mobile and desktop rows." },
      { line: "COUNT(DISTINCT s.session_id) AS sessions", explanation: "Count all sessions for each device type. This is the conversion denominator." },
      { line: "COUNT(DISTINCT CASE WHEN p.purchase_status = 'completed' THEN p.session_id END) AS purchases", explanation: "Count only sessions that produced a completed purchase." },
      { line: "ROUND(100.0 * purchases / sessions, 1) AS conversion_rate", explanation: "Convert the completed purchase share into a percentage with one decimal place." },
      { line: "FROM user_sessions s LEFT JOIN purchases p ON s.session_id = p.session_id", explanation: "Attach purchase attempts to sessions without losing sessions that never purchased." },
      { line: "GROUP BY s.device_type", explanation: "Calculate the counts separately for mobile and desktop." },
      { line: "ORDER BY conversion_rate DESC", explanation: "Show the better-converting device first." }
    ],

    pmInsight: {
      finding: "Mobile conversion should come out materially lower than desktop conversion.",
      decision: "Use this gap to decide whether mobile funnel UX deserves a focused sprint.",
      riceImpact: "Reach is the mobile session base, and Impact is the conversion gap against desktop.",
      roadmapMove: "Move mobile quote and payment friction into the NEXT phase if the gap is large enough."
    },

    validationFn: (results) =>
      results.length === 2 &&
      results.every((row) => row.device_type !== undefined && row.conversion_rate !== undefined)
  },
  {
    id: 3,
    title: "Which product category converts best?",
    businessQuestion: "How do health, vehicle, and life insurance conversion rates compare?",
    tables: ["user_sessions", "purchases"],
    concepts: ["LEFT JOIN", "COUNT", "CASE", "ROUND", "GROUP BY", "ORDER BY"],
    rowCountHint: "did you include all product categories?",

    hints: [
      "Hint 1: The product category is already stored on each session, so group by that column.",
      "Hint 2: Purchases should be counted only when purchase_status is completed.",
      "Hint 3: Use the same conversion formula as Q2, but group by product_category instead of device_type."
    ],

    solution: `SELECT s.product_category,
       COUNT(DISTINCT s.session_id) AS sessions,
       COUNT(DISTINCT CASE
         WHEN p.purchase_status = 'completed' THEN p.session_id
       END) AS purchases,
       ROUND(
         100.0 * COUNT(DISTINCT CASE
           WHEN p.purchase_status = 'completed' THEN p.session_id
         END) / COUNT(DISTINCT s.session_id),
         1
       ) AS conversion_rate
FROM   user_sessions s
LEFT JOIN purchases p
       ON s.session_id = p.session_id
GROUP BY s.product_category
ORDER BY conversion_rate DESC;`,

    lineByLine: [
      { line: "SELECT s.product_category,", explanation: "Show one row for health, vehicle, and life insurance." },
      { line: "COUNT(DISTINCT s.session_id) AS sessions", explanation: "Count all sessions in each product category." },
      { line: "COUNT(DISTINCT CASE WHEN p.purchase_status = 'completed' THEN p.session_id END) AS purchases", explanation: "Count completed purchase sessions only." },
      { line: "ROUND(100.0 * purchases / sessions, 1) AS conversion_rate", explanation: "Calculate category conversion as a percentage." },
      { line: "FROM user_sessions s LEFT JOIN purchases p ON s.session_id = p.session_id", explanation: "Join purchase outcomes back to the original category sessions." },
      { line: "GROUP BY s.product_category", explanation: "Create separate conversion metrics for each insurance category." },
      { line: "ORDER BY conversion_rate DESC", explanation: "Place the highest-converting category first." }
    ],

    pmInsight: {
      finding: "Vehicle should convert better than health, while health has a larger reach base.",
      decision: "Use category conversion to decide whether to optimize the biggest market or scale the strongest performer.",
      riceImpact: "Reach comes from category sessions, while Impact comes from the conversion gap by category.",
      roadmapMove: "Run health funnel diagnostics, but preserve vehicle ranking and checkout patterns as a benchmark."
    },

    validationFn: (results) =>
      results.length === 3 &&
      results.every((row) => row.product_category !== undefined && row.conversion_rate !== undefined)
  },
  {
    id: 4,
    title: "Do returning users convert better?",
    businessQuestion: "Are returning visitors more likely to complete a purchase than first-time visitors?",
    tables: ["users", "user_sessions", "purchases"],
    concepts: ["JOIN", "LEFT JOIN", "CASE", "COUNT", "ROUND", "GROUP BY"],
    rowCountHint: "did you group users into first_time and returning?",

    hints: [
      "Hint 1: Returning status lives in the users table as visit_count.",
      "Hint 2: Use CASE to turn visit_count into first_time versus returning.",
      "Hint 3: Join users to user_sessions, left join completed purchases, then group by the CASE expression."
    ],

    solution: `SELECT CASE
         WHEN u.visit_count = 1 THEN 'first_time'
         ELSE 'returning'
       END AS visitor_type,
       COUNT(DISTINCT s.session_id) AS sessions,
       COUNT(DISTINCT CASE
         WHEN p.purchase_status = 'completed' THEN p.session_id
       END) AS purchases,
       ROUND(
         100.0 * COUNT(DISTINCT CASE
           WHEN p.purchase_status = 'completed' THEN p.session_id
         END) / COUNT(DISTINCT s.session_id),
         1
       ) AS conversion_rate
FROM   users u
JOIN user_sessions s
     ON u.user_id = s.user_id
LEFT JOIN purchases p
       ON s.session_id = p.session_id
GROUP BY CASE
         WHEN u.visit_count = 1 THEN 'first_time'
         ELSE 'returning'
       END
ORDER BY conversion_rate DESC;`,

    lineByLine: [
      { line: "SELECT CASE WHEN u.visit_count = 1 THEN 'first_time' ELSE 'returning' END AS visitor_type", explanation: "Create a readable segment label from the user's visit count." },
      { line: "COUNT(DISTINCT s.session_id) AS sessions", explanation: "Count all sessions in each visitor segment." },
      { line: "COUNT(DISTINCT CASE WHEN p.purchase_status = 'completed' THEN p.session_id END) AS purchases", explanation: "Count only sessions that ended in a completed purchase." },
      { line: "ROUND(100.0 * purchases / sessions, 1) AS conversion_rate", explanation: "Turn purchases divided by sessions into a conversion percentage." },
      { line: "FROM users u JOIN user_sessions s ON u.user_id = s.user_id", explanation: "Connect visitor attributes to their session behavior." },
      { line: "LEFT JOIN purchases p ON s.session_id = p.session_id", explanation: "Attach purchase outcomes without dropping non-purchasing sessions." },
      { line: "GROUP BY CASE WHEN u.visit_count = 1 THEN 'first_time' ELSE 'returning' END", explanation: "Calculate separate metrics for first-time and returning users." },
      { line: "ORDER BY conversion_rate DESC", explanation: "Show the stronger visitor segment first." }
    ],

    pmInsight: {
      finding: "Returning users should convert far better than first-time users.",
      decision: "Use the difference to evaluate retargeting, saved quote, and reminder journeys.",
      riceImpact: "Reach is the returning-session pool, and Confidence increases if conversion is already strong for that segment.",
      roadmapMove: "Prioritize saved quote recovery and reminder nudges if returning conversion is meaningfully higher."
    },

    validationFn: (results) =>
      results.length === 2 &&
      results.every((row) => row.visitor_type !== undefined && row.conversion_rate !== undefined)
  }
];

if (typeof window !== "undefined") {
  window.PolicybazaarChallengeData = { availableTables, challenges };
  window.policybazaarChallenges = challenges;
}
})();
