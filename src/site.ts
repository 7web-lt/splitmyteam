export const SITE_NAME = 'SplitMyTeam';
export const SITE_TAGLINE = 'Random team generator';
export const ADSENSE_CLIENT = 'ca-pub-7495009661824903';
export const GOOGLE_SITE_VERIFICATION = 'kce_rIr7UoW9QBpHiR3RkZ3k2UXi92sM8IwXngGGPVs';
export const TRUSTPILOT_VERIFICATION = 'c5c0e8e9-f637-4a00-988b-38ab5c76a989';
export const TRUSTPILOT_REVIEW_URL = 'https://www.trustpilot.com/review/splitmyteam.com';

export const NAV_LINKS = [
  { href: '/', label: 'Team generator' },
  { href: '/random-group-generator/', label: 'Group generator' },
  { href: '/split-into-teams/', label: 'Split into teams' },
  { href: '/blog/', label: 'Blog' },
] as const;

export const FOOTER_LINKS = [
  ...NAV_LINKS,
  { href: '/about/', label: 'About' },
  { href: '/privacy-policy/', label: 'Privacy policy' },
] as const;

export type BlogPostMeta = {
  slug: string;
  title: string;
  description: string;
  publishedAt: string;
  publishedLabel: string;
  coverImage: string;
  coverWidth: number;
  coverHeight: number;
};

export const BLOG_POSTS: readonly BlogPostMeta[] = [
  {
    slug: 'even-team-generator-split-uneven-numbers',
    title: 'Even team generator: how to split uneven numbers fairly',
    description:
      'See how an even team generator handles numbers that don’t divide: simple steps, a table of team sizes, and ways to keep a team that is one short fair.',
    publishedAt: '2027-01-01',
    publishedLabel: 'January 1, 2027',
    coverImage: '/images/blog/even-team-generator-split-uneven-numbers.png',
    coverWidth: 1536,
    coverHeight: 864,
  },
];

export type FaqItem = { question: string; answer: string };

export function faqStructuredData(items: readonly FaqItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  };
}

export function articleStructuredData(opts: {
  title: string;
  description: string;
  url: string;
  image: string;
  datePublished: string;
  siteUrl: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: opts.title,
    description: opts.description,
    image: opts.image,
    datePublished: opts.datePublished,
    dateModified: opts.datePublished,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': opts.url,
    },
    author: {
      '@type': 'Organization',
      name: SITE_NAME,
      url: opts.siteUrl,
    },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      url: opts.siteUrl,
    },
  };
}

export function breadcrumbStructuredData(items: readonly { name: string; url: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function webAppStructuredData(name: string, url: string | undefined, description: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name,
    url,
    description,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  };
}
