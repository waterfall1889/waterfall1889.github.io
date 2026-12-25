import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Fuse from 'fuse.js'
import { notes, type Note } from '../lib/notes'
import { formatReadingTime, formatWordCount } from '../lib/noteStats'
import {
  ChevronDownIcon,
  CloseIcon,
  GridIcon,
  HashIcon,
  ListIcon,
  SearchIcon,
} from '../components/Icons'

type CategoryFilter = 'all' | Note['category']
type SortMode = 'date-asc' | 'date-desc' | 'title-asc' | 'title-desc' | 'words-desc'
type ViewMode = 'list' | 'grid'

const categoryLabels: Record<CategoryFilter, string> = {
  all: 'All',
  course: 'Course',
  tech: 'Tech',
}

const sortOptions: { value: SortMode; label: string }[] = [
  { value: 'date-asc', label: 'Date ↑' },
  { value: 'date-desc', label: 'Date ↓' },
  { value: 'title-asc', label: 'Title A–Z' },
  { value: 'title-desc', label: 'Title Z–A' },
  { value: 'words-desc', label: 'Length ↓' },
]

function compareNotes(a: Note, b: Note, sort: SortMode): number {
  switch (sort) {
    case 'date-asc':
      return (a.date || '').localeCompare(b.date || '') || a.title.localeCompare(b.title)
    case 'date-desc':
      return (b.date || '').localeCompare(a.date || '') || a.title.localeCompare(b.title)
    case 'title-asc':
      return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' })
    case 'title-desc':
      return b.title.localeCompare(a.title, undefined, { sensitivity: 'base' })
    case 'words-desc':
      return b.wordCount - a.wordCount || a.title.localeCompare(b.title)
  }
}

function sortSections(entries: [string, Note[]][]): [string, Note[]][] {
  return entries.sort(([aName, aNotes], [bName, bNotes]) => {
    const aCat = aNotes[0]?.category ?? 'course'
    const bCat = bNotes[0]?.category ?? 'course'
    if (aCat !== bCat) return aCat === 'course' ? -1 : 1
    return aName.localeCompare(bName)
  })
}

