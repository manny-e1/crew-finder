export type ScamSignal = {
  code: 'UPFRONT_FEE' | 'OFF_PLATFORM_CONTACT';
  severity: 'high' | 'medium';
  excerpt: string;
};

const notRate = '(?!\\s*(?:per|a|\\/)\\s*(?:day|hour|week|month))';
const amount = `\\d[\\d,.]*\\s*(?:birr|etb)\\b${notRate}`;

const feeRules: RegExp[] = [
  /\b(?:registration|audition|application|processing)\s+fees?\b/i,
  /\bdeposit\b/i,
  /\bpay\s+to\s+apply\b/i,
  /\bsend\s+money\b/i,
  new RegExp(`\\b(?:pay|fees?|send)\\b[^.\\n]{0,30}?${amount}`, 'i'),
  new RegExp(`${amount}[^.\\n]{0,30}?\\b(?:pay|fees?|send)\\b`, 'i'),
  /\btelebirr\b/i,
  /\bCBE\b[^.\n]{0,30}?\d{6,}/i,
  /\d{6,}[^.\n]{0,30}?\bCBE\b/i,
  /ቅድመ ክፍያ/,
  /ክፍያ/,
  /ብር/,
  /መመዝገቢያ/,
];

const contactRules: RegExp[] = [
  /\+251[\s-]?[79](?:[\s-]?\d){8}/,
  /\b0[79](?:[\s-]?\d){8}\b/,
  /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i,
  /\bt\.me\//i,
  /\bwa\.me\//i,
  /\b(?:whatsapp|telegram|viber|imo)\b/i,
  /(?:^|\s)@[a-z0-9_]{3,}/i,
  /\b(?:dm me|call me|inbox me)\b/i,
];

function firstMatch(rules: RegExp[], content: string): string | null {
  for (const rule of rules) {
    const match = rule.exec(content);
    if (match) return match[0].trim().slice(0, 80);
  }
  return null;
}

export function scanPost({ title, text }: { title: string; text: string }): ScamSignal[] {
  const content = `${title ?? ''}\n${text ?? ''}`;
  const signals: ScamSignal[] = [];
  const fee = firstMatch(feeRules, content);
  if (fee) signals.push({ code: 'UPFRONT_FEE', severity: 'high', excerpt: fee });
  const contact = firstMatch(contactRules, content);
  if (contact) {
    signals.push({ code: 'OFF_PLATFORM_CONTACT', severity: 'medium', excerpt: contact });
  }
  return signals;
}
