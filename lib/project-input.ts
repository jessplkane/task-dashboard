// Mirrors the CHECK constraints on `projects` (name 1 to 100 characters after trimming,
// description up to 2000), so a user gets a field message instead of a database error.
// Postgres counts code points, so this does too.
export const PROJECT_NAME_MAX = 100;
export const PROJECT_DESCRIPTION_MAX = 2000;

export type ProjectInput = { name: string; description: string | null };
export type ProjectInputErrors = Partial<Record<'name' | 'description', string>>;

export type ParsedProjectInput =
  { ok: true; value: ProjectInput } | { ok: false; errors: ProjectInputErrors };

const length = (text: string) => Array.from(text).length;

/**
 * Validates a Project's name and description from form values. The name is trimmed. A blank
 * description becomes `null`, which is how the database stores "no description".
 */
export function parseProjectInput(name: unknown, description: unknown): ParsedProjectInput {
  const trimmedName = typeof name === 'string' ? name.trim() : '';
  const trimmedDescription = typeof description === 'string' ? description.trim() : '';
  const errors: ProjectInputErrors = {};

  if (trimmedName.length === 0) {
    errors.name = 'Enter a name.';
  } else if (length(trimmedName) > PROJECT_NAME_MAX) {
    errors.name = `Use ${PROJECT_NAME_MAX} characters or fewer.`;
  }
  if (length(trimmedDescription) > PROJECT_DESCRIPTION_MAX) {
    errors.description = `Use ${PROJECT_DESCRIPTION_MAX} characters or fewer.`;
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: { name: trimmedName, description: trimmedDescription || null },
  };
}
