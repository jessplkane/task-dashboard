import Link from 'next/link';
import * as styles from '../../_components/status-message.css';

export default function ProjectNotFound() {
  return (
    <div className={styles.message}>
      <h1>Project not found</h1>
      <p className={styles.muted}>It does not exist, or you are not a Member of it.</p>
      <Link href="/">Back to projects</Link>
    </div>
  );
}
