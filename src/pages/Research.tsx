import { research } from '../data/research'
import { FlaskIcon } from '../components/Icons'

export default function Research() {
  return (
    <div className="page-container page-pad">
      <header className="page-header">
        <span className="block-eyebrow">Academic Profile</span>
        <h1 className="page-title">Research</h1>
      </header>

      {research.length === 0 ? (
        <div className="empty-box research-empty">
          <span className="card-icon-badge" aria-hidden="true">
            <FlaskIcon size={16} />
          </span>
          <p>No research entries listed yet.</p>
        </div>
      ) : (
        <div className="research-list">
          {research.map((item, idx) => (
            <article key={item.id} className="research-card">
              <div className="research-card-rail">
                <span className="research-index">0{idx + 1}</span>
                <span className="mono-meta">{item.period}</span>
              </div>

              <div className="research-card-body">
                <div className="research-meta-row">
                  <span className="badge badge-accent">
                    <FlaskIcon size={12} />
                    {item.org}
                  </span>
                  <span className="mono-meta mobile-only-meta">{item.period}</span>
                </div>

                <h2 className="research-card-title">{item.title}</h2>
                <p className="research-card-abstract">{item.description}</p>

                {item.tags && item.tags.length > 0 && (
                  <div className="tag-row">
                    {item.tags.map((tag) => (
                      <span key={tag} className="tag-pill">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
