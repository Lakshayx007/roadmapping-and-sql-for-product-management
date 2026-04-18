(() => {
const SQL_JS_CDN = "https://cdn.jsdelivr.net/npm/sql.js@1.10.3/dist/";
const availableTables = window.PolicybazaarChallengeData?.availableTables || ["user_sessions", "purchases", "plans", "users"];

let dbPromise = null;
let sqlJsPromise = null;

function loadSqlJs() {
  if (globalThis.initSqlJs) {
    return Promise.resolve(globalThis.initSqlJs);
  }

  if (typeof document === "undefined") {
    return Promise.reject(new Error("sql.js must be loaded in a browser environment."));
  }

  if (!sqlJsPromise) {
    sqlJsPromise = new Promise((resolve, reject) => {
      const existingScript = document.querySelector("script[data-sqljs-engine]");

      if (existingScript) {
        existingScript.addEventListener("load", () => resolve(globalThis.initSqlJs), { once: true });
        existingScript.addEventListener("error", () => reject(new Error("Unable to load sql.js from CDN.")), { once: true });
        return;
      }

      const script = document.createElement("script");
      script.src = `${SQL_JS_CDN}sql-wasm.js`;
      script.async = true;
      script.dataset.sqljsEngine = "true";
      script.onload = () => {
        if (globalThis.initSqlJs) {
          resolve(globalThis.initSqlJs);
        } else {
          reject(new Error("sql.js loaded, but initSqlJs was not available."));
        }
      };
      script.onerror = () => reject(new Error("Unable to load sql.js from CDN."));
      document.head.appendChild(script);
    });
  }

  return sqlJsPromise;
}

async function createDatabase() {
  const seed = window.PolicybazaarDB;

  if (!seed?.schema || !seed?.insertStatements) {
    throw new Error("Policybazaar seed data did not load. Check that data/policybazaar_db.js is included before js/engine.js.");
  }

  const initSqlJs = await loadSqlJs();
  const SQL = await initSqlJs({
    locateFile: (file) => `${SQL_JS_CDN}${file}`
  });
  const db = new SQL.Database();

  db.run("PRAGMA foreign_keys = ON;");
  db.run("BEGIN TRANSACTION;");
  [...seed.schema, ...seed.insertStatements].forEach((statement) => db.run(statement));
  db.run("COMMIT;");

  return db;
}

function initDB({ reset = false } = {}) {
  if (!dbPromise || reset) {
    dbPromise = createDatabase();
  }

  return dbPromise;
}

function friendlySqlError(error) {
  const rawMessage = error?.message || String(error);
  const message = rawMessage.replace(/^Error:\s*/i, "");
  const lowerMessage = message.toLowerCase();

  if (lowerMessage.includes("unable to load sql.js")) {
    return "The SQL engine could not load from the CDN. Check your internet connection, then refresh the page.";
  }

  if (lowerMessage.includes("seed data did not load")) {
    return message;
  }

  if (lowerMessage.includes("no such table")) {
    return `${message}. Check the table name and use one of: ${availableTables.join(", ")}.`;
  }

  if (lowerMessage.includes("no such column")) {
    return `${message}. Check the column name or table alias in your SELECT, JOIN, WHERE, or GROUP BY clause.`;
  }

  if (lowerMessage.includes("syntax error")) {
    return `${message}. Check for missing commas, incomplete SELECT syntax, or a clause in the wrong order.`;
  }

  if (lowerMessage.includes("ambiguous column")) {
    return `${message}. Add a table alias, for example s.user_id or p.session_id.`;
  }

  if (lowerMessage.includes("incomplete input")) {
    return "The SQL looks incomplete. Check for an unfinished SELECT, CASE, JOIN, or parenthesis.";
  }

  return `SQLite could not run that query: ${message}`;
}

function toRowObjects(resultSet) {
  return resultSet.values.map((values) =>
    resultSet.columns.reduce((row, column, index) => {
      row[column] = values[index];
      return row;
    }, {})
  );
}

function stripSqlComments(sql) {
  return String(sql)
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split("\n")
    .map((line) => line.replace(/--.*$/, ""))
    .join("\n");
}

function normalizeSql(sql) {
  return String(sql ?? "").trim().replace(/;+$/g, "").trim();
}

async function runQuery(sql) {
  const normalizedSql = normalizeSql(sql);
  const executableSql = stripSqlComments(normalizedSql).trim();

  if (!executableSql) {
    return {
      columns: [],
      rows: [],
      error: "Enter a SQL query before running it. Comments alone are not executable SQL."
    };
  }

  try {
    const db = await initDB();
    const resultSets = db.exec(normalizedSql);
    const resultSet = resultSets.find((set) => set.columns.length > 0);

    if (!resultSet) {
      return {
        columns: [],
        rows: [],
        error: null
      };
    }

    return {
      columns: resultSet.columns,
      rows: toRowObjects(resultSet),
      error: null
    };
  } catch (error) {
    return {
      columns: [],
      rows: [],
      error: friendlySqlError(error)
    };
  }
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function errorHint(errorMessage) {
  const lowerMessage = errorMessage.toLowerCase();

  if (lowerMessage.includes("cdn") || lowerMessage.includes("internet")) {
    return "Hint: The page needs internet access once to download sql.js from the CDN.";
  }

  if (lowerMessage.includes("no such table")) {
    return "Hint: Check whether the table is listed in the Database Explorer.";
  }

  if (lowerMessage.includes("no such column")) {
    return "Hint: Confirm the column exists on the table or add the right table alias.";
  }

  if (lowerMessage.includes("syntax")) {
    return "Hint: SQL usually follows SELECT, FROM, JOIN, WHERE, GROUP BY, ORDER BY.";
  }

  return "Hint: Re-read the challenge tables and compare your SELECT and GROUP BY clauses.";
}

function renderResults(containerId, result) {
  const container = document.getElementById(containerId);

  if (!container) {
    return;
  }

  if (result.error) {
    container.innerHTML = `
      <div class="result-message result-error" role="alert">
        <strong>Query error</strong>
        <p>${escapeHtml(result.error)}</p>
        <p class="result-hint">${escapeHtml(errorHint(result.error))}</p>
      </div>
    `;
    return;
  }

  if (!result.columns.length || !result.rows.length) {
    container.innerHTML = `
      <div class="result-message result-empty">
        <strong>No results returned</strong>
        <p>The query ran successfully, but SQLite did not return any rows.</p>
      </div>
    `;
    return;
  }

  const headerHtml = result.columns.map((column) => `<th scope="col">${escapeHtml(column)}</th>`).join("");
  const bodyHtml = result.rows
    .map((row) => {
      const cells = result.columns.map((column) => `<td>${escapeHtml(row[column] ?? "NULL")}</td>`).join("");
      return `<tr>${cells}</tr>`;
    })
    .join("");

  container.innerHTML = `
    <div class="table-scroll">
      <table>
        <thead>
          <tr>${headerHtml}</tr>
        </thead>
        <tbody>${bodyHtml}</tbody>
      </table>
    </div>
  `;
}

window.PolicybazaarEngine = {
  initDB,
  runQuery,
  renderResults
};
})();
