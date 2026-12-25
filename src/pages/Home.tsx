import { useState } from 'react'
import { profile } from '../data/profile'
import {
  CheckIcon,
  CopyIcon,
  GitHubIcon,
  LinkedInIcon,
  MailIcon,
  MapPinIcon,
} from '../components/Icons'

export default function Home() {
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null)

  const copyEmail = async (email: string) => {
    try {
      await navigator.clipboard.writeText(email)
      setCopiedEmail(email)
      window.setTimeout(() => {
        setCopiedEmail((prev) => (prev === email ? null : prev))
      }, 1800)
    } catch {
      window.location.href = `mailto:${email}`
    }
  }

  return (
    <div className="home-page">
      <section className="hero-band is-overview-only">
        <div className="page-container overview-grid">
          <div className="hero-main">
            <div className="hero-kicker">
              <span className="status-pulse" aria-hidden="true" />
              <span>{profile.affiliation}</span>
            </div>

            <h1 className="hero-title">{profile.name}</h1>
            <p className="hero-subtitle">{profile.role}</p>
            <p className="hero-bio">{profile.bio}</p>

            <div className="hero-contacts">
              <a
                href="https://github.com/waterfall1889"
                target="_blank"
                rel="noreferrer"
                className="contact-chip"
              >
                <GitHubIcon size={14} />
                <span>GitHub</span>
              </a>
              <a
                href="https://www.linkedin.com/in/zimo-zhu-9155a7371/"
                target="_blank"
                rel="noreferrer"
                className="contact-chip"
              >
                <LinkedInIcon size={14} />
                <span>LinkedIn</span>
              </a>
              {profile.emails.map((email) => (
                <button
                  key={email}
                  type="button"
                  className="contact-chip is-button"
                  onClick={() => copyEmail(email)}
                  title={`Copy ${email}`}
                >
                  <MailIcon size={14} />
                  <span>{email}</span>
                  {copiedEmail === email ? (
                    <span className="copy-badge is-copied">
                      <CheckIcon size={12} /> Copied
                    </span>
                  ) : (
                    <CopyIcon size={12} className="copy-hint-icon" />
                  )}
                </button>
              ))}
            </div>
          </div>

          <aside className="hero-card" aria-label="Profile summary">
            <div className="hero-card-header">
              <div className="hero-monogram" aria-hidden="true">
                ZZ
              </div>
              <div>
                <div className="hero-card-name">{profile.name}</div>
                <div className="hero-card-meta">
                  <MapPinIcon size={13} />
                  <span>{profile.location}</span>
                </div>
              </div>
            </div>

            <dl className="profile-meta-list">
              <div className="profile-meta-row">
                <dt>Institution</dt>
                <dd>Shanghai Jiao Tong University</dd>
              </div>
              <div className="profile-meta-row">
                <dt>Major</dt>
                <dd>Software Engineering</dd>
              </div>
              <div className="profile-meta-row">
                <dt>Email</dt>
                <dd className="profile-email-stack">
                  {profile.emails.map((email) => (
                    <a key={email} href={`mailto:${email}`} className="mono-meta profile-email-link">
                      {email}
                    </a>
                  ))}
                </dd>
              </div>
            </dl>

            <div className="hero-card-divider" />

            <div className="hero-focus-block is-last">
              <div className="mini-label">Interests</div>
              <div className="focus-chips">
                {profile.interests.map((area) => (
                  <span key={area} className="focus-chip">
                    {area}
                  </span>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </section>
    </div>
  )
}
