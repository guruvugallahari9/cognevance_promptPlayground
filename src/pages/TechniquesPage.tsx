import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  GitBranch,
  Layers,
  ListChecks,
  Sparkles,
  UserCheck,
  Zap,
} from 'lucide-react';
import type { PromptTechnique, TechniqueGuide } from '../types/index.ts';

interface TechniquesPageProps {
  techniques: TechniqueGuide[];
  onTryInPlayground: (guide: TechniqueGuide, selectedRole?: string) => void;
}

const TECHNIQUE_META: Record<
  PromptTechnique,
  {
    icon: typeof Zap;
    accentText: string;
    accentBg: string;
    expectedOutput: string;
    illustrativeOutput: string;
  }
> = {
  'zero-shot': {
    icon: Zap,
    accentText: 'text-[#4F46E5] dark:text-[#818CF8]',
    accentBg: 'bg-[#4F46E5]/10 dark:bg-[#818CF8]/15',
    expectedOutput:
      'Direct, concise completion driven strictly by the instruction and model pre-training without prior pattern demonstrations.',
    illustrativeOutput:
      'Sentiment: Positive\nKey Reason: The customer highlighted quick onboarding and clear documentation.',
  },
  'one-shot': {
    icon: Sparkles,
    accentText: 'text-[#7C3AED] dark:text-[#A78BFA]',
    accentBg: 'bg-[#7C3AED]/10 dark:bg-[#A78BFA]/15',
    expectedOutput:
      'Output closely mirrors the structure, key names, and formatting style established in the single provided input-output example.',
    illustrativeOutput:
      'Summary: Cloud migration cut p95 latency by 34%.\nAction Item: Monitor autoscaling thresholds during peak hours.',
  },
  'few-shot': {
    icon: Layers,
    accentText: 'text-emerald-700 dark:text-emerald-400',
    accentBg: 'bg-emerald-500/10 dark:bg-emerald-500/15',
    expectedOutput:
      'High format consistency and boundary classification accuracy learned across multiple representative input-output demonstrations.',
    illustrativeOutput:
      'Category: Billing\nPriority: High\nSuggested Next Step: Verify duplicate invoice ID and issue automated credit.',
  },
  'role-based': {
    icon: UserCheck,
    accentText: 'text-sky-700 dark:text-sky-400',
    accentBg: 'bg-sky-500/10 dark:bg-sky-500/15',
    expectedOutput:
      'Domain-specific terminology, structured recommendations, and tone calibrated to the assigned expert persona.',
    illustrativeOutput:
      'As a Software Engineer: Prefer parameterized queries, validate request payloads with Zod, and keep secrets strictly in server environment variables.',
  },
  'step-by-step': {
    icon: GitBranch,
    accentText: 'text-amber-700 dark:text-amber-400',
    accentBg: 'bg-amber-500/10 dark:bg-amber-500/15',
    expectedOutput:
      'Transparent structured breakdown separating explicit assumptions, ordered analytical steps, and a clearly demarcated final answer.',
    illustrativeOutput:
      'Assumptions: 1,000 requests/day at 450 tokens average.\nStep 1: Estimate daily token volume (450,000 tokens).\nStep 2: Apply rate limits and caching for repeated queries.\nFinal Answer: Enable response caching and set a 20 req/min burst ceiling.',
  },
};

