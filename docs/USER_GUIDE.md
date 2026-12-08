# User Guide — PromptLab AI

## 1. Navigating the Workspace
Use the collapsible left sidebar (or mobile drawer on smaller screens) to switch between all 11 modules:
1. **Dashboard** — Live KPI summary of your recorded runs, template counts, and `/api/health` status.
2. **Prompt Playground** — Author and execute prompts with real-time Markdown rendering, code copy buttons, and token metrics.
3. **Prompt Techniques** — Learn Zero-Shot, One-Shot, Few-Shot, Role-Based, and Step-by-Step prompting and launch examples directly into the Playground.
4. **Prompt Library** — Search, filter, favorite, edit, duplicate, or load any of the 20 curated templates.
5. **Compare Responses** — Run one task across 2–5 prompting techniques side by side, record ratings and observations, optionally run AI-assisted assessment, and export JSON, CSV, or Markdown.
6. **Prompt History** — Search past runs, filter favorites, re-run prompts, delete individual entries, clear history, or export JSON/CSV.
7. **Testing Lab** — Run automated guardrail/validation tests, confirm and execute live API integration tests, or log manual UI verification results across 25 test cases.
8. **Analytics** — Inspect Recharts visualizations computed strictly from your recorded prompt history.
9. **Documentation** — Browse architecture, API reference, Responsible AI, deployment, and GitHub guides inside the app.
10. **Settings** — Switch Light/Dark/System themes, configure default model/parameters, check read-only server API status, and export or clear local data.
11. **About Project** — View official project metadata and Cognevance Technologies acknowledgement.

## 2. Running Your First Prompt
1. Confirm **Backend API Status** on the Dashboard shows `Configured (Server)` (or explicitly enable **Demo Mode** in the Playground toolbar for simulated previews).
2. Open **Prompt Playground** (or select a template from **Prompt Library**).
3. Choose a prompting technique and model (`gemini-4-hydrogen` or `gemini-3.1-flash-lite`).
4. Click **Run Prompt** (or press `Ctrl+Enter` / `Cmd+Enter`).
5. Inspect latency, token counts, copy or download the response, and rate output quality (1–5 stars) to populate Analytics.
