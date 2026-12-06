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
] as const;

export const FOOTER_LINKS = [
  ...NAV_LINKS,
  { href: '/about/', label: 'About' },
  { href: '/privacy-policy/', label: 'Privacy policy' },
] as const;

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
