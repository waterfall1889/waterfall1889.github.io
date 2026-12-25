import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { profile } from '../data/profile'
import { useTheme } from '../lib/theme'
import CommandPalette from './CommandPalette'
import {
  CloseIcon,
  GitHubIcon,
  MenuIcon,
  MoonIcon,
  SearchIcon,
  SunIcon,
} from './Icons'

const navItems = [
  { to: '/', label: 'Overview', end: true },
  { to: '/research', label: 'Research', end: false },
  { to: '/projects', label: 'Projects', end: false },
  { to: '/notes', label: 'Notes', end: false },
]

export default function Layout({ children }: { children: ReactNode }) {
  const { theme, toggleTheme } = useTheme()
  const location = useLocation()
  const [cmdOpen, setCmdOpen] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  const isNoteReader = location.pathname.startsWith('/notes/') && location.pathname !== '/notes/'

  useEffect(() => {
    setMobileNavOpen(false)
  }, [location.pathname])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCmdOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <div className={isNoteReader ? 'site-shell is-reader' : 'site-shell'}>
      <header className="topbar">
        <div className={isNoteReader ? 'topbar-inner is-fluid' : 'topbar-inner'}>
          <div className="topbar-left">
            <Link to="/" className="brand-link" aria-label="Home">
              <span className="brand-dot" aria-hidden="true" />
              <span className="brand-name">{profile.name}</span>
              <span className="brand-handle">/ waterfall1889</span>
            </Link>
          </div>

          <nav className="topbar-nav" aria-label="Primary navigation">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => (isActive ? 'nav-pill is-active' : 'nav-pill')}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="topbar-actions">
            <button
              type="button"
              className="search-trigger"
              onClick={() => setCmdOpen(true)}
              aria-label="Open quick search"
            >
              <SearchIcon size={14} />
              <span className="search-trigger-label">Search</span>
              <kbd className="search-trigger-kbd">Ctrl K</kbd>
            </button>

            <a
              href="https://github.com/waterfall1889"
              target="_blank"
              rel="noreferrer"
              className="icon-btn"
              aria-label="GitHub"
              title="GitHub"
            >
              <GitHubIcon size={16} />
            </a>

            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {theme === 'dark' ? <SunIcon size={16} /> : <MoonIcon size={16} />}
            </button>

            <button
              type="button"
              className="icon-btn mobile-nav-btn"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-label="Toggle menu"
              aria-expanded={mobileNavOpen}
            >
              {mobileNavOpen ? <CloseIcon size={17} /> : <MenuIcon size={17} />}
            </button>
          </div>
        </div>

        {mobileNavOpen && (
          <div className="mobile-drawer">
            <nav className="mobile-drawer-nav" aria-label="Mobile navigation">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    isActive ? 'mobile-drawer-link is-active' : 'mobile-drawer-link'
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>
        )}
      </header>

      <main className={isNoteReader ? 'main-reader' : 'main-shell'}>{children}</main>

      {!isNoteReader && (
        <footer className="site-footer">
          <div className="footer-inner">
            <div className="footer-brand">
              <span className="brand-dot is-small" aria-hidden="true" />
              <span>
                &copy; {new Date().getFullYear()} {profile.name}
              </span>
              <span className="footer-sep">·</span>
              <span className="footer-muted">SJTU Software Engineering</span>
            </div>
            <div className="footer-links">
              <a
                href="https://waterfall1889.github.io/Log-Structure-Merged-Tree/"
                target="_blank"
                rel="noreferrer"
              >
                LSM-Tree Docs
              </a>
              <a href="https://github.com/waterfall1889" target="_blank" rel="noreferrer">
                GitHub
              </a>
              <a
                href="https://www.linkedin.com/in/zimo-zhu-9155a7371/"
                target="_blank"
                rel="noreferrer"
              >
                LinkedIn
              </a>
              {profile.emails.map((email) => (
                <a key={email} href={`mailto:${email}`}>
                  {email}
                </a>
              ))}
            </div>
          </div>
        </footer>
      )}

      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
    </div>
  )
}
