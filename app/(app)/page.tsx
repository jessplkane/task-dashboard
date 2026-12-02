import Link from 'next/link';
import { listProjects } from '../../lib/data/projects';
import { OverdueCount } from './_components/overdue-count';
import { ProjectFormDialog } from './_components/project-form-dialog';
import * as styles from './page.css';

export default async function HomePage() {
  const projects = await listProjects();

  return (
    <>
      <div className={styles.heading}>
        <h1>Projects</h1>
        {projects.length > 0 ? <ProjectFormDialog mode="create" /> : null}
      </div>

      {projects.length === 0 ? (
        <section className={styles.empty} aria-labelledby="empty-title">
          <h2 id="empty-title">No projects yet</h2>
          <p className={styles.muted}>
            A project holds a board of tasks. Create one to get started.
          </p>
          <ProjectFormDialog mode="create" />
        </section>
      ) : (
        <ul className={styles.list}>
          {projects.map((project) => (
            <li key={project.id} className={styles.card}>
              <h2>
                <Link href={`/projects/${project.id}`} className={styles.cardLink}>
                  {project.name}
                </Link>
              </h2>
              {project.description ? (
                <p className={styles.cardDescription}>{project.description}</p>
              ) : null}
              <p className={styles.counts}>
                <span>{project.openTasks.length} open</span>
                <OverdueCount tasks={project.openTasks} />
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
