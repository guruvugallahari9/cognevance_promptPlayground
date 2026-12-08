import { Award, Building2, Code2, GraduationCap, ShieldCheck, Target } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo.tsx';

export function AboutPage() {
  return (
    <div className="space-y-6 max-w-5xl">
      {/* Brand Lockup & Executive Summary */}
      <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-6 sm:p-7 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <BrandLogo size="lg" showTagline />
          <div className="text-xs text-[#64748B] dark:text-slate-400 sm:text-right">
            <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              Level 1 – Prompt Engineering &amp; Generative AI
            </p>
            <p className="font-mono text-[#4F46E5] dark:text-[#818CF8]">
              github.com/cognevance_promptPlayground
            </p>
          </div>
        </div>
        <p className="text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
          <strong className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            PromptLab AI – Prompt Engineering Playground
          </strong>{' '}
          is a production-ready full-stack AI engineering platform developed for{' '}
          <strong className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            Cognevance Technologies
          </strong>{' '}
          by <strong className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">Guruvu Galla Hari</strong>{' '}
          (BCA Honours). It demonstrates real Google Gemini API integration, structured prompt engineering techniques, controlled side-by-side response comparisons, automated validation &amp; security guardrails, and honest execution telemetry.
        </p>
      </div>

      {/* Developer & Organization Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-6 shadow-2xs space-y-4">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-[#4F46E5] dark:text-[#818CF8]" />
            <h2 className="font-display font-semibold text-base text-[#0F172A] dark:text-[#F8FAFC]">
              Developer Profile
            </h2>
          </div>
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs text-[#64748B] dark:text-slate-400">Developer</dt>
              <dd className="mt-0.5 font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                Guruvu Galla Hari
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#64748B] dark:text-slate-400">Education</dt>
              <dd className="mt-0.5 font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                BCA Honours
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#64748B] dark:text-slate-400">Domain Focus</dt>
              <dd className="mt-0.5 font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                Prompt Engineering &amp; Generative AI
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#64748B] dark:text-slate-400">Repository</dt>
              <dd className="mt-0.5 font-mono text-xs text-[#4F46E5] dark:text-[#818CF8]">
                cognevance_promptPlayground
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-6 shadow-2xs space-y-4">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#7C3AED] dark:text-[#A78BFA]" />
            <h2 className="font-display font-semibold text-base text-[#0F172A] dark:text-[#F8FAFC]">
              Organization Acknowledgement
            </h2>
          </div>
          <p className="text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
            Built as part of the <strong className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">Cognevance Technologies</strong> Generative AI &amp; Prompt Engineering program (Project Level 1 – Easy), elevating the deliverable with full-stack Express security, automated Vitest/Supertest QA coverage, live Gemini model fallback resilience, and enterprise SaaS UX.
          </p>
        </div>
      </div>

      {/* Objectives & Tech Stack */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-6 space-y-3 shadow-2xs">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-[#4F46E5] dark:text-[#818CF8]" />
            <h2 className="font-display font-semibold text-base text-[#0F172A] dark:text-[#F8FAFC]">
              Project Objectives
            </h2>
          </div>
          <ul className="space-y-2 text-sm text-[#64748B] dark:text-slate-300 list-disc pl-4">
            <li>Demonstrate real full-stack LLM integration with server-side secret protection.</li>
            <li>Provide hands-on experimentation with Zero-Shot, One-Shot, Few-Shot, Role-Based, and Step-by-Step prompting.</li>
            <li>Enable structured side-by-side comparison with model fairness visibility and evidence-backed prompt evaluation.</li>
            <li>Deliver 20 live-verified prompt templates and 25 structured test cases across validation, guardrails, and API behavior.</li>
            <li>Apply Responsible AI safeguards and transparent usage telemetry without fabricated metrics.</li>
          </ul>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-6 space-y-3 shadow-2xs">
          <div className="flex items-center gap-2">
            <Code2 className="w-4 h-4 text-[#7C3AED] dark:text-[#A78BFA]" />
            <h2 className="font-display font-semibold text-base text-[#0F172A] dark:text-[#F8FAFC]">
              Technology Stack
            </h2>
          </div>
          <ul className="space-y-2 text-sm text-[#64748B] dark:text-slate-300 list-disc pl-4">
            <li>Frontend: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React, Recharts</li>
            <li>Backend: Node.js, Express.js, Helmet, Exact-Origin CORS, Dual-Tier Rate Limiting</li>
            <li>AI Integration: Google Gemini API via official <code className="font-mono text-xs">@google/genai</code> SDK</li>
            <li>Validation &amp; Testing: Zod, Vitest, Supertest</li>
            <li>Persistence: Browser <code className="font-mono text-xs">localStorage</code> for non-sensitive history and settings</li>
            <li>Deployment Targets: Google AI Studio, Vercel Serverless, Render Web Service</li>
          </ul>
        </div>
      </div>

      {/* Learning Outcomes & Responsible AI */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-6 space-y-3 shadow-2xs">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h2 className="font-display font-semibold text-base text-[#0F172A] dark:text-[#F8FAFC]">
              Key Learning Outcomes
            </h2>
          </div>
          <ul className="space-y-2 text-sm text-[#64748B] dark:text-slate-300 list-disc pl-4">
            <li>Designing model-aware parameter validation and prompt builders for modern Gemini models.</li>
            <li>Implementing resilient API communication with timeouts, bounded backoff, automatic model fallback, and structured JSON errors.</li>
            <li>Evaluating how prompting strategies impact latency, token consumption, formatting fidelity, and clarity.</li>
            <li>Combining automated unit and Supertest API integration suites with structured manual UI QA checks.</li>
          </ul>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-6 space-y-3 shadow-2xs">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#4F46E5] dark:text-[#818CF8]" />
            <h2 className="font-display font-semibold text-base text-[#0F172A] dark:text-[#F8FAFC]">
              Responsible AI Commitment
            </h2>
          </div>
          <ul className="space-y-2 text-sm text-[#64748B] dark:text-slate-300 list-disc pl-4">
            <li>Server-only credential management — no API keys in client bundles or browser storage.</li>
            <li>Heuristic detection for prompt injection, unsafe content, and accidental PII/secret sharing.</li>
            <li>Transparent disclaimers acknowledging that heuristic guardrails cannot guarantee complete immunity and AI outputs require human verification.</li>
            <li>Clear labeling of illustrative educational examples, simulated Demo Mode responses, and automated AI-assisted assessments.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
