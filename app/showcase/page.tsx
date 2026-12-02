import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { AVATAR_TONES } from '../../lib/avatar';
import { showcaseEnabled } from '../../lib/showcase';
import { Avatar } from '../../components/ui/avatar';
import { Badge } from '../../components/ui/badge';
import { Button, IconButton } from '../../components/ui/button';
import { Select } from '../../components/ui/select';
import { TextInput } from '../../components/ui/text-input';
import { Textarea } from '../../components/ui/textarea';
import { Toast } from '../../components/ui/toast';
import { DialogDemo, MenuDemo, ToastDemo } from './_components/interactive-demos';
import * as styles from './showcase.css';

export const metadata = { title: 'Design system showcase' };

const BUTTON_VARIANTS = ['primary', 'secondary', 'ghost', 'danger'] as const;

function CloseIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <path d="M5 5l10 10M15 5L5 15" />
    </svg>
  );
}

/**
 * Renders every primitive in every variant, for visual and automated checks. It follows the
 * system colour scheme like the rest of the app, so check both themes with the OS setting
 * or Playwright's `emulateMedia`.
 */
export default async function ShowcasePage() {
  await connection();
  if (!showcaseEnabled()) notFound();

  return (
    <main className={styles.page}>
      <h1>Design system showcase</h1>

      <section className={styles.section} aria-labelledby="buttons">
        <h2 id="buttons">Button</h2>
        {(['md', 'sm'] as const).map((size) => (
          <div key={size} className={styles.row}>
            {BUTTON_VARIANTS.map((variant) => (
              <Button key={variant} variant={variant} size={size}>
                {variant} {size}
              </Button>
            ))}
            <Button size={size} disabled>
              disabled {size}
            </Button>
            <Button size={size} loading>
              Saving…
            </Button>
          </div>
        ))}
      </section>

      <section className={styles.section} aria-labelledby="icon-buttons">
        <h2 id="icon-buttons">IconButton</h2>
        {(['md', 'sm'] as const).map((size) => (
          <div key={size} className={styles.row}>
            {BUTTON_VARIANTS.map((variant) => (
              <IconButton
                key={variant}
                label={`Close, ${variant} ${size}`}
                variant={variant}
                size={size}
              >
                <CloseIcon />
              </IconButton>
            ))}
          </div>
        ))}
      </section>

      <section className={styles.section} aria-labelledby="fields">
        <h2 id="fields">TextInput, Textarea and Select</h2>
        <div className={styles.fields}>
          <TextInput label="Title" placeholder="What needs doing?" />
          <TextInput label="Title (small)" size="sm" defaultValue="Write the brief" />
          <TextInput label="Email" type="email" hint="Exact address, as the Member signed up." />
          <TextInput label="Project name" defaultValue="" error="Enter a name." />
          <TextInput label="Disabled" defaultValue="Read only for now" disabled />
          <Textarea label="Description" hint="Plain text." />
          <Textarea label="Notes" defaultValue="Too long" error="Keep it under 500 characters." />
          <Select label="Priority" defaultValue="medium">
            <option value="none">None</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </Select>
          <Select label="Status (small)" size="sm" error="Pick a column.">
            <option value="todo">To do</option>
            <option value="progress">In progress</option>
            <option value="done">Done</option>
          </Select>
          <Select label="Assignee" disabled>
            <option>Unassigned</option>
          </Select>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="badges">
        <h2 id="badges">Badge</h2>
        <div className={styles.row}>
          <Badge tone="neutral">None</Badge>
          <Badge tone="low">Low</Badge>
          <Badge tone="medium">Medium</Badge>
          <Badge tone="high">High</Badge>
          <Badge tone="overdue">Overdue</Badge>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="avatars">
        <h2 id="avatars">Avatar</h2>
        <div className={styles.row}>
          {AVATAR_TONES.map((tone) => (
            <Avatar key={tone} name={`Person ${tone}`} tone={tone} />
          ))}
        </div>
        <div className={styles.row}>
          <Avatar name="Ada Lovelace" size="sm" />
          <Avatar name="Grace Hopper" size="md" />
          <Avatar name="alan.turing" size="lg" />
        </div>
      </section>

      <section className={styles.section} aria-labelledby="dialog">
        <h2 id="dialog">Dialog</h2>
        <div className={styles.row}>
          <DialogDemo />
        </div>
      </section>

      <section className={styles.section} aria-labelledby="menu">
        <h2 id="menu">Menu</h2>
        <MenuDemo />
      </section>

      <section className={styles.section} aria-labelledby="toast">
        <h2 id="toast">Toast</h2>
        <Toast tone="error">Could not save the task. Try again.</Toast>
        <Toast tone="info">Task moved to Done.</Toast>
        <ToastDemo />
      </section>
    </main>
  );
}
