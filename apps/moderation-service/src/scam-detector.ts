/**
 * Automatic scam/spam scoring. Rules first, as the architecture document
 * suggests; a trained model can replace RuleBasedScamDetector later.
 */
import { Injectable } from '@nestjs/common';

export interface ScamAnalysis {
  /** 0 = clean, 1 = almost certainly a scam. */
  score: number;
  flags: string[];
}

export abstract class ScamDetector {
  abstract analyze(text: string, payAmount?: number): ScamAnalysis;
}

const RULES: Array<{ flag: string; weight: number; pattern: RegExp }> = [
  {
    flag: 'asks-for-money',
    weight: 0.5,
    pattern:
      /(registration|casting|application|portfolio|audition)\s+fee|pay\s+(a|the)?\s*(fee|deposit)|prepay|send\s+(money|payment)|передоплат|внесок/i,
  },
  { flag: 'crypto-payment', weight: 0.3, pattern: /crypto|bitcoin|\bbtc\b|usdt/i },
  { flag: 'off-platform-contact', weight: 0.15, pattern: /(whatsapp|telegram|dm)\s+only/i },
  { flag: 'link-shortener', weight: 0.15, pattern: /bit\.ly|tinyurl|goo\.gl/i },
  { flag: 'spammy-formatting', weight: 0.1, pattern: /!!!|\$\$\$|URGENT/ },
];

@Injectable()
export class RuleBasedScamDetector extends ScamDetector {
  analyze(text: string, payAmount?: number): ScamAnalysis {
    const flags = RULES.filter((r) => r.pattern.test(text)).map((r) => r.flag);
    let score = RULES.filter((r) => flags.includes(r.flag)).reduce((s, r) => s + r.weight, 0);
    if (payAmount !== undefined && payAmount > 10_000) {
      flags.push('unrealistic-pay');
      score += 0.2;
    }
    return { score: Math.min(1, Math.round(score * 100) / 100), flags };
  }
}
