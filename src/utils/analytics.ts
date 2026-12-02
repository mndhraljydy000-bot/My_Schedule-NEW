type PageView = { path: string; title: string };
type AnalyticsEvent = {
  name: string;
  params: Record<string, string | number | boolean>;
};
type ReactGAClient = typeof import('react-ga4').default;
type IdleDeadlineLike = { didTimeout: boolean; timeRemaining: () => number };
type IdleWindow = Window & {
  requestIdleCallback?: (
    callback: (deadline: IdleDeadlineLike) => void,
    options?: { timeout?: number },
  ) => number;
};

const MEASUREMENT_ID = 'G-VQMDSLDKK7';
const PRODUCTION_HOST = 'my-schedule-black.vercel.app';

let enabled = false;
let analyticsClient: ReactGAClient | null = null;
let initialization: Promise<void> | null = null;
const pendingPageViews: PageView[] = [];
const pendingEvents: AnalyticsEvent[] = [];

async function loadAnalytics(): Promise<void> {
  if (!enabled || initialization || analyticsClient) return;

  const promise = import('react-ga4')
    .then(({ default: ReactGA }) => {
      if (!enabled) return;

      ReactGA.initialize(MEASUREMENT_ID, {
        gaOptions: {
          send_page_view: false,
        },
      });

      analyticsClient = ReactGA;

      for (const pageView of pendingPageViews.splice(0)) {
        ReactGA.send({
          hitType: 'pageview',
          page: pageView.path,
          title: pageView.title,
        });
      }

      for (const event of pendingEvents.splice(0)) {
        ReactGA.event(event.name, event.params);
      }
    })
    .catch(() => {
      // Analytics must never interrupt the application if its script is unavailable.
      initialization = null;
    });

  initialization = promise;
  await promise;
}

export function initializeAnalytics(): void {
  if (
    typeof window === 'undefined' ||
    window.location.hostname !== PRODUCTION_HOST ||
    enabled
  ) {
    return;
  }

  enabled = true;

  const start = () => {
    void loadAnalytics();
  };

  const idleWindow = window as IdleWindow;
  if (typeof idleWindow.requestIdleCallback === 'function') {
    idleWindow.requestIdleCallback(start, { timeout: 2500 });
  } else if (document.readyState === 'complete') {
    window.setTimeout(start, 800);
  } else {
    window.addEventListener(
      'load',
      () => window.setTimeout(start, 300),
      { once: true },
    );
  }
}

export function trackPageView(path: string, title: string): void {
  if (!enabled || typeof window === 'undefined') return;

  if (analyticsClient) {
    analyticsClient.send({
      hitType: 'pageview',
      page: path,
      title,
    });
    return;
  }

  pendingPageViews.push({ path, title });
}

export function trackEvent(
  name: string,
  params: Record<string, string | number | boolean> = {},
): void {
  if (!enabled || typeof window === 'undefined') return;

  if (analyticsClient) {
    analyticsClient.event(name, params);
    return;
  }

  pendingEvents.push({ name, params });
}
