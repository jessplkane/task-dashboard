import { Avatar } from '../../../../../components/ui/avatar';
import { Badge } from '../../../../../components/ui/badge';
import type { ProjectMember } from '../../../../../lib/data/members';
import { InviteForm } from './invite-form';
import * as styles from './members-panel.css';
import { RemoveMemberDialog } from './remove-member-dialog';

type Props = {
  projectId: string;
  members: ProjectMember[];
  viewerId: string;
  viewerIsOwner: boolean;
  /** A sample teammate to suggest inviting, in a Demo Session. Null otherwise. */
  demoHint: string | null;
};

/**
 * Who is in the Project, and the Invite form. Every Member sees the list and can invite; only
 * the Owner gets a Remove control, and not on their own row. The Owner row is never removable.
 */
export function MembersPanel({ projectId, members, viewerId, viewerIsOwner, demoHint }: Props) {
  return (
    <section aria-labelledby="members-heading" className={styles.panel}>
      <div className={styles.heading}>
        <h2 id="members-heading">Members</h2>
        <span className={styles.count}>{members.length}</span>
      </div>
      <ul className={styles.list}>
        {members.map((member) => (
          <li key={member.user_id} className={styles.row}>
            <Avatar name={member.display_name} decorative />
            <div className={styles.identity}>
              <span className={styles.name}>
                {member.display_name}
                {member.user_id === viewerId ? ' (you)' : null}
              </span>
              {member.email ? <span className={styles.email}>{member.email}</span> : null}
            </div>
            <Badge>{member.role === 'owner' ? 'Owner' : 'Member'}</Badge>
            {viewerIsOwner && member.role === 'member' ? (
              <RemoveMemberDialog
                projectId={projectId}
                member={{ userId: member.user_id, name: member.display_name }}
              />
            ) : null}
          </li>
        ))}
      </ul>
      <InviteForm projectId={projectId} demoHint={demoHint} />
    </section>
  );
}
