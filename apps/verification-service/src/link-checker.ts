/**
 * Automatic checks of portfolio links. A production version would also fetch
 * the page and look for a one-time code the user placed in their bio, to
 * prove they own the account.
 */
import { Injectable } from '@nestjs/common';
import type { VerificationCheck } from '@app/contracts';

const TRUSTED_DOMAINS = [
  'imdb.com',
  'instagram.com',
  'facebook.com',
  'vimeo.com',
  'youtube.com',
  'linkedin.com',
  't.me',
];

@Injectable()
export class LinkChecker {
  check(links: string[]): VerificationCheck[] {
    return links.map((link) => {
      let url: URL;
      try {
        url = new URL(link);
      } catch {
        return { name: `link:${link}`, passed: false, details: 'Not a valid URL' };
      }
      const host = url.hostname.replace(/^www\./, '');
      const trusted = TRUSTED_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`));
      return {
        name: `link:${host}`,
        passed: url.protocol === 'https:' && trusted,
        details: trusted ? 'Known industry/social platform' : 'Unknown domain, needs a manual look',
      };
    });
  }
}
