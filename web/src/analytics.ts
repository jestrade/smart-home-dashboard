// Google Analytics 4. Sends nothing unless VITE_GA_MEASUREMENT_ID is a real measurement ID.
// Events carry only the route and the button's label/id, never user, device or account data.

type Gtag = (...args: unknown[]) => void;
declare global {
  interface Window { dataLayer?: unknown[]; gtag?: Gtag }
}

const PLACEHOLDER = 'G-XXXXXXXXXX';
const raw = (import.meta.env.VITE_GA_MEASUREMENT_ID ?? '').trim();
const MEASUREMENT_ID = /^G-[A-Z0-9]{4,}$/.test(raw) && raw !== PLACEHOLDER ? raw : '';

let route = '';
let started = false;

/** Loads gtag.js once and starts counting button clicks. No-op without a measurement ID. */
export function initAnalytics(): void {
  if (!MEASUREMENT_ID || started) return;
  started = true;
  try {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() { window.dataLayer!.push(arguments); }; // gtag.js requires `arguments`
    window.gtag('js', new Date());
    // Pages are counted by trackPageView on each route change, not by the default config hit.
    window.gtag('config', MEASUREMENT_ID, {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(MEASUREMENT_ID)}`;
    script.onerror = () => { window.gtag = undefined; }; // blocked: later calls become no-ops
    document.head.appendChild(script);
    document.addEventListener('click', onClick, true);
  } catch { /* analytics must never break the app */ }
}

function send(name: string, params: Record<string, string>): void {
  try { window.gtag?.('event', name, params); } catch { /* ignore */ }
}

/** Counts a view of one route (dashboard tab). Call on the first render and on every change. */
export function trackPageView(nextRoute: string): void {
  route = nextRoute;
  if (!MEASUREMENT_ID) return;
  send('page_view', {
    page_path: `/${nextRoute}`,
    page_location: `${window.location.origin}/${nextRoute}`,
    page_title: nextRoute,
  });
}

/** Label for a click: explicit data-track, else aria-label, else the button's visible text. */
function labelOf(el: HTMLElement): string {
  const text = el.dataset.track || el.getAttribute('aria-label') || el.textContent || '';
  return text.replace(/\s+/g, ' ').trim().slice(0, 60);
}

function onClick(e: MouseEvent): void {
  const el = (e.target as Element | null)?.closest<HTMLElement>('button, [role="button"]');
  if (!el) return;
  send('button_click', {
    route,
    button_label: labelOf(el) || '(unlabeled)',
    button_id: el.dataset.track || el.id || '',
  });
}
