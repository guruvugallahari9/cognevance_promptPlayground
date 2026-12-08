import { z } from 'zod';

export const PROMPT_TECHNIQUES = [
  'zero-shot',
  'one-shot',
  'few-shot',
  'role-based',
  'step-by-step',
] as const;

export type PromptTechnique = (typeof PROMPT_TECHNIQUES)[number];

export const RESPONSE_FORMATS = ['text', 'markdown', 'json', 'bullet-points'] as const;
export type ResponseFormat = (typeof RESPONSE_FORMATS)[number];

export const THINKING_LEVELS = ['MINIMAL', 'LOW', 'MEDIUM', 'HIGH', 'XHIGH'] as const;
export type ThinkingLevelName = (typeof THINKING_LEVELS)[number];

export const promptExampleSchema = z.object({
  input: z.string().trim().min(1, 'Example input cannot be empty').max(2000, 'Example input exceeds 2,000 characters'),
  output: z.string().trim().min(1, 'Example output cannot be empty').max(2000, 'Example output exceeds 2,000 characters'),
});

export const generateRequestSchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(1, 'Prompt cannot be empty.')
    .max(16000, 'Prompt exceeds the maximum allowed length of 16,000 characters.'),
  systemInstruction: z
    .string()
    .max(4000, 'System instructions cannot exceed 4,000 characters.')
    .optional()
    .default(''),
  technique: z.enum(PROMPT_TECHNIQUES).optional().default('zero-shot'),
  examples: z.array(promptExampleSchema).max(10, 'A maximum of 10 examples is allowed.').optional().default([]),
  role: z.string().max(120, 'Role name cannot exceed 120 characters.').optional(),
  model: z.string().trim().min(1).max(80).optional(),
  temperature: z
    .number()
    .min(0, 'Temperature must be between 0.0 and 2.0.')
    .max(2, 'Temperature must be between 0.0 and 2.0.')
    .optional(),
  maxOutputTokens: z
    .number()
    .int('Maximum output tokens must be a whole number.')
    .min(1, 'Maximum output tokens must be at least 1.')
    .max(8192, 'Maximum output tokens cannot exceed 8,192.')
    .optional(),
  topP: z
    .number()
    .min(0, 'Top-P must be between 0.0 and 1.0.')
    .max(1, 'Top-P must be between 0.0 and 1.0.')
    .optional(),
  thinkingLevel: z.enum(THINKING_LEVELS).optional(),
  responseFormat: z.enum(RESPONSE_FORMATS).optional().default('markdown'),
  demoMode: z.boolean().optional().default(false),
});

export type GenerateRequestInput = z.infer<typeof generateRequestSchema>;

export const compareRequestSchema = z.object({
  task: z
    .string()
    .trim()
    .min(1, 'Comparison task cannot be empty.')
    .max(12000, 'Comparison task exceeds 12,000 characters.'),
  systemInstruction: z.string().max(4000).optional().default(''),
  techniques: z
    .array(z.enum(PROMPT_TECHNIQUES))
    .min(2, 'Select at least 2 prompting techniques to compare.')
    .max(5, 'You can compare up to 5 techniques at once.'),
  examples: z.array(promptExampleSchema).max(6).optional().default([]),
  role: z.string().max(120).optional().default('Software Engineer'),
  model: z.string().trim().min(1).max(80).optional(),
  temperature: z.number().min(0).max(2).optional(),
  maxOutputTokens: z.number().int().min(1).max(8192).optional(),
  topP: z.number().min(0).max(1).optional(),
  thinkingLevel: z.enum(THINKING_LEVELS).optional(),
  responseFormat: z.enum(RESPONSE_FORMATS).optional().default('markdown'),
  demoMode: z.boolean().optional().default(false),
});

export type CompareRequestInput = z.infer<typeof compareRequestSchema>;

export const evaluateRequestSchema = z.object({
  task: z.string().trim().min(1, 'Task is required for evaluation.').max(8000),
  model: z.string().trim().min(1).max(80).optional(),
  demoMode: z.boolean().optional().default(false),
  results: z
    .array(
      z.object({
        technique: z.enum(PROMPT_TECHNIQUES),
        output: z.string().min(1).max(20000),
        latencyMs: z.number().nonnegative().optional(),
      })
    )
    .min(2, 'Provide at least 2 outputs to evaluate.')
    .max(5),
});

export type EvaluateRequestInput = z.infer<typeof evaluateRequestSchema>;
