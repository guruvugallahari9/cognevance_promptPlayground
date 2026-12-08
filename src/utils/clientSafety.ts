const CLIENT_SENSITIVE_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: 'Possible API key (AIza...)', regex: /\bAIza[0-9A-Za-z\-_]{20,}\b/ },
  { label: 'Possible secret token (sk-... / ghp_...)', regex: /\b(sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,})\b/ },
  { label: 'Possible email address', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/ },
  { label: 'Possible SSN / ID pattern', regex: /\b\d{3}-\d{2}-\d{4}\b/ },
  { label: 'Possible private key block', regex: /-----BEGIN\s+(RSA\s+|EC\s+|OPENSSH\s+)?PRIVATE\s+KEY-----/ },
];

export function detectClientSensitivePatterns(text: string): string[] {
  if (!text.trim()) return [];
  const hits: string[] = [];
  for (const item of CLIENT_SENSITIVE_PATTERNS) {
    if (item.regex.test(text)) {
      hits.push(item.label);
    }
  }
  return hits;
}
