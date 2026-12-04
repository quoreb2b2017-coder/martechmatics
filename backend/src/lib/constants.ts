/**
 * Single source of truth for site structure: sections, stack layers, content
 * formats, workflow states and roles. Both the CMS config and the frontend read
 * from here so labels and URLs never drift apart.
 */

export const SITE = {
  name: 'MartechMatics',
  url: (process.env.NEXT_PUBLIC_SITE_URL || 'https://martechmatics.com').replace(/\/$/, ''),
  tagline: 'The Intelligence Behind Modern Marketing.',
  description:
    'Reporting, analysis and practical guides on marketing technology, demand generation, revenue operations, data and AI for B2B marketing teams.',
  locale: 'en_US',
} as const

/* ------------------------------------------------------------------ */
/* Navigation sections                                                 */
/* ------------------------------------------------------------------ */

export type SectionKey =
  'news' | 'martech' | 'demand-generation' | 'marketing-automation' | 'abm-intent' | 'ai-analytics'

export const SECTIONS: Record<SectionKey, { label: string; description: string }> = {
  news: {
    label: 'News',
    description:
      'Product releases, funding, acquisitions, leadership moves and regulation across the marketing technology industry, with context on what each development means.',
  },
  martech: {
    label: 'Martech',
    description:
      'Stack strategy, platform architecture, CRM and revenue operations, and the advertising technology that B2B teams buy, integrate and operate.',
  },
  'demand-generation': {
    label: 'Demand Generation',
    description:
      'Pipeline strategy, qualification frameworks, content syndication and the measurement that connects marketing programs to revenue.',
  },
  'marketing-automation': {
    label: 'Marketing Automation',
    description:
      'Workflow design, lifecycle programs, nurture, segmentation and the operations work that keeps automation reliable.',
  },
  'abm-intent': {
    label: 'ABM and Intent',
    description:
      'Account-based strategy, buying committees, intent signals, enrichment and the data practices behind account intelligence.',
  },
  'ai-analytics': {
    label: 'AI and Analytics',
    description:
      'Practical AI in marketing, governance, customer data platforms, journey orchestration and measurement.',
  },
}

export const SECTION_KEYS = Object.keys(SECTIONS) as SectionKey[]

export function isSectionKey(value: string): value is SectionKey {
  return (SECTION_KEYS as string[]).includes(value)
}

/* ------------------------------------------------------------------ */
/* Stack layers: the visual and conceptual frame for the pillars       */
/* ------------------------------------------------------------------ */

export type LayerKey =
  'strategy' | 'intelligence' | 'activation' | 'orchestration' | 'data' | 'newsroom'

export const LAYERS: Record<LayerKey, { label: string; summary: string }> = {
  strategy: {
    label: 'Stack strategy',
    summary: 'How the whole stack is chosen, connected and run',
  },
  intelligence: {
    label: 'Intelligence layer',
    summary: 'AI, analytics and the customer view that inform decisions',
  },
  activation: {
    label: 'Activation layer',
    summary: 'Where accounts and audiences are reached',
  },
  orchestration: {
    label: 'Orchestration layer',
    summary: 'Programs, workflows and the path from interest to pipeline',
  },
  data: {
    label: 'Data layer',
    summary: 'Records, signals and the systems of record underneath',
  },
  newsroom: {
    label: 'Newsroom',
    summary: 'What changed across the industry',
  },
}

export const LAYER_KEYS = Object.keys(LAYERS) as LayerKey[]

/* ------------------------------------------------------------------ */
/* Content formats                                                     */
/* ------------------------------------------------------------------ */

/**
 * A family groups formats that share a presentation template. Formats inside a
 * family differ in labels and small details; families differ in layout.
 */
export type FormatFamily = 'news' | 'analysis' | 'opinion' | 'resource' | 'research' | 'software'

