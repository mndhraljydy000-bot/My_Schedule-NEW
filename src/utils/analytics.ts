import ReactGA from 'react-ga4';

const MEASUREMENT_ID = 'G-VQMDSLDKK7';
const PRODUCTION_HOST = 'my-schedule-black.vercel.app';

let initialized = false;

export function initializeAnalytics(): void {
  if (typeof window === 'undefined' || window.location.hostname !== PRODUCTION_HOST || initialized) {
    return;
  }

  ReactGA.initialize(MEASUREMENT_ID);
  initialized = true;
}

export function trackEvent(
  eventName: string,
  parameters: Record<string, string | number | boolean> = {},
): void {
  if (!initialized) return;
  ReactGA.event(eventName, parameters);
}
