export interface HighlightToken {
  type: 'plain' | 'comment' | 'string' | 'keyword' | 'number' | 'type' | 'title'
  value: string
}

const KEYWORDS = new Set([
  // General / C / Java / JS / Python / Rust / Go
  'if', 'else', 'elif', 'for', 'while', 'do', 'switch', 'case', 'default', 'break', 'continue',
  'return', 'try', 'catch', 'finally', 'throw', 'throws', 'raise', 'except', 'with', 'as',
  'import', 'from', 'export', 'package', 'include', 'define', 'using', 'namespace',
  'class', 'struct', 'interface', 'enum', 'union', 'typedef', 'type', 'extends', 'implements',
  'public', 'private', 'protected', 'static', 'final', 'const', 'let', 'var', 'auto', 'void',
  'new', 'delete', 'this', 'super', 'self', 'true', 'false', 'null', 'nullptr', 'None', 'True', 'False',
  'def', 'lambda', 'async', 'await', 'yield', 'pass', 'in', 'is', 'not', 'and', 'or', 'fn', 'mut', 'pub',
  'function', 'of', 'typeof', 'instanceof', 'synchronized', 'volatile', 'virtual', 'override', 'template',
  // SQL
  'SELECT', 'FROM', 'WHERE', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE', 'CREATE',
  'TABLE', 'INDEX', 'ALTER', 'DROP', 'JOIN', 'LEFT', 'RIGHT', 'INNER', 'OUTER', 'ON', 'GROUP',
  'BY', 'ORDER', 'HAVING', 'LIMIT', 'OFFSET', 'AS', 'AND', 'OR', 'NOT', 'NULL', 'PRIMARY', 'KEY',
  'FOREIGN', 'REFERENCES', 'UNIQUE', 'DEFAULT', 'BEGIN', 'COMMIT', 'ROLLBACK', 'EXPLAIN',
  'PARTITION', 'RANGE', 'HASH', 'ENGINE', 'CHARSET', 'DISTINCT', 'UNION', 'ALL', 'EXISTS',
  'select', 'from', 'where', 'insert', 'into', 'values', 'update', 'set', 'delete', 'create',
  'table', 'index', 'alter', 'drop', 'join', 'left', 'right', 'inner', 'on', 'group', 'by',
  'order', 'having', 'limit', 'begin', 'commit', 'rollback', 'explain', 'partition', 'distinct',
  // GraphQL
  'query', 'mutation', 'subscription', 'fragment', 'schema', 'scalar', 'input', 'directive',
  // Bash / Nginx
  'server', 'location', 'upstream', 'listen', 'proxy_pass', 'http', 'events', 'worker_processes',
  'echo', 'export', 'fi', 'then', 'done', 'esac', 'sudo', 'docker', 'kubectl', 'git', 'curl',
])

const TYPES = new Set([
  'int', 'long', 'short', 'char', 'float', 'double', 'bool', 'boolean', 'byte', 'uint8_t',
  'uint16_t', 'uint32_t', 'uint64_t', 'int32_t', 'int64_t', 'size_t', 'string', 'String',
  'Integer', 'Long', 'Boolean', 'Object', 'List', 'Map', 'Set', 'Array', 'Promise', 'Record',
  'VARCHAR', 'INT', 'BIGINT', 'TEXT', 'DATETIME', 'TIMESTAMP', 'DECIMAL', 'BOOLEAN', 'ID',
  'Float', 'vector', 'shared_ptr', 'unique_ptr', 'optional',
])

const SKIP_LANGS = new Set(['', 'text', 'txt', 'plaintext', 'plain', 'ascii'])

export function tokenizeCode(code: string, lang?: string): HighlightToken[] {
  const normalizedLang = (lang ?? '').toLowerCase().trim()
  if (SKIP_LANGS.has(normalizedLang)) {
    return [{ type: 'plain', value: code }]
  }

  const tokens: HighlightToken[] = []
  let i = 0
  const len = code.length

  const push = (type: HighlightToken['type'], value: string) => {
    if (!value) return
    const prev = tokens[tokens.length - 1]
    if (prev && prev.type === type) {
      prev.value += value
    } else {
      tokens.push({ type, value })
    }
  }

  while (i < len) {
    const ch = code[i]
    const next = code[i + 1]

    // Line comments: //, --, # (for python/bash/yaml/nginx/graphql)
    if (
      (ch === '/' && next === '/') ||
      (ch === '-' && next === '-' && (normalizedLang === 'sql' || normalizedLang === 'mysql')) ||
      (ch === '#' &&
        ['python', 'py', 'bash', 'sh', 'shell', 'yaml', 'yml', 'nginx', 'graphql'].includes(
          normalizedLang,
        ))
    ) {
      let end = code.indexOf('\n', i)
      if (end === -1) end = len
      push('comment', code.slice(i, end))
      i = end
      continue
    }

    // Block comments /* ... */
    if (ch === '/' && next === '*') {
      const end = code.indexOf('*/', i + 2)
      const sliceEnd = end === -1 ? len : end + 2
      push('comment', code.slice(i, sliceEnd))
      i = sliceEnd
      continue
    }

    // Strings: "...", '...', `...`
    if (ch === '"' || ch === "'" || ch === '`') {
      const quote = ch
      let j = i + 1
      while (j < len) {
        if (code[j] === '\\') {
          j += 2
          continue
        }
        if (code[j] === quote) {
          j++
          break
        }
        if (code[j] === '\n' && quote !== '`') break
        j++
      }
      const raw = code.slice(i, j)
      // In JSON, keys before ':' get title color
      if (normalizedLang === 'json' && quote === '"') {
        let k = j
        while (k < len && (code[k] === ' ' || code[k] === '\t')) k++
        push(code[k] === ':' ? 'title' : 'string', raw)
      } else {
        push('string', raw)
      }
      i = j
      continue
    }

    // Numbers
    if (/[0-9]/.test(ch) && (i === 0 || !/[A-Za-z0-9_]/.test(code[i - 1]))) {
      let j = i + 1
      while (j < len && /[0-9a-fA-FxX._]/.test(code[j])) j++
      push('number', code.slice(i, j))
      i = j
      continue
    }

    // Identifiers / Keywords / Types / Function calls
    if (/[A-Za-z_@$]/.test(ch)) {
      let j = i + 1
      while (j < len && /[A-Za-z0-9_-]/.test(code[j])) {
        // Don't consume '-' except in CSS/YAML/Nginx
        if (
          code[j] === '-' &&
          !['css', 'yaml', 'yml', 'nginx'].includes(normalizedLang)
        ) {
          break
        }
        j++
      }
      const word = code.slice(i, j)
      if (KEYWORDS.has(word)) {
        push('keyword', word)
      } else if (TYPES.has(word)) {
        push('type', word)
      } else if (code[j] === '(') {
        push('title', word)
      } else if (
        (normalizedLang === 'yaml' || normalizedLang === 'yml' || normalizedLang === 'css') &&
        code[j] === ':'
      ) {
        push('title', word)
      } else {
        push('plain', word)
      }
      i = j
      continue
    }

    push('plain', ch)
    i++
  }

  return tokens
}
