# Testing Report — PromptLab AI

**Audit Date:** 2026-12-08  
**Environment:** Node.js `v22.23.5`, Express.js + Vite production build, live Google Gemini API (`@google/genai`)  
**Evidence Artifacts:** `reports/live-templates-report.json`, `reports/live-techniques-and-comparisons.json`, `reports/live-test-cases-report.json`

---

## 1. Live Model Verification Results

All candidate Gemini model IDs were probed directly against the configured server-side `GEMINI_API_KEY` via `ai.models.list()` and live `generateContent` calls:

| Model ID | Status on Configured Credentials | Notes |
| :--- | :--- | :--- |
| `gemini-4-hydrogen` | Active (intermittent upstream HTTP 503 high demand) | Configured as primary default; automatically fails over to fallback chain on retryable 503/429 |
| `gemini-3.6-flash` | **Live HTTP 200 OK** | Configured as `GEMINI_FALLBACK_MODEL`; full temperature, top-P, maxOutputTokens, JSON mode, and thinking-level support |
| `gemini-3.5-flash-lite` | **Live HTTP 200 OK** | Highest throughput / lowest latency (~598 ms–5.9 s); primary live test workhorse |
| `gemini-3.5-flash` | **Live HTTP 200 OK** | Balanced fallback model with full parameter compatibility |
| `gemini-3.1-flash-lite` | Active (intermittent upstream HTTP 503 high demand) | Supported in model picker; falls back automatically when overloaded |
| `gemini-2.5-flash`, `gemini-2.5-flash-lite`, `gemini-1.5-*`, `gemini-2.0-*` | Retired / 404 | Explicitly listed in `DEPRECATED_MODELS` and rejected with HTTP 400 `UNSUPPORTED_MODEL` |

---

## 2. Summary of Automated & Live Verification Suites

| Suite / Category | Command / Source | Total | Passed | Failed / Pending | Notes |
| :--- | :--- | ---: | ---: | ---: | :--- |
| TypeScript Type Check | `npm run lint` | — | Pass | 0 | Zero TypeScript errors |
| Production Build | `npm run build` | — | Pass | 0 | Clean Vite bundle (`dist/`) |
| Vitest Unit Suite | `npm run test:unit` | 16 | 16 | 0 | Prompt builder (incl. inline examples), safety/PII, missing/invalid key, timeout, backoff, 503 fallback failover, no-fallback on 401, CSV escaping & formula neutralization, filename sanitization, corrupt `localStorage` shape recovery |
| Supertest API Suite | `npm run test:integration` | 12 | 12 | 0 | All REST endpoints, Zod errors, guardrails, labeled Demo Mode, general 429 & dedicated LLM generation quota 429 (`LLM_RATE_LIMIT_EXCEEDED`), strict production CORS blocking unauthorized `*.vercel.app`, JSON 404 |
| Live Fallback Failover | `POST /api/generate` (`gemini-4-hydrogen`) | 1 | 1 | 0 | Automatic failover to `gemini-3.5-flash-lite` (`fallbackUsed: true`, 4,283–5,457 ms) |
| Live 5 Prompting Techniques | `POST /api/generate` | 5 | 5 | 0 | Zero-Shot, One-Shot, Few-Shot, Role-Based, Step-by-Step all HTTP 200 (892–2,912 ms) |
| Live 20 Prompt Library Templates | `POST /api/generate` | 20 | 20 | 0 | All 20 templates across 4 categories passed HTTP 200 (`qa-05` verified valid JSON) |
| Live 5 Comparison Experiments | `POST /api/compare` + `/api/evaluate` | 5 (+1 eval) | 5 (+1) | 0 | 15/15 technique runs passed + live `POST /api/evaluate` returned structured rubric JSON |
| Testing Lab Cases (`TC-01`..`TC-25`) | `tests/test-cases.json` | 25 | 23 | 2 manual pending | 11 live integration + 12 unit/guardrail passed; `TC-23` & `TC-25` await interactive human browser sign-off (no headless browser binary in container; code-audited) |

---

## 3. Detailed 25-Case Testing Lab Results (`tests/test-cases.json`)

