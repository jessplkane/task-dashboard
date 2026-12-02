import { getOwnProfile, requireUser } from '../../lib/data/session';
import { AppHeader } from './_components/app-header';
import * as styles from './_components/app-shell.css';

/** The signed-in shell: header with the User's name, avatar and sign-out, around every app route. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  const profile = await getOwnProfile();

  return (
    <>
      <AppHeader displayName={profile?.display_name ?? 'Account'} />
      <main className={styles.main}>{children}</main>
    </>
  );
}
