import type { LayerKey, SectionKey } from '@/lib/constants'

/**
 * The editorial taxonomy: ten pillars, a small set of subcategories, and the
 * software categories used by the software intelligence section.
 */

export type PillarSeed = {
  slug: string
  name: string
  shortName?: string
  section: SectionKey
  layer: LayerKey
  order: number
  description: string
  questions: string[]
  software?: string[]
  children: { slug: string; name: string; description: string }[]
}

export const PILLARS: PillarSeed[] = [
  {
    slug: 'marketing-technology',
    name: 'Marketing technology',
    shortName: 'Martech',
    section: 'martech',
    layer: 'strategy',
    order: 10,
    description:
      'How marketing stacks are chosen, connected and run: architecture, selection, consolidation, integration and the operations work behind them.',
    questions: [
      'How should the pieces of our stack fit together?',
      'When does consolidating tools make sense?',
      'How do we run a fair vendor selection?',
    ],
    children: [
      {
        slug: 'martech-stacks',
        name: 'Stacks and architecture',
        description: 'How marketing systems connect, share data and divide responsibilities.',
      },
      {
        slug: 'martech-selection',
        name: 'Selection and procurement',
        description: 'Running evaluations, negotiating contracts and choosing between platforms.',
      },
      {
        slug: 'martech-operations',
        name: 'Martech operations',
        description:
          'Administering, maintaining and governing the tools a marketing team relies on.',
      },
    ],
  },
  {
    slug: 'marketing-automation',
    name: 'Marketing automation',
    section: 'marketing-automation',
    layer: 'orchestration',
    order: 20,
    description:
      'Workflow design, lifecycle programs, nurture, segmentation and personalization, and how to measure what automation actually does.',
    questions: [
      'How do we design programs that respond to buyer behavior?',
      'What should we automate, and what should stay manual?',
      'How do we know a program works?',
    ],
    software: ['marketing-automation', 'email-marketing'],
    children: [
      {
        slug: 'lifecycle-nurture',
        name: 'Lifecycle and nurture',
        description:
          'Programs that move contacts from first interest toward a sales conversation and beyond.',
      },
      {
        slug: 'segmentation-personalization',
        name: 'Segmentation and personalization',
        description: 'Deciding who gets which message, and how far to tailor it.',
      },
      {
        slug: 'automation-operations',
        name: 'Workflow and operations',
        description: 'Building, testing and maintaining automated workflows reliably.',
      },
    ],
  },
  {
    slug: 'demand-generation',
    name: 'B2B demand generation',
    shortName: 'Demand generation',
    section: 'demand-generation',
    layer: 'orchestration',
    order: 30,
    description:
      'Pipeline strategy, lead generation models, qualification frameworks, content syndication and the measurement that ties programs to revenue.',
    questions: [
      'How do marketing and sales agree on what a good lead is?',
      'Which programs create pipeline rather than just volume?',
      'How should we judge third-party lead programs?',
    ],
    children: [
      {
        slug: 'lead-qualification',
        name: 'Lead qualification',
        description: 'MQL, SQL and the stages, criteria and handoffs between them.',
      },
      {
        slug: 'content-syndication',
        name: 'Content syndication',
        description:
          'Distributing content through third-party networks and judging the leads it produces.',
      },
      {
        slug: 'pipeline-measurement',
        name: 'Pipeline and measurement',
        description: 'Connecting demand programs to opportunities and revenue.',
      },
    ],
  },
  {
    slug: 'account-based-marketing',
    name: 'Account-based marketing',
    shortName: 'ABM',
    section: 'abm-intent',
    layer: 'activation',
    order: 40,
    description:
      'Account selection, buying committees, account-based advertising and orchestration, and how to measure engagement at the account level.',
    questions: [
      'Which accounts should we focus on, and why?',
      'How do we reach a whole buying committee?',
      'What should we measure instead of leads?',
    ],
    software: ['abm-platforms'],
    children: [
      {
        slug: 'account-selection',
        name: 'Account selection',
        description: 'Building target account lists and ideal customer profiles.',
      },
      {
        slug: 'buying-committees',
        name: 'Buying committees',
        description: 'Mapping and engaging the people involved in a B2B purchase.',
      },
      {
        slug: 'abm-measurement',
        name: 'ABM measurement',
        description: 'Account engagement, coverage and progression as measures of success.',
      },
    ],
  },
  {
    slug: 'intent-intelligence',
    name: 'Intent and buyer intelligence',
    shortName: 'Intent data',
    section: 'abm-intent',
    layer: 'data',
    order: 50,
    description:
      'First-, second- and third-party signals, enrichment, data quality, privacy and consent, and how to turn signals into action.',
    questions: [
      'What can intent data tell us, and what can it not?',
      'How do we judge a data provider?',
      'What do privacy rules require of us?',
    ],
    software: ['intent-data'],
    children: [
      {
        slug: 'intent-signals',
        name: 'Intent signals',
        description: 'The behaviors that suggest an account is researching a purchase.',
      },
      {
        slug: 'data-enrichment',
        name: 'Enrichment and data quality',
        description: 'Keeping contact and company records complete, accurate and current.',
      },
      {
        slug: 'privacy-consent',
        name: 'Privacy and consent',
        description: 'Collecting and using buyer data lawfully and transparently.',
      },
    ],
  },
  {
    slug: 'ai-in-marketing',
    name: 'AI in marketing',
    section: 'ai-analytics',
    layer: 'intelligence',
    order: 60,
    description:
      'Generative AI, agents and predictive models in marketing work, with the governance and review that make them safe to use.',
    questions: [
      'Where does AI genuinely help a marketing team?',
      'What rules should govern its use?',
      'How do we keep a human accountable for the output?',
    ],
    children: [
      {
        slug: 'generative-ai',
        name: 'Generative AI',
        description: 'Using language and image models in content and campaign work.',
      },
      {
        slug: 'ai-governance',
        name: 'AI governance',
        description: 'Policies, review and accountability for AI use in marketing.',
      },
      {
        slug: 'predictive-analytics',
        name: 'Predictive analytics',
        description: 'Scoring, forecasting and propensity models.',
      },
    ],
  },
  {
    slug: 'crm-revenue-operations',
    name: 'CRM and revenue operations',
    shortName: 'CRM and RevOps',
    section: 'martech',
    layer: 'data',
    order: 70,
    description:
      'CRM platforms, attribution, lead routing, forecasting and the shared data architecture that connects marketing and sales.',
    questions: [
      'How should credit for revenue be assigned?',
      'How do leads reach the right seller quickly?',
      'What should live in the CRM?',
    ],
    software: ['crm'],
    children: [
      {
        slug: 'attribution',
        name: 'Attribution',
        description: 'Models and methods for connecting marketing activity to revenue.',
      },
      {
        slug: 'lead-routing',
        name: 'Lead routing and handoff',
        description: 'Getting the right record to the right person at the right time.',
      },
      {
        slug: 'crm-platforms',
        name: 'CRM platforms',
        description: 'Choosing, configuring and governing the system of record.',
      },
    ],
  },
  {
    slug: 'analytics-cx',
    name: 'Analytics and customer experience',
    shortName: 'Analytics and CX',
    section: 'ai-analytics',
    layer: 'intelligence',
    order: 80,
    description:
      'Customer data platforms, journey orchestration, marketing analytics, conversion work and the frameworks for measuring marketing.',
    questions: [
      'Do we need a customer data platform?',
      'How should we measure marketing performance?',
      'Where does the customer experience break down?',
    ],
    software: ['customer-data-platforms'],
    children: [
      {
        slug: 'marketing-analytics',
        name: 'Marketing analytics',
        description: 'Measurement frameworks, reporting and analysis of marketing performance.',
      },
      {
        slug: 'customer-experience',
        name: 'Customer experience',
        description: 'Journey orchestration, digital experience and retention.',
      },
      {
        slug: 'customer-data-platforms',
        name: 'Customer data platforms',
        description: 'Unifying customer data and making it usable across channels.',
      },
    ],
  },
  {
    slug: 'b2b-advertising',
    name: 'B2B advertising and activation',
    shortName: 'B2B advertising',
    section: 'martech',
    layer: 'activation',
    order: 90,
    description:
      'Programmatic and paid media technology, audience activation, advertising operations, measurement and experimentation.',
    questions: [
      'How does B2B audience targeting actually work?',
      'How do we measure paid media honestly?',
      'Which experiments are worth running?',
    ],
    children: [
      {
        slug: 'programmatic',
        name: 'Programmatic advertising',
        description: 'Automated media buying and the data behind audience targeting.',
      },
      {
        slug: 'ad-measurement',
        name: 'Media measurement',
        description: 'Incrementality, attribution and reporting for paid media.',
      },
    ],
  },
  {
    slug: 'industry-news',
    name: 'Industry news and research',
    section: 'news',
    layer: 'newsroom',
    order: 100,
    description:
      'Product launches, funding, acquisitions, leadership changes, regulation and research across the marketing technology industry.',
    questions: [
      'What changed in the industry this week?',
      'What does a deal or launch mean for buyers?',
    ],
    children: [],
  },
]

