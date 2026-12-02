import { signInWithGoogle } from './actions';
import { Button } from '../../components/ui/button';
import { GoogleSignInButton } from './_components/google-sign-in-button';
import * as styles from './sign-in.css';

const ERRORS: Record<string, string> = {
  oauth: 'Google sign-in could not be started. Try again.',
  auth: 'Sign-in did not complete. Try again.',
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;

  return (
    <main className={styles.main}>
      <h1>Task Dashboard</h1>
      {error && ERRORS[error] ? (
        <p role="alert" className={styles.error}>
          {ERRORS[error]}
        </p>
      ) : null}
      <form action={signInWithGoogle}>
        <input type="hidden" name="next" value={next ?? ''} />
        <GoogleSignInButton />
      </form>
      {/* Task 09 makes this start a Demo Session. */}
      <Button variant="secondary" disabled>
        Try the demo (coming soon)
      </Button>
    </main>
  );
}
