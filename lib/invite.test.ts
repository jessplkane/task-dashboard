import { describe, expect, test } from 'vitest';
import { inviteFailureFromCode, parseInviteEmail } from './invite';

describe('parseInviteEmail', () => {
  test('trims and lowercases', () => {
    expect(parseInviteEmail('  Erin@Example.COM \n')).toEqual({
      ok: true,
      email: 'erin@example.com',
    });
  });

  test('rejects a blank, whitespace-only or non-string value', () => {
    for (const value of ['', '   ', '\t\n', null, undefined, 42]) {
      expect(parseInviteEmail(value)).toEqual({ ok: false, error: 'Enter an email address.' });
    }
  });
});

describe('inviteFailureFromCode', () => {
  test('names the three errors invite_member raises', () => {
    expect(inviteFailureFromCode('TD001')).toBe('no-such-user');
    expect(inviteFailureFromCode('TD002')).toBe('already-member');
    expect(inviteFailureFromCode('42501')).toBe('not-a-member');
  });

  test('leaves any other error for the caller to treat as a failure', () => {
    expect(inviteFailureFromCode('08006')).toBeNull();
    expect(inviteFailureFromCode(undefined)).toBeNull();
  });
});
