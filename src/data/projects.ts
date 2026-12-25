export interface ProjectLink {
  label: string
  url: string
  kind?: 'docs' | 'repo' | 'demo'
}

export interface Project {
  slug: string
  title: string
  period: string
  status?: 'active' | 'completed'
  featured?: boolean
  summary: string
  description: string
  highlights?: string[]
  tags: string[]
  links: ProjectLink[]
  relatedNoteSlug?: string
}

export const projects: Project[] = [
  {
    slug: 'lsm-tree-kv-store',
    title: 'LSM-Tree Based Key-Value Storage Engine',
    period: 'In Progress',
    status: 'active',
    featured: true,
    summary:
      'A LevelDB/MiniLSM-inspired persistent key-value storage engine built from scratch in modern C++, complete with live architecture documentation.',
    description:
      'Designed and implemented a full write/read path from scratch: a SkipList-based MemTable, immutable SSTable persistence, and multi-level compaction, matching the core architecture used in production LSM engines such as LevelDB and RocksDB. Accelerated point-lookup performance using Bloom Filters combined with MurmurHash3 indexing to reduce unnecessary disk reads for negative lookups. Implemented the memory-to-disk write pipeline and binary serialization layer, handling multi-level storage organization and compaction triggers. Directly informed by coursework in Computer System Engineering (GFS, RPC, distributed consistency) and Advanced Data Structure (skip lists, Bloom filters, hashing).',
    highlights: [
      'SkipList-backed MemTable with CoW state snapshots & range iterators',
      'Block-structured SSTables with Bloom Filters (MurmurHash3) & sparse indexing',
      'WAL recovery, Manifest tracking, background Flush & Multi-Level Compaction',
      'Dedicated companion engineering documentation site with architecture diagrams',
    ],
    tags: ['C++20', 'C++17', 'Storage Systems', 'Data Structures', 'LSM-Tree'],
    links: [
      {
        label: 'Live Architecture Docs',
        url: 'https://waterfall1889.github.io/Log-Structure-Merged-Tree/',
        kind: 'docs',
      },
      {
        label: 'GitHub Repo',
        url: 'https://github.com/waterfall1889/Log-Structure-Merged-Tree',
        kind: 'repo',
      },
    ],
    relatedNoteSlug: 'LSM-Tree',
  },
  {
    slug: 'basic-interpreter',
    title: 'BASIC Language Interpreter',
    period: 'Dec 2024 – Jan 2025',
    status: 'completed',
    summary: 'A graphical BASIC language interpreter with an integrated interactive debugger.',
    description:
      'Built a graphical interpreter for the BASIC language with full lexical analysis, syntax parsing, runtime execution, and error handling. Implemented an integrated debugger supporting breakpoints, step-by-step execution, variable inspection, and infinite-loop detection.',
    highlights: [
      'Full lexer, recursive-descent parser, AST execution & diagnostic errors',
      'Interactive Qt debugger with breakpoints, stepping & live variable watch',
      'Runtime infinite-loop detection and execution state visualization',
    ],
    tags: ['C++', 'Qt', 'Compilers'],
    links: [
      {
        label: 'GitHub Repo',
        url: 'https://github.com/waterfall1889/BASIC-Interpreter-project',
        kind: 'repo',
      },
    ],
  },
  {
    slug: 'avant-garde-bookstore',
    title: 'Avant-garde Bookstore',
    period: 'Mar – Jun 2025',
    status: 'completed',
    summary: 'A full-stack e-commerce platform with polyglot persistence and Redis caching.',
    description:
      'Built a full-stack e-commerce platform with polyglot persistence across MySQL, MongoDB, and Neo4j, paired with Redis caching for performance. Developed both the React frontend and the Spring Boot backend.',
    highlights: [
      'Polyglot storage across relational (MySQL), document (MongoDB), and graph (Neo4j)',
      'Redis caching layer for hot catalog reads and session state',
      'Decoupled React SPA frontend and Spring Boot REST backend',
    ],
    tags: ['React', 'Spring Boot', 'MySQL', 'Neo4j', 'MongoDB', 'Redis'],
    links: [
      {
        label: 'Frontend Repo',
        url: 'https://github.com/waterfall1889/bookstore-frontend-work',
        kind: 'repo',
      },
      {
        label: 'Backend Repo',
        url: 'https://github.com/waterfall1889/bookstore-backend-work',
        kind: 'repo',
      },
    ],
  },
  {
    slug: 'voyage-mate',
    title: 'Voyage-Mate',
    period: 'Jun – Jul 2025',
    status: 'completed',
    summary: 'An intelligent travel assistant with conversational interaction and full-text search.',
    description:
      'Built an intelligent travel assistant featuring conversational interaction and Elasticsearch-based full-text search, with a React frontend and a Spring Boot backend backed by MySQL.',
    highlights: [
      'Conversational travel planning interface powered by structured backend workflows',
      'Elasticsearch-backed full-text retrieval for destinations and itineraries',
      'React frontend paired with Spring Boot & MySQL persistence',
    ],
    tags: ['React', 'Spring Boot', 'MySQL', 'Elasticsearch'],
    links: [
      {
        label: 'GitHub Repo',
        url: 'https://github.com/tomorrowonce1010/new-voyage-mate',
        kind: 'repo',
      },
    ],
  },
]
