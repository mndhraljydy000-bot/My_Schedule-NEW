import type { Page } from '../data/sources';

export function preloadPage(page: Page): void {
  let request: Promise<unknown> | null = null;

  switch (page) {
    case 'home':
      request = import('../pages/Home');
      break;
    case 'qiyas':
      request = import('../pages/QiyasSection');
      break;
    case 'tahsili':
      request = import('../pages/TahsiliSection');
      break;
    case 'schedule':
      request = import('../pages/MySchedule');
      break;
    case 'notes':
      request = import('../pages/Notes');
      break;
  }

  // Navigation must not fail because a speculative prefetch failed.
  if (request) void request.catch(() => undefined);
}
