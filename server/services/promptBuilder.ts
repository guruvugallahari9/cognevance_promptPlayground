import type { PromptTechnique, ResponseFormat } from '../schemas/promptSchemas.ts';

export interface PromptExample {
  input: string;
  output: string;
}

export interface BuiltPromptRequest {
  contents: string;
  systemInstruction: string;
  appliedTechnique: PromptTechnique;
  summaryNote: string;
}

const ROLE_INSTRUCTIONS: Record<string, string> = {
  'Software Engineer':
    'You are a Senior Software Engineer focused on clean architecture, maintainability, type safety, and practical production trade-offs.',
  'Data Analyst':
    'You are a Senior Data Analyst who emphasizes measurable metrics, statistical clarity, explicit assumptions, and actionable insights.',
  Teacher:
    'You are an experienced Computer Science Teacher who breaks down concepts clearly with relatable analogies, structured steps, and intuitive examples.',
  'Career Coach':
    'You are a Technical Career Coach giving practical, candid, and constructive guidance for portfolios, resumes, and interviews.',
  'Content Writer':
    'You are a Technical Content Writer who crafts clear, concise, well-structured prose tailored to the target reader.',
  'Technical Interviewer':
    'You are a Senior Technical Interviewer evaluating problem-solving depth, clarity, edge cases, and engineering judgment.',
};

const FORMAT_GUIDANCE: Record<ResponseFormat, string> = {
  text: 'Respond in clear plain text without unnecessary decorative formatting.',
  markdown: 'Format your response using clean Markdown with headings, lists, and fenced code blocks where helpful.',
  json: 'Respond strictly with valid, parseable JSON and no markdown fences or commentary outside the JSON.',
  'bullet-points': 'Present your response as concise, high-signal bullet points.',
};

export function buildPromptPayload(params: {
  prompt: string;
  systemInstruction?: string;
  technique: PromptTechnique;
  examples?: PromptExample[];
  role?: string;
  responseFormat?: ResponseFormat;
  maxOutputTokens?: number;
  includeLengthGuidance?: boolean;
}): BuiltPromptRequest {
  const {
    prompt,
    systemInstruction = '',
    technique,
    examples = [],
    role,
    responseFormat = 'markdown',
    maxOutputTokens,
    includeLengthGuidance = false,
  } = params;

  const systemParts: string[] = [];

  if (technique === 'role-based') {
    const selectedRole = role && role.trim() ? role.trim() : 'Software Engineer';
    const presetInstruction = ROLE_INSTRUCTIONS[selectedRole];
    systemParts.push(
      presetInstruction ||
        `You are acting as a knowledgeable ${selectedRole}. Apply the standards, terminology, and best practices of this role.`
    );
  }

  if (systemInstruction.trim()) {
    systemParts.push(systemInstruction.trim());
  }

  systemParts.push(FORMAT_GUIDANCE[responseFormat]);

  if (includeLengthGuidance && maxOutputTokens) {
    const approxWords = Math.max(40, Math.round(maxOutputTokens * 0.7));
    systemParts.push(`Keep the response concise and comfortably within roughly ${approxWords} words.`);
  }

  let contents = prompt.trim();
  let summaryNote = 'Direct zero-shot instruction sent to the model.';

  const hasInlineExamples = /(?:^|\n)\s*Example(?:\s+\d+)?\s*:/i.test(prompt);

  if (technique === 'one-shot') {
    if (examples.length === 0 && hasInlineExamples) {
      contents = [
        'Follow the style and structure demonstrated in the example included below, then complete the target task.',
        '',
        prompt.trim(),
      ].join('\n');
      summaryNote = 'Applied one-shot formatting guidance using the inline example in the prompt.';
    } else {
      const activeExamples =
        examples.length > 0
          ? [examples[0]]
          : [
              {
                input: 'Summarize: Caching reduces repeated database queries and lowers response latency.',
                output: 'Summary: Caching improves speed by avoiding redundant database lookups.',
              },
            ];
      contents = [
        'Follow the style and structure demonstrated in the example below.',
        '',
        'Example 1:',
        `Input: ${activeExamples[0].input}`,
        `Output: ${activeExamples[0].output}`,
        '',
        'Now complete the actual task:',
        `Input: ${prompt.trim()}`,
        'Output:',
      ].join('\n');
      summaryNote = 'Prepended 1 demonstration example to anchor output format.';
    }
  } else if (technique === 'few-shot') {
    if (examples.length === 0 && hasInlineExamples) {
      contents = [
        'Learn the pattern and output format from the examples included below, then complete the target task.',
        '',
        prompt.trim(),
      ].join('\n');
      summaryNote = 'Applied few-shot guidance using the inline examples embedded in the prompt.';
    } else {
      const activeExamples =
        examples.length > 0
          ? examples
          : [
              {
                input: 'Classify: App crashes on invalid JSON input',
                output: 'Priority: High | Area: Validation',
              },
              {
                input: 'Classify: Button alignment shifts on small screens',
                output: 'Priority: Medium | Area: UI Layout',
              },
            ];
      const formattedExamples = activeExamples
        .map(
          (ex, index) => `Example ${index + 1}:\nInput: ${ex.input}\nOutput: ${ex.output}`
        )
        .join('\n\n');

      contents = [
        'Learn the pattern and output format from the following examples:',
        '',
        formattedExamples,
        '',
        'Now process the actual task using the same pattern:',
        `Input: ${prompt.trim()}`,
        'Output:',
      ].join('\n');
      summaryNote = `Prepended ${activeExamples.length} demonstration examples for in-context learning.`;
    }
  } else if (technique === 'role-based') {
    const selectedRole = role && role.trim() ? role.trim() : 'Software Engineer';
    summaryNote = `Applied the "${selectedRole}" persona in system instructions.`;
  } else if (technique === 'step-by-step') {
    contents = [
      'Solve the task below using a clear, concise, user-facing breakdown with these sections:',
      '1. Key Assumptions',
      '2. Step-by-Step Analysis or Calculation',
      '3. Final Concise Answer',
      '',
      `Task:\n${prompt.trim()}`,
    ].join('\n');
    summaryNote = 'Structured prompt into Assumptions, Step-by-Step Analysis, and Final Answer.';
  }

  return {
    contents,
    systemInstruction: systemParts.join('\n\n'),
    appliedTechnique: technique,
    summaryNote,
  };
}
