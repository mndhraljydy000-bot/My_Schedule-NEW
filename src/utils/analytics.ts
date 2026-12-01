import ReactGA from 'react-ga4';

const MEASUREMENT_ID = 'G-VQMDSLDKK7';
const PRODUCTION_HOST = 'my-schedule-black.vercel.app';

let initialized = false;

export function initializeAnalytics(): void {
  if (
    typeof window === 'undefined' ||
    window.location.hostname !== PRODUCTION_HOST ||
    initialized
  ) {
    return;
  }

  ReactGA.initialize(MEASUREMENT_ID, {
    gaOptions: {
      send_page_view: false,
    },
  });
  initialized = true;
}

export function trackPageView(path: string, title: string): void {
  if (!initialized || typeof window === 'undefined') return;
  ReactGA.send({
    hitType: 'pageview',
    page: path,
    title,
  });
}
