# Prompt Comparison Report

**Executed:** 2026-12-08  
**API Endpoint:** `POST /api/compare` & `POST /api/evaluate`  
**Actual Generating Model:** `gemini-3.5-flash-lite` (live Google Gemini API, `Demo Mode` OFF)  
**Raw Evidence Artifact:** `reports/live-techniques-and-comparisons.json`

---

## 1. Purpose
This report records genuine side-by-side comparison experiments executed across all 5 predefined benchmarks (`prompts/comparison-experiments.json`) spanning Summarization, Translation (English → Telugu), Code Generation, Technical Q&A, and Structured JSON Extraction. All latencies, word counts, token counts, and observations below come directly from recorded live Gemini API responses.

---

## 2. Executive Summary of All 5 Comparison Experiments

| Experiment ID | Category | Techniques Compared | Total Latency | Status | Key Observation |
| :--- | :--- | :--- | ---: | :--- | :--- |
| `cmp-exp-01` | Summarization | Zero-Shot, Role-Based, Step-by-Step | 8,036 ms | **Passed (3/3)** | Zero-Shot produced the tightest stakeholder summary (66 words, 244 tokens); Step-by-Step added explicit reasoning scaffolding (150 words, 409 tokens) that exceeded the 100-word brief overall though its final section stayed concise. |
| `cmp-exp-02` | Translation (EN → TE) | Zero-Shot, One-Shot, Role-Based | 2,596 ms | **Passed (3/3)** | All three produced accurate, natural Telugu Unicode script (16–19 words). One-Shot matched the handbook register fastest (609 ms, 16 words) using the domain example; Role-Based added transliterated engineering terms like స్టెబిలిటీ / వ్యాలిడేట్. |
| `cmp-exp-03` | Code Generation | Zero-Shot, Role-Based, Step-by-Step | 12,630 ms | **Passed (3/3)** | All three wrote runnable Python 3.11+ `chunk_text()` functions validating `max_chars <= 0` and preserving whole words. Role-Based added pre-compiled regex and `typing.Final`; Step-by-Step was fastest (2,698 ms) and explicitly listed assumptions before the code. |
| `cmp-exp-04` | Technical Q&A | Zero-Shot, Few-Shot, Role-Based | 7,659 ms | **Passed (3/3)** | Few-Shot (with two HTTP status-code examples) produced an ultra-scannable 84-word summary in 1,177 ms (453 tokens) strictly matching the Core Difference / Client Handling template. Zero-Shot (461w) and Role-Based (509w) produced full guides with comparison tables and Python/TypeScript retry snippets. |
| `cmp-exp-05` | Structured JSON | Zero-Shot, One-Shot, Few-Shot | 3,156 ms | **Passed (3/3)** | All three returned identical, strictly valid JSON (`JSON.parse()` passed 3/3) containing all 4 requested keys (`project`, `organization`, `level`, `stack`). Zero-Shot used the fewest total tokens (153 vs. 215 and 236) because `responseMimeType: application/json` already enforced schema cleanliness. |

---

## 3. Detailed Per-Experiment Metrics & Observations

### Experiment 1 (`cmp-exp-01`): Summarization Technique Benchmark
- **Task:** Summarize an engineering backend migration update for product stakeholders in under 100 words.

| Technique | Model | Latency | Output Words | Total Tokens | Observation |
| :--- | :--- | ---: | ---: | ---: | :--- |
| `zero-shot` | `gemini-3.5-flash-lite` | 1,884 ms | 66 | 244 | Best balance of brevity and completeness; stayed well under the 100-word budget with clean bullet hierarchy. |
| `role-based` | `gemini-3.5-flash-lite` | 4,083 ms | 70 | 255 | Grouped points cleanly by Security/Reliability, Performance, and Next Steps with a brief conversational lead-in. |
| `step-by-step` | `gemini-3.5-flash-lite` | 1,568 ms | 150 | 409 | Fastest single call, but Assumptions + Step-by-Step sections increased total output length to 150 words (68% more tokens). |

- **Automated AI-Assisted Assessment (`POST /api/evaluate`, labeled not ground truth):** Executed live on `gemini-3.5-flash-lite` (4,630 ms, 1,149 tokens). Recommended `zero-shot` (Relevance 5/5, Clarity 5/5, Format 5/5), followed by `role-based` (5/4/4) and `step-by-step` (3/2/2) due to structural overhead for an executive summary.

### Experiment 2 (`cmp-exp-02`): English to Telugu Localization Comparison
- **Task:** Translate a server-side input validation guideline into natural Telugu for a university software engineering handbook.

