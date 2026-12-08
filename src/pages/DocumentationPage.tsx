import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { MarkdownRenderer } from '../components/MarkdownRenderer.tsx';

const DOC_SECTIONS: Array<{ id: string; title: string; subtitle: string; content: string }> = [
  {
    id: 'overview',
    title: 'Project Overview',
    subtitle: 'Scope, goals, and workspace capabilities',
    content: `## Project Overview

**PromptLab AI – Prompt Engineering Playground** is a full-stack generative AI engineering workbench built for **Cognevance Technologies** by **Guruvu Galla Hari (BCA Honours)**.

### Core Capabilities
- **Interactive Prompt Playground:** Split-screen editor with five structured prompting techniques, dynamic few-shot example builder, model-aware parameter controls, Markdown + syntax-highlighted code rendering, fullscreen view, copy/download exports, and live latency/token telemetry.
- **Prompt Engineering Techniques:** Educational breakdowns and interactive examples for Zero-Shot, One-Shot, Few-Shot, Role-Based, and Chain-of-Thought-Inspired Step-by-Step prompting.
- **Prompt Library (20 Templates):** Curated, live-verified templates across Summarization, Translation, Code Generation, and Question & Answer with search, category tabs, technique filters, grid/list layouts, preview modal, editing, duplication, and favorites.
- **Compare Responses:** Side-by-side multi-technique comparison lab with consistent model controls, fallback model fairness alerts, human scoring rubrics, optional AI-assisted assessment, and JSON/CSV/Markdown exports.
- **Prompt History & Analytics:** Searchable experiment table with date/technique/model/category filters, safe formula-neutralized CSV exports, and Recharts visualizations driven exclusively by recorded runs.
- **Testing Lab (25 Cases):** Automated validation & guardrail verification, confirmed live API integration tests, and manual UI checklists.`,
  },
  {
    id: 'architecture',
    title: 'Architecture Diagram',
    subtitle: 'Full-stack request flow and service boundaries',
    content: `## System Architecture

PromptLab AI enforces a strict separation between the browser React SPA and server-side Gemini execution so API credentials never enter client bundles.

\`\`\`text
+-------------------------------------------------------------------+
|  Browser SPA (React 19 + TypeScript + Vite + Tailwind CSS v4)     |
|  - 11 Workspace Pages  - Recharts Analytics  - Client PII Notice  |
|  - Non-sensitive localStorage (History, Settings, Custom Prompts) |
+-----------------------------------+-------------------------------+
                                    | HTTPS JSON (/api/*)
                                    v
+-------------------------------------------------------------------+
|  Express.js Backend API (server/app.ts | api/index.ts on Vercel)  |
|  - Helmet Headers  - Exact-Origin Production CORS  - 100KB Limit  |
|  - Global API Rate Limit (60/min) & LLM Quota Limit (20/min)      |
|  - Zod Input Validation  - Responsible AI Guardrails              |
+-----------------------------------+-------------------------------+
                                    | @google/genai SDK (Server Key)
                                    v
+-------------------------------------------------------------------+
|  Google Gemini API (Live Model Fallback Chain)                    |
|  Primary: gemini-4-hydrogen -> Fallbacks: gemini-3.6-flash,       |
|  gemini-3.5-flash-lite, gemini-3.5-flash (timeout + backoff)      |
+-------------------------------------------------------------------+
\`\`\`

### Request Lifecycle
1. Client sends structured JSON to \`POST /api/generate\`, \`POST /api/compare\`, or \`POST /api/evaluate\`.
2. Express middleware validates headers, rate limits, body size, Zod schemas, model allowlist, and Responsible AI guardrails.
3. Server invokes \`ai.models.generateContent(...)\` using \`process.env.GEMINI_API_KEY\`, applying bounded backoff and automatic availability fallback if a primary model returns retryable HTTP 503/429 errors.
4. Server returns standardized JSON containing response text, actual generating \`model\`, \`requestedModel\`, \`fallbackUsed\`, latency, API-reported \`usageMetadata\`, timestamp, and \`requestId\`.`,
  },
  {
    id: 'api',
    title: 'API Documentation',
    subtitle: 'All 10 backend REST endpoints and response contracts',
    content: `## REST API Endpoints

All \`/api/*\` endpoints return consistent JSON responses and never fall back to HTML error pages.

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| \`GET\` | \`/api/health\` | Lightweight server health, default model, fallback model & API key configuration status (never calls Gemini) |
| \`GET\` | \`/api/models\` | Returns active supported Gemini models, fallback model, and parameter capabilities |
| \`GET\` | \`/api/templates\` | Lists all 20 predefined prompt templates (supports \`?category=\` and \`?search=\`) |
| \`GET\` | \`/api/templates/:id\` | Fetches a single prompt template by ID (404 JSON if missing) |
| \`GET\` | \`/api/techniques\` | Returns the 5 prompt engineering technique guides |
| \`GET\` | \`/api/comparison-experiments\` | Returns the 5 predefined comparison experiment benchmarks |
| \`GET\` | \`/api/test-cases\` | Returns the 25 predefined test cases for the Testing Lab |
| \`POST\` | \`/api/generate\` | Validates input and executes a prompt against Gemini with automatic availability fallback |
| \`POST\` | \`/api/compare\` | Executes one task sequentially across 2–5 prompting techniques side by side |
| \`POST\` | \`/api/evaluate\` | Optional automated AI-assisted rubric assessment (explicitly labeled not verified ground truth) |

### Error Response Envelope
\`\`\`json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Clear actionable explanation",
    "requestId": "req_..."
  }
}
\`\`\``,
  },
  {
    id: 'prompt-guide',
    title: 'Prompt Engineering Guide',
    subtitle: 'Techniques, parameters, and best practices',
    content: `## Prompt Engineering Guide

### Five Core Techniques
1. **Zero-Shot:** Direct task instruction without demonstrations. Best for straightforward summarization, translation, and Q&A.
2. **One-Shot:** Supplies a single input-output demonstration to anchor structure, field names, and tone.
3. **Few-Shot:** Supplies 2+ representative examples to enforce consistent classification boundaries and formatting.
4. **Role-Based:** Assigns a domain persona (e.g., Software Engineer, Data Analyst, Technical Interviewer) via system instructions to calibrate depth and vocabulary.
5. **Chain-of-Thought-Inspired Step-by-Step:** Requests explicit *Assumptions*, numbered *Step-by-Step Analysis*, and a concise *Final Answer* for multi-step reasoning tasks.

### Generation Controls
- **Temperature (0.0 – 2.0):** Lower values (0.1–0.3) increase determinism for code and extraction; higher values (0.7–1.0) encourage creative variation.
- **Max Output Tokens (1 – 8,192):** Caps output length to prevent runaway responses and control latency.
- **Top-P (0.0 – 1.0):** Nucleus sampling threshold where supported by the selected Gemini model.
- **Thinking Level:** Controls reasoning effort on supported models (\`MINIMAL\`, \`LOW\`, \`MEDIUM\`, \`HIGH\`).`,
  },
  {
    id: 'testing-report',
    title: 'Testing Report',
    subtitle: 'Automated suites, live template runs, and QA summary',
    content: `## Testing & Verification Summary

PromptLab AI maintains both automated Vitest/Supertest suites and an in-app 25-case Testing Lab:

- **Automated Unit & Integration Tests:** Executed via \`npm run test\` (Vitest + Supertest) covering prompt builders, safety guardrails, CSV RFC-4180 + formula-injection neutralization, error classification, timeout/backoff retry logic, and all Express \`/api/*\` routes including rate-limit enforcement.
- **Prompt Library Verification:** All 20 predefined templates across Summarization, Translation, Code Generation, and Q&A have been executed live and verified (full records preserved in \`reports/live_template_results.json\`).
- **Comparison Benchmarks:** All 5 comparison experiments plus \`/api/evaluate\` assessments have been executed live and documented in \`docs/PROMPT_COMPARISON_REPORT.md\`.
- **Testing Lab Honesty:** Automated guardrail/validation cases, confirmed live API integration tests, and manual browser UI verification cases (\`TC-23\`, \`TC-25\`) are strictly separated. Manual UI checks are never auto-passed.`,
  },
  {
    id: 'deployment',
    title: 'Deployment Guide',
    subtitle: 'AI Studio, Vercel serverless, Render, and troubleshooting',
    content: `## Supported Deployment Targets

1. **Google AI Studio Runtime:** Runs \`server.ts\` on port 3000 with Vite middleware in development and static \`dist/\` assets in production.
2. **Vercel Serverless:** Uses \`vercel.json\` routing \`/api/*\` directly to \`api/index.ts\` (\`maxDuration: 60\`) and non-API SPA routes via \`/((?!api(?:/|$)|assets/|.*\\..*).*)\` to \`/index.html\` without rewrite loops.
3. **Render Web Service:** Uses \`render.yaml\` running \`npm install && npm run build\` followed by \`npm run start\`, with health check path \`/api/health\`.

### Environment Variables
- \`GEMINI_API_KEY\` (Required on server — never expose in frontend)
- \`GEMINI_MODEL\` (Optional default model override, default \`gemini-4-hydrogen\`)
- \`GEMINI_FALLBACK_MODEL\` (Optional retryable fallback override, default \`gemini-3.6-flash\`)
- \`ALLOWED_ORIGIN\` (Exact allowed browser origin in production)
- \`LLM_RATE_LIMIT_MAX\` (Optional per-minute quota limit for \`/api/generate\`, \`/api/compare\`, \`/api/evaluate\`; default \`20\`)

### Common HTTP Troubleshooting
- **HTTP 400:** Schema validation error, deprecated model ID, or guardrail block.
- **HTTP 404:** Unknown template ID or unknown \`/api/*\` route (always returns structured JSON).
- **HTTP 429:** Local API or LLM quota rate limit reached, or upstream Gemini quota exhausted after fallback attempts.
- **HTTP 503:** Missing server \`GEMINI_API_KEY\` (\`API_KEY_MISSING\`) or all configured Gemini models experiencing temporary upstream outage.`,
  },
  {
    id: 'responsible-ai',
    title: 'Responsible AI Practices',
    subtitle: 'Security hardening, privacy safeguards, and honest boundaries',
    content: `## Responsible AI & Security Safeguards

- **Server-Only API Credentials:** \`GEMINI_API_KEY\` is read strictly from server environment variables and never exposed to client code or \`localStorage\`.
- **Production Origin Enforcement:** Production CORS validates origins strictly against exact configured hosts without wildcard subdomain matching.
- **Dual-Tier Rate Limiting:** Express enforces both a global API limit (60 req/min per IP) and a dedicated LLM generation limit (20 req/min per IP) to protect server quota on public deployments.
- **Spreadsheet-Safe CSV Exports:** Exported CSV cells neutralize leading formula characters (\`=\`, \`+\`, \`-\`, \`@\`) alongside RFC-4180 quoting.
- **Prompt Injection & PII Notices:** Client and server checks detect common instruction-override attempts, unsafe prompts, and accidental PII/secret patterns.
- **Honest Boundaries:** Heuristic guardrails reduce obvious misuse but **cannot guarantee complete immunity** against adversarial prompting or model inaccuracies. Always verify AI output before acting on it.`,
  },
  {
    id: 'user-guide',
    title: 'User Guide',
    subtitle: 'Step-by-step workspace walkthrough and GitHub submission',
    content: `## Quick User Guide

1. **Dashboard:** Inspect real execution KPIs, latency chart, Testing Lab progress, and backend API connectivity. Note that \`/api/health\` verifies server availability only — execute a prompt to verify live Gemini generation.
2. **Prompt Playground:** Pick a technique, write or load a prompt, adjust temperature/tokens/format, and press **Run Prompt** (or \`Ctrl/Cmd + Enter\`). Use Copy, Download, Regenerate, or Fullscreen to work with responses.
3. **Compare Responses:** Select one of the 5 benchmark presets or enter your own task, pick 2–5 techniques, and compare outputs side by side. Watch for the fairness notice if fallback models differ across techniques.
4. **Prompt Library:** Filter the 20 templates by category, technique, favorites, or search query; toggle Grid or List view; preview, copy, edit, duplicate, or launch directly in the Playground.
5. **Prompt History & Analytics:** Filter saved experiments by date, technique, model, or category; inspect expandable details; export JSON/CSV; and track real latency, token usage, and fallback frequency.

### Repository Documentation (\`cognevance_promptPlayground\`)
Complete markdown deliverables live in \`README.md\` and \`docs/\`: \`PROJECT_REPORT.md\`, \`ARCHITECTURE.md\`, \`API_DOCUMENTATION.md\`, \`PROMPT_TECHNIQUES.md\`, \`PROMPT_COMPARISON_REPORT.md\`, \`TESTING_REPORT.md\`, \`DEPLOYMENT_GUIDE.md\`, \`RESPONSIBLE_AI.md\`, \`USER_GUIDE.md\`, \`EXPERIENCE_AND_REVIEW.md\`, and \`SCREENSHOTS.md\`.`,
  },
];

