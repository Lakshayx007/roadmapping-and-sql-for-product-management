# SQL for Product Management — Policybazaar Case Study

**Live demo:** [sqlforpm.netlify.app](https://sqlforpm.netlify.app/)

An interactive single-page learning workspace that teaches **SQL for Product Managers** through a Policybazaar-style insurance marketplace case study. Designed for MBA students and aspiring PMs who want to move from raw data to product decisions.

## What it does

- Presents a realistic PM scenario: a marketplace with healthy traffic but weak purchase completion.
- Gives learners a four-table case database (`user_sessions`, `purchases`, `plans`, `users`) to explore in-browser.
- Walks them through SQL challenges that map back to real PM questions — funnel leaks, device-level friction, repeat-visitor behavior, and category-level conversion.
- Connects the findings to the **RICE** prioritization framework so the output is a roadmap decision, not just a query result.

## Features

- In-browser SQL execution (no server required)
- Database explorer with tabs for each table
- Progressive SQL challenges with validation and PM insights
- Progress tracking across challenges
- Framework connector that ties SQL findings to RICE prioritization

## Tech stack

- HTML, CSS, vanilla JavaScript
- Client-side SQL engine (sql.js) — the entire case DB runs in the browser
- No build step, no backend

## Project structure

```text
.
├── index.html                 # Single-page app shell
├── style.css                  # Site styles
├── css/
│   └── styles.css             # (placeholder, kept for future design pass)
├── data/
│   ├── challenges.js          # SQL challenge definitions (prompts, tables, hints, solutions)
│   └── policybazaar_db.js     # Schema + seed data for the case database
├── js/
│   ├── app.js                 # App entry point / module coordinator
│   ├── challenges.js          # Challenge rendering and flow
│   ├── database.js            # sql.js database bootstrap
│   ├── db-seed.js             # Hydrates the DB with seed data
│   ├── engine.js              # Query execution engine
│   ├── lab.js                 # SQL Lab UI (editor, run-query, results)
│   ├── progress.js            # Completion + progress bar state
│   └── validator.js           # Checks learner queries against expected output
└── assets/                    # Diagrams, exported visuals, case-study imagery
```

## Getting started

No install needed. Open `index.html` in a modern browser, or serve the folder locally:

```bash
# Python
python -m http.server 8000

# Node (if you have http-server installed)
npx http-server .
```

Then visit `http://localhost:8000`.

## Case overview

You play the PM for a marketplace looking at March 2024 data:

| Stage    | Sessions | PM readout                     |
| -------- | -------- | ------------------------------ |
| Visit    | ~80      | Full top-of-funnel base        |
| Compare  | ~48      | Plan discovery remains strong  |
| Select   | ~14      | Main consideration leak        |
| Purchase | ~5       | Low final conversion           |

Your job: write SQL to find where the drop-off is happening, who it's happening to, and what to prioritize next.

## License

Educational use.