export default function Notes() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialGroup = searchParams.get('group') ?? ''
  const initialTag = searchParams.get('tag') ?? ''

  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<CategoryFilter>('all')
  const [selectedGroup, setSelectedGroup] = useState<string>(initialGroup)
  const [selectedTag, setSelectedTag] = useState<string>(initialTag)
  const [sort, setSort] = useState<SortMode>('date-asc')
  const [viewMode, setViewMode] = useState<ViewMode>('list')
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set())

  const updateGroup = (next: string) => {
    setSelectedGroup(next)
    const params = new URLSearchParams(searchParams)
    if (next) params.set('group', next)
    else params.delete('group')
    setSearchParams(params, { replace: true })
  }

  const updateTag = (next: string) => {
    setSelectedTag(next)
    const params = new URLSearchParams(searchParams)
    if (next) params.set('tag', next)
    else params.delete('tag')
    setSearchParams(params, { replace: true })
  }

  const clearAllFilters = () => {
    setQuery('')
    setCategory('all')
    setSelectedGroup('')
    setSelectedTag('')
    setSearchParams({}, { replace: true })
  }

  const metaStats = useMemo(() => {
    const countsByCat = { all: notes.length, course: 0, tech: 0 }
    const groupMap = new Map<string, { name: string; category: Note['category']; count: number }>()
    const tagMap = new Map<string, number>()
    let totalWords = 0
    let totalMinutes = 0

    for (const n of notes) {
      countsByCat[n.category] += 1
      totalWords += n.wordCount
      totalMinutes += n.readingMinutes

      const g = n.group || 'Other'
      const cur = groupMap.get(g)
      if (cur) cur.count += 1
      else groupMap.set(g, { name: g, category: n.category, count: 1 })

      for (const t of n.tags) {
        tagMap.set(t, (tagMap.get(t) ?? 0) + 1)
      }
    }

    const groups = Array.from(groupMap.values()).sort((a, b) => {
      if (a.category !== b.category) return a.category === 'course' ? -1 : 1
      return a.name.localeCompare(b.name)
    })

    const topTags = Array.from(tagMap.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 18)

    return { countsByCat, groups, topTags, totalWords, totalMinutes }
  }, [])

  const fuse = useMemo(
    () =>
      new Fuse(notes, {
        keys: [
          { name: 'title', weight: 0.55 },
          { name: 'tags', weight: 0.25 },
          { name: 'group', weight: 0.2 },
        ],
        threshold: 0.35,
      }),
    [],
  )

  const filtered = useMemo(() => {
    let list = query.trim() ? fuse.search(query).map((r) => r.item) : notes
    if (category !== 'all') list = list.filter((n) => n.category === category)
    if (selectedGroup) list = list.filter((n) => (n.group || 'Other') === selectedGroup)
    if (selectedTag) list = list.filter((n) => n.tags.includes(selectedTag))
    return list
  }, [query, category, selectedGroup, selectedTag, fuse])

  const sections = useMemo(() => {
    const map = new Map<string, Note[]>()
    for (const note of filtered) {
      const key = note.group || 'Other'
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(note)
    }
    for (const sectionNotes of map.values()) {
      sectionNotes.sort((a, b) => compareNotes(a, b, sort))
    }
    return sortSections(Array.from(map.entries()))
  }, [filtered, sort])

  const allCollapsed = sections.length > 0 && sections.every(([g]) => collapsed.has(g))

  const toggleAllSections = () => {
    if (allCollapsed) {
      setCollapsed(new Set())
    } else {
      setCollapsed(new Set(sections.map(([g]) => g)))
    }
  }

  const toggleSection = (group: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(group)) next.delete(group)
      else next.add(group)
      return next
    })
  }

  const hasActiveFilter = Boolean(query.trim() || category !== 'all' || selectedGroup || selectedTag)

  return (
    <div className="page-container page-pad">
      <header className="page-header notes-page-header">
        <div>
          <span className="block-eyebrow">Knowledge Base</span>
          <h1 className="page-title">Notes</h1>
          <p className="page-lead">
            Long-term coursework and engineering notes across distributed systems, application
            architecture, storage engines, and AI agents.
          </p>
        </div>

        <div className="notes-kpi-strip">
          <div className="kpi-chip">
            <strong>{notes.length}</strong>
            <span>notes</span>
          </div>
          <div className="kpi-chip">
            <strong>{formatWordCount(metaStats.totalWords)}</strong>
            <span>words</span>
          </div>
          <div className="kpi-chip">
            <strong>~{Math.round(metaStats.totalMinutes / 60)}h</strong>
            <span>reading</span>
          </div>
        </div>
      </header>

      <div className="notes-workspace">
        {/* Left Filter Sidebar */}
        <aside className="notes-rail" aria-label="Note filters">
          <div className="rail-panel">
            <div className="mini-label">Category</div>
            <div className="rail-seg" role="tablist" aria-label="Note category">
              {(Object.keys(categoryLabels) as CategoryFilter[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={category === key}
                  className={category === key ? 'rail-seg-btn is-active' : 'rail-seg-btn'}
                  onClick={() => setCategory(key)}
                >
                  <span>{categoryLabels[key]}</span>
                  <span className="rail-count">{metaStats.countsByCat[key]}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="rail-panel">
            <div className="rail-panel-head">
              <span className="mini-label">Topics</span>
              {selectedGroup && (
                <button
                  type="button"
                  className="rail-reset-btn"
                  onClick={() => updateGroup('')}
                >
                  Clear
                </button>
              )}
            </div>
            <div className="rail-list">
              {metaStats.groups.map((g) => {
                const isActive = selectedGroup === g.name
                return (
                  <button
                    key={g.name}
                    type="button"
                    className={isActive ? 'rail-topic-btn is-active' : 'rail-topic-btn'}
                    onClick={() => updateGroup(isActive ? '' : g.name)}
                  >
                    <span className="rail-topic-name">{g.name}</span>
                    <span className="rail-count">{g.count}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="rail-panel">
            <div className="rail-panel-head">
              <span className="mini-label">Popular Tags</span>
              {selectedTag && (
                <button
                  type="button"
                  className="rail-reset-btn"
                  onClick={() => updateTag('')}
                >
                  Clear
                </button>
              )}
            </div>
            <div className="rail-tags">
              {metaStats.topTags.map(([tag, count]) => {
                const isActive = selectedTag === tag
                return (
                  <button
                    key={tag}
                    type="button"
                    className={isActive ? 'rail-tag is-active' : 'rail-tag'}
                    onClick={() => updateTag(isActive ? '' : tag)}
                  >
                    <HashIcon size={11} />
                    <span>{tag}</span>
                    <span className="rail-tag-count">{count}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </aside>

        {/* Main Notes Column */}
        <div className="notes-main">
          <div className="notes-controls">
            <div className="search-box">
              <SearchIcon size={15} className="search-box-icon" />
              <input
                type="text"
                className="search-box-input"
                placeholder="Filter notes by title, topic, or tag..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button
                  type="button"
                  className="search-clear-btn"
                  aria-label="Clear search"
                  onClick={() => setQuery('')}
                >
                  <CloseIcon size={14} />
                </button>
              )}
            </div>

            <div className="notes-controls-right">
              <select
                className="control-select"
                value={sort}
                onChange={(e) => setSort(e.target.value as SortMode)}
                aria-label="Sort notes"
              >
                {sortOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                className="control-btn"
                onClick={toggleAllSections}
                disabled={sections.length === 0}
              >
                {allCollapsed ? 'Expand all' : 'Collapse all'}
              </button>

              <div className="view-toggle" role="group" aria-label="View mode">
                <button
                  type="button"
                  className={viewMode === 'list' ? 'view-toggle-btn is-active' : 'view-toggle-btn'}
                  onClick={() => setViewMode('list')}
                  aria-label="List view"
                  title="List view"
                >
                  <ListIcon size={14} />
                </button>
                <button
                  type="button"
                  className={viewMode === 'grid' ? 'view-toggle-btn is-active' : 'view-toggle-btn'}
                  onClick={() => setViewMode('grid')}
                  aria-label="Grid view"
                  title="Grid view"
                >
                  <GridIcon size={14} />
                </button>
              </div>
            </div>
          </div>

          {/* Active Filters Summary */}
          <div className="notes-status-bar">
            <span className="notes-match-count">
              Showing <strong>{filtered.length}</strong> of {notes.length} notes
            </span>
            {hasActiveFilter && (
              <div className="active-chip-row">
                {category !== 'all' && (
                  <button
                    type="button"
                    className="active-chip"
                    onClick={() => setCategory('all')}
                  >
                    <span>Category: {categoryLabels[category]}</span>
                    <CloseIcon size={12} />
                  </button>
                )}
                {selectedGroup && (
                  <button
                    type="button"
                    className="active-chip"
                    onClick={() => updateGroup('')}
                  >
                    <span>Topic: {selectedGroup}</span>
                    <CloseIcon size={12} />
                  </button>
                )}
                {selectedTag && (
                  <button
                    type="button"
                    className="active-chip"
                    onClick={() => updateTag('')}
                  >
                    <span>Tag: #{selectedTag}</span>
                    <CloseIcon size={12} />
                  </button>
                )}
                <button type="button" className="reset-all-link" onClick={clearAllFilters}>
                  Reset all
                </button>
              </div>
            )}
          </div>

          {filtered.length === 0 ? (
            <div className="empty-box">
              <h3>No matching notes</h3>
              <p>Try adjusting your search query or clearing active topic/tag filters.</p>
              <button type="button" className="btn btn-secondary btn-sm" onClick={clearAllFilters}>
                Clear filters
              </button>
            </div>
          ) : (
            <div className="note-groups">
              {sections.map(([sectionGroup, sectionNotes]) => {
                const sectionCategory = sectionNotes[0]?.category
                const isCollapsed = collapsed.has(sectionGroup)
                const panelId = `note-section-${sectionGroup.replace(/\s+/g, '-').toLowerCase()}`
                const groupMinutes = sectionNotes.reduce((sum, n) => sum + n.readingMinutes, 0)

                return (
                  <section
                    key={sectionGroup}
                    className={isCollapsed ? 'note-group is-collapsed' : 'note-group'}
                  >
                    <button
                      type="button"
                      className="note-group-header"
                      aria-expanded={!isCollapsed}
                      aria-controls={panelId}
                      onClick={() => toggleSection(sectionGroup)}
                    >
                      <div className="note-group-title-wrap">
                        <ChevronDownIcon size={15} className="group-chevron" />
                        <h2 className="note-group-title">{sectionGroup}</h2>
                        {sectionCategory && (
                          <span
                            className={
                              sectionCategory === 'tech'
                                ? 'kind-pill is-tech'
                                : 'kind-pill is-course'
                            }
                          >
                            {categoryLabels[sectionCategory]}
                          </span>
                        )}
                      </div>
                      <span className="mono-meta">
                        {sectionNotes.length} {sectionNotes.length === 1 ? 'note' : 'notes'} · ~
                        {groupMinutes} min
                      </span>
                    </button>

                    {!isCollapsed && (
                      <div
                        id={panelId}
                        className={viewMode === 'grid' ? 'note-cards is-grid' : 'note-cards'}
                      >
                        {sectionNotes.map((note) => (
                          <Link
                            key={note.slug}
                            to={`/notes/${encodeURIComponent(note.slug)}`}
                            className="note-card"
                          >
                            <div className="note-card-top">
                              <h3 className="note-card-title">{note.title}</h3>
                              {note.date && <time className="mono-meta">{note.date}</time>}
                            </div>

                            <div className="note-card-metrics">
                              <span>{formatWordCount(note.wordCount)} words</span>
                              {note.imageCount > 0 && (
                                <>
                                  <span>·</span>
                                  <span>
                                    {note.imageCount}{' '}
                                    {note.imageCount === 1 ? 'diagram' : 'diagrams'}
                                  </span>
                                </>
                              )}
                              <span>·</span>
                              <span>{formatReadingTime(note.readingMinutes)}</span>
                            </div>

                            {note.tags.length > 0 && (
                              <div className="tag-row">
                                {note.tags.map((tag) => (
                                  <span key={tag} className="tag-pill">
                                    {tag}
                                  </span>
                                ))}
                              </div>
                            )}
                          </Link>
                        ))}
                      </div>
                    )}
                  </section>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
