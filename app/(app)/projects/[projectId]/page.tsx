import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Badge } from '../../../../components/ui/badge';
import { getProject } from '../../../../lib/data/projects';
import { isUuid } from '../../../../lib/is-uuid';
import { ProjectFormDialog } from '../../_components/project-form-dialog';
import { DeleteProjectDialog } from './_components/delete-project-dialog';
import * as styles from './page.css';

/**
 * A Project's page. For now it is the header with the Project's details and the controls the
 * viewer's role allows; the Board is added under it by the Board task. A Project the viewer
 * is not a Member of, or a malformed id, is a 404: RLS returns no row, so it looks the same
 * as a Project that does not exist.
 */
export default async function ProjectPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  if (!isUuid(projectId)) notFound();
  const project = await getProject(projectId);
  if (!project) notFound();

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
    </>
  );
}
