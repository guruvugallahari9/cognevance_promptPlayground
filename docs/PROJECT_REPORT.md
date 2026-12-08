# Project Report — PromptLab AI (Prompt Engineering Playground)

## 1. Project Metadata
- **Project Name:** PromptLab AI
- **Project Title:** Prompt Engineering Playground
- **Organization:** Cognevance Technologies
- **Domain:** Prompt Engineering & Generative AI
- **Level:** Level 1 – Easy
- **Developer:** Guruvu Galla Hari
- **Education:** BCA Honours
- **Repository:** `cognevance_promptPlayground`

## 2. Executive Summary
PromptLab AI is a full-stack Generative AI experimentation platform that pairs a responsive React + TypeScript + Tailwind CSS interface with a hardened Node.js + Express.js backend integrated with the Google Gemini API (`@google/genai`). Users can author and execute prompts across five core prompting techniques, reuse 20 curated prompt templates, benchmark techniques side by side, inspect real latency and token usage, validate guardrails across 25 test cases, and analyze recorded experiments with Recharts.

## 3. Problem Statement & Motivation
Prompt quality strongly influences LLM accuracy, formatting compliance, latency, and token cost. Beginners and developers frequently test ad hoc prompts without systematic comparisons, schema validation, rate limiting, or Responsible AI guardrails. PromptLab AI solves this by providing a reproducible, secure, full-stack engineering workbench.

## 4. Functional Scope Delivered
1. **11-View SaaS Workspace:** Dashboard, Prompt Playground, Prompt Techniques, Prompt Library, Compare Responses, Prompt History, Testing Lab, Analytics, Documentation, Settings, and About Project.
2. **Five Prompting Techniques:** Zero-Shot, One-Shot, Few-Shot, Role-Based (6 built-in personas + custom role), and Chain-of-Thought-Inspired Step-by-Step prompting.
3. **20 Predefined Prompt Templates:** Stored in `prompts/prompt-library.json` across Summarization (5), Translation (5), Code Generation (5), and Question & Answer (5).
4. **Comparison Lab:** 5 predefined benchmark experiments, side-by-side outputs, user scoring/observations, optional AI-assisted rubric assessment, and JSON/CSV/Markdown export.
5. **Testing Lab & Automated Suites:** 25 predefined test cases in `tests/test-cases.json`, plus automated Vitest unit tests and Supertest API integration tests.
6. **Real Telemetry & Honest Persistence:** Non-sensitive history and settings stored in browser `localStorage`; zero fabricated usage statistics or API cost estimates.

## 5. Architecture & Security Highlights
- `GEMINI_API_KEY` is read exclusively from server-side `process.env` and never exposed to client bundles or browser storage.
- Input payloads are validated with Zod schemas and capped at 100 KB.
- Rate limiting (`express-rate-limit`), Helmet headers, CORS controls, request timeouts, and bounded exponential backoff protect application availability.
- Heuristic prompt injection, unsafe input, and PII/credential scanners provide Responsible AI warnings while explicitly noting their boundaries.

## 6. Verification & Evidence Status
- **Automated Unit & Supertest Integration Tests:** Verified via `npm run test` (see `docs/TESTING_REPORT.md` for actual recorded pass/fail output).
- **Live Gemini API & Production URL Evidence:** Record live prompt execution logs, comparison observations, and deployed URL checks after configuring your production `GEMINI_API_KEY` and hosting target.
