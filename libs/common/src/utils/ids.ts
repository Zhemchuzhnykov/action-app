import { randomUUID } from 'node:crypto';

/** New random id (UUID v4). A database would usually generate these. */
export const newId = (): string => randomUUID();

/** Current time as an ISO-8601 string (the format used on the wire). */
export const nowIso = (): string => new Date().toISOString();
