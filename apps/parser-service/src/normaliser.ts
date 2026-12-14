/**
 * Normalisation: the same city or date written in different ways must become
 * one canonical value, otherwise search facets and de-duplication break.
 */
import { Injectable } from '@nestjs/common';

const CITY_SYNONYMS: Record<string, string[]> = {
  Kyiv: ['kyiv', 'kiev', 'київ', 'киев'],
  Lviv: ['lviv', 'lvov', 'львів', 'львов'],
  Odesa: ['odesa', 'odessa', 'одеса', 'одесса'],
  Kharkiv: ['kharkiv', 'kharkov', 'харків', 'харьков'],
  Dnipro: ['dnipro', 'dnepr', 'дніпро', 'днепр'],
  Warsaw: ['warsaw', 'warszawa', 'варшава'],
  Berlin: ['berlin', 'берлін', 'берлин'],
};

@Injectable()
export class Normaliser {
  /** Finds a known city anywhere in the text and returns its canonical name. */
  findCity(text: string): string | undefined {
    const lower = text.toLowerCase();
    return Object.entries(CITY_SYNONYMS).find(([, synonyms]) =>
      synonyms.some((s) => lower.includes(s)),
    )?.[0];
  }

  /** "2027-02-15" or "15.02.2027" or "15/02/2027" -> "2027-02-15". */
  findDate(text: string): string | undefined {
    const iso = text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
    if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
    const european = text.match(/\b(\d{1,2})[./](\d{1,2})[./](\d{4})\b/);
    if (european) {
      return `${european[3]}-${european[2].padStart(2, '0')}-${european[1].padStart(2, '0')}`;
    }
    return undefined;
  }

  /** Collapses whitespace and strips decoration characters from a title. */
  cleanTitle(line: string): string {
    return line
      .replace(/[#*_~`>|]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 120);
  }

  /** Key used for de-duplication: lowercase letters/digits only. */
  fingerprintKey(...parts: Array<string | undefined>): string {
    return parts.map((p) => (p ?? '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')).join('|');
  }
}