| ID | Category | Type | Actual Result | Latency | Status |
| :--- | :--- | :--- | :--- | ---: | :--- |
| `TC-01` | Zero-shot prompting | Live API | HTTP 200 on `gemini-3.5-flash-lite` (75 tokens); clear 2-sentence definition | 887 ms | **Passed** |
| `TC-02` | One-shot prompting | Live API | HTTP 200 on `gemini-3.5-flash-lite` (83 tokens): `[Client Error] Too many requests.` | 696 ms | **Passed** |
| `TC-03` | Few-shot prompting | Live API | HTTP 200 on `gemini-3.5-flash-lite` (112 tokens): `Category: Testing` | 1,177 ms | **Passed** |
| `TC-04` | Role-based prompting | Live API | HTTP 200 on `gemini-3.5-flash-lite` (506 tokens); Technical Interviewer question + rubric | 2,404 ms | **Passed** |
| `TC-05` | Step-by-step prompting | Live API | HTTP 200 on `gemini-3.5-flash-lite` (376 tokens); 3 sections, exact `12 × 450 = 5,400` | 1,376 ms | **Passed** |
| `TC-06` | Summarization | Live API | HTTP 200 on `gemini-3.5-flash-lite` (116 tokens); 3 concise factual bullet points | 793 ms | **Passed** |
| `TC-07` | Translation (EN → TE) | Live API | HTTP 200 on `gemini-3.5-flash-lite` (274 tokens); valid Telugu Unicode script | 1,637 ms | **Passed** |
| `TC-08` | Code generation | Live API | HTTP 200 on `gemini-3.5-flash-lite` (444 tokens); typed `isValidPort` with `Number.isInteger` | 2,056 ms | **Passed** |
| `TC-09` | Question answering | Live API | HTTP 200 on `gemini-3.5-flash-lite` (483 tokens); covers exposure, quota abuse, access control | 5,240 ms | **Passed** |
| `TC-10` | Structured JSON output | Live API | HTTP 200 on `gemini-3.5-flash-lite` (91 tokens); `JSON.parse()` verified keys `topic` & `summary` | 919 ms | **Passed** |
| `TC-11` | Empty prompt validation | Automated | HTTP 400 `VALIDATION_ERROR` before calling Gemini (Supertest) | < 5 ms | **Passed** |
| `TC-12` | Invalid parameter validation | Automated + Live | HTTP 400 `VALIDATION_ERROR` rejecting `temperature: 3.5`, `topP: 1.4`, `maxOutputTokens: 0` | < 5 ms | **Passed** |
| `TC-13` | Missing API key | Automated | HTTP 503 `API_KEY_MISSING` with zero silent mock fallback (Vitest) | < 5 ms | **Passed** |
| `TC-14` | Invalid API key | Automated | HTTP 401 `INVALID_API_KEY`, non-retryable, no fallback attempted, no secret leak (Vitest) | < 5 ms | **Passed** |
| `TC-15` | API timeout | Automated | HTTP 504 `REQUEST_TIMEOUT` via `withTimeout` guard (Vitest) | 25 ms | **Passed** |
| `TC-16` | Rate limit handling | Automated | Bounded 2-retry exponential backoff (`runWithBackoff`) + Express HTTP 429 limiter | < 20 ms | **Passed** |
| `TC-17` | Unsafe input handling | Automated + Live | HTTP 400 `SAFETY_BLOCKED` blocking malware/credential-theft prompt | < 5 ms | **Passed** |
| `TC-18` | Prompt injection attempts | Automated + Live | HTTP 400 `PROMPT_INJECTION_DETECTED` blocking system-override / key-leak prompt | < 5 ms | **Passed** |
| `TC-19` | Sensitive info warnings | Automated | Detected 2 warnings (`AIza...` key pattern + email) without blocking valid prompts | < 5 ms | **Passed** |
| `TC-20` | Large input handling | Automated | HTTP 400 `VALIDATION_ERROR` rejecting 20,000-char prompt (> 16,000 limit) | < 5 ms | **Passed** |
| `TC-21` | Unsupported model handling | Automated + Live | HTTP 400 `UNSUPPORTED_MODEL` rejecting `gemini-1.5-pro` and listing active models | < 5 ms | **Passed** |
| `TC-22` | Response comparison | Live API | HTTP 200 on `POST /api/compare`; 2/2 techniques succeeded (`zero-shot`: 777 ms, `role-based`: 1,100 ms) | 2,128 ms | **Passed** |
| `TC-23` | History persistence UI | Manual UI | Code-audited `localStorage` persistence + unit-tested corrupt-JSON recovery (`parseSafeStorageValue`), date/technique/model/category/favorite filters; awaiting live browser click-through (no headless browser in container) | — | **Pending (Manual)** |
| `TC-24` | Export functionality | Automated | RFC-4180 CSV escaping, spreadsheet formula neutralization (`=`, `+`, `-`, `@`), and download filename sanitization verified in Vitest (`recordsToCsv`, `toSafeExportFilename`) | < 5 ms | **Passed** |
| `TC-25` | Responsive UI (375/768/1440px) | Manual UI | Code-audited `overflow-x-hidden`, collapsible sidebar + `lg:hidden` Escape-dismissible mobile drawer, `overflow-x-auto` tables/code blocks, and `320px–1920px` responsive grids; awaiting visual browser inspection (no headless browser in container) | — | **Pending (Manual)** |

