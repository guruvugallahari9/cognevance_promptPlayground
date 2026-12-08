import { Router } from 'express';
import {
  handleCompare,
  handleEvaluate,
  handleGenerate,
  handleGetComparisonExperiments,
  handleGetModels,
  handleGetTechniques,
  handleGetTemplateById,
  handleGetTemplates,
  handleGetTestCases,
  handleHealth,
} from '../controllers/apiController.ts';
import { createGenerationRateLimiter } from '../middleware/security.ts';

export function createApiRouter(options?: { generationRateLimitMax?: number }) {
  const router = Router();
  const llmLimiter = createGenerationRateLimiter(
    options?.generationRateLimitMax !== undefined
      ? { max: options.generationRateLimitMax }
      : undefined
  );

  router.get('/health', handleHealth);
  router.get('/models', handleGetModels);
  router.get('/templates', handleGetTemplates);
  router.get('/templates/:id', handleGetTemplateById);
  router.get('/techniques', handleGetTechniques);
  router.get('/comparison-experiments', handleGetComparisonExperiments);
  router.get('/test-cases', handleGetTestCases);
  router.post('/generate', llmLimiter, handleGenerate);
  router.post('/compare', llmLimiter, handleCompare);
  router.post('/evaluate', llmLimiter, handleEvaluate);

  return router;
}
