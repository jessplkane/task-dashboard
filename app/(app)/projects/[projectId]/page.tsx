import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Badge } from '../../../../components/ui/badge';
import { getDemoInviteHint, listMembers } from '../../../../lib/data/members';
import { listTasks } from '../../../../lib/data/tasks';
import { getProject } from '../../../../lib/data/projects';
import { getUser } from '../../../../lib/data/session';
import { isUuid } from '../../../../lib/is-uuid';
import { ProjectFormDialog } from '../../_components/project-form-dialog';
import { Board } from './_components/board';
import { DeleteProjectDialog } from './_components/delete-project-dialog';
import { MembersPanel } from './_components/members-panel';
import * as styles from './page.css';

/**
 * A Project's page: the header with the Project's details and the controls the viewer's role
 * allows, then the Board and the Members panel. A Project the
 * viewer is not a Member of, or a malformed id, is a 404: RLS returns no row, so it looks the
 * same as a Project that does not exist.
 */
export default async function ProjectPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  if (!isUuid(projectId)) notFound();
  const project = await getProject(projectId);
  if (!project) notFound();
  const [user, members, tasks] = await Promise.all([
    getUser(),
    listMembers(projectId),
    listTasks(projectId),
  ]);
  if (!user) notFound();
  // Only a visitor in a Demo Session (an anonymous sign-in) has a hint to show.
  const demoHint = user.is_anonymous ? await getDemoInviteHint(projectId) : null;

  return (
    <>
      <Link href="/" className={styles.back}>
        ← All projects
      </Link>
      <header className={styles.header}>
        <div className={styles.titleBlock}>
          <div className={styles.titleRow}>
            <h1 className={styles.title}>{project.name}</h1>
            <Badge>{project.isOwner ? 'Owner' : 'Member'}</Badge>
          </div>
          {project.description ? <p className={styles.description}>{project.description}</p> : null}
        </div>
        <div className={styles.actions}>
          <ProjectFormDialog
            mode="edit"
            project={{ id: project.id, name: project.name, description: project.description }}
          />
          {project.isOwner ? (
            <DeleteProjectDialog project={{ id: project.id, name: project.name }} />
          ) : null}
        </div>
      </header>
      <Board projectId={project.id} tasks={tasks} members={members} />
      <MembersPanel
        projectId={project.id}
        members={members}
        viewerId={user.id}
        viewerIsOwner={project.isOwner}
        demoHint={demoHint}
      />
    </>
  );
}