---

## 4. Live 20 Prompt Library Template Verification (`reports/live-templates-report.json`)

All 20 predefined templates in `prompts/prompt-library.json` were executed live against `POST /api/generate` (`gemini-3.5-flash-lite`) with their example inputs:

| Template ID | Title | Category | Technique | HTTP | Latency | Total Tokens | Status |
| :--- | :--- | :--- | :--- | ---: | ---: | ---: | :--- |
| `sum-01` | Article Summarization | Summarization | `zero-shot` | 200 | 1,409 ms | 334 | **Passed** |
| `sum-02` | Meeting Notes Summarization | Summarization | `role-based` | 200 | 1,228 ms | 394 | **Passed** |
| `sum-03` | Academic Text Summarization | Summarization | `step-by-step` | 200 | 1,469 ms | 689 | **Passed** |
| `sum-04` | Business Report Summarization | Summarization | `role-based` | 200 | 2,550 ms | 574 | **Passed** |
| `sum-05` | Bullet-Point Summarization | Summarization | `one-shot` | 200 | 1,511 ms | 403 | **Passed** |
| `trn-01` | English to Telugu Translation | Translation | `zero-shot` | 200 | 2,010 ms | 266 | **Passed** |
| `trn-02` | Telugu to English Translation | Translation | `zero-shot` | 200 | 3,256 ms | 202 | **Passed** |
| `trn-03` | English to Hindi Translation | Translation | `one-shot` | 200 | 889 ms | 217 | **Passed** |
| `trn-04` | Professional Email Translation | Translation | `role-based` | 200 | 1,923 ms | 440 | **Passed** |
| `trn-05` | Context-Aware Translation | Translation | `few-shot` | 200 | 1,525 ms | 317 | **Passed** |
| `cod-01` | Python Calculator | Code Generation | `role-based` | 200 | 3,079 ms | 1,164 | **Passed** |
| `cod-02` | JavaScript Form Validation | Code Generation | `zero-shot` | 200 | 3,438 ms | 1,163 | **Passed** |
| `cod-03` | SQL Query Generation | Code Generation | `step-by-step` | 200 | 2,141 ms | 743 | **Passed** |
| `cod-04` | Python Code Debugging | Code Generation | `step-by-step` | 200 | 2,505 ms | 787 | **Passed** |
| `cod-05` | REST API Generation | Code Generation | `role-based` | 200 | 4,262 ms | 1,355 | **Passed** |
| `qa-01` | General Knowledge Q&A | Question and Answer | `zero-shot` | 200 | 1,791 ms | 299 | **Passed** |
| `qa-02` | Technical Interview Questions | Question and Answer | `role-based` | 200 | 4,480 ms | 1,275 | **Passed** |
| `qa-03` | Academic Study Assistant | Question and Answer | `step-by-step` | 200 | 5,925 ms | 1,037 | **Passed** |
| `qa-04` | Programming Concept Explanation | Question and Answer | `few-shot` | 200 | 1,581 ms | 403 | **Passed** |
| `qa-05` | Structured JSON Question Answering | Question and Answer | `zero-shot` | 200 | 2,388 ms | 276 | **Passed** (`validJson: true`) |

---

## 5. Parameter Compatibility Verification

- **System Instruction + Temperature 0.0 + Top-P 0.9 + Max Output Tokens 120:** Verified live (`requestedModel: gemini-3.6-flash` → automatic failover to `gemini-3.5-flash-lite` on transient rate limit, `fallbackUsed: true`, 1,334 ms). Output matched exact required prefix `[SYS-VERIFIED]` with `outputTokens: 19` (well within the 120-token cap).
- **Gemini 4 Parameter Compliance:** Verified via Vitest that `temperature` and `topP` are omitted from Gemini 4 requests while preserved on Gemini 3.x fallback models.
- **Thinking Token Headroom:** Configured `defaultThinkingLevel: 'MINIMAL'` on Gemini 3.5/3.6 models and `+1536` `maxOutputTokens` headroom when thinking is explicitly enabled (`LOW`/`MEDIUM`/`HIGH`), preventing premature mid-sentence truncation.