export function TechniquesPage({ techniques, onTryInPlayground }: TechniquesPageProps) {
  const [selectedId, setSelectedId] = useState<string>(techniques[0]?.id || 'zero-shot');
  const [selectedRole, setSelectedRole] = useState<string>('Software Engineer');
  const [showIllustrativeOutput, setShowIllustrativeOutput] = useState<boolean>(true);

  const active = techniques.find((t) => t.id === selectedId) || techniques[0];

  if (!active) {
    return (
      <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-8 text-center text-sm text-[#64748B]">
        Loading prompt engineering techniques...
      </div>
    );
  }

  const activeMeta = TECHNIQUE_META[active.id];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
          Prompt Engineering Techniques
        </h1>
        <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
          Compare all five structured prompting techniques supported by PromptLab AI, inspect educational examples, and launch any pattern directly in the Playground.
        </p>
      </div>

      {/* Five Visually Distinct Educational Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {techniques.map((tech, index) => {
          const isActive = tech.id === active.id;
          const meta = TECHNIQUE_META[tech.id];
          const Icon = meta.icon;

          return (
            <div
              key={tech.id}
              onClick={() => setSelectedId(tech.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedId(tech.id);
                }
              }}
              role="button"
              tabIndex={0}
              aria-pressed={isActive}
              className={`rounded-xl border p-4 text-left transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                isActive
                  ? 'border-[#4F46E5] dark:border-[#818CF8] bg-white dark:bg-[#111827] ring-1 ring-[#4F46E5]/30 dark:ring-[#818CF8]/30 shadow-xs'
                  : 'border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] hover:border-slate-300 dark:hover:border-slate-600'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center ${meta.accentBg} ${meta.accentText}`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="font-mono text-[11px] font-medium text-[#64748B] dark:text-slate-400">
                    0{index + 1}
                  </span>
                </div>
                <div>
                  <h2 className="font-display font-semibold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
                    {tech.shortName}
                  </h2>
                  <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400 line-clamp-2 leading-relaxed">
                    {tech.definition}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#E2E8F0]/70 dark:border-[#253247]/70 text-[11px] font-medium">
                <span className={isActive ? 'text-[#4F46E5] dark:text-[#818CF8]' : 'text-[#64748B] dark:text-slate-400'}>
                  {isActive ? 'Inspecting' : 'View Guide'}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onTryInPlayground(tech, tech.id === 'role-based' ? selectedRole : undefined);
                  }}
                  className="inline-flex items-center gap-1 text-[#4F46E5] dark:text-[#818CF8] hover:underline"
                >
                  <span>Try</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Active Technique Detail Panel */}
      <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-6 space-y-6 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#E2E8F0] dark:border-[#253247]">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-medium text-[#4F46E5] dark:text-[#818CF8]">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Technique Deep Dive</span>
            </div>
            <h2 className="text-xl font-display font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {active.name}
            </h2>
            <p className="text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
              {active.definition}
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              onTryInPlayground(active, active.id === 'role-based' ? selectedRole : undefined)
            }
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] dark:bg-[#6366F1] dark:hover:bg-[#4F46E5] text-white text-sm font-medium shadow-xs transition-colors whitespace-nowrap shrink-0"
          >
            <span>Try in Playground</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Explanation & Interactive Educational Example */}
          <div className="lg:col-span-7 space-y-5">
            <div>
              <h3 className="text-sm font-display font-semibold text-[#0F172A] dark:text-[#F8FAFC] mb-1.5">
                How It Works
              </h3>
              <p className="text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
                {active.howItWorks}
              </p>
            </div>

            <div className="rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] p-4 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                <ListChecks className="w-3.5 h-3.5 text-[#4F46E5] dark:text-[#818CF8]" />
                <span>Expected Output Characteristics</span>
              </div>
              <p className="text-xs text-[#64748B] dark:text-slate-300 leading-relaxed">
                {activeMeta.expectedOutput}
              </p>
            </div>

            {active.personas && active.personas.length > 0 && (
              <div>
                <h3 className="text-sm font-display font-semibold text-[#0F172A] dark:text-[#F8FAFC] mb-2">
                  Built-In AI Personas (Select to pre-load in Playground)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {active.personas.map((persona) => {
                    const isPicked = selectedRole === persona.label;
                    return (
                      <button
                        key={persona.id}
                        type="button"
                        onClick={() => setSelectedRole(persona.label)}
                        className={`text-left p-3 rounded-lg border transition-colors ${
                          isPicked
                            ? 'border-[#4F46E5] dark:border-[#818CF8] bg-[#4F46E5]/5 dark:bg-[#818CF8]/10'
                            : 'border-[#E2E8F0] dark:border-[#253247] hover:bg-[#F8FAFC] dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                          <span>{persona.label}</span>
                          {isPicked && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#4F46E5] dark:text-[#818CF8]" />
                          )}
                        </div>
                        <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400 line-clamp-2">
                          {persona.instruction}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-display font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  Example Prompt Construction
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIllustrativeOutput((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4F46E5] dark:text-[#818CF8] hover:underline"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>
                    {showIllustrativeOutput
                      ? 'Hide Educational Example Output'
                      : 'Show Educational Example Output'}
                  </span>
                </button>
              </div>

              <div className="rounded-xl border border-[#E2E8F0] dark:border-[#253247] bg-[#F8FAFC] dark:bg-[#0B1120] p-4 space-y-3 text-xs font-mono">
                <div>
                  <span className="text-[#64748B] dark:text-slate-400 block mb-1">
                    System Instruction:
                  </span>
                  <p className="text-[#0F172A] dark:text-slate-200 whitespace-pre-wrap">
                    {active.systemInstruction}
                  </p>
                </div>

                {active.examples.length > 0 && (
                  <div className="pt-2.5 border-t border-[#E2E8F0] dark:border-[#253247] space-y-2">
                    <span className="text-[#64748B] dark:text-slate-400 block">
                      Demonstration Examples ({active.examples.length}):
                    </span>
                    {active.examples.map((ex, i) => (
                      <div key={i} className="space-y-0.5 text-[#0F172A] dark:text-slate-300">
                        <div>
                          <span className="text-[#4F46E5] dark:text-[#818CF8] font-medium">
                            Input {i + 1}:
                          </span>{' '}
                          {ex.input}
                        </div>
                        <div>
                          <span className="text-[#7C3AED] dark:text-[#A78BFA] font-medium">
                            Output {i + 1}:
                          </span>{' '}
                          {ex.output}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="pt-2.5 border-t border-[#E2E8F0] dark:border-[#253247]">
                  <span className="text-[#64748B] dark:text-slate-400 block mb-1">
                    Task Prompt:
                  </span>
                  <p className="text-[#0F172A] dark:text-slate-200 whitespace-pre-wrap">
                    {active.examplePrompt}
                  </p>
                </div>

                {showIllustrativeOutput && (
                  <div className="pt-2.5 border-t border-[#E2E8F0] dark:border-[#253247]">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <span className="font-sans text-[11px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-400">
                        Illustrative Educational Example — Not Live AI Output
                      </span>
                      <span className="font-sans text-[11px] text-[#64748B] dark:text-slate-400">
                        Click &ldquo;Try in Playground&rdquo; for real Gemini output
                      </span>
                    </div>
                    <p className="rounded-lg border border-[#E2E8F0] dark:border-[#253247] bg-white dark:bg-[#111827] p-3 text-[#0F172A] dark:text-slate-200 whitespace-pre-wrap">
                      {activeMeta.illustrativeOutput}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Reference Columns */}
          <div className="lg:col-span-5 space-y-5 lg:border-l lg:border-[#E2E8F0] lg:dark:border-[#253247] lg:pl-6">
            <div>
              <h3 className="text-sm font-display font-semibold text-[#0F172A] dark:text-[#F8FAFC] mb-2">
                Best-Fit Use Cases
              </h3>
              <ul className="space-y-1.5 text-sm text-[#64748B] dark:text-slate-300 list-disc pl-4">
                {active.useCases.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#253247]">
              <h3 className="text-sm font-display font-semibold text-emerald-700 dark:text-emerald-400 mb-2">
                Advantages
              </h3>
              <ul className="space-y-1.5 text-sm text-[#64748B] dark:text-slate-300 list-disc pl-4">
                {active.advantages.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#253247]">
              <h3 className="text-sm font-display font-semibold text-amber-700 dark:text-amber-400 mb-2">
                Limitations & Trade-offs
              </h3>
              <ul className="space-y-1.5 text-sm text-[#64748B] dark:text-slate-300 list-disc pl-4">
                {active.limitations.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
