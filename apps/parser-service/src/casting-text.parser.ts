/**
 * Extracts a structured casting card from free text. This rule-based version
 * (keywords + regular expressions) is good enough to wire the pipeline; the
 * abstract class lets you swap in an ML/LLM extractor later.
 */
import { Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { PayType, UserRole, type ParsedCastingCard } from '@app/contracts';
import { Normaliser } from './normaliser';

export abstract class CastingTextParser {
  abstract parse(text: string, sourceUrl?: string): ParsedCastingCard;
}

const ROLE_KEYWORDS: Array<[UserRole, RegExp]> = [
  [UserRole.SCREENWRITER, /screenwriter|scriptwriter|co-write|сценарист/i],
  [UserRole.DIRECTOR, /\bdirector\b|режисер|режиссер/i],
  [UserRole.PRODUCER, /producer|продюсер/i],
  [UserRole.CREW, /\bdop\b|camera|gaffer|sound|make-?up|grip|editor|crew|оператор|звук/i],
  [UserRole.ACTOR, /actor|actress|актор|акторк|актриса|актер/i],
];

@Injectable()
export class RuleBasedCastingTextParser extends CastingTextParser {
  constructor(private readonly normaliser: Normaliser) {
    super();
  }

  parse(text: string, sourceUrl?: string): ParsedCastingCard {
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const title = this.normaliser.cleanTitle(lines[0] ?? 'Untitled casting');
    const roleType = ROLE_KEYWORDS.find(([, re]) => re.test(text))?.[0] ?? UserRole.ACTOR;
    const { payType, payAmount } = this.parsePay(text);
    const location = this.normaliser.findCity(text);
    const deadline = this.normaliser.findDate(text);
    const requirements = lines
      .filter((l) => /^[-•*]/.test(l))
      .map((l) => l.replace(/^[-•*]\s*/, ''));
    const fingerprint = createHash('sha256')
      .update(this.normaliser.fingerprintKey(title, location, deadline, roleType))
      .digest('hex');

    return {
      title,
      description: text.slice(0, 5000),
      roleType,
      requirements,
      location,
      payType,
      payAmount,
      deadline,
      sourceUrl,
      fingerprint,
    };
  }

  private parsePay(text: string): { payType: PayType; payAmount?: number } {
    if (/unpaid|\btfp\b|без оплати|бесплатно|for free/i.test(text)) {
      return { payType: PayType.UNPAID };
    }
    if (/deferred/i.test(text)) {
      return { payType: PayType.DEFERRED };
    }
    const amount = text.match(/\$\s?(\d[\d,]*)/) ?? text.match(/(\d[\d,]*)\s?(?:usd|\$|uah|грн)/i);
    if (amount) {
      return { payType: PayType.PAID, payAmount: Number(amount[1].replace(/,/g, '')) };
    }
    if (/\bpaid\b|оплата|гонорар/i.test(text)) {
      return { payType: PayType.PAID };
    }
    return { payType: PayType.NEGOTIABLE };
  }
}
