import * as styles from '../../_components/status-message.css';

export default function Loading() {
  return (
    <p role="status" className={styles.muted}>
      Loading project…
    </p>
  );
}
