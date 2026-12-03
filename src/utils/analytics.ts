export type AnalyticsEvent =
  | 'teams_generate'
  | 'teams_shuffle'
  | 'teams_copy'
  | 'teams_export'
  | 'teams_share'
  | 'validation_error';

type Params = Record<string, string | number>;

declare global {
  interface Window {
    gtag?: (command: 'event', name: string, params?: Params) => void;
  }
}

/** Sends an event only if a consent-aware gtag is installed. Never pass names or other user text. */
export function track(event: AnalyticsEvent, params: Params = {}): void {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
  window.gtag('event', event, params);
}