export function DocumentationPage() {
  const [activeId, setActiveId] = useState(DOC_SECTIONS[0].id);
  const current = DOC_SECTIONS.find((s) => s.id === activeId) || DOC_SECTIONS[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
          Documentation
        </h1>
        <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
          Comprehensive technical documentation for PromptLab AI covering architecture, REST APIs, prompt engineering, testing, deployment, and Responsible AI.
        </p>
      </div>

      {/* Mobile Section Selector */}
      <div className="lg:hidden">
        <label htmlFor="doc-section-select" className="sr-only">
          Select documentation section
        </label>
        <select
          id="doc-section-select"
          value={activeId}
          onChange={(e) => setActiveId(e.target.value)}
          className="w-full px-3 py-2.5 text-sm rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] text-[#0F172A] dark:text-[#F8FAFC]"
        >
          {DOC_SECTIONS.map((sec, idx) => (
            <option key={sec.id} value={sec.id}>
              {idx + 1}. {sec.title}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sticky Table of Contents (Desktop) */}
        <aside
          aria-label="Documentation table of contents"
          className="hidden lg:block lg:col-span-3 sticky top-20 rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-4 space-y-2 shadow-2xs"
        >
          <div className="flex items-center gap-2 px-2 pb-2 border-b border-[#E2E8F0] dark:border-[#253247]">
            <BookOpen className="w-4 h-4 text-[#4F46E5] dark:text-[#818CF8]" />
            <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
              Table of Contents
            </span>
          </div>
          <nav className="space-y-1">
            {DOC_SECTIONS.map((sec, idx) => {
              const isActive = sec.id === activeId;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveId(sec.id)}
                  className={`w-full text-left px-2.5 py-2 rounded-lg text-xs transition-colors ${
                    isActive
                      ? 'bg-[#4F46E5]/10 dark:bg-[#818CF8]/15 text-[#4F46E5] dark:text-[#818CF8] font-semibold'
                      : 'text-[#64748B] dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 hover:text-[#0F172A] dark:hover:text-[#F8FAFC] font-medium'
                  }`}
                >
                  <span className="font-mono text-[11px] opacity-70 mr-1.5">0{idx + 1}.</span>
                  <span>{sec.title}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Document Content */}
        <article className="lg:col-span-9 rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-6 sm:p-7 shadow-2xs space-y-4">
          <div className="pb-4 border-b border-[#E2E8F0] dark:border-[#253247]">
            <p className="text-xs font-medium text-[#4F46E5] dark:text-[#818CF8]">
              PromptLab AI Technical Reference
            </p>
            <h2 className="mt-0.5 font-display text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {current.title}
            </h2>
            <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">{current.subtitle}</p>
          </div>
          <MarkdownRenderer content={current.content} />
        </article>
      </div>
    </div>
  );
}
