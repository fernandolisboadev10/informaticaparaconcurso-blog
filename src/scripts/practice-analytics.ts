type EventDetails = Record<string, string | number>;

export function trackPractice(event: string, details: EventDetails = {}) {
  const { gtag } = window as Window & { gtag?: (...args: unknown[]) => void };
  gtag?.('event', event, details);
}
