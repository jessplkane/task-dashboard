import { describe, expect, test } from 'vitest';
import { clientIp } from './client-ip';

const headers = (init: Record<string, string>) => new Headers(init);

describe('clientIp', () => {
  test('reads the address Netlify sets, IPv4 or IPv6', () => {
    expect(clientIp(headers({ 'x-nf-client-connection-ip': '203.0.113.7' }))).toBe('203.0.113.7');
    expect(clientIp(headers({ 'x-nf-client-connection-ip': ' 2001:db8::1 ' }))).toBe('2001:db8::1');
  });

  test('ignores x-forwarded-for, which the client can set', () => {
    expect(clientIp(headers({ 'x-forwarded-for': '203.0.113.7' }))).toBeNull();
  });

  test('is null when the header is absent or is not an IP address', () => {
    expect(clientIp(headers({}))).toBeNull();
    expect(clientIp(headers({ 'x-nf-client-connection-ip': 'not-an-ip' }))).toBeNull();
    expect(
      clientIp(headers({ 'x-nf-client-connection-ip': '203.0.113.7, 198.51.100.1' })),
    ).toBeNull();
  });
});
