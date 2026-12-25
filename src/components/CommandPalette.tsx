import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Fuse from 'fuse.js'
import { notes } from '../lib/notes'
import { projects } from '../data/projects'
import { research } from '../data/research'
import { useTheme } from '../lib/theme'
import {
  ArrowUpRightIcon,
  BookOpenIcon,
  DatabaseIcon,
  FlaskIcon,
  LayersIcon,
  MoonIcon,
  SearchIcon,
  SunIcon,
} from './Icons'

interface CommandItem {
  id: string
  title: string
  subtitle: string
  group: 'Notes' | 'Projects' | 'Research' | 'Actions'
  keywords: string
  external?: boolean
  to?: string
  action?: () => void
}

interface CommandPaletteProps {
  open: boolean
  onClose: () => void
}

export default function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const navigate = useNavigate()
  const { theme, toggleTheme } = useTheme()
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const items = useMemo<CommandItem[]>(() => {
    const actionItems: CommandItem[] = [
      {
        id: 'action-lsm-docs',
        title: 'Open LSM-Tree Live Documentation',
        subtitle: 'waterfall1889.github.io/Log-Structure-Merged-Tree',
        group: 'Actions',
        keywords: 'lsm tree docs documentation storage engine',
        external: true,
        to: 'https://waterfall1889.github.io/Log-Structure-Merged-Tree/',
      },
      {
        id: 'action-theme',
        title: theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode',
        subtitle: 'Toggle light and dark appearance',
        group: 'Actions',
        keywords: 'theme dark light appearance color mode',
        action: () => toggleTheme(),
      },
      {
        id: 'action-github',
        title: 'Open GitHub Profile',
        subtitle: 'github.com/waterfall1889',
        group: 'Actions',
        keywords: 'github code profile repos',
        external: true,
        to: 'https://github.com/waterfall1889',
      },
    ]

    const projectItems: CommandItem[] = projects.map((p) => ({
      id: `project-${p.slug}`,
      title: p.title,
      subtitle: p.tags.join(' · '),
      group: 'Projects',
      keywords: `${p.summary} ${p.tags.join(' ')}`,
      to: `/projects/${p.slug}`,
    }))

    const researchItems: CommandItem[] = research.map((r) => ({
      id: `research-${r.id}`,
      title: r.title,
      subtitle: `${r.org} · ${r.period}`,
      group: 'Research',
      keywords: `${r.description} ${(r.tags ?? []).join(' ')}`,
      to: '/research',
    }))

    const noteItems: CommandItem[] = notes.map((n) => ({
      id: `note-${n.slug}`,
      title: n.title,
      subtitle: `${n.group} · ${n.readingMinutes} min read`,
      group: 'Notes',
      keywords: `${n.group} ${n.tags.join(' ')} ${n.category}`,
      to: `/notes/${encodeURIComponent(n.slug)}`,
    }))

    return [...actionItems, ...projectItems, ...researchItems, ...noteItems]
  }, [theme, toggleTheme])

  const fuse = useMemo(
    () =>
      new Fuse(items, {
        keys: [
          { name: 'title', weight: 0.55 },
          { name: 'subtitle', weight: 0.25 },
          { name: 'keywords', weight: 0.2 },
        ],
        threshold: 0.36,
      }),
    [items],
  )

  const results = useMemo(() => {
    const trimmed = query.trim()
    if (!trimmed) {
      return [
        ...items.filter((i) => i.group === 'Actions'),
        ...items.filter((i) => i.group === 'Projects').slice(0, 3),
        ...items.filter((i) => i.group === 'Notes').slice(0, 6),
      ]
    }
    return fuse.search(trimmed).slice(0, 14).map((r) => r.item)
  }, [query, fuse, items])

  useEffect(() => {
    if (open) {
      setQuery('')
      setActiveIndex(0)
      requestAnimationFrame(() => inputRef.current?.focus())
    }
  }, [open])

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  const executeItem = (item: CommandItem) => {
    if (item.action) {
      item.action()
    } else if (item.external && item.to) {
      window.open(item.to, '_blank', 'noopener,noreferrer')
    } else if (item.to) {
      navigate(item.to)
    }
    onClose()
  }

  useEffect(() => {
    if (!open) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        setActiveIndex((prev) => (results.length ? (prev + 1) % results.length : 0))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setActiveIndex((prev) =>
          results.length ? (prev - 1 + results.length) % results.length : 0,
        )
      } else if (e.key === 'Enter' && results[activeIndex]) {
        e.preventDefault()
        executeItem(results[activeIndex])
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, results, activeIndex, onClose])

  useEffect(() => {
    const activeEl = listRef.current?.querySelector<HTMLElement>('[data-active="true"]')
    activeEl?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex])

  if (!open) return null

  const renderIcon = (item: CommandItem) => {
    if (item.id === 'action-theme') {
      return theme === 'dark' ? <SunIcon size={15} /> : <MoonIcon size={15} />
    }
    if (item.id === 'action-lsm-docs') return <DatabaseIcon size={15} />
    if (item.group === 'Projects') return <LayersIcon size={15} />
    if (item.group === 'Research') return <FlaskIcon size={15} />
    if (item.group === 'Notes') return <BookOpenIcon size={15} />
    return <ArrowUpRightIcon size={15} />
  }

  return (
    <div
      className="cmd-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Quick search"
      onClick={onClose}
    >
      <div className="cmd-modal" onClick={(e) => e.stopPropagation()}>
        <div className="cmd-input-row">
          <SearchIcon size={16} className="cmd-search-icon" />
          <input
            ref={inputRef}
            type="text"
            className="cmd-input"
            placeholder="Search notes, projects, research, or commands..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <kbd className="cmd-kbd">ESC</kbd>
        </div>

        <div className="cmd-results" ref={listRef}>
          {results.length === 0 ? (
            <div className="cmd-empty">No matching notes, projects, or commands.</div>
          ) : (
            results.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                data-active={idx === activeIndex ? 'true' : 'false'}
                className={idx === activeIndex ? 'cmd-item is-active' : 'cmd-item'}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => executeItem(item)}
              >
                <span className="cmd-item-icon">{renderIcon(item)}</span>
                <span className="cmd-item-body">
                  <span className="cmd-item-title">{item.title}</span>
                  <span className="cmd-item-sub">{item.subtitle}</span>
                </span>
                <span className="cmd-item-tag">
                  {item.external ? (
                    <>
                      {item.group}
                      <ArrowUpRightIcon size={12} />
                    </>
                  ) : (
                    item.group
                  )}
                </span>
              </button>
            ))
          )}
        </div>

        <div className="cmd-footer">
          <span>
            <kbd>↑</kbd> <kbd>↓</kbd> navigate
          </span>
          <span>
            <kbd>↵</kbd> open
          </span>
          <span>
            <kbd>ESC</kbd> close
          </span>
        </div>
      </div>
    </div>
  )
}
