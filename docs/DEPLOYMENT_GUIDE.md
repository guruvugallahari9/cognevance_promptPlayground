# Deployment Guide — PromptLab AI

PromptLab AI is configured for three production runtimes without fragile filesystem assumptions:

1. **Google AI Studio Runtime** (`server.ts` on port `3000`)
2. **Vercel** (`vercel.json` + `api/index.ts` serverless Express handler)
3. **Render** (`render.yaml` full-stack Node.js web service)

> **Deployment Honesty Notice:** Production build, TypeScript compilation, Vercel serverless module import (`api/index.ts` → `server/app.ts` on Node 22), rewrite configuration, and local/AI Studio runtime execution have all been verified. External Vercel and Render live deployment URLs remain to be verified by the developer after pushing `cognevance_promptPlayground` to GitHub and configuring secrets in the target hosting dashboard.

---

## 1. Required Environment Variables

Configure these via your hosting platform's secure secrets/environment settings (never commit `.env` to Git):

| Variable | Required | Example / Notes |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | Yes | Server-side Google Gemini API key (never use `VITE_` prefix) |
| `GEMINI_MODEL` | Optional | Default `gemini-4-hydrogen` (or `gemini-3.6-flash` / `gemini-3.5-flash-lite`) |
| `GEMINI_FALLBACK_MODEL` | Optional | Default `gemini-3.6-flash` (used automatically on retryable 503/429 availability errors; chains to `gemini-3.5-flash-lite` and `gemini-3.5-flash`) |
| `PORT` | Optional | Default `3000` (Render sets automatically) |
| `NODE_ENV` | Production | Set to `production` |
| `ALLOWED_ORIGIN` | Recommended | Comma-separated exact production origin(s), e.g., `https://promptlab-ai.vercel.app` |
| `LLM_RATE_LIMIT_MAX` | Optional | Default `20` requests/min per IP on LLM generation endpoints (`POST /api/generate`, `/api/compare`, `/api/evaluate`) |

> **Strict Production CORS Policy:** In production (`NODE_ENV=production`), PromptLab AI only permits exact origins configured in `ALLOWED_ORIGIN`, `APP_URL`, `VERCEL_URL` (auto-provided by Vercel), or `RENDER_EXTERNAL_URL` (auto-provided by Render). Broad wildcard subdomain patterns (`*.vercel.app`, `*.onrender.com`) are intentionally blocked to prevent unauthorized cross-origin API calls from third-party deployments.

---

## 2. Deploying on Vercel

1. Push `cognevance_promptPlayground` to GitHub.
2. Import the repository in Vercel and select **Node.js 22.x** in Project Settings (required for native `.ts` module resolution from `api/index.ts` → `server/app.ts`).
3. Keep Build Command `npm run build` and Output Directory `dist`.
4. Add `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_FALLBACK_MODEL=gemini-3.6-flash`, `NODE_ENV=production`, and `ALLOWED_ORIGIN` (if using a custom domain) in **Project Settings → Environment Variables**.
5. Deploy. `vercel.json` is configured with:
   - `"functions": { "api/index.ts": { "maxDuration": 60 } }` so multi-technique `POST /api/compare` runs do not time out at Vercel's default 10s hobby limit.
   - Explicit `/api/(.*)` → `/api/index.ts` rewrite listed *before* the SPA catch-all.
   - Negative-lookahead SPA rewrite `/((?!api(?:/|$)|assets/|.*\\..*).*)` → `/index.html`, preventing `/api` rewrite loops, static asset 404s, and HTML fallback on API routes.

---

## 3. Deploying on Render

1. Push `cognevance_promptPlayground` to GitHub.
2. In Render, choose **New → Blueprint** (or Web Service) pointing to `render.yaml`.
3. Build Command: `npm install && npm run build`
4. Start Command: `npm run start` (`node server.ts` on Node 22)
5. Health Check Path: `/api/health`
6. Set `GEMINI_API_KEY`, `GEMINI_FALLBACK_MODEL=gemini-3.6-flash`, and `ALLOWED_ORIGIN` (if using a custom domain) in Render's Environment tab.

---

## 4. Post-Deployment Verification Checklist

- `GET https://<your-url>/api/health` returns HTTP `200` JSON with `"apiKeyConfigured": true`, `"defaultModel"`, and `"fallbackModel"`.
- `GET https://<your-url>/api/does-not-exist` returns HTTP `404` JSON (`ENDPOINT_NOT_FOUND`), never HTML.
- Refreshing the browser on the frontend loads cleanly without 404.
- Executing a real prompt in **Prompt Playground** returns a live Gemini response showing the actual generating model, latency, and token usage.

---

## 5. HTTP Error Troubleshooting

### HTTP 404 (Not Found)
- **Cause:** SPA rewrites intercepting `/api/*`, or requesting a deprecated/retired Gemini model ID (`gemini-1.5-*`, `gemini-2.0-*`, `gemini-2.5-*`).
- **Fix:** Confirm `vercel.json` preserves `/api/(.*)` before the negative-lookahead SPA rule and select one of the active models (`gemini-4-hydrogen`, `gemini-3.6-flash`, `gemini-3.5-flash-lite`, `gemini-3.5-flash`, `gemini-3.1-flash-lite`).

### HTTP 500 (Internal Server Error)
- **Cause:** Missing production build (`dist/`), Node runtime < 22 for native TypeScript imports, or unexpected server exception.
- **Fix:** Ensure Node.js 22 is active, run `npm run build`, and inspect server runtime logs.

### HTTP 429 (Too Many Requests)
- **Cause:** Exceeding PromptLab AI's Express rate limits (60 requests/min per IP on general `/api/*` routes or 20 requests/min per IP on LLM generation routes via `LLM_RATE_LIMIT_MAX`) or Google Gemini API per-minute quota.
- **Fix:** PromptLab AI spaces `POST /api/compare` calls sequentially and fails over across live fallback models automatically. Adjust `LLM_RATE_LIMIT_MAX` if higher trusted concurrency is required, or pause briefly if upstream Gemini quota is temporarily exhausted.

### HTTP 503 (Service Unavailable)
- **Cause:** `GEMINI_API_KEY` is missing on the server (`API_KEY_MISSING`), or upstream Gemini servers are experiencing high demand.
- **Fix:** Set `GEMINI_API_KEY` in hosting secrets and redeploy. For transient upstream 503 errors (such as high demand on `gemini-4-hydrogen`), automatic failover routes the request to `GEMINI_FALLBACK_MODEL` (`gemini-3.6-flash` → `gemini-3.5-flash-lite` → `gemini-3.5-flash`) and clearly displays which model generated the response.
