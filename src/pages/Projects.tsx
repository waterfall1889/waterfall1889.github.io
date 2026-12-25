import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { projects } from '../data/projects'
import { ArrowRightIcon, ArrowUpRightIcon, DatabaseIcon, GitHubIcon, LayersIcon } from '../components/Icons'

export default function Projects() {
  const [selectedTag, setSelectedTag] = useState<string>('All')

  const allTags = useMemo(() => {
    const counts = new Map<string, number>()
    for (const p of projects) {
      for (const t of p.tags) {
        counts.set(t, (counts.get(t) ?? 0) + 1)
      }
    }
    return ['All', ...Array.from(counts.keys())]
  }, [])

  const filtered = useMemo(() => {
    if (selectedTag === 'All') return projects
    return projects.filter((p) => p.tags.includes(selectedTag))
  }, [selectedTag])

  const featured = filtered.find((p) => p.featured)
  const rest = filtered.filter((p) => p !== featured)

  return (
    <div className="page-container page-pad">
      <header className="page-header">
        <span className="block-eyebrow">Engineering Portfolio</span>
        <h1 className="page-title">Projects</h1>
        <p className="page-lead">
          Systems engineering, compilers, and full-stack software built from scratch — including
          active work on an LSM-Tree key-value storage engine.
        </p>

        <div className="filter-pill-row" role="tablist" aria-label="Filter projects by technology">
          {allTags.map((tag) => (
            <button
              key={tag}
              type="button"
              role="tab"
              aria-selected={selectedTag === tag}
              className={selectedTag === tag ? 'filter-pill is-active' : 'filter-pill'}
              onClick={() => setSelectedTag(tag)}
            >
              {tag}
            </button>
          ))}
        </div>
      </header>

      {featured && (
        <article className="spotlight-card projects-featured">
          <div className="spotlight-top">
            <div className="spotlight-badges">
              <span className="badge badge-live">
                <span className="status-pulse is-inline" aria-hidden="true" />
                {featured.period || 'Active'}
              </span>
              <span className="badge badge-mono">
                <DatabaseIcon size={12} />
                Featured System
              </span>
            </div>
            <div className="spotlight-actions">
              {featured.links.map((link) => (
                <a
                  key={link.label}
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  className={
                    link.kind === 'docs' ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'
                  }
                >
                  {link.kind === 'repo' && <GitHubIcon size={14} />}
                  <span>{link.label}</span>
                  <ArrowUpRightIcon size={13} />
                </a>
              ))}
            </div>
          </div>

          <h2 className="spotlight-title">
            <Link to={`/projects/${featured.slug}`}>{featured.title}</Link>
          </h2>
          <p className="spotlight-desc">{featured.summary}</p>

          {featured.highlights && (
            <ul className="highlight-list">
              {featured.highlights.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}

          <div className="spotlight-footer">
            <div className="tag-row">
              {featured.tags.map((tag) => (
                <span key={tag} className="tag-pill">
                  {tag}
                </span>
              ))}
            </div>
            <div className="spotlight-links">
              {featured.relatedNoteSlug && (
                <Link to={`/notes/${featured.relatedNoteSlug}`} className="inline-link">
                  Architecture Note →
                </Link>
              )}
              <Link to={`/projects/${featured.slug}`} className="inline-link">
                Read Overview →
              </Link>
            </div>
          </div>
        </article>
      )}

      <div className="project-grid-2">
        {rest.map((project) => (
          <article key={project.slug} className="surface-card project-card">
            <div className="card-top-row">
              <span className="card-icon-badge">
                <LayersIcon size={14} />
              </span>
              {project.period && <span className="mono-meta">{project.period}</span>}
            </div>

            <h2 className="project-card-title">
              <Link to={`/projects/${project.slug}`}>{project.title}</Link>
            </h2>
            <p className="card-summary">{project.summary}</p>

            {project.highlights && (
              <ul className="highlight-list is-compact">
                {project.highlights.slice(0, 2).map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            )}

            <div className="project-card-foot">
              <div className="tag-row">
                {project.tags.map((tag) => (
                  <span key={tag} className="tag-pill">
                    {tag}
                  </span>
                ))}
              </div>

              <div className="project-card-actions">
                <Link to={`/projects/${project.slug}`} className="inline-link">
                  <span>Details</span>
                  <ArrowRightIcon size={13} />
                </Link>
                {project.links.map((link) => (
                  <a
                    key={link.label}
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-link is-muted"
                  >
                    <span>{link.label}</span>
                    <ArrowUpRightIcon size={12} />
                  </a>
                ))}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
