import type { NextFunction, Request, Response } from 'express';
import {
  SUPPORTED_MODELS,
  getDefaultFallbackModelId,
  getDefaultModelId,
} from '../config/models.ts';
import {
  compareRequestSchema,
  evaluateRequestSchema,
  generateRequestSchema,
} from '../schemas/promptSchemas.ts';
import {
  comparisonExperiments,
  getTemplateById,
  getTemplates,
  predefinedTestCases,
  promptTechniques,
} from '../services/dataService.ts';
import { ApiError, generatePromptResponse } from '../services/geminiService.ts';

const serverStartedAt = Date.now();

export function handleHealth(_req: Request, res: Response) {
  const apiKeyConfigured = Boolean((process.env.GEMINI_API_KEY || '').trim());
  res.json({
    success: true,
    status: 'ok',
    service: 'PromptLab AI Backend',
    apiKeyConfigured,
    defaultModel: getDefaultModelId(),
    fallbackModel: getDefaultFallbackModelId(),
    environment: process.env.NODE_ENV || 'development',
    uptimeSeconds: Math.floor((Date.now() - serverStartedAt) / 1000),
    timestamp: new Date().toISOString(),
  });
}

export function handleGetModels(_req: Request, res: Response) {
  res.json({
    success: true,
    defaultModel: getDefaultModelId(),
    fallbackModel: getDefaultFallbackModelId(),
    models: SUPPORTED_MODELS,
    timestamp: new Date().toISOString(),
  });
}

export function handleGetTemplates(req: Request, res: Response) {
  const category = typeof req.query.category === 'string' ? req.query.category : undefined;
  const search = typeof req.query.search === 'string' ? req.query.search : undefined;
  const templates = getTemplates({ category, search });

  res.json({
    success: true,
    count: templates.length,
    templates,
    timestamp: new Date().toISOString(),
  });
}

export function handleGetTemplateById(req: Request, res: Response, next: NextFunction) {
  const id = String(req.params.id || '').trim();
  const template = getTemplateById(id);
  if (!template) {
    next(new ApiError(404, 'TEMPLATE_NOT_FOUND', `Prompt template "${id}" was not found.`));
    return;
  }

  res.json({
    success: true,
    template,
    timestamp: new Date().toISOString(),
  });
}

export function handleGetTechniques(_req: Request, res: Response) {
  res.json({
    success: true,
    count: promptTechniques.length,
    techniques: promptTechniques,
    timestamp: new Date().toISOString(),
  });
}

export function handleGetComparisonExperiments(_req: Request, res: Response) {
  res.json({
    success: true,
    count: comparisonExperiments.length,
    experiments: comparisonExperiments,
    timestamp: new Date().toISOString(),
  });
}

export function handleGetTestCases(_req: Request, res: Response) {
  res.json({
    success: true,
    count: predefinedTestCases.length,
    testCases: predefinedTestCases,
    timestamp: new Date().toISOString(),
  });
}

