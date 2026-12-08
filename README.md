# PromptLab AI – Prompt Engineering Playground

**Organization:** Cognevance Technologies  
**Domain:** Prompt Engineering & Generative AI  
**Project Level:** Level 1 – Easy  
**Developer:** Guruvu Galla Hari (BCA Honours)  
**GitHub Repository:** `cognevance_promptPlayground`

---

## 1. Project Overview

**PromptLab AI** is a full-stack Generative AI developer workbench designed for structured prompt engineering experimentation, side-by-side prompting technique comparison, automated validation/guardrail testing, and real-time telemetry analytics powered by the official **Google Gen AI SDK (`@google/genai`)**.

Unlike frontend-only prototypes, PromptLab AI routes every model call through a hardened **Node.js + Express.js** backend that protects server-side credentials, validates request schemas with **Zod**, enforces rate limiting and security headers, and records genuine execution latency and API-reported token counts.

---

## 2. Problem Statement

Students and developers learning prompt engineering often test prompts ad hoc in single-turn chat windows without versioned templates, reproducible parameters, side-by-side technique benchmarking, input validation, or Responsible AI guardrails. This makes it difficult to measure how Zero-Shot, One-Shot, Few-Shot, Role-Based, and Step-by-Step techniques change response clarity, formatting adherence, latency, and token consumption.

## 3. Objectives

1. Build a production-grade full-stack React + Express + Google Gemini application with server-only API key protection.
2. Implement and demonstrate five core prompting techniques with an automated server-side prompt builder.
3. Provide a curated Prompt Library of 20 reusable templates across Summarization, Translation, Code Generation, and Question & Answer.
4. Build an AI Prompt Comparison Lab supporting side-by-side runs, human evaluation, optional AI-assisted assessment, and JSON/CSV/Markdown export.
5. Deliver a 25-case Testing Lab and automated Vitest + Supertest regression suites.
6. Embed transparent Responsible AI safeguards and honest usage telemetry with zero fabricated data.

---

## 4. Core Features

- **Enterprise SaaS Design System & Branding:** Light (`#F8FAFC`/`#FFFFFF`) and dark (`#0B1120`/`#111827`) themes accented in Indigo (`#4F46E5`) and Violet (`#7C3AED`), custom SVG `PromptLab AI` vector logo & favicon, and a 4-group collapsible sidebar (`WORKSPACE`, `LEARNING`, `MONITORING`, `RESOURCES`) with tooltips, mobile drawer, and compact `/api/health` connectivity indicator.
- **Dashboard:** Welcome header, quick actions, real recorded prompt counts, success/failure counts, template inventory, API-reported token consumption, average latency, interactive usage/latency chart, Testing Lab progress summary, technique breakdown, recent experiments table, and transparent backend `/api/health` status.
- **Prompt Playground:** Split-screen workspace with collapsible model configuration panel, Clear Prompt & Reset All controls, `Ctrl/Cmd+Enter` execution, synchronous duplicate-submit guard, AbortController Stop Request, Fullscreen response viewer, actual generating model & fallback transparency badge, safe token-based code syntax highlighting, and sanitized Markdown/JSON downloads.
- **Prompt Techniques Guide:** 5 visually distinct educational cards covering Zero-Shot, One-Shot, Few-Shot, Role-Based, and Step-by-Step prompting with expected output characteristics, persona switcher, clearly labeled illustrative examples, and one-click *Try in Playground*.
- **Prompt Library:** 20 predefined JSON templates (5 per category), search, category tabs, Favorites, technique dropdown filter, Grid/List view switcher, Escape-dismissible Preview & Edit modals, Copy prompt button, duplication, and custom template creation.
- **Compare Responses Lab:** 5 predefined benchmark experiments, side-by-side outputs for 2–5 techniques, automatic **Model Fallback Fairness Notice** when fallback models differ across columns, human scoring & observations, optional AI-assisted assessment (clearly labeled not ground truth), and safe JSON/CSV/Markdown exports.
- **Prompt History:** Browser `localStorage` persistence (with corrupt-JSON shape recovery), privacy notice, searchable responsive table with Date (`Today`/`7d`/`30d`), Technique, Model, Category, and Favorites filters, expandable details, re-run, delete, confirmed clear, and formula-safe CSV/JSON exports.
- **Testing Lab:** 25 structured test cases with pass/fail/pending summary strip, expandable test detail drawers, and strict separation between automated unit/guardrail checks, confirmed live API tests, and manual browser UI checks.
- **Analytics:** Responsive Recharts visualizations derived strictly from actual recorded executions (Usage Trends, Latency Trend, Token Consumption, Technique Distribution, Model Usage & Fallback Rate, Feedback Ratings, and Category Breakdown).
- **Documentation, Settings & About Project:** Sticky Table of Contents covering 8 documentation sections, Light/Dark/System themes, default parameters, read-only server status, data export/clear, and complete project attribution.

