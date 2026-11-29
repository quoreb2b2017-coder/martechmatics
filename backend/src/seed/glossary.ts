/** Starter glossary. Original definitions written for MartechMatics. */
export const GLOSSARY: {
  term: string
  slug: string
  abbreviation?: string
  category: string
  short: string
  body: string
  related: string[]
  articles?: string[]
}[] = [
  {
    term: 'Account-based marketing',
    slug: 'account-based-marketing',
    abbreviation: 'ABM',
    category: 'account-based-marketing',
    short:
      'A B2B strategy that focuses marketing and sales effort on a defined set of target accounts, treating each account as a market of its own.',
    body: `Instead of generating as many leads as possible and filtering them later, account-based marketing starts by choosing the companies most likely to become valuable customers. Marketing and sales then coordinate programs, content and outreach aimed at the people inside those accounts.

Programs range from highly tailored work for a handful of strategic accounts to lighter, more automated programs for larger groups of similar companies. Success is usually measured at the account level, through engagement, coverage of the buying committee and progression toward an opportunity.`,
    related: ['buying-committee', 'ideal-customer-profile', 'intent-data'],
    articles: ['abm-account-measurement'],
  },
  {
    term: 'Buying committee',
    slug: 'buying-committee',
    category: 'buying-committees',
    short:
      'The group of people inside an organization who influence, evaluate and approve a B2B purchase.',
    body: `B2B purchases rarely rest with one person. A typical buying committee might include the person whose team will use the product, a budget holder, technical evaluators, procurement and sometimes legal or security reviewers. Each brings different questions and concerns.

Mapping the roles that usually appear in your deals helps marketing create content for each of them and helps sales spot gaps, such as an opportunity with no contact in finance.`,
    related: ['account-based-marketing', 'sales-qualified-lead'],
    articles: ['abm-account-measurement'],
  },
  {
    term: 'Content syndication',
    slug: 'content-syndication',
    category: 'content-syndication',
    short:
      'A lead generation method in which a third party distributes your content to its audience and delivers the people who access it as leads.',
    body: `Content syndication vendors promote assets such as guides, reports or webinar recordings to professionals in their networks. People who access the content share their details, usually with consent to be contacted, and the vendor delivers them as leads filtered by criteria such as job title, company size and region.

Syndicated leads have shown interest in a topic rather than in buying, so they generally belong in nurture programs. Consent records and clear rejection rules are essential.`,
    related: ['marketing-qualified-lead', 'firmographic-data'],
    articles: ['content-syndication-lead-quality'],
  },
  {
    term: 'Customer data platform',
    slug: 'customer-data-platform',
    abbreviation: 'CDP',
    category: 'customer-data-platforms',
    short:
      'Software that collects customer data from many systems, joins it into unified profiles and makes those profiles available to other tools.',
    body: `A customer data platform gathers events and records from sources such as websites, apps, email, advertising and the CRM. It matches records that belong to the same person or account, builds profiles and audiences, and sends them to the tools that act on them.

Some CDPs store their own copy of the data. Others work directly on a company's data warehouse. A CDP complements a CRM rather than replacing it.`,
    related: ['intent-data', 'multi-touch-attribution'],
    articles: ['customer-data-platform-explained'],
  },
  {
    term: 'Firmographic data',
    slug: 'firmographic-data',
    category: 'data-enrichment',
    short:
      'Descriptive information about a company, such as its industry, size, location, revenue band and ownership.',
    body: `Firmographics do for companies what demographics do for people. Marketers use them to define an ideal customer profile, segment audiences and score how well an account fits.

Firmographic data comes from company filings, public sources and data providers. It changes as companies grow, merge or move, so it needs regular refreshing.`,
    related: ['technographic-data', 'ideal-customer-profile'],
  },
  {
    term: 'Ideal customer profile',
    slug: 'ideal-customer-profile',
    abbreviation: 'ICP',
    category: 'account-selection',
    short:
      'A description of the type of company that gets the most value from your product and is most valuable to you as a customer.',
    body: `An ideal customer profile describes organizations rather than people. It usually combines firmographic traits, such as industry and size, with signals such as the technologies a company uses or the problems it faces.

A good profile is based on evidence from your best existing customers rather than aspiration. It guides account selection, lead scoring and where to spend sales time.`,
    related: ['account-based-marketing', 'firmographic-data'],
  },
  {
    term: 'Intent data',
    slug: 'intent-data',
    category: 'intent-signals',
    short:
      'Records of research behavior that suggest a person or company is looking into a topic, product category or vendor.',
    body: `Intent data comes in three broad kinds. First-party intent is behavior on properties you own, such as your website. Second-party intent is another organization's first-party data shared with you. Third-party intent is aggregated from activity across many sites, usually reported as topic-level signals by account.

Intent signals indicate research, not a decision to buy. They work best combined with fit criteria and used as a prompt for closer attention.`,
    related: ['account-based-marketing', 'firmographic-data', 'technographic-data'],
    articles: ['intent-data-types-explained'],
  },
  {
    term: 'Lead scoring',
    slug: 'lead-scoring',
    category: 'lifecycle-nurture',
    short:
      'A method of ranking leads by how well they fit your target customer and how much interest they have shown, to decide who sales should contact first.',
    body: `Lead scoring assigns values to attributes and actions. Fit scores reflect who the person and company are. Engagement scores reflect what the person has done recently, and usually decay over time.

Scores are most useful when marketing and sales agree what drives them and can explain why a lead reached a threshold. Regular review against conversion data keeps them honest.`,
    related: ['marketing-qualified-lead', 'sales-qualified-lead'],
    articles: ['mql-sql-framework'],
  },
  {
    term: 'Marketing qualified lead',
    slug: 'marketing-qualified-lead',
    abbreviation: 'MQL',
    category: 'lead-qualification',
    short:
      'A lead that marketing judges ready for a sales conversation, based on criteria agreed with sales.',
    body: `A marketing qualified lead has met agreed thresholds for fit and engagement. The exact definition varies by company, which is why it should be written down with sales and reviewed regularly.

When sales accepts an MQL it typically becomes a sales accepted lead, and once a conversation confirms need and timing it becomes a sales qualified lead.`,
    related: ['sales-qualified-lead', 'lead-scoring'],
    articles: ['mql-sql-framework'],
  },
  {
    term: 'Multi-touch attribution',
    slug: 'multi-touch-attribution',
    category: 'attribution',
    short:
      'A family of attribution models that share credit for a conversion across several of the interactions that preceded it.',
    body: `Multi-touch models include linear, time decay, position based and data-driven approaches. Each distributes credit differently, and each favors some channels over others.

All multi-touch models depend on tracking, so they cannot credit influence that left no record, such as peer recommendations or conversations at events. Many teams pair them with self-reported attribution and controlled tests.`,
    related: ['customer-data-platform', 'marketing-qualified-lead'],
    articles: ['attribution-models-explained'],
  },
  {
    term: 'Sales qualified lead',
    slug: 'sales-qualified-lead',
    abbreviation: 'SQL',
    category: 'lead-qualification',
    short:
      'A lead that sales has accepted and confirmed as a potential opportunity after initial contact.',
    body: `A sales qualified lead has passed marketing's criteria and been validated by sales, usually through a conversation that confirms a need, a relevant role and a reasonable time frame.

Clear exit criteria between MQL and SQL, and a way for sales to return leads with a reason, keep the two teams aligned.`,
    related: ['marketing-qualified-lead', 'lead-scoring', 'buying-committee'],
    articles: ['mql-sql-framework'],
  },
  {
    term: 'Technographic data',
    slug: 'technographic-data',
    category: 'data-enrichment',
    short:
      'Information about the technologies a company uses, such as its CRM, cloud platform or marketing tools.',
    body: `Technographic data helps marketers find companies that use a complementary or competing product, or that lack a technology you replace. It is often gathered by detecting technologies on public websites, from job postings and from data providers.

Coverage and accuracy vary, especially for tools that leave no public trace, so it is worth confirming important details in conversation.`,
    related: ['firmographic-data', 'intent-data'],
  },
]
