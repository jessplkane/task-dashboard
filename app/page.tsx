import { signOutAction } from './actions';
import { getOwnProfile, requireUser } from '../lib/data/session';

export default async function Page() {
  await requireUser();
  const profile = await getOwnProfile();

  return (
    <main>
      <h1>Task Dashboard</h1>
      <p>Signed in as {profile?.display_name ?? 'unknown'}.</p>
      <form action={signOutAction}>
        <button type="submit">Sign out</button>
      </form>
    </main>
  );
}