---

## 5. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React, Recharts, React Markdown |
| Backend | Node.js, Express.js, Zod, Helmet, CORS, Express Rate Limit (tiered API & LLM quota limits) |
| AI SDK & Models | Official `@google/genai` SDK (`gemini-4-hydrogen`, `gemini-3.6-flash`, `gemini-3.5-flash-lite`, `gemini-3.5-flash`, `gemini-3.1-flash-lite`, configurable via `GEMINI_MODEL` & `GEMINI_FALLBACK_MODEL`) |
| Testing | Vitest, Supertest (16 unit tests + 12 API integration tests = 28 automated tests + live verification reports in `reports/`) |
| Persistence | Browser `localStorage` (non-sensitive history & preferences only, validated on hydration) |
| Deployment | Google AI Studio, Vercel (`vercel.json` + `api/index.ts`), Render (`render.yaml`) |

---

## 6. System Architecture

```mermaid
flowchart LR
    U[User Browser<br/>React + TypeScript + Tailwind] -->|HTTPS JSON /api/*| E[Express.js API Server<br/>Helmet · CORS · Rate Limit · Zod]
    E --> S[Safety & Guardrail Scanner<br/>Injection · Unsafe · PII Warnings]
    S --> B[Prompt Builder<br/>Zero/One/Few-Shot · Role · Step-by-Step]
    B --> G[Gemini Service<br/>@google/genai · Timeout · Backoff · Fallback]
    G -->|Server-side GEMINI_API_KEY| API[(Google Gemini API)]
    E --> D[JSON Data Catalog<br/>20 Templates · 5 Techniques · 25 Tests]
    U <-->|Non-sensitive History & Preferences| LS[(Browser localStorage)]
```

---

## 7. Installation & Local Development

### Prerequisites
- Node.js 20+ (Node 22 recommended)
- npm 10+
- A valid Google Gemini API key

### Setup Steps
```bash
git clone https://github.com/<your-username>/cognevance_promptPlayground.git
cd cognevance_promptPlayground
npm install
cp .env.example .env
# Edit .env and add your GEMINI_API_KEY (never commit .env!)
npm run dev
```

Open `http://localhost:3000` in your browser.

---

## 8. Environment Configuration

See `.env.example`:

```env
GEMINI_API_KEY=
GEMINI_MODEL=gemini-4-hydrogen
GEMINI_FALLBACK_MODEL=gemini-3.6-flash
PORT=3000
NODE_ENV=development
ALLOWED_ORIGIN=http://localhost:3000
LLM_RATE_LIMIT_MAX=20
```

> **Model Availability & Automatic Fallback:** Live probes against Gemini credentials confirmed that `gemini-3.6-flash`, `gemini-3.5-flash-lite`, and `gemini-3.5-flash` are live and responsive, while `gemini-4-hydrogen` and `gemini-3.1-flash-lite` may experience temporary upstream `503 UNAVAILABLE` high-demand responses. When a retryable availability error (`503`, `429`, `504`, or network error) occurs, the server automatically fails over along the supported fallback chain (`GEMINI_FALLBACK_MODEL` → `gemini-3.6-flash` → `gemini-3.5-flash-lite` → `gemini-3.5-flash`) and returns both `requestedModel` and the actual generating `model` in the response and UI.

> **Security Note:** Never prefix `GEMINI_API_KEY` with `VITE_`, never expose it in frontend code, and never commit `.env` to GitHub.

---

## 9. API Endpoints