export async function handleGenerate(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = generateRequestSchema.parse(req.body);
    const result = await generatePromptResponse(parsed);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function handleCompare(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = compareRequestSchema.parse(req.body);
    const uniqueTechniques = Array.from(new Set(parsed.techniques));
    const startedAt = Date.now();

    const outcomes = [];

    for (let idx = 0; idx < uniqueTechniques.length; idx++) {
      const technique = uniqueTechniques[idx];
      if (idx > 0 && !parsed.demoMode) {
        await new Promise((resolve) => setTimeout(resolve, 250));
      }

      try {
        const result = await generatePromptResponse({
          prompt: parsed.task,
          systemInstruction: parsed.systemInstruction,
          technique,
          examples: parsed.examples,
          role: parsed.role,
          model: parsed.model,
          temperature: parsed.temperature,
          maxOutputTokens: parsed.maxOutputTokens,
          topP: parsed.topP,
          thinkingLevel: parsed.thinkingLevel,
          responseFormat: parsed.responseFormat,
          demoMode: parsed.demoMode,
        });

        outcomes.push({
          technique,
          success: true as const,
          response: result.response,
          outputLength: result.response.length,
          wordCount: result.response.split(/\s+/).filter(Boolean).length,
          latencyMs: result.latencyMs,
          usage: result.usage,
          model: result.model,
          requestedModel: result.requestedModel,
          fallbackUsed: result.fallbackUsed,
          fallbackReason: result.fallbackReason,
          isSimulated: result.isSimulated,
          warnings: result.warnings,
          requestId: result.requestId,
        });
      } catch (err) {
        const apiErr =
          err instanceof ApiError
            ? err
            : new ApiError(500, 'COMPARE_ITEM_FAILED', 'Comparison run failed.');
        // If the failure is an input validation, unsupported model, safety block, or missing API key, abort the whole comparison clearly
        if (
          apiErr.code === 'API_KEY_MISSING' ||
          apiErr.code === 'UNSUPPORTED_MODEL' ||
          apiErr.code === 'SAFETY_BLOCKED' ||
          apiErr.code === 'PROMPT_INJECTION_DETECTED' ||
          apiErr.code === 'INVALID_API_KEY'
        ) {
          throw apiErr;
        }

        outcomes.push({
          technique,
          success: false as const,
          error: {
            code: apiErr.code,
            message: apiErr.message,
          },
          outputLength: 0,
          wordCount: 0,
          latencyMs: 0,
          usage: { inputTokens: null, outputTokens: null, totalTokens: null, available: false },
          model: parsed.model || getDefaultModelId(),
          requestedModel: parsed.model || getDefaultModelId(),
          fallbackUsed: false,
          isSimulated: Boolean(parsed.demoMode),
          warnings: [],
        });
      }
    }

    const actualModels = Array.from(
      new Set(outcomes.filter((o) => o.success).map((o) => o.model))
    );

    res.status(200).json({
      success: true,
      requestId: res.locals.requestId,
      requestedModel: parsed.model || getDefaultModelId(),
      model: actualModels[0] || parsed.model || getDefaultModelId(),
      actualModels,
      fallbackUsed: outcomes.some((o) => o.fallbackUsed),
      totalLatencyMs: Math.max(1, Date.now() - startedAt),
      results: outcomes,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
}

export async function handleEvaluate(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = evaluateRequestSchema.parse(req.body);

    const evaluationPrompt = [
      'You are performing an automated comparative assessment of multiple prompt engineering outputs for the same task.',
      'Return strictly valid JSON with keys:',
      '- "summary": string (2-3 sentence overall comparison)',
      `- "recommendedTechnique": string (must be one of: ${parsed.results.map((r) => r.technique).join(', ')})`,
      '- "assessments": array of objects with keys "technique" (string, exact technique ID), "relevanceScore" (integer 1-5), "clarityScore" (integer 1-5), "formatScore" (integer 1-5), "strengths" (string), "weaknesses" (string)',
      '',
      `Original Task:\n${parsed.task}`,
      '',
      'Candidate Outputs:',
      ...parsed.results.map(
        (item) => `\n--- Technique: ${item.technique} ---\n${item.output.slice(0, 3500)}`
      ),
    ].join('\n');

    const result = await generatePromptResponse({
      prompt: evaluationPrompt,
      systemInstruction:
        'Act as an impartial automated prompt evaluator. Return strictly valid JSON with balanced, concise rubric scores.',
      technique: 'zero-shot',
      examples: [],
      model: parsed.model,
      responseFormat: 'json',
      maxOutputTokens: 1200,
      demoMode: parsed.demoMode,
    });

    let parsedEvaluation: unknown = null;
    try {
      const cleanedJson = result.response
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();
      parsedEvaluation = JSON.parse(cleanedJson);
    } catch {
      parsedEvaluation = { rawText: result.response };
    }

    res.status(200).json({
      success: true,
      requestId: result.requestId,
      model: result.model,
      requestedModel: result.requestedModel,
      fallbackUsed: result.fallbackUsed,
      fallbackReason: result.fallbackReason,
      latencyMs: result.latencyMs,
      usage: result.usage,
      isSimulated: result.isSimulated,
      automatedAssessmentNotice:
        'Automated AI-assisted assessment only — this is not verified ground truth and should be reviewed alongside human observations.',
      evaluation: parsedEvaluation,
      timestamp: result.timestamp,
    });
  } catch (error) {
    next(error);
  }
}
