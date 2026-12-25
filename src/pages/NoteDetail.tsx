import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { Link, useParams } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeRaw from 'rehype-raw'
import rehypeKatex from 'rehype-katex'
import 'katex/dist/katex.min.css'
import { notes } from '../lib/notes'
import { formatReadingTime, formatWordCount } from '../lib/noteStats'
import { tokenizeCode } from '../lib/highlight'
import {
  buildTocTree,
  createSlugger,
  reactNodeToText,
  type TocHeading,
  type TocTreeNode,
} from '../lib/toc'
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  ArrowUpRightIcon,
  CheckIcon,
  ChevronDownIcon,
  CloseIcon,
  CopyIcon,
  DatabaseIcon,
  HashIcon,
  SidebarIcon,
} from '../components/Icons'

const categoryLabels = { course: 'Course', tech: 'Tech' } as const
const HEADING_SCROLL_OFFSET = 76

/** Resolve note-relative image paths to /notes-images/ URLs for the site. */
function resolveNoteImageSrc(src?: string) {
  if (!src) return src
  const relative = src.match(/^(?:\.\.\/|\.\/)?images\/(.+)$/)
  if (relative) {
    const encoded = relative[1]
      .split('/')
      .map((segment) => encodeURIComponent(segment))
      .join('/')
    return `/notes-images/${encoded}`
  }
  if (src.startsWith('/notes-images/')) return src
  const marktext = src.match(/marktext[/\\]+images[/\\]+([^/\\?#]+)/i)
  if (marktext) return `/notes-images/${encodeURIComponent(marktext[1])}`
  return src
}

function scrollToHeadingId(id: string) {
  const el = document.getElementById(id)
  if (!el) return

  const computeTop = () =>
    Math.max(0, el.getBoundingClientRect().top + window.scrollY - HEADING_SCROLL_OFFSET)

  window.scrollTo({ top: computeTop(), behavior: 'smooth' })

  // If images above the heading are still loading and shift layout height,
  // re-align once they finish loading so the target heading lands cleanly in view.
  const container = el.closest('.markdown-body')
  if (!container) return
  const pendingImages = Array.from(container.querySelectorAll('img')).filter(
    (img) => !img.complete,
  )
  if (pendingImages.length === 0) return

  let expired = false
  const realign = () => {
    if (expired) return
    const currentTop = el.getBoundingClientRect().top
    if (Math.abs(currentTop - HEADING_SCROLL_OFFSET) > 36) {
      window.scrollTo({ top: computeTop(), behavior: 'smooth' })
    }
  }
  pendingImages.forEach((img) => {
    img.addEventListener('load', realign, { once: true })
    img.addEventListener('error', realign, { once: true })
  })
  window.setTimeout(() => {
    expired = true
  }, 2500)
}

function CodeBlock({ code, language }: { code: string; language: string }) {
  const [copied, setCopied] = useState(false)
  const tokens = useMemo(() => tokenizeCode(code, language), [code, language])

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div className="code-block-wrap">
      <div className="code-block-header">
        <span className="code-lang-badge">{language || 'text'}</span>
        <button
          type="button"
          className={copied ? 'code-copy-btn is-copied' : 'code-copy-btn'}
          onClick={handleCopy}
          aria-label="Copy code"
        >
          {copied ? (
            <>
              <CheckIcon size={13} />
              <span>Copied</span>
            </>
          ) : (
            <>
              <CopyIcon size={13} />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="code-pre">
        <code>
          {tokens.map((tok, i) =>
            tok.type === 'plain' ? (
              tok.value
            ) : (
              <span key={i} className={`hl-${tok.type}`}>
                {tok.value}
              </span>
            ),
          )}
        </code>
      </pre>
    </div>
  )
}

interface MarkdownBodyProps {
  content: string
  onOpenImage: (src: string, alt: string) => void
}

const NoteMarkdownBody = memo(function NoteMarkdownBody({
  content,
  onOpenImage,
}: MarkdownBodyProps) {
  const renderHeading = (
    Tag: 'h1' | 'h2' | 'h3' | 'h4',
    children: ReactNode,
  ) => (
    <Tag className="doc-heading">
      <span>{children}</span>
      <button
        type="button"
        className="heading-anchor-btn"
        aria-label="Scroll to section"
        onClick={(e) => {
          const id = e.currentTarget.closest('.doc-heading')?.id
          if (id) scrollToHeadingId(id)
        }}
      >
        #
      </button>
    </Tag>
  )

  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkMath]}
      rehypePlugins={[rehypeRaw, rehypeKatex]}
      components={{
        h1: ({ children }) => renderHeading('h1', children),
        h2: ({ children }) => renderHeading('h2', children),
        h3: ({ children }) => renderHeading('h3', children),
        h4: ({ children }) => renderHeading('h4', children),
        pre: ({ children }) => {
          const child = Array.isArray(children) ? children[0] : children
          if (child && typeof child === 'object' && 'props' in child) {
            const props = (
              child as { props?: { className?: string; children?: ReactNode } }
            ).props
            const className = props?.className ?? ''
            const langMatch = className.match(/language-([\w-]+)/)
            const rawCode = reactNodeToText(props?.children).replace(/\n$/, '')
            return <CodeBlock code={rawCode} language={langMatch?.[1] ?? ''} />
          }
          return <pre>{children}</pre>
        },
        table: ({ children }) => (
          <div className="table-scroll-wrap">
            <table>{children}</table>
          </div>
        ),
        img: ({ node: _node, src, alt, width, height, ...props }) => {
          const resolved = resolveNoteImageSrc(src) ?? ''
          return (
            <figure className="doc-figure">
              <button
                type="button"
                className="doc-image-btn"
                onClick={() => resolved && onOpenImage(resolved, alt ?? '')}
                title="Click to inspect full diagram"
              >
                <img
                  src={resolved}
                  alt={alt ?? ''}
                  width={width}
                  height={height}
                  decoding="async"
                  {...props}
                />
              </button>
              {alt && <figcaption className="doc-figcaption">{alt}</figcaption>}
            </figure>
          )
        },
      }}
    >
      {content}
    </ReactMarkdown>
  )
})

function filterTocTree(nodes: TocTreeNode[], query: string): TocTreeNode[] {
  const q = query.trim().toLowerCase()
  if (!q) return nodes
  const out: TocTreeNode[] = []
  for (const node of nodes) {
    const filteredChildren = filterTocTree(node.children, q)
    if (node.text.toLowerCase().includes(q) || filteredChildren.length > 0) {
      out.push({ ...node, children: filteredChildren })
    }
  }
  return out
}

function collectCollapsibleIds(nodes: TocTreeNode[], out: string[] = []): string[] {
  for (const n of nodes) {
    if (n.children.length > 0) {
      out.push(n.id)
      collectCollapsibleIds(n.children, out)
    }
  }
  return out
}

interface TocBranchProps {
  nodes: TocTreeNode[]
  activeId: string
  collapsedIds: Set<string>
  filtering: boolean
  onToggle: (id: string) => void
  onSelect: (id: string) => void
}

function TocBranch({
  nodes,
  activeId,
  collapsedIds,
  filtering,
  onToggle,
  onSelect,
}: TocBranchProps) {
  return (
    <ul className="toc-list">
      {nodes.map((node) => {
        const hasChildren = node.children.length > 0
        const isCollapsed = !filtering && collapsedIds.has(node.id)
        const isActive = activeId === node.id

        return (
          <li
            key={node.id}
            className={`toc-item toc-level-${Math.min(node.level, 4)}${isCollapsed ? ' is-collapsed' : ''}`}
          >
            <div className={isActive ? 'toc-row is-active' : 'toc-row'} data-toc-id={node.id}>
              {hasChildren ? (
                <button
                  type="button"
                  className="toc-toggle"
                  aria-label={isCollapsed ? 'Expand section' : 'Collapse section'}
                  aria-expanded={!isCollapsed}
                  onClick={() => onToggle(node.id)}
                >
                  <ChevronDownIcon size={12} />
                </button>
              ) : (
                <span className="toc-spacer" aria-hidden="true" />
              )}
              <button
                type="button"
                className="toc-link"
                title={node.text}
                onClick={() => onSelect(node.id)}
              >
                {node.text}
              </button>
            </div>

            {hasChildren && !isCollapsed && (
              <TocBranch
                nodes={node.children}
                activeId={activeId}
                collapsedIds={collapsedIds}
                filtering={filtering}
                onToggle={onToggle}
                onSelect={onSelect}
              />
            )}
          </li>
        )
      })}
    </ul>
  )
}

export default function NoteDetail() {
  const { slug } = useParams<{ slug: string }>()
  const decodedSlug = slug ? decodeURIComponent(slug) : ''
  const note = notes.find((n) => n.slug === decodedSlug || n.slug === slug)

  const contentRef = useRef<HTMLDivElement>(null)
  const tocNavRef = useRef<HTMLElement>(null)
  const scrollLockUntilRef = useRef<number>(0)

  const [headings, setHeadings] = useState<TocHeading[]>([])
  const [sidebarTab, setSidebarTab] = useState<'toc' | 'topic'>('toc')
  const [tocFilter, setTocFilter] = useState('')
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set())
  const [activeId, setActiveId] = useState('')
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [scrollProgress, setScrollProgress] = useState(0)
  const [showBackTop, setShowBackTop] = useState(false)
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(null)

  const tocTree = useMemo(() => buildTocTree(headings), [headings])
  const visibleTocTree = useMemo(() => filterTocTree(tocTree, tocFilter), [tocTree, tocFilter])
  const allCollapsibleIds = useMemo(() => collectCollapsibleIds(tocTree), [tocTree])

  const groupNotes = useMemo(() => {
    if (!note) return []
    return notes
      .filter((n) => n.group === note.group)
      .sort((a, b) => (a.date || '').localeCompare(b.date || '') || a.title.localeCompare(b.title))
  }, [note])

  const currentIdx = note ? groupNotes.findIndex((n) => n.slug === note.slug) : -1
  const prevNote = currentIdx > 0 ? groupNotes[currentIdx - 1] : undefined
  const nextNote =
    currentIdx >= 0 && currentIdx < groupNotes.length - 1 ? groupNotes[currentIdx + 1] : undefined

  // Extract headings directly from the rendered DOM so TOC IDs are 100% guaranteed to match.
  useLayoutEffect(() => {
    const container = contentRef.current
    if (!container || !note) {
      setHeadings([])
      setActiveId('')
      return
    }

    const domHeadings = Array.from(container.querySelectorAll<HTMLElement>('h1, h2, h3, h4'))
    const slugify = createSlugger()
    const extracted: TocHeading[] = []

    for (const el of domHeadings) {
      const clone = el.cloneNode(true) as HTMLElement
      clone.querySelectorAll('.heading-anchor-btn, .katex-mathml').forEach((node) => node.remove())
      const text = (clone.textContent ?? '').replace(/\s+/g, ' ').trim()
      if (!text) continue

      const id = `sec-${slugify(text)}`
      el.id = id
      el.classList.add('doc-heading')

      extracted.push({
        id,
        text,
        level: Number(el.tagName.slice(1)),
      })
    }

    setHeadings(extracted)
    setActiveId(extracted[0]?.id ?? '')
    setTocFilter('')
    setCollapsedIds(new Set())
    setMobileSidebarOpen(false)
    setLightbox(null)
  }, [note])

  // Reading progress, back-to-top button, and accurate scroll-spy active heading
  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement
      const maxScroll = doc.scrollHeight - window.innerHeight
      const pct =
        maxScroll > 0 ? Math.min(100, Math.max(0, (window.scrollY / maxScroll) * 100)) : 0
      setScrollProgress(pct)
      setShowBackTop(window.scrollY > 420)

      if (headings.length === 0 || Date.now() < scrollLockUntilRef.current) return

      const threshold = HEADING_SCROLL_OFFSET + 24
      let current = headings[0].id
      for (const h of headings) {
        const el = document.getElementById(h.id)
        if (!el) continue
        if (el.getBoundingClientRect().top <= threshold) {
          current = h.id
        } else {
          break
        }
      }
      setActiveId(current)
    }

    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [headings])

  // Keep active TOC row visible inside sidebar without scrolling the main window
  useEffect(() => {
    if (!activeId || sidebarTab !== 'toc') return
    const nav = tocNavRef.current
    if (!nav) return
    const row = nav.querySelector<HTMLElement>(`[data-toc-id="${CSS.escape(activeId)}"]`)
    if (!row) return

    const navRect = nav.getBoundingClientRect()
    const rowRect = row.getBoundingClientRect()
    if (rowRect.top < navRect.top + 12) {
      nav.scrollTop -= navRect.top + 12 - rowRect.top
    } else if (rowRect.bottom > navRect.bottom - 12) {
      nav.scrollTop += rowRect.bottom - (navRect.bottom - 12)
    }
  }, [activeId, sidebarTab])

  // Close lightbox on Escape
  useEffect(() => {
    if (!lightbox) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightbox])

  const handleOpenImage = useCallback((src: string, alt: string) => {
    setLightbox({ src, alt })
  }, [])

  const handleToggleTocNode = useCallback((id: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const handleSelectTocNode = useCallback((id: string) => {
    scrollLockUntilRef.current = Date.now() + 750
    setActiveId(id)
    setMobileSidebarOpen(false)
    scrollToHeadingId(id)
  }, [])

  if (!note) {
    return (
      <div className="page-container page-pad">
        <div className="empty-box">
          <h1>Note not found</h1>
          <p>The requested note does not exist or may have moved.</p>
          <Link to="/notes" className="btn btn-secondary">
            <ArrowLeftIcon size={14} />
            <span>Back to notes</span>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="reader-layout">
      {/* Hairline Reading Progress Bar */}
      <div className="reading-progress-track" aria-hidden="true">
        <div className="reading-progress-bar" style={{ width: `${scrollProgress}%` }} />
      </div>

      {/* Mobile Sidebar Backdrop */}
      {mobileSidebarOpen && (
        <div
          className="sidebar-backdrop"
          aria-hidden="true"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* Left Fixed Documentation Sidebar */}
      <aside
        id="reader-sidebar"
        className={mobileSidebarOpen ? 'reader-sidebar is-open' : 'reader-sidebar'}
        aria-label="Document outline and topic navigation"
      >
        <div className="sidebar-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={sidebarTab === 'toc'}
            className={sidebarTab === 'toc' ? 'sidebar-tab is-active' : 'sidebar-tab'}
            onClick={() => setSidebarTab('toc')}
          >
            Outline ({headings.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={sidebarTab === 'topic'}
            className={sidebarTab === 'topic' ? 'sidebar-tab is-active' : 'sidebar-tab'}
            onClick={() => setSidebarTab('topic')}
          >
            Topic ({groupNotes.length})
          </button>
        </div>

        {sidebarTab === 'toc' ? (
          <div className="sidebar-pane">
            <div className="sidebar-toolbar">
              <span className="sidebar-label">Contents</span>
              <div className="sidebar-actions">
                <button
                  type="button"
                  className="sidebar-text-btn"
                  onClick={() => setCollapsedIds(new Set())}
                >
                  Expand
                </button>
                <button
                  type="button"
                  className="sidebar-text-btn"
                  onClick={() => setCollapsedIds(new Set(allCollapsibleIds))}
                >
                  Collapse
                </button>
              </div>
            </div>

            <div className="sidebar-filter-wrap">
              <input
                type="text"
                className="sidebar-filter-input"
                placeholder="Filter headings..."
                value={tocFilter}
                onChange={(e) => setTocFilter(e.target.value)}
              />
            </div>

            <nav className="toc-nav" ref={tocNavRef} aria-label="Table of contents">
              {visibleTocTree.length === 0 ? (
                <p className="toc-empty">
                  {headings.length === 0 ? 'No headings in this note.' : 'No matching headings.'}
                </p>
              ) : (
                <TocBranch
                  nodes={visibleTocTree}
                  activeId={activeId}
                  collapsedIds={collapsedIds}
                  filtering={Boolean(tocFilter.trim())}
                  onToggle={handleToggleTocNode}
                  onSelect={handleSelectTocNode}
                />
              )}
            </nav>
          </div>
        ) : (
          <div className="sidebar-pane">
            <div className="sidebar-toolbar">
              <span className="sidebar-label">{note.group}</span>
              <Link
                to={`/notes?group=${encodeURIComponent(note.group)}`}
                className="sidebar-text-btn"
              >
                All
              </Link>
            </div>
            <nav className="topic-sibling-list" aria-label="Notes in this topic">
              {groupNotes.map((sibling, i) => {
                const isCurrent = sibling.slug === note.slug
                return (
                  <Link
                    key={sibling.slug}
                    to={`/notes/${encodeURIComponent(sibling.slug)}`}
                    className={isCurrent ? 'sibling-link is-active' : 'sibling-link'}
                  >
                    <span className="sibling-index">{String(i + 1).padStart(2, '0')}</span>
                    <span className="sibling-title">{sibling.title}</span>
                  </Link>
                )
              })}
            </nav>
          </div>
        )}
      </aside>

      {/* Main Content Area */}
      <div className="reader-content-wrap">
        <div className="reader-mobile-bar">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setMobileSidebarOpen(true)}
          >
            <SidebarIcon size={15} />
            <span>Outline &amp; Topic</span>
          </button>
          <Link to="/notes" className="inline-link is-muted">
            <ArrowLeftIcon size={13} />
            <span>All Notes</span>
          </Link>
        </div>

        <article className="reader-article">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/notes">Notes</Link>
            <span aria-hidden="true">/</span>
            <Link to={`/notes?group=${encodeURIComponent(note.group)}`}>{note.group}</Link>
            <span aria-hidden="true">/</span>
            <span className="breadcrumb-current">{note.title}</span>
          </nav>

          <header className="article-header">
            <div className="article-badges">
              <span
                className={note.category === 'tech' ? 'kind-pill is-tech' : 'kind-pill is-course'}
              >
                {categoryLabels[note.category]}
              </span>
              {note.group && (
                <Link
                  to={`/notes?group=${encodeURIComponent(note.group)}`}
                  className="group-pill-link"
                >
                  {note.group}
                </Link>
              )}
              {note.date && <time className="mono-meta">{note.date}</time>}
            </div>

            <h1 className="article-title">{note.title}</h1>

            <div className="article-metrics">
              <span>{formatWordCount(note.wordCount)} words</span>
              {note.imageCount > 0 && (
                <>
                  <span>·</span>
                  <span>
                    {note.imageCount} {note.imageCount === 1 ? 'figure' : 'figures'}
                  </span>
                </>
              )}
              <span>·</span>
              <span>{formatReadingTime(note.readingMinutes)}</span>
            </div>

            {note.tags.length > 0 && (
              <div className="tag-row">
                {note.tags.map((tag) => (
                  <Link
                    key={tag}
                    to={`/notes?tag=${encodeURIComponent(tag)}`}
                    className="tag-pill is-interactive"
                  >
                    <HashIcon size={11} />
                    <span>{tag}</span>
                  </Link>
                ))}
              </div>
            )}
          </header>

          {note.slug.toLowerCase() === 'lsm-tree' && (
            <a
              href="https://waterfall1889.github.io/Log-Structure-Merged-Tree/"
              target="_blank"
              rel="noreferrer"
              className="companion-docs-banner"
            >
              <div className="companion-docs-left">
                <span className="card-icon-badge">
                  <DatabaseIcon size={15} />
                </span>
                <div>
                  <div className="companion-docs-title">
                    Looking for the full C++20 LSM-Tree implementation docs?
                  </div>
                  <div className="companion-docs-sub">
                    Visit the dedicated companion site:
                    waterfall1889.github.io/Log-Structure-Merged-Tree
                  </div>
                </div>
              </div>
              <ArrowUpRightIcon size={16} />
            </a>
          )}

          <div className="markdown-body" ref={contentRef}>
            <NoteMarkdownBody content={note.content} onOpenImage={handleOpenImage} />
          </div>

          <nav className="pager-nav" aria-label="Topic note navigation">
            {prevNote ? (
              <Link
                to={`/notes/${encodeURIComponent(prevNote.slug)}`}
                className="pager-card"
              >
                <span className="pager-label">
                  <ArrowLeftIcon size={13} /> Previous in {note.group}
                </span>
                <span className="pager-title">{prevNote.title}</span>
              </Link>
            ) : (
              <Link to="/notes" className="pager-card">
                <span className="pager-label">
                  <ArrowLeftIcon size={13} /> Back to Index
                </span>
                <span className="pager-title">All Notes</span>
              </Link>
            )}

            {nextNote ? (
              <Link
                to={`/notes/${encodeURIComponent(nextNote.slug)}`}
                className="pager-card is-next"
              >
                <span className="pager-label">
                  Next in {note.group} <ArrowRightIcon size={13} />
                </span>
                <span className="pager-title">{nextNote.title}</span>
              </Link>
            ) : (
              <div />
            )}
          </nav>
        </article>
      </div>

      {/* Back to top floating action */}
      {showBackTop && (
        <button
          type="button"
          className="back-to-top-btn"
          aria-label="Back to top"
          title="Back to top"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          <ArrowUpIcon size={16} />
        </button>
      )}

      {/* Diagram Lightbox Modal */}
      {lightbox && (
        <div
          className="lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Diagram preview"
          onClick={() => setLightbox(null)}
        >
          <button
            type="button"
            className="lightbox-close"
            aria-label="Close preview"
            onClick={() => setLightbox(null)}
          >
            <CloseIcon size={18} />
          </button>
          <div className="lightbox-stage" onClick={(e) => e.stopPropagation()}>
            <img src={lightbox.src} alt={lightbox.alt} className="lightbox-img" />
            {lightbox.alt && <p className="lightbox-caption">{lightbox.alt}</p>}
          </div>
        </div>
      )}
    </div>
  )
}
