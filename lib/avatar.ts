export const AVATAR_TONES = ['blue', 'green', 'amber', 'rose', 'violet', 'teal'] as const;
export type AvatarTone = (typeof AVATAR_TONES)[number];

/**
 * One or two capital letters for a display name: the first letter of the first and last
 * words. A Profile's display name can fall back to an email's local part, so `.`, `_` and
 * `-` split words too. Counts code points, so an emoji or an astral letter is not cut in half.
 */
export function initials(name: string): string {
  const words = name.split(/[\s._-]+/).filter(Boolean);
  if (words.length === 0) return '?';
  const first = Array.from(words[0])[0];
  const last = words.length > 1 ? Array.from(words[words.length - 1])[0] : '';
  return (first + last).toLocaleUpperCase();
}

/** A stable tone for a name, so the same User has the same colour on every screen. */
export function avatarTone(name: string): AvatarTone {
  let hash = 0;
  for (const char of name.trim().toLowerCase()) {
    hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0;
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}
