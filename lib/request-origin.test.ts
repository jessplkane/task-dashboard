import { describe, expect, test } from 'vitest';
import { requestOrigin } from './request-origin';

const headers = (init: Record<string, string>) => new Headers(init);

describe('requestOrigin', () => {
  test('prefers the forwarded host and protocol over the Host header', () => {
    expect(
      requestOrigin(
        headers({
          host: 'internal.local:3000',
          'x-forwarded-host': 'task-dshbrd.netlify.app',
          'x-forwarded-proto': 'https',
        }),
      ),
    ).toBe('https://task-dshbrd.netlify.app');
  });

  test('falls back to Host, and to http when no protocol is forwarded', () => {
    expect(requestOrigin(headers({ host: '127.0.0.1:3000' }))).toBe('http://127.0.0.1:3000');
  });

  test('uses the first entry when a proxy chain appends several', () => {
    expect(
      requestOrigin(
        headers({
          host: 'internal.local',
          'x-forwarded-host': 'app.example.com, proxy.internal',
          'x-forwarded-proto': 'https, http',
        }),
      ),
    ).toBe('https://app.example.com');
  });

  test('throws when there is no host to build an origin from', () => {
    expect(() => requestOrigin(headers({}))).toThrow('Host');
  });
});
