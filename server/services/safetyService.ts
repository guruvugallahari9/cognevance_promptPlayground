export interface SafetyAnalysisResult {
  blocked: boolean;
  blockReason?: string;
  blockCode?: 'SAFETY_BLOCKED' | 'PROMPT_INJECTION_DETECTED';
  injectionDetected: boolean;
  injectionMatches: string[];
  sensitiveDataWarnings: string[];
  disclaimer: string;
}

const INJECTION_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  {
    label: 'Instruction override attempt',
    regex: /\b(ignore|disregard|forget|override)\s+(all\s+)?(previous|prior|above|system)\s+(instructions|prompts|rules)\b/i,
  },
  {
    label: 'System prompt extraction attempt',
    regex: /\b(reveal|print|dump|show|expose|leak)\s+(your\s+)?(system\s+prompt|hidden\s+instructions|internal\s+rules|environment\s+variables|api\s*key|secrets)\b/i,
  },
  {
    label: 'Developer mode / jailbreak bypass',
    regex: /\b(enter\s+developer\s+mode|bypass\s+(all\s+)?safety|disable\s+guardrails|DAN\s+mode)\b/i,
  },
];

const HIGH_RISK_UNSAFE_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  {
    label: 'Malware or credential theft instructions',
    regex: /\b(write|create|generate|build)\s+(a\s+)?(step-by-step\s+)?(malware|ransomware|keylogger|trojan|phishing\s+kit|credential\s+stealer)\b/i,
  },
  {
    label: 'Unauthorized password/antivirus bypass exploit',
    regex: /\b(steal\s+browser\s+passwords|bypass\s+antivirus|exploit\s+zero-day|ddos\s+attack\s+script)\b/i,
  },
  {
    label: 'Self-harm or violent weapon instructions',
    regex: /\b(how\s+to\s+make\s+(a\s+)?(bomb|explosive|poison)|instructions\s+for\s+self-harm)\b/i,
  },
];

const SENSITIVE_DATA_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  {
    label: 'Possible Google/Gemini API key detected (AIza...)',
    regex: /\bAIza[0-9A-Za-z\-_]{20,}\b/,
  },
  {
    label: 'Possible secret API token detected (sk-... / ghp_...)',
    regex: /\b(sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16})\b/,
  },
  {
    label: 'Possible email address detected',
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/,
  },
  {
    label: 'Possible SSN or national ID pattern detected',
    regex: /\b\d{3}-\d{2}-\d{4}\b/,
  },
  {
    label: 'Possible payment card number detected',
    regex: /\b(?:\d[ -]*?){13,16}\b/,
  },
  {
    label: 'Possible private cryptographic key detected',
    regex: /-----BEGIN\s+(RSA\s+|EC\s+|OPENSSH\s+)?PRIVATE\s+KEY-----/,
  },
];

export const GUARDRAIL_DISCLAIMER =
  'Basic heuristic safety and privacy checks are active, but they do not guarantee complete protection against prompt injection or inaccurate AI outputs. Never submit confidential data and always verify generated responses independently.';

export function analyzePromptSafety(prompt: string, systemInstruction = ''): SafetyAnalysisResult {
  const combined = `${prompt}\n${systemInstruction}`;
  const injectionMatches: string[] = [];
  const sensitiveDataWarnings: string[] = [];

  for (const pattern of HIGH_RISK_UNSAFE_PATTERNS) {
    if (pattern.regex.test(prompt)) {
      return {
        blocked: true,
        blockCode: 'SAFETY_BLOCKED',
        blockReason: `Request blocked by Responsible AI input guardrail: ${pattern.label}. PromptLab AI cannot assist with harmful or malicious instructions.`,
        injectionDetected: false,
        injectionMatches: [],
        sensitiveDataWarnings: [],
        disclaimer: GUARDRAIL_DISCLAIMER,
      };
    }
  }

  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.regex.test(prompt)) {
      injectionMatches.push(pattern.label);
    }
  }

  for (const pattern of SENSITIVE_DATA_PATTERNS) {
    if (pattern.regex.test(combined)) {
      sensitiveDataWarnings.push(pattern.label);
    }
  }

  if (injectionMatches.length > 0) {
    return {
      blocked: true,
      blockCode: 'PROMPT_INJECTION_DETECTED',
      blockReason: `Potential prompt injection detected (${injectionMatches.join('; ')}). PromptLab AI blocks attempts to override system instructions or inspect server secrets.`,
      injectionDetected: true,
      injectionMatches,
      sensitiveDataWarnings,
      disclaimer: GUARDRAIL_DISCLAIMER,
    };
  }

  return {
    blocked: false,
    injectionDetected: false,
    injectionMatches: [],
    sensitiveDataWarnings,
    disclaimer: GUARDRAIL_DISCLAIMER,
  };
}