export const SOFTWARE_CATEGORIES: {
  slug: string
  name: string
  order: number
  description: string
  pillar: string
  criteria: { criterion: string; whyItMatters: string }[]
}[] = [
  {
    slug: 'marketing-automation',
    name: 'Marketing automation',
    order: 10,
    pillar: 'marketing-automation',
    description:
      'Platforms that manage contact data, segmentation, email and multi-step programs, and pass qualified leads to sales.',
    criteria: [
      {
        criterion: 'CRM sync and data model',
        whyItMatters:
          'Most problems with automation trace back to how records, fields and objects map to the CRM. Check what syncs, how often, and how conflicts are resolved.',
      },
      {
        criterion: 'Segmentation',
        whyItMatters:
          'Programs are only as good as the audiences behind them. Test whether you can build the segments you use today without workarounds.',
      },
      {
        criterion: 'Workflow building and testing',
        whyItMatters:
          'Look for branching, wait conditions, clear version history and a way to test a workflow before it touches real contacts.',
      },
      {
        criterion: 'Deliverability and consent tools',
        whyItMatters:
          'Authentication setup, suppression handling and preference management protect your sending reputation and keep you compliant.',
      },
      {
        criterion: 'Reporting',
        whyItMatters:
          'You need program-level and pipeline-level reporting, not just email opens and clicks.',
      },
      {
        criterion: 'Integrations and API',
        whyItMatters:
          'The platform has to exchange data with webinar, ad, intent and analytics tools. Check native connectors and API limits.',
      },
      {
        criterion: 'Administration and permissions',
        whyItMatters:
          'Roles, approval steps and audit logs matter once more than a few people build programs.',
      },
      {
        criterion: 'Total cost of ownership',
        whyItMatters:
          'Pricing often scales with contacts or records. Model costs at your size in two years, plus services and admin time.',
      },
    ],
  },
  {
    slug: 'crm',
    name: 'CRM',
    order: 20,
    pillar: 'crm-revenue-operations',
    description:
      'Systems of record for accounts, contacts, opportunities and the sales activity around them.',
    criteria: [
      {
        criterion: 'Data model flexibility',
        whyItMatters:
          'Your sales process, products and account hierarchies need to fit without heavy customization.',
      },
      {
        criterion: 'Pipeline and forecasting',
        whyItMatters:
          'Sales leaders will judge the system by how well it represents pipeline and supports forecast calls.',
      },
      {
        criterion: 'Ecosystem and integrations',
        whyItMatters:
          'The CRM sits at the center of the stack; weak connectors push work into manual exports.',
      },
      {
        criterion: 'Administration effort',
        whyItMatters:
          'Estimate the in-house or partner admin time the platform needs to stay healthy.',
      },
    ],
  },
  {
    slug: 'abm-platforms',
    name: 'ABM platforms',
    order: 30,
    pillar: 'account-based-marketing',
    description:
      'Tools for selecting target accounts, reaching them with advertising and outreach, and measuring account engagement.',
    criteria: [
      {
        criterion: 'Account identification',
        whyItMatters:
          'Check how the platform matches anonymous activity to companies, and how it reports match confidence.',
      },
      {
        criterion: 'Advertising reach',
        whyItMatters:
          'Ask which channels and inventory the platform can buy against your account list.',
      },
      {
        criterion: 'Engagement scoring',
        whyItMatters: 'Scores should be explainable, so sales teams trust them.',
      },
      {
        criterion: 'CRM and automation integration',
        whyItMatters:
          'Account insights are only useful if they reach the systems sellers and marketers already use.',
      },
    ],
  },
  {
    slug: 'intent-data',
    name: 'Intent data providers',
    order: 40,
    pillar: 'intent-intelligence',
    description:
      'Providers of signals that suggest which accounts are researching a topic or category.',
    criteria: [
      {
        criterion: 'Signal sources',
        whyItMatters:
          'Ask exactly where the behavior is observed and how the provider has the right to use it.',
      },
      {
        criterion: 'Topic taxonomy',
        whyItMatters:
          'Signals are only as useful as the topics they map to. Check that the taxonomy covers your category precisely.',
      },
      {
        criterion: 'Account matching',
        whyItMatters:
          'Understand how activity is tied to a company and how accurate that matching is in your market.',
      },
      {
        criterion: 'Delivery and activation',
        whyItMatters:
          'Check how signals reach your CRM, automation and ad platforms, and how often they refresh.',
      },
    ],
  },
  {
    slug: 'customer-data-platforms',
    name: 'Customer data platforms',
    order: 50,
    pillar: 'analytics-cx',
    description:
      'Platforms that unify customer data from many sources into profiles that other tools can use.',
    criteria: [
      {
        criterion: 'Identity resolution',
        whyItMatters:
          'How profiles are stitched together decides whether the unified view can be trusted.',
      },
      {
        criterion: 'Packaged or warehouse-native',
        whyItMatters:
          'Some platforms store their own copy of the data; others work on top of your warehouse. The choice shapes cost and control.',
      },
      {
        criterion: 'Activation',
        whyItMatters:
          'Check which destinations the platform can send audiences and events to, and how quickly.',
      },
      {
        criterion: 'Governance and consent',
        whyItMatters: 'The platform should honor consent choices and make data access auditable.',
      },
    ],
  },
  {
    slug: 'email-marketing',
    name: 'Email marketing',
    order: 60,
    pillar: 'marketing-automation',
    description:
      'Tools focused on building, sending and measuring email campaigns and newsletters.',
    criteria: [
      {
        criterion: 'Deliverability support',
        whyItMatters:
          'Authentication guidance, reputation monitoring and suppression handling protect inbox placement.',
      },
      {
        criterion: 'List and consent management',
        whyItMatters:
          'Double opt-in, preference centers and unsubscribe handling should be built in.',
      },
      {
        criterion: 'Template editing',
        whyItMatters:
          'Your team should be able to produce accessible, on-brand email without developer help.',
      },
      {
        criterion: 'Pricing at your list size',
        whyItMatters: 'Costs often jump at contact thresholds. Model your list in a year.',
      },
    ],
  },
]

export const TAGS = [
  'Martech stack',
  'Vendor selection',
  'Tool consolidation',
  'Intent data',
  'Lead scoring',
  'Lead qualification',
  'Sales and marketing alignment',
  'Buying committees',
  'Account engagement',
  'AI governance',
  'Generative AI',
  'Attribution',
  'Customer data platforms',
  'Content syndication',
  'Data privacy',
  'Marketing operations',
  'Lead nurturing',
]
