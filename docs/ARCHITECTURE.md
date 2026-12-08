# System Architecture — PromptLab AI

## 1. High-Level Component Architecture

```mermaid
flowchart TB
    subgraph Client [Frontend SPA — React 19 + TypeScript + Vite]
        UI[11 Workspace Views<br/>Dashboard · Playground · Techniques · Library<br/>Compare · History · Testing · Analytics · Docs · Settings · About]
        CS[Client Safety Preview<br/>PII / Secret Pattern Detector]
        EXP[Export Engine<br/>RFC-4180 CSV · JSON · Markdown]
        LS[(Browser localStorage<br/>Non-sensitive History & Preferences)]
        UI --> CS
        UI --> EXP
        UI <--> LS
    end

    subgraph Server [Backend API — Express.js + TypeScript]
        MW[Security Middleware<br/>Request ID · Helmet · CORS · 100KB Limit · Rate Limit]
        VAL[Zod Validation Schemas<br/>generate · compare · evaluate]
        SAFE[Responsible AI Guardrails<br/>Injection · Unsafe · PII Scanner]
        PB[Prompt Builder<br/>Zero / One / Few-Shot · Role · Step-by-Step]
        GEM[Gemini Service<br/>@google/genai · Timeout · Exponential Backoff]
        DATA[Serverless-Safe JSON Data Loader<br/>20 Templates · 5 Techniques · 25 Tests]
        ERR[Centralized JSON Error Handler]

        MW --> VAL --> SAFE --> PB --> GEM
        MW --> DATA
        VAL -.-> ERR
        SAFE -.-> ERR
        GEM -.-> ERR
    end

    UI -->|fetch /api/* JSON| MW
    GEM -->|process.env.GEMINI_API_KEY| GAPI[(Google Gemini API)]
```

## 2. Prompt Execution Sequence

```mermaid
sequenceDiagram
    actor User
    participant Browser as React Playground
    participant Express as Express /api/generate
    participant Safety as Safety & Zod Validator
    participant Gemini as @google/genai Service
    participant API as Google Gemini API

    User->>Browser: Enter prompt, select technique & model, click Run
    Browser->>Express: POST /api/generate (JSON)
    Express->>Safety: Validate schema, model allowlist & guardrails
    alt Validation or Safety Failure
        Safety-->>Express: ApiError / ZodError (HTTP 400)
        Express-->>Browser: Structured JSON error
    else Valid Request
        Safety->>Gemini: Build technique payload & model-specific config
        Gemini->>API: ai.models.generateContent(...) with timeout & bounded retry
        API-->>Gemini: GenerateContentResponse + usageMetadata
        Gemini-->>Express: Normalized JSON (response, usage, latencyMs, requestId)
        Express-->>Browser: HTTP 200 JSON
        Browser->>Browser: Render Markdown & save non-sensitive record to localStorage
    end
```

## 3. Serverless & Full-Stack Compatibility
- **Development (`server.ts`):** Express binds to port `3000` and mounts Vite in middleware mode for unified `/api/*` and SPA serving.
- **Production Node / Render (`server.ts`):** Express serves static `dist/` assets with a non-`/api` SPA catch-all to `dist/index.html`.
- **Vercel Serverless (`api/index.ts` + `vercel.json`):** Rewrites `/api/(.*)` directly to `api/index.ts` and `/((?!api/).*)` to `/index.html`, eliminating rewrite loops and ensuring all JSON data imports are bundled via ESM JSON imports without brittle filesystem path assumptions.
