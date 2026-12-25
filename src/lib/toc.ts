export interface TocHeading {
  id: string
  text: string
  level: number
}

export interface TocTreeNode extends TocHeading {
  children: TocTreeNode[]
}

function cleanHeadingText(raw: string): string {
  return raw
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/_([^_]+)_/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/#+$/, '')
    .trim()
}

export function createSlugger() {
  const counts = new Map<string, number>()

  return (rawText: string): string => {
    const cleaned = cleanHeadingText(rawText)
    const base =
      cleaned
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s-]/gu, '')
        .trim()
        .replace(/\s+/g, '-') || 'section'

    const seen = counts.get(base) ?? 0
    counts.set(base, seen + 1)
    return seen === 0 ? base : `${base}-${seen}`
  }
}

/** Extract h1-h4 headings from raw Markdown while ignoring fenced code blocks. */
export function extractHeadings(markdown: string): TocHeading[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const slugify = createSlugger()
  const headings: TocHeading[] = []
  let inFence = false
  let fenceChar = ''

  for (const line of lines) {
    const fenceMatch = line.match(/^\s*(```|~~~)/)
    if (fenceMatch) {
      if (!inFence) {
        inFence = true
        fenceChar = fenceMatch[1]
      } else if (fenceMatch[1] === fenceChar) {
        inFence = false
        fenceChar = ''
      }
      continue
    }
    if (inFence) continue

    const match = line.match(/^(#{1,4})\s+(.+?)\s*$/)
    if (!match) continue
    const level = match[1].length
    const text = cleanHeadingText(match[2])
    if (!text) continue
    headings.push({
      id: slugify(text),
      text,
      level,
    })
  }

  return headings
}

/** Nest flat heading list into a hierarchical tree (up to 4 levels). */
export function buildTocTree(headings: TocHeading[]): TocTreeNode[] {
  const root: TocTreeNode[] = []
  const stack: TocTreeNode[] = []

  for (const h of headings) {
    const node: TocTreeNode = { ...h, children: [] }
    while (stack.length > 0 && stack[stack.length - 1].level >= node.level) {
      stack.pop()
    }
    if (stack.length === 0) {
      root.push(node)
    } else {
      stack[stack.length - 1].children.push(node)
    }
    stack.push(node)
  }

  return root
}

/** Flatten React children into plain text to compute identical heading IDs during render. */
export function reactNodeToText(node: unknown): string {
  if (node == null || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(reactNodeToText).join('')
  if (typeof node === 'object' && 'props' in node) {
    const props = (node as { props?: { children?: unknown } }).props
    return reactNodeToText(props?.children)
  }
  return ''
}
