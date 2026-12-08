# API Documentation — PromptLab AI

Base URL (local development): `http://localhost:3000/api`  
All endpoints return `Content-Type: application/json` and include an `X-Request-Id` response header.

---

## 1. `GET /api/health`
Lightweight health probe. **Never invokes the Gemini LLM.**

**Response `200 OK`:**
```json
{
  "success": true,
  "status": "ok",
  "service": "PromptLab AI Backend",
  "apiKeyConfigured": true,
  "defaultModel": "gemini-4-hydrogen",
  "environment": "development",
  "uptimeSeconds": 42,
  "timestamp": "2026-12-07T20:00:00.000Z"
}
```

---

## 2. `GET /api/models`
Returns supported active Gemini models and model-specific parameter capabilities.

## 3. `GET /api/templates` & `GET /api/templates/:id`
- `GET /api/templates?category=Summarization&search=article` — Lists matching templates from `prompts/prompt-library.json`.
- `GET /api/templates/:id` — Returns a single template by ID or `404 TEMPLATE_NOT_FOUND`.

## 4. `GET /api/techniques`
Returns the 5 prompting technique definitions loaded from `prompts/*.json`.

## 5. `GET /api/comparison-experiments`
Returns the 5 predefined comparison benchmarks.

## 6. `GET /api/test-cases`
Returns the 25 structured Testing Lab cases from `tests/test-cases.json`.

---

## 7. `POST /api/generate`
Validates input, applies Responsible AI guardrails, builds the technique-specific prompt, and invokes Gemini server-side.

**Request Body:**
```json
{
  "prompt": "Summarize REST API rate limiting in 3 bullets.",
  "systemInstruction": "Be concise and accurate.",
  "technique": "zero-shot",
  "examples": [],
  "role": "Software Engineer",
  "model": "gemini-4-hydrogen",
  "temperature": 0.7,
  "maxOutputTokens": 1024,
  "topP": 0.95,
  "thinkingLevel": "LOW",
  "responseFormat": "markdown",
  "demoMode": false
}
```

**Response `200 OK`:**
```json
{
  "success": true,
  "requestId": "req_a1b2c3d4e5f6",
  "response": "...",
  "model": "gemini-4-hydrogen",
  "technique": "zero-shot",
  "usage": {
    "inputTokens": 42,
    "outputTokens": 98,
    "totalTokens": 140,
    "available": true
  },
  "latencyMs": 812,
  "timestamp": "2026-12-07T20:00:00.000Z",
  "isSimulated": false,
  "warnings": [],
  "appliedConfig": {
    "responseFormat": "markdown",
    "thinkingLevel": "LOW",
    "maxOutputTokens": 1024,
    "parameterNote": "..."
  },
  "disclaimer": "..."
}
```

---

## 8. `POST /api/compare`
Runs one task across 2 to 5 prompting techniques using the same model and generation parameters.

## 9. `POST /api/evaluate`
Performs an optional automated AI-assisted rubric evaluation across 2–5 candidate outputs. Responses always include `automatedAssessmentNotice` clarifying it is not verified ground truth.

---

## 10. Standardized Error Format
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Prompt cannot be empty."
  },
  "requestId": "req_a1b2c3d4e5f6",
  "timestamp": "2026-12-07T20:00:00.000Z"
}
```

Common error codes:
- `400 VALIDATION_ERROR` / `UNSUPPORTED_MODEL` / `SAFETY_BLOCKED` / `PROMPT_INJECTION_DETECTED`
- `401 INVALID_API_KEY`
- `404 ENDPOINT_NOT_FOUND` / `TEMPLATE_NOT_FOUND`
- `413 PAYLOAD_TOO_LARGE`
- `429 RATE_LIMIT_EXCEEDED` / `RATE_LIMITED`
- `503 API_KEY_MISSING` / `SERVICE_UNAVAILABLE`
- `504 REQUEST_TIMEOUT`
