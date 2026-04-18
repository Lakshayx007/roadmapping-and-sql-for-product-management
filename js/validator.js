(() => {
const { runQuery } = window.PolicybazaarEngine;

const COLUMN_ALIASES = {
  stage: "funnel_stage",
  funnelstage: "funnel_stage",
  users: "users_at_stage",
  usercount: "users_at_stage",
  usersatstage: "users_at_stage",
  device: "device_type",
  devicetype: "device_type",
  category: "product_category",
  productcategory: "product_category",
  visitortype: "visitor_type",
  visitorsegment: "visitor_type",
  conversion: "conversion_rate",
  conversionrate: "conversion_rate",
  rate: "conversion_rate",
  sessions: "sessions",
  totalsessions: "sessions",
  purchases: "purchases",
  completedpurchases: "purchases"
};

function normalizeColumnName(columnName) {
  const normalized = String(columnName)
    .toLowerCase()
    .replace(/["'`[\]\s_.()-]/g, "")
    .replace(/[^a-z0-9]/g, "");

  return COLUMN_ALIASES[normalized] || normalized;
}

function missingColumns(userColumns, expectedColumns) {
  const userColumnSet = new Set(userColumns.map(normalizeColumnName));

  return expectedColumns.filter((column) => !userColumnSet.has(normalizeColumnName(column)));
}

function rowCountHint(challenge, expectedRows) {
  return challenge.rowCountHint || `we expected ${expectedRows} rows.`;
}

function formatColumnList(columns) {
  return columns.map((column) => `"${column}"`).join(", ");
}

async function validateQuery(userQuery, challenge) {
  if (!challenge?.solution) {
    return {
      correct: false,
      feedback: "This challenge is missing a solution query, so it cannot be validated yet."
    };
  }

  const userResult = await runQuery(userQuery);

  if (userResult.error) {
    return {
      correct: false,
      feedback: userResult.error
    };
  }

  const solutionResult = await runQuery(challenge.solution);

  if (solutionResult.error) {
    return {
      correct: false,
      feedback: `The saved solution query could not run: ${solutionResult.error}`
    };
  }

  if (userResult.rows.length !== solutionResult.rows.length) {
    return {
      correct: false,
      feedback: `Your query returned ${userResult.rows.length} rows but we expected ${solutionResult.rows.length} - ${rowCountHint(challenge, solutionResult.rows.length)}`
    };
  }

  if (userResult.columns.length !== solutionResult.columns.length) {
    return {
      correct: false,
      feedback: `Your query returned ${userResult.columns.length} columns but we expected ${solutionResult.columns.length}. Include columns like ${formatColumnList(solutionResult.columns)}.`
    };
  }

  const missing = missingColumns(userResult.columns, solutionResult.columns);

  if (missing.length) {
    return {
      correct: false,
      feedback: `Your result is missing the expected column${missing.length > 1 ? "s" : ""} ${formatColumnList(missing)}. Column aliases can differ, but the same business fields should be present.`
    };
  }

  return {
    correct: true,
    feedback: "Correct shape - your query returns the expected columns and row count."
  };
}

window.PolicybazaarValidator = {
  validateQuery
};
})();
