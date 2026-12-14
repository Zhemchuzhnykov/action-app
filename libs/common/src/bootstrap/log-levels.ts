import type { LogLevel } from '@nestjs/common';

const ALL_LEVELS: LogLevel[] = ['fatal', 'error', 'warn', 'log', 'debug', 'verbose'];

/** LOG_LEVELS="error,warn,log" -> ['error','warn','log'] (default: fatal..log). */
export function resolveLogLevels(): LogLevel[] {
  const raw = process.env.LOG_LEVELS;
  if (!raw) return ['fatal', 'error', 'warn', 'log'];
  return raw
    .split(',')
    .map((l) => l.trim())
    .filter((l): l is LogLevel => (ALL_LEVELS as string[]).includes(l));
}
