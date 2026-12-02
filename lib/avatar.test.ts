import { describe, expect, test } from 'vitest';
import { AVATAR_TONES, avatarTone, initials } from './avatar';

describe('initials', () => {
  test('uses the first and last words of a display name', () => {
    expect(initials('Ada Lovelace')).toBe('AL');
    expect(initials('Grace Brewster Murray Hopper')).toBe('GH');
  });

  test('uses one letter for a single word', () => {
    expect(initials('Ada')).toBe('A');
  });

  test('splits an email local part on dots, underscores and hyphens', () => {
    expect(initials('ada.lovelace')).toBe('AL');
    expect(initials('ada_lovelace')).toBe('AL');
    expect(initials('mary-jane')).toBe('MJ');
  });

  test('ignores surrounding and repeated separators', () => {
    expect(initials('  ada   lovelace  ')).toBe('AL');
  });

  test('does not split a code point in half', () => {
    expect(initials('𐐨da 𐐨yron')).toBe('𐐀𐐀');
    expect(initials('😀 Smile')).toBe('😀S');
  });

  test('falls back to a placeholder for an empty name', () => {
    expect(initials('')).toBe('?');
    expect(initials(' .-_ ')).toBe('?');
  });
});

describe('avatarTone', () => {
  test('is stable for the same name, ignoring case and outer whitespace', () => {
    expect(avatarTone('Ada Lovelace')).toBe(avatarTone('  ada lovelace '));
  });

  test('always returns a known tone', () => {
    for (const name of ['', 'a', 'Ada Lovelace', '😀', 'x'.repeat(1000)]) {
      expect(AVATAR_TONES).toContain(avatarTone(name));
    }
  });

  test('spreads different names over more than one tone', () => {
    const tones = new Set(['Ada', 'Grace', 'Alan', 'Linus', 'Margaret', 'Dennis'].map(avatarTone));
    expect(tones.size).toBeGreaterThan(1);
  });
});
