'use client';

import { useState } from 'react';
import { Button } from '../../../components/ui/button';
import { Dialog } from '../../../components/ui/dialog';
import { Menu } from '../../../components/ui/menu';
import { TextInput } from '../../../components/ui/text-input';
import { useToast } from '../../../components/ui/toast';
import * as styles from '../showcase.css';

function EllipsisIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <circle cx="4" cy="10" r="1.75" />
      <circle cx="10" cy="10" r="1.75" />
      <circle cx="16" cy="10" r="1.75" />
    </svg>
  );
}

export function DialogDemo() {
  const [open, setOpen] = useState(false);
  const toast = useToast();

  return (
    <>
      <Button onClick={() => setOpen(true)}>Open dialog</Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Rename project"
        description="Dialog is a native modal: focus stays inside and Escape closes it."
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => setOpen(false)}>Save</Button>
          </>
        }
      >
        <div className={styles.fields}>
          <TextInput label="Project name" defaultValue="Launch plan" />
          <Button
            variant="secondary"
            onClick={() => toast.show({ tone: 'error', message: 'Could not save the project.' })}
          >
            Simulate failure
          </Button>
        </div>
      </Dialog>
    </>
  );
}

export function MenuDemo() {
  const [chosen, setChosen] = useState('nothing yet');
  const items = [
    { id: 'todo', label: 'To do', onSelect: () => setChosen('To do') },
    { id: 'progress', label: 'In progress', onSelect: () => setChosen('In progress') },
    { id: 'done', label: 'Done', onSelect: () => setChosen('Done'), disabled: true },
    {
      id: 'delete',
      label: 'Delete task',
      onSelect: () => setChosen('Delete task'),
      destructive: true,
    },
  ];

  return (
    <>
      <div className={styles.row}>
        <Menu label="Move to" items={items}>
          Move to…
        </Menu>
        <Menu label="Task actions" items={items} iconOnly>
          <EllipsisIcon />
        </Menu>
      </div>
      <p className={styles.note} data-testid="menu-chosen">
        Chosen: {chosen}
      </p>
    </>
  );
}

export function ToastDemo() {
  const toast = useToast();

  return (
    <div className={styles.row}>
      <Button
        variant="secondary"
        onClick={() =>
          toast.show({ tone: 'error', message: 'Could not move the task. Try again.' })
        }
      >
        Show error toast
      </Button>
      <Button variant="secondary" onClick={() => toast.show({ message: 'Task moved to Done.' })}>
        Show info toast
      </Button>
    </div>
  );
}
