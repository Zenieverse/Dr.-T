declare module '@devvit/web/server' {
  import type express from 'express';
  import type { DevvitRedditApiLike, DevvitContextLike } from './devvitEntry';
  import type { DevvitRedisLike } from './storage';

  export const redis: DevvitRedisLike;
  export const reddit: DevvitRedditApiLike;
  export const context: DevvitContextLike;
  export const settings: {
    get<T = unknown>(name: string): Promise<T | undefined>;
  };
  export function getServerPort(): number;
  export function createServer(app: express.Application): {
    listen(port: number, cb?: () => void): void;
  };
}

declare module '@devvit/web/client' {
  export function requestExpandedMode(
    event: MouseEvent,
    entry?: string,
    options?: { title?: string }
  ): void;
  export function exitExpandedMode(event: MouseEvent): void;
  export function getWebViewMode(): 'inline' | 'expanded';
}