- `GET /api/health` — Lightweight server health, default model, fallback model, and key-configuration status (never calls Gemini)
- `GET /api/models` — Supported Gemini models, fallback model, and parameter capabilities
- `GET /api/templates` — All 20 predefined prompt templates (`?category=` and `?search=` filters)
- `GET /api/templates/:id` — Single template lookup
- `GET /api/techniques` — All 5 prompt engineering technique guides
- `GET /api/comparison-experiments` — 5 predefined comparison benchmarks
- `GET /api/test-cases` — 25 predefined Testing Lab test cases
- `POST /api/generate` — Execute single prompt with technique builder, guardrails, and automatic availability fallback
- `POST /api/compare` — Compare 2–5 prompting techniques side by side on one task
- `POST /api/evaluate` — Optional AI-assisted rubric assessment (labeled automated, not ground truth)

Full request/response schemas are documented in [`docs/API_DOCUMENTATION.md`](docs/API_DOCUMENTATION.md).

---

## 10. Testing Instructions

```bash
npm run lint              # TypeScript type-checking
npm run test:unit         # Vitest unit tests (16 tests: prompt builder, safety, error mapping, timeout, backoff, fallback, CSV formula safety, storage recovery)
npm run test:integration  # Supertest API integration tests (12 tests: routes, Zod, guardrails, general & LLM quota rate limits, strict CORS)
npm run test              # Full automated test suite (28 automated tests)
npm run build             # Production Vite build verification
```

Actual verified automated and live Gemini test results are recorded in [`docs/TESTING_REPORT.md`](docs/TESTING_REPORT.md), [`docs/PROMPT_COMPARISON_REPORT.md`](docs/PROMPT_COMPARISON_REPORT.md), and raw JSON evidence artifacts in `reports/`.

---

## 11. Deployment

PromptLab AI supports:
- **Google AI Studio** runtime (`server.ts` on port 3000)
- **Vercel** (`vercel.json` + `api/index.ts`)
- **Render** (`render.yaml`)

See [`docs/DEPLOYMENT_GUIDE.md`](docs/DEPLOYMENT_GUIDE.md) for step-by-step instructions and HTTP 404/500/429/503 troubleshooting.

---

## 12. Responsible AI Practices

- Server-only secret handling (`process.env.GEMINI_API_KEY`).
- Heuristic prompt injection & unsafe input screening plus sensitive data warnings.
- Clear acknowledgement that basic heuristic guardrails do **not** guarantee complete immunity.
- Mandatory AI output verification disclaimer and explicit labeling for simulated Demo Mode and AI-assisted evaluations.

See [`docs/RESPONSIBLE_AI.md`](docs/RESPONSIBLE_AI.md).

---

## 13. Screenshots

Capture genuine screenshots of your running application and place them in `screenshots/`. See [`docs/SCREENSHOTS.md`](docs/SCREENSHOTS.md) for the required screenshot list and markdown embed templates.

---

## 14. Documentation Index

- [`docs/PROJECT_REPORT.md`](docs/PROJECT_REPORT.md)
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- [`docs/API_DOCUMENTATION.md`](docs/API_DOCUMENTATION.md)
- [`docs/PROMPT_TECHNIQUES.md`](docs/PROMPT_TECHNIQUES.md)
- [`docs/PROMPT_COMPARISON_REPORT.md`](docs/PROMPT_COMPARISON_REPORT.md)
- [`docs/TESTING_REPORT.md`](docs/TESTING_REPORT.md)
- [`docs/DEPLOYMENT_GUIDE.md`](docs/DEPLOYMENT_GUIDE.md)
- [`docs/RESPONSIBLE_AI.md`](docs/RESPONSIBLE_AI.md)
- [`docs/USER_GUIDE.md`](docs/USER_GUIDE.md)
- [`docs/EXPERIENCE_AND_REVIEW.md`](docs/EXPERIENCE_AND_REVIEW.md)
- [`docs/SCREENSHOTS.md`](docs/SCREENSHOTS.md)

---

## 15. Developer & Acknowledgement

- **Developer:** Guruvu Galla Hari (BCA Honours)
- **Repository:** `cognevance_promptPlayground`
- **Acknowledgement:** Built as a Level 1 Generative AI & Prompt Engineering project for **Cognevance Technologies**.
