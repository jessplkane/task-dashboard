import { describe, expect, test } from 'vitest';
import { guardRedirectQuery, withoutSignedInParam } from './guard-redirect-query';

const request = new URL('https://app.example.com/auth/callback?code=abc');

describe('guardRedirectQuery', () => {
  test('gives a query-less target its own query so the platform has nothing to copy onto it', () => {
    const guarded = guardRedirectQuery(new URL('https://app.example.com/'), request);
    expect(guarded.href).toBe('https://app.example.com/?signed-in=1');
    expect(guarded.searchParams.has('code')).toBe(false);
  });

  test('leaves a target that already has a query untouched', () => {
    const target = new URL('https://app.example.com/projects/x?tab=members');
    expect(guardRedirectQuery(target, request).href).toBe(target.href);
  });

  test('leaves the target clean when the request has no query to copy', () => {
    const target = new URL('https://app.example.com/');
    expect(guardRedirectQuery(target, new URL('https://app.example.com/sign-in')).href).toBe(
      'https://app.example.com/',
    );
  });

  test('does not mutate the target it was given', () => {
    const target = new URL('https://app.example.com/');
    guardRedirectQuery(target, request);
    expect(target.search).toBe('');
  });
});

describe('withoutSignedInParam', () => {
  test('removes the dummy query so the address bar is clean', () => {
    expect(withoutSignedInParam('https://app.example.com/?signed-in=1')).toBe('/');
  });

  test('keeps other query parameters and the hash', () => {
    expect(withoutSignedInParam('https://app.example.com/p?tab=m&signed-in=1#top')).toBe(
      '/p?tab=m#top',
    );
  });

  test('returns null when there is nothing to remove', () => {
    expect(withoutSignedInParam('https://app.example.com/p?tab=m')).toBeNull();
  });

  test('undoes what guardRedirectQuery adds', () => {
    const guarded = guardRedirectQuery(new URL('https://app.example.com/'), request);
    expect(withoutSignedInParam(guarded.href)).toBe('/');
  });
});
