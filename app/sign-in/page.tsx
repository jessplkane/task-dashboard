import { signInWithGoogle, startDemo } from './actions';
import { DemoButtons } from './_components/demo-buttons';
import { GoogleSignInButton } from './_components/google-sign-in-button';
import * as styles from './sign-in.css';

const ERRORS: Record<string, string> = {
  oauth: 'Google sign-in could not be started. Try again.',
  auth: 'Sign-in did not complete. Try again.',
  demo: 'The demo could not be started. Try again in a moment.',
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
      <section aria-labelledby="demo-heading" className={styles.demo}>
        <h2 id="demo-heading" className={styles.demoHeading}>
          No Google account?
        </h2>
        <p className={styles.demoText}>
          Get a private sandbox project with sample tasks and teammates. Choose your role in it. It
          is deleted after a day.
        </p>
        <form action={startDemo}>
          <DemoButtons />
        </form>
      </section>
    </main>
  );
}
