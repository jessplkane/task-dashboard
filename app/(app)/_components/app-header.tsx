import Link from 'next/link';
import { Avatar } from '../../../components/ui/avatar';
import { SubmitButton } from '../../../components/ui/submit-button';
import { signOutAction } from '../../actions';
import * as styles from './app-shell.css';

export function AppHeader({ displayName }: { displayName: string }) {
  return (
    <header className={styles.header}>
      <Link href="/" className={styles.brand}>
        Task Dashboard
      </Link>
      <div className={styles.account}>
        <Avatar name={displayName} decorative />
        <span className={styles.accountName}>{displayName}</span>
        <form action={signOutAction}>
          <SubmitButton variant="secondary" size="sm">
            Sign out
          </SubmitButton>
        </form>
      </div>
    </header>
  );
}