| Technique | Model | Latency | Output Words | Total Tokens | Observation |
| :--- | :--- | ---: | ---: | ---: | :--- |
| `zero-shot` | `gemini-3.5-flash-lite` | 887 ms | 17 | 107 | Clean, natural Telugu with lowest token cost (107 tokens). |
| `one-shot` | `gemini-3.5-flash-lite` | 609 ms | 16 | 210 | Anchored by the handbook localization example; produced idiomatic Telugu (`పిలవడానికి ముందు`) with zero extraneous labels. |
| `role-based` | `gemini-3.5-flash-lite` | 598 ms | 19 | 141 | Fastest response (598 ms); kept software engineering loanwords explicit (`స్టెబిలిటీ`, `వ్యాలిడేట్`) appropriate for bilingual CS students. |

### Experiment 3 (`cmp-exp-03`): Code Generation Reliability Comparison
- **Task:** Write Python 3.11+ `chunk_text(text: str, max_chars: int) -> list[str]` splitting on word boundaries without cutting words and raising `ValueError` for `max_chars <= 0`.

| Technique | Model | Latency | Output Words | Total Tokens | Observation |
| :--- | :--- | ---: | ---: | ---: | :--- |
| `zero-shot` | `gemini-3.5-flash-lite` | 4,784 ms | 417 | 880 | Clean `.split()` implementation with explicit oversized-word and empty-input handling plus design notes. |
| `role-based` | `gemini-3.5-flash-lite` | 4,644 ms | 408 | 907 | Adopted Senior Software Engineer conventions: pre-compiled module-level regex (`typing.Final`), `.rstrip()`, and memory efficiency notes. |
| `step-by-step` | `gemini-3.5-flash-lite` | 2,698 ms | 427 | 922 | Fastest code response (2,698 ms); clearly separated Assumptions, 5-step algorithm outline, and clean final Python code. |

### Experiment 4 (`cmp-exp-04`): Technical Q&A Clarity Comparison
- **Task:** Explain HTTP 429 vs. HTTP 503 and how an AI client should handle each.

| Technique | Model | Latency | Output Words | Total Tokens | Observation |
| :--- | :--- | ---: | ---: | ---: | :--- |
| `zero-shot` | `gemini-3.5-flash-lite` | 2,835 ms | 461 | 961 | Comprehensive guide with comparison table, `Retry-After` guidance, exponential backoff + jitter, and Python snippet (near `maxOutputTokens: 900` limit). |
| `few-shot` | `gemini-3.5-flash-lite` | 1,177 ms | 84 | 453 | Tightly mirrored the two supplied HTTP 401/403 and 400/422 examples—53% fewer tokens and 2.4× faster than Zero-Shot with zero fluff. |
| `role-based` | `gemini-3.5-flash-lite` | 3,146 ms | 509 | 986 | Detailed engineering breakdown with TypeScript retry handler and circuit-breaking guidance. |

### Experiment 5 (`cmp-exp-05`): Structured JSON Extraction Comparison
- **Task:** Extract `project`, `organization`, `level`, and `stack` as strictly valid JSON.

| Technique | Model | Latency | Output Words | Total Tokens | Valid JSON | Observation |
| :--- | :--- | ---: | ---: | ---: | :--- | :--- |
| `zero-shot` | `gemini-3.5-flash-lite` | 1,022 ms | 19 | 153 | Yes | Most token-efficient when paired with `responseMimeType: application/json`. |
| `one-shot` | `gemini-3.5-flash-lite` | 1,156 ms | 19 | 215 | Yes | Identical clean JSON object; +62 input tokens for the single example. |
| `few-shot` | `gemini-3.5-flash-lite` | 476 ms | 19 | 236 | Yes | Fastest JSON return (476 ms); +83 tokens over Zero-Shot for 2 examples. |

---

## 4. Key Prompt Engineering Takeaways

1. **Few-Shot shines for strict format & length control:** In `cmp-exp-04`, two domain-relevant examples cut response length from ~460–509 words down to 84 highly scannable words and halved latency/tokens.
2. **Inline vs. unrelated examples matter:** During audit testing, supplying unrelated default few-shot examples contaminated non-classification tasks (`qa-04`, `cmp-exp-04`). Fixing `promptBuilder.ts` to preserve inline prompt examples and adding domain-aligned preset examples eliminated this failure mode completely.
3. **JSON Mode reduces example overhead:** With Gemini's native `responseMimeType: application/json`, Zero-Shot already achieved 100% schema adherence at the lowest token cost (`cmp-exp-05`).
4. **Step-by-Step is strongest for algorithmic/debugging tasks:** It added value in code generation (`cmp-exp-03`) and math (`TC-05`) by surfacing assumptions, but created unnecessary verbosity for brief executive summaries (`cmp-exp-01`).