export const FORMATS = {
  'breaking-news': { label: 'Breaking news', family: 'news', schemaType: 'NewsArticle' },
  news: { label: 'News', family: 'news', schemaType: 'ReportageNewsArticle' },
  analysis: { label: 'Analysis', family: 'analysis', schemaType: 'AnalysisNewsArticle' },
  interview: { label: 'Interview', family: 'analysis', schemaType: 'NewsArticle' },
  'case-study': { label: 'Case study', family: 'analysis', schemaType: 'Article' },
  opinion: { label: 'Opinion', family: 'opinion', schemaType: 'OpinionNewsArticle' },
  'expert-contribution': {
    label: 'Expert contribution',
    family: 'opinion',
    schemaType: 'OpinionNewsArticle',
  },
  guide: { label: 'How-to guide', family: 'resource', schemaType: 'Article' },
  explainer: { label: 'Explainer', family: 'resource', schemaType: 'BackgroundNewsArticle' },
  playbook: { label: 'Playbook', family: 'resource', schemaType: 'Article' },
  framework: { label: 'Framework', family: 'resource', schemaType: 'Article' },
  template: { label: 'Template', family: 'resource', schemaType: 'Article' },
  research: { label: 'Research report', family: 'research', schemaType: 'Report' },
  'buying-guide': { label: 'Buying guide', family: 'software', schemaType: 'Article' },
  'pricing-explainer': { label: 'Pricing explainer', family: 'software', schemaType: 'Article' },
  'integration-guide': { label: 'Integration guide', family: 'software', schemaType: 'Article' },
  checklist: { label: 'Evaluation checklist', family: 'software', schemaType: 'Article' },
} as const satisfies Record<string, { label: string; family: FormatFamily; schemaType: string }>

export type FormatKey = keyof typeof FORMATS
export const FORMAT_KEYS = Object.keys(FORMATS) as FormatKey[]

export function formatsInFamily(...families: FormatFamily[]): FormatKey[] {
  return FORMAT_KEYS.filter((key) => families.includes(FORMATS[key].family))
}

/** Formats that may never be published without a named human reviewer. */
export const REVIEW_REQUIRED_FORMATS: FormatKey[] = [
  'breaking-news',
  'news',
  'analysis',
  'interview',
  'case-study',
  'research',
  'buying-guide',
  'pricing-explainer',
  'checklist',
]

/** Resource center filters shown on /resources. */
export const RESOURCE_FILTERS: { key: string; label: string; formats: FormatKey[] }[] = [
  { key: 'guides', label: 'Practical guides', formats: ['guide'] },
  { key: 'research', label: 'Research and reports', formats: ['research'] },
  { key: 'playbooks', label: 'Playbooks', formats: ['playbook'] },
  { key: 'frameworks', label: 'Frameworks', formats: ['framework'] },
  { key: 'templates', label: 'Templates', formats: ['template'] },
  { key: 'explainers', label: 'Explainers', formats: ['explainer'] },
]

/** News sub-types, used to filter /news. */
export const NEWS_TYPES = {
  announcement: 'Industry announcements',
  'vendor-development': 'Company and vendor developments',
  'product-release': 'Product releases',
  'funding-acquisition': 'Funding and acquisitions',
  leadership: 'Leadership changes',
  regulation: 'Regulation and policy',
} as const

export type NewsTypeKey = keyof typeof NEWS_TYPES

/* ------------------------------------------------------------------ */
/* Editorial workflow                                                  */
/* ------------------------------------------------------------------ */

export const WORKFLOW_STATUSES = {
  draft: 'Draft',
  'editorial-review': 'Editorial review',
  'fact-check': 'Fact-checking',
  'legal-review': 'Legal review',
  approved: 'Approved',
  scheduled: 'Scheduled',
  published: 'Published',
  updated: 'Updated',
  archived: 'Archived',
} as const

export type WorkflowStatus = keyof typeof WORKFLOW_STATUSES

export const ROLES = {
  admin: 'Administrator',
  editor: 'Editor',
  reviewer: 'Reviewer (fact-check or legal)',
  author: 'Author',
  contributor: 'Contributor',
} as const

export type Role = keyof typeof ROLES

/* ------------------------------------------------------------------ */
/* Misc                                                                */
/* ------------------------------------------------------------------ */

export const PAGE_SIZE = 12

/** Top-level paths that a CMS page slug may never take. */
export const RESERVED_SLUGS = [
  ...SECTION_KEYS,
  'admin',
  'api',
  'authors',
  'feed.xml',
  'glossary',
  'news-sitemap.xml',
  'privacy-choices',
  'do-not-sell',
  'do-not-sell-my-info',
  'newsletter',
  'preview',
  'resources',
  'robots.txt',
  'search',
  'sitemap.xml',
  'software',
  'tags',
  'topics',
]
