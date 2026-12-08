import promptLibraryData from '../../prompts/prompt-library.json' with { type: 'json' };
import zeroShotData from '../../prompts/zero-shot.json' with { type: 'json' };
import oneShotData from '../../prompts/one-shot.json' with { type: 'json' };
import fewShotData from '../../prompts/few-shot.json' with { type: 'json' };
import roleBasedData from '../../prompts/role-based.json' with { type: 'json' };
import stepByStepData from '../../prompts/step-by-step.json' with { type: 'json' };
import comparisonExperimentsData from '../../prompts/comparison-experiments.json' with { type: 'json' };
import testCasesData from '../../tests/test-cases.json' with { type: 'json' };

export const promptTemplates = promptLibraryData;

export const promptTechniques = [
  zeroShotData,
  oneShotData,
  fewShotData,
  roleBasedData,
  stepByStepData,
];

export const comparisonExperiments = comparisonExperimentsData;

export const predefinedTestCases = testCasesData;

export function getTemplates(filters?: { category?: string; search?: string }) {
  let items = [...promptTemplates];

  if (filters?.category && filters.category !== 'All') {
    const target = filters.category.toLowerCase();
    items = items.filter((item) => item.category.toLowerCase() === target);
  }

  if (filters?.search && filters.search.trim()) {
    const query = filters.search.trim().toLowerCase();
    items = items.filter(
      (item) =>
        item.title.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.technique.toLowerCase().includes(query)
    );
  }

  return items;
}

export function getTemplateById(id: string) {
  return promptTemplates.find((item) => item.id === id) ?? null;
}
