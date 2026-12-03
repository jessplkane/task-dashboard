// Pure piece of the Demo Session: the role a visitor picks. `start_demo_session`
// (migration 20261203100000) takes it as `project_role`.

/** The role a visitor chooses in a Demo Session. The same words as `project_role`. */
export type DemoRole = 'owner' | 'member';

/** The role a sign-in form field names, or null for anything else, so a forged value starts nothing. */
export function parseDemoRole(value: unknown): DemoRole | null {
  return value === 'owner' || value === 'member' ? value : null;
}
