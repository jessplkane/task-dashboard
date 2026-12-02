const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Whether a route segment can be a row id. Postgres rejects a malformed uuid with an error
 * rather than "no rows", so a guessed URL like `/projects/abc` is checked first and treated
 * as not found.
 */
export function isUuid(value: string): boolean {
  return UUID.test(value);
}
