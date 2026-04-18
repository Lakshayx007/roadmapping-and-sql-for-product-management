(() => {
const { challenges, availableTables } = window.PolicybazaarChallengeData;
const { renderResults, runQuery } = window.PolicybazaarEngine;
const { validateQuery } = window.PolicybazaarValidator;

const STARTER_SQL = `-- Write your query here\n-- Tables available: ${availableTables.join(", ")}\n`;
const CODEMIRROR_BASE = "https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.16";
const CODEMIRROR_ASSETS = {
  css: `${CODEMIRROR_BASE}/codemirror.min.css`,
  theme: `${CODEMIRROR_BASE}/theme/material-darker.min.css`,
  core: `${CODEMIRROR_BASE}/codemirror.min.js`,
  sqlMode: `${CODEMIRROR_BASE}/mode/sql/sql.min.js`
};
const CODEMIRROR_OPTIONS = {
  mode: "text/x-sql",
  theme: "material-darker",
  lineNumbers: true,
  lineWrapping: true,
  tabSize: 2,
  indentUnit: 2,
  smartIndent: true,
  viewportMargin: Infinity
};

const challengeStates = [];
const completedInsights = new Map();

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function loadStylesheet(href) {
  if (document.querySelector(`link[href="${href}"]`)) return;

  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = href;
  document.head.appendChild(link);
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);

    if (existing) {
      if (existing.dataset.loaded === "true") {
        resolve();
        return;
      }
      existing.addEventListener("load", resolve, { once: true });
      existing.addEventListener("error", reject, { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = src;
    script.onload = () => {
      script.dataset.loaded = "true";
      resolve();
    };
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

async function loadCodeMirror() {
  loadStylesheet(CODEMIRROR_ASSETS.css);
  loadStylesheet(CODEMIRROR_ASSETS.theme);

  if (!window.CodeMirror) {
    await loadScript(CODEMIRROR_ASSETS.core);
  }

  if (window.CodeMirror && !window.CodeMirror.modes?.sql) {
    await loadScript(CODEMIRROR_ASSETS.sqlMode);
  }

  return window.CodeMirror;
}

function createFallbackEditor(textarea) {
  textarea.value = STARTER_SQL;

  return {
    getValue: () => textarea.value,
    setValue: (value) => {
      textarea.value = value;
    },
    refresh: () => {}
  };
}

function setupEditor(card) {
  const shell = card.querySelector(".editor-shell");
  const textarea = shell?.querySelector("textarea");

  if (!shell || !textarea) {
    return createFallbackEditor(document.createElement("textarea"));
  }

  shell.querySelector(".line-numbers")?.remove();
  shell.classList.add("codemirror-shell");
  textarea.value = STARTER_SQL;

  if (!window.CodeMirror) {
    return createFallbackEditor(textarea);
  }

  return window.CodeMirror.fromTextArea(textarea, CODEMIRROR_OPTIONS);
}

function upgradeEditorToCodeMirror(state) {
  const textarea = state.card.querySelector(".editor-shell textarea");

  if (!window.CodeMirror || !textarea || state.editor?.getWrapperElement) {
    return;
  }

  const currentValue = state.editor.getValue();
  state.editor = window.CodeMirror.fromTextArea(textarea, CODEMIRROR_OPTIONS);
  state.editor.setValue(currentValue);
  state.editor.refresh();
}

async function enhanceEditorsWithCodeMirror() {
  try {
    await loadCodeMirror();
    challengeStates.forEach(upgradeEditorToCodeMirror);
  } catch (error) {
    console.warn("CodeMirror failed to load. Keeping the plain textarea editor.", error);
  }
}

function setupChallengeMetadata(card, challenge) {
  const summaryLabel = card.querySelector("summary span");
  const summaryTitle = card.querySelector("summary strong");
  const question = card.querySelector(".business-question");
  const meta = card.querySelector(".meta");

  if (summaryLabel) {
    summaryLabel.textContent = `Q${challenge.id}`;
  }

  if (summaryTitle) {
    summaryTitle.textContent = challenge.title;
  }

  if (question) {
    question.textContent = challenge.businessQuestion;
  }

  if (meta) {
    meta.innerHTML = `
      Tables: ${challenge.tables.map((table) => `<code>${escapeHtml(table)}</code>`).join(", ")}
      | Concepts: ${challenge.concepts.map((concept) => `<code>${escapeHtml(concept)}</code>`).join(", ")}
    `;
  }
}

function setFeedback(state, variant, message) {
  state.feedback.className = `challenge-feedback feedback-${variant}`;
  state.feedback.hidden = false;
  state.feedback.innerHTML = message;
}

function clearFeedback(state) {
  state.feedback.hidden = true;
  state.feedback.innerHTML = "";
}

function setupFeedback(card) {
  const feedback = document.createElement("div");
  feedback.className = "challenge-feedback";
  feedback.hidden = true;
  feedback.setAttribute("role", "status");

  card.querySelector(".challenge-body")?.prepend(feedback);
  return feedback;
}

function hintText(rawHint, hintIndex) {
  return rawHint.replace(new RegExp(`^Hint ${hintIndex + 1}:\\s*`, "i"), "");
}

function setupHints(card, challenge, state) {
  const actions = card.querySelector(".challenge-actions");
  const existingHints = actions?.querySelectorAll(".hint");

  existingHints?.forEach((hint) => hint.remove());

  const hintGroup = document.createElement("div");
  hintGroup.className = "hint-controls";

  challenge.hints.forEach((hint, index) => {
    const block = document.createElement("div");
    block.className = `hint-block hint-${index + 1}`;

    const button = document.createElement("button");
    button.type = "button";
    button.className = `hint-button hint-${index + 1}`;
    button.textContent = `Hint ${index + 1}`;
    button.disabled = index !== 0;

    const text = document.createElement("p");
    text.className = "hint-text";
    text.hidden = true;
    text.textContent = hintText(hint, index);

    button.addEventListener("click", () => {
      if (button.dataset.viewed === "true") return;

      button.dataset.viewed = "true";
      button.disabled = true;
      button.classList.add("is-used");
      text.hidden = false;
      state.hintsUsed += 1;

      const nextButton = state.hintButtons[index + 1];
      if (nextButton) {
        nextButton.disabled = false;
      }

      updateSolutionGate(state);
    });

    block.append(button, text);
    hintGroup.append(block);
    state.hintButtons.push(button);
  });

  actions?.append(hintGroup);
}

function setupSolution(card, challenge, state) {
  const actions = card.querySelector(".challenge-actions");
  const pmInsight = card.querySelector(".pm-insight");

  const button = document.createElement("button");
  button.type = "button";
  button.className = "solution-button";
  button.textContent = "Show Solution";
  button.disabled = true;

  const helper = document.createElement("p");
  helper.className = "solution-gate";
  helper.textContent = "Use at least 1 hint or make 2 attempts to unlock the solution.";

  const panel = document.createElement("div");
  panel.className = "solution-panel";
  panel.hidden = true;
  const solutionLines = challenge.lineByLine.map((item, index) => ({ ...item, index }));
  panel.innerHTML = `
    <div class="solution-panel-header">
      <h4>Solution</h4>
      <button type="button" class="copy-query-button">Copy Query</button>
    </div>
    <pre><code>${challenge.solution.split("\n").map((line, index) =>
      `<span class="solution-code-line" data-line="${index}">${escapeHtml(line)}</span>`
    ).join("\n")}</code></pre>
    <h4>Line-by-line explanation</h4>
    <ol class="solution-line-list">
      ${solutionLines.map((item) => `
        <li class="solution-line-item" data-line="${item.index}" tabindex="0">
          <code>${escapeHtml(item.line)}</code>
          <span>${escapeHtml(item.explanation)}</span>
        </li>
      `).join("")}
    </ol>
  `;

  const copyButton = panel.querySelector(".copy-query-button");
  copyButton?.addEventListener("click", async () => {
    const copied = await copyText(challenge.solution);
    copyButton.textContent = copied ? "Copied" : "Copy failed";
    window.setTimeout(() => {
      copyButton.textContent = "Copy Query";
    }, 1600);
  });

  setupSolutionLineHighlight(panel);

  button.addEventListener("click", () => {
    if (!canShowSolution(state)) return;

    state.viewedSolution = true;
    state.card.classList.add("is-viewed-solution");
    panel.hidden = false;
    button.disabled = true;
    helper.textContent = "Solution viewed. This is tracked separately from solving the challenge.";
    setFeedback(state, "info", "<strong>Solution viewed.</strong><span>You can still edit your query and run it again, but progress only counts when your query validates.</span>");
  });

  actions?.append(button, helper);
  pmInsight?.before(panel);

  state.solutionButton = button;
  state.solutionGate = helper;
  state.solutionPanel = panel;
}

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (error) {
      console.warn("Clipboard API failed, using fallback copy.", error);
    }
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.top = "-9999px";
  document.body.appendChild(textarea);
  textarea.select();

  try {
    return document.execCommand("copy");
  } finally {
    textarea.remove();
  }
}

function setupSolutionLineHighlight(panel) {
  const items = Array.from(panel.querySelectorAll(".solution-line-item"));
  const codeLines = Array.from(panel.querySelectorAll(".solution-code-line"));

  const setActiveLine = (lineIndex) => {
    items.forEach((item) => item.classList.toggle("is-active", item.dataset.line === lineIndex));
    codeLines.forEach((line) => line.classList.toggle("is-active", line.dataset.line === lineIndex));
  };

  items.forEach((item) => {
    item.addEventListener("mouseenter", () => setActiveLine(item.dataset.line));
    item.addEventListener("focus", () => setActiveLine(item.dataset.line));
  });

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

      if (visible) {
        setActiveLine(visible.target.dataset.line);
      }
    }, { threshold: 0.65 });

    items.forEach((item) => observer.observe(item));
  }

  setActiveLine("0");
}

function canShowSolution(state) {
  return state.hintsUsed >= 1 || state.failedAttempts >= 2 || state.viewedSolution;
}

function updateSolutionGate(state) {
  if (!state.solutionButton || !state.solutionGate || state.completed) return;

  const unlocked = canShowSolution(state);
  state.solutionButton.disabled = !unlocked;
  state.solutionGate.textContent = unlocked
    ? "Solution unlocked. Viewing it will not count as a solved challenge."
    : "Use at least 1 hint or make 2 attempts to unlock the solution.";
}

function setupResults(card, challenge) {
  const resultPanel = card.querySelector(".result-panel");
  const resultId = `challenge-${challenge.id}-results`;

  if (resultPanel) {
    resultPanel.innerHTML = `
      <h4>Results</h4>
      <div id="${resultId}" class="result-output">
        <div class="result-message result-empty">
          <strong>No query run yet</strong>
          <p>Run your SQL to display a table here.</p>
        </div>
      </div>
    `;
  }

  return resultId;
}

function renderEmptyResult(state) {
  const container = document.getElementById(state.resultId);
  if (!container) return;

  container.innerHTML = `
    <div class="result-message result-empty">
      <strong>No query run yet</strong>
      <p>Run your SQL to display a table here.</p>
    </div>
  `;
}

function setupPmInsight(card, challenge) {
  const insight = card.querySelector(".pm-insight");
  if (!insight) return null;

  insight.hidden = true;
  insight.innerHTML = `
    <h4>PM Insight</h4>
    <p><strong>Finding:</strong> ${escapeHtml(challenge.pmInsight.finding)}</p>
    <p><strong>Decision:</strong> ${escapeHtml(challenge.pmInsight.decision)}</p>
    <p><strong>RICE impact:</strong> ${escapeHtml(challenge.pmInsight.riceImpact)}</p>
    <p><strong>Roadmap move:</strong> ${escapeHtml(challenge.pmInsight.roadmapMove)}</p>
  `;

  return insight;
}

function setupLocking(card, index, state) {
  const summary = card.querySelector("summary");
  state.unlocked = index === 0;
  card.dataset.challengeId = String(state.challenge.id);
  card.open = index === 0;

  if (!state.unlocked) {
    card.classList.add("is-locked");
    summary?.setAttribute("aria-disabled", "true");
  }

  summary?.addEventListener("click", (event) => {
    if (!state.unlocked) {
      event.preventDefault();
      setFeedback(state, "info", "<strong>Challenge locked.</strong><span>Complete the previous challenge to unlock this one.</span>");
    }
  });

  card.addEventListener("toggle", () => {
    if (!state.unlocked && card.open) {
      card.open = false;
      return;
    }

    state.editor?.refresh();
  });
}

function resetHints(state) {
  state.hintsUsed = 0;
  state.hintButtons.forEach((button, index) => {
    button.disabled = index !== 0;
    button.dataset.viewed = "false";
    button.classList.remove("is-used");
    if (button.nextElementSibling) {
      button.nextElementSibling.hidden = true;
    }
  });
}

function resetChallenge(state) {
  state.completed = false;
  state.failedAttempts = 0;
  state.viewedSolution = false;
  state.card.classList.remove("is-complete", "is-viewed-solution");
  state.editor.setValue(STARTER_SQL);
  state.editor.refresh();
  resetHints(state);
  clearFeedback(state);
  renderEmptyResult(state);

  if (state.pmInsight) {
    state.pmInsight.hidden = true;
  }

  if (state.solutionPanel) {
    state.solutionPanel.hidden = true;
  }

  if (state.solutionButton) {
    state.solutionButton.disabled = true;
    state.solutionButton.textContent = "Show Solution";
  }

  completedInsights.delete(state.challenge.id);
  updateSolutionGate(state);
  updateProgress();
  renderFrameworkConnector();
}

function setupResetButton(card, state) {
  const actions = card.querySelector(".challenge-actions");
  const button = document.createElement("button");
  button.type = "button";
  button.className = "reset-button";
  button.textContent = "Reset Challenge";
  button.addEventListener("click", () => resetChallenge(state));
  actions?.append(button);
  state.resetButton = button;
}

function unlockChallenge(index) {
  const nextState = challengeStates[index];
  if (!nextState || nextState.unlocked) return;

  nextState.unlocked = true;
  nextState.card.classList.remove("is-locked");
  nextState.card.querySelector("summary")?.removeAttribute("aria-disabled");
  nextState.card.open = true;
  nextState.editor?.refresh();
  clearFeedback(nextState);
}

function updateProgress() {
  const solvedCount = challengeStates.filter((state) => state.completed).length;
  const progressText = document.querySelector(".progress-pill span");
  const progressBar = document.querySelector(".progress-pill progress");
  const progressPill = document.querySelector(".progress-pill");
  const totalChallenges = challenges.length;

  if (progressText) {
    progressText.textContent = `${solvedCount}/${totalChallenges} queries complete`;
  }

  if (progressPill) {
    progressPill.setAttribute("aria-label", `Progress: ${solvedCount} of ${totalChallenges} queries complete`);
  }

  if (progressBar) {
    progressBar.value = solvedCount;
    progressBar.max = totalChallenges;
    progressBar.textContent = `${solvedCount} of ${totalChallenges} queries complete`;
  }

  if (solvedCount === totalChallenges) {
    showCompletionBanner();
  } else {
    hideCompletionBanner();
  }
}

function showCompletionBanner() {
  const banner = document.getElementById("completion-banner");
  if (!banner) return;

  banner.hidden = false;
  banner.innerHTML = `
    <strong>${challenges.length}/${challenges.length} complete. You finished the SQL PM case.</strong>
    <ul>
      ${challengeStates.map((state) => `<li>${escapeHtml(state.challenge.pmInsight.finding)}</li>`).join("")}
    </ul>
  `;
}

function hideCompletionBanner() {
  const banner = document.getElementById("completion-banner");
  if (!banner) return;

  banner.hidden = true;
  banner.innerHTML = "";
}

function setupCompletionBanner() {
  const sectionHeader = document.querySelector("#sql-lab .section-header");
  const existingBanner = document.getElementById("completion-banner");
  if (!sectionHeader || existingBanner) return;

  const banner = document.createElement("div");
  banner.id = "completion-banner";
  banner.className = "completion-banner";
  banner.hidden = true;
  sectionHeader.after(banner);
}

function renderFrameworkConnector() {
  const framework = document.getElementById("framework-connector");
  if (!framework) return;

  const headerTitle = framework.querySelector("h2");
  const headerCopy = framework.querySelector(".section-header p:last-child");
  let solvedList = framework.querySelector(".framework-solved-list");

  framework.hidden = completedInsights.size === 0;
  framework.classList.toggle("is-unlocked", completedInsights.size > 0);

  if (headerTitle) {
    headerTitle.textContent = "Framework Connector";
  }

  if (headerCopy) {
    headerCopy.textContent = "Solved queries now feed RICE scoring inputs for roadmap decisions.";
  }

  if (!solvedList) {
    solvedList = document.createElement("div");
    solvedList.className = "framework-solved-list";
    framework.querySelector(".section-header")?.after(solvedList);
  }

  solvedList.innerHTML = Array.from(completedInsights.values()).map((challenge) => `
    <article>
      <p class="eyebrow">Challenge ${challenge.id}</p>
      <h3>${escapeHtml(challenge.title)}</h3>
      <p><strong>Finding:</strong> ${escapeHtml(challenge.pmInsight.finding)}</p>
      <p><strong>Decision:</strong> ${escapeHtml(challenge.pmInsight.decision)}</p>
      <p><strong>RICE:</strong> ${escapeHtml(challenge.pmInsight.riceImpact)}</p>
    </article>
  `).join("");
}

function markChallengeComplete(state, index) {
  if (state.completed) return;

  state.completed = true;
  state.card.classList.add("is-complete");
  if (state.pmInsight) {
    state.pmInsight.hidden = false;
  }
  completedInsights.set(state.challenge.id, state.challenge);

  setFeedback(state, "success", `
    <strong>Correct! Here's what this means...</strong>
    <span>${escapeHtml(state.challenge.pmInsight.finding)}</span>
  `);

  updateProgress();
  renderFrameworkConnector();
  unlockChallenge(index + 1);
}

async function handleRun(state, index) {
  const sql = state.editor.getValue();
  state.runButton.disabled = true;
  setFeedback(state, "info", "<strong>Running query...</strong><span>Checking the result against the challenge shape.</span>");

  const result = await runQuery(sql);
  renderResults(state.resultId, result);

  if (result.error) {
    state.failedAttempts += 1;
    setFeedback(state, "error", `<strong>Not quite yet.</strong><span>${escapeHtml(result.error)}</span>`);
    updateSolutionGate(state);
    state.runButton.disabled = false;
    return;
  }

  const validation = await validateQuery(sql, state.challenge);

  if (validation.correct) {
    markChallengeComplete(state, index);
  } else {
    state.failedAttempts += 1;
    setFeedback(state, "warning", `<strong>Close, but not complete.</strong><span>${escapeHtml(validation.feedback)}</span>`);
  }

  updateSolutionGate(state);
  state.runButton.disabled = false;
}

function setupRunButton(card, state, index) {
  state.runButton = card.querySelector(".run-button");
  state.runButton?.addEventListener("click", () => handleRun(state, index));
}

function setupDatabaseTabs() {
  const tabRoot = document.querySelector(".tabs");
  if (!tabRoot) return;

  const inputs = Array.from(tabRoot.querySelectorAll('input[name="table-tabs"]'));
  const labels = inputs.map((input) => tabRoot.querySelector(`label[for="${input.id}"]`)).filter(Boolean);
  const panels = Array.from(tabRoot.querySelectorAll(".tab-panel"));

  const selectTab = (index, shouldFocus = true) => {
    const boundedIndex = (index + inputs.length) % inputs.length;
    inputs[boundedIndex].checked = true;

    labels.forEach((label, labelIndex) => {
      const selected = labelIndex === boundedIndex;
      label.tabIndex = selected ? 0 : -1;
      label.setAttribute("aria-selected", String(selected));
      label.setAttribute("aria-controls", panels[labelIndex]?.id || "");
    });

    panels.forEach((panel, panelIndex) => {
      panel.setAttribute("role", "tabpanel");
      panel.hidden = panelIndex !== boundedIndex;
    });

    if (shouldFocus) {
      labels[boundedIndex]?.focus();
    }
  };

  labels.forEach((label, index) => {
    if (!panels[index].id) {
      panels[index].id = `database-tab-panel-${index + 1}`;
    }

    label.id = label.id || `database-tab-${index + 1}`;
    label.tabIndex = inputs[index].checked ? 0 : -1;
    label.setAttribute("aria-selected", String(inputs[index].checked));
    label.setAttribute("aria-controls", panels[index].id);

    label.addEventListener("click", () => selectTab(index, false));
    label.addEventListener("keydown", (event) => {
      const activeIndex = labels.indexOf(document.activeElement);

      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        event.preventDefault();
        selectTab(activeIndex + 1);
      }

      if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        event.preventDefault();
        selectTab(activeIndex - 1);
      }

      if (event.key === "Home") {
        event.preventDefault();
        selectTab(0);
      }

      if (event.key === "End") {
        event.preventDefault();
        selectTab(labels.length - 1);
      }

      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        selectTab(index);
      }
    });
  });

  panels.forEach((panel, index) => {
    panel.setAttribute("aria-labelledby", labels[index]?.id || "");
  });

  selectTab(inputs.findIndex((input) => input.checked), false);
}

async function setupChallengeCards() {
  const cards = Array.from(document.querySelectorAll("#sql-lab .challenge-card"));

  cards.forEach((card, index) => {
    const challenge = challenges[index];
    if (!challenge) return;

    const state = {
      challenge,
      card,
      completed: false,
      failedAttempts: 0,
      hintsUsed: 0,
      hintButtons: [],
      viewedSolution: false
    };

    state.feedback = setupFeedback(card);
    setupChallengeMetadata(card, challenge);
    setupLocking(card, index, state);
    state.editor = setupEditor(card);
    state.resultId = setupResults(card, challenge);
    state.pmInsight = setupPmInsight(card, challenge);
    setupRunButton(card, state, index);
    setupResetButton(card, state);
    setupHints(card, challenge, state);
    setupSolution(card, challenge, state);
    updateSolutionGate(state);

    challengeStates.push(state);
  });

  setupCompletionBanner();
  setupDatabaseTabs();
  renderFrameworkConnector();
  updateProgress();
  enhanceEditorsWithCodeMirror();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", setupChallengeCards);
} else {
  setupChallengeCards();
}
})();
