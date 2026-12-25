import { Link, useParams } from 'react-router-dom'
import { projects } from '../data/projects'
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  BookOpenIcon,
  DatabaseIcon,
  GitHubIcon,
} from '../components/Icons'

export default function ProjectDetail() {
  const { slug } = useParams<{ slug: string }>()
  const index = projects.findIndex((p) => p.slug === slug)
  const project = index >= 0 ? projects[index] : undefined

  if (!project) {
    return (
      <div className="page-container page-pad">
        <div className="empty-box">
          <h1>Project not found</h1>
          <p>The project you requested does not exist.</p>
          <Link to="/projects" className="btn btn-secondary">
            <ArrowLeftIcon size={14} />
            <span>Back to projects</span>
          </Link>
        </div>
      </div>
    )
  }

  const prevProject = index > 0 ? projects[index - 1] : undefined
  const nextProject = index < projects.length - 1 ? projects[index + 1] : undefined

  return (
    <div className="page-container page-pad detail-container">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/projects">Projects</Link>
        <span aria-hidden="true">/</span>
        <span>{project.title}</span>
      </nav>

      <header className="detail-header">
        <div className="spotlight-badges">
          {project.status === 'active' && (
            <span className="badge badge-live">
              <span className="status-pulse is-inline" aria-hidden="true" />
              Active Build
            </span>
          )}
          {project.period && <span className="badge badge-mono">{project.period}</span>}
        </div>

        <h1 className="detail-title">{project.title}</h1>
        <p className="detail-lead">{project.summary}</p>

        <div className="detail-action-row">
          {project.links
            .filter((link) => link.url)
            .map((link) => (
              <a
                key={link.label}
                href={link.url}
                target="_blank"
                rel="noreferrer"
                className={link.kind === 'docs' ? 'btn btn-primary' : 'btn btn-secondary'}
              >
                {link.kind === 'docs' ? <DatabaseIcon size={15} /> : <GitHubIcon size={15} />}
                <span>{link.label}</span>
                <ArrowUpRightIcon size={14} />
              </a>
            ))}
          {project.relatedNoteSlug && (
            <Link to={`/notes/${project.relatedNoteSlug}`} className="btn btn-ghost">
              <BookOpenIcon size={15} />
              <span>Related Technical Note</span>
            </Link>
          )}
        </div>
      </header>

      <div className="detail-grid">
        <section className="detail-card">
          <h2 className="detail-section-title">Overview</h2>
          <p className="detail-prose">{project.description}</p>

          {project.highlights && project.highlights.length > 0 && (
            <>
              <h2 className="detail-section-title">Key Engineering Highlights</h2>
              <ul className="highlight-list">
                {project.highlights.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </>
          )}
        </section>

        <aside className="detail-side">
          <div className="detail-meta-card">
            <div className="mini-label">Tech Stack</div>
            <div className="tag-row">
              {project.tags.map((tag) => (
                <span key={tag} className="tag-pill">
                  {tag}
                </span>
              ))}
            </div>
          </div>

          {project.links.length > 0 && (
            <div className="detail-meta-card">
              <div className="mini-label">External Links</div>
              <div className="side-link-list">
                {project.links.map((link) => (
                  <a
                    key={link.label}
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="side-ext-link"
                  >
                    <span>{link.label}</span>
                    <ArrowUpRightIcon size={13} />
                  </a>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>

      <nav className="pager-nav" aria-label="Project navigation">
        {prevProject ? (
          <Link to={`/projects/${prevProject.slug}`} className="pager-card">
            <span className="pager-label">
              <ArrowLeftIcon size={13} /> Previous Project
            </span>
            <span className="pager-title">{prevProject.title}</span>
          </Link>
        ) : (
          <div />
        )}
        {nextProject && (
          <Link to={`/projects/${nextProject.slug}`} className="pager-card is-next">
            <span className="pager-label">
              Next Project <ArrowRightIcon size={13} />
            </span>
            <span className="pager-title">{nextProject.title}</span>
          </Link>
        )}
      </nav>
    </div>
  )
}
