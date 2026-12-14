import { Injectable } from '@nestjs/common';

export interface TrackedEvent {
  name: string;
  userId?: string;
  properties?: Record<string, unknown>;
  at: string;
}

export abstract class AnalyticsStore {
  abstract record(event: TrackedEvent): void;
  abstract increment(counter: string, by?: number): void;
  abstract touchUser(userId: string, at: string): void;
  abstract counters(): Record<string, number>;
  abstract activeUsersSince(sinceMs: number): number;
}

@Injectable()
export class InMemoryAnalyticsStore extends AnalyticsStore {
  private readonly events: TrackedEvent[] = [];
  private readonly counterMap = new Map<string, number>();
  private readonly lastSeen = new Map<string, number>();

  record(event: TrackedEvent): void {
    this.events.push(event);
    if (this.events.length > 10_000) this.events.shift(); // keep memory bounded
  }

  increment(counter: string, by = 1): void {
    this.counterMap.set(counter, (this.counterMap.get(counter) ?? 0) + by);
  }

  touchUser(userId: string, at: string): void {
    this.lastSeen.set(userId, Date.parse(at));
  }

  counters(): Record<string, number> {
    return Object.fromEntries(this.counterMap);
  }

  activeUsersSince(sinceMs: number): number {
    return [...this.lastSeen.values()].filter((t) => t >= sinceMs).length;
  }
}
