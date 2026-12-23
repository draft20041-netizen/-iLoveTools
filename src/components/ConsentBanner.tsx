import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';

export interface ConsentState {
  analytics: boolean;
  ads: boolean;
  updatedAt: string;
}

const CONSENT_STORAGE_KEY = 'ilovetools_consent_v1';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    adsbygoogle?: unknown[] & { requestNonPersonalizedAds?: number };
  }
}

function ensureGtag() {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  if (!window.gtag) {
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer!.push(args);
    };
  }
}

function applyConsentToGoogle(state: ConsentState | null) {
  ensureGtag();
  if (!window.gtag) return;
  if (!state) {
    window.gtag('consent', 'default', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      wait_for_update: 500,
    });
    return;
  }
  window.gtag('consent', 'update', {
    analytics_storage: state.analytics ? 'granted' : 'denied',
    ad_storage: state.ads ? 'granted' : 'denied',
    ad_user_data: state.ads ? 'granted' : 'denied',
    ad_personalization: state.ads ? 'granted' : 'denied',
  });
  window.adsbygoogle = window.adsbygoogle || [];
  window.adsbygoogle.requestNonPersonalizedAds = state.ads ? 0 : 1;
}

export function ConsentBanner() {
  const { pathname, seoConfig, adConfig, navigate, tx } = useApp();
  const [stored, setStored] = useState<ConsentState | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = localStorage.getItem(CONSENT_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as ConsentState) : null;
    } catch {
      return null;
    }
  });
  const [customizing, setCustomizing] = useState(false);
  const [analyticsOn, setAnalyticsOn] = useState(true);
  const [adsOn, setAdsOn] = useState(true);

  useEffect(() => {
    applyConsentToGoogle(stored);
  }, [stored]);

  // Inject Google Analytics 4 script when configured and consented
  useEffect(() => {
    const gaId = (seoConfig.ga4MeasurementId || '').trim();
    if (!gaId || !/^G-[A-Z0-9]+$/i.test(gaId)) return;
    if (adConfig.consentModeEnabled && !stored?.analytics) return;

    ensureGtag();
    const scriptId = 'ilovetools-ga4-script';
    if (!document.getElementById(scriptId)) {
      const s = document.createElement('script');
      s.id = scriptId;
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
      document.head.appendChild(s);
      window.gtag?.('js', new Date());
    }
    if (pathname !== '/admin') {
      window.gtag?.('config', gaId, { page_path: pathname });
    }
  }, [seoConfig.ga4MeasurementId, adConfig.consentModeEnabled, stored?.analytics, pathname]);

  if (pathname === '/admin') return null;
  if (!adConfig.consentModeEnabled) return null;
  if (stored) return null;

  const saveConsent = (analytics: boolean, ads: boolean) => {
    const next: ConsentState = {
      analytics,
      ads,
      updatedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
    setStored(next);
  };

  return (
    <div
      role="dialog"
      aria-label={tx('Cookie and privacy consent')}
      className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-3xl rounded-2xl border border-[#CBD5E1] dark:border-slate-700 bg-white/98 dark:bg-slate-900/98 p-4 sm:p-5 shadow-xl backdrop-blur"
    >
      <div className="flex flex-col sm:flex-row sm:items-start gap-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60 text-[var(--brand-accent,#2563EB)]">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="font-display text-sm font-bold text-[#111827] dark:text-white">
            {tx('Your privacy & consent preferences')}
          </h2>
          <p className="mt-1 text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
            {tx(
              'iLoveTools processes PDFs and images locally in your browser. With your permission, we use cookies for Google Analytics and privacy-respecting ads that keep all tools free.'
            )}{' '}
            <a
              href="/cookie-policy"
              onClick={(e) => {
                e.preventDefault();
                navigate('/cookie-policy');
              }}
              className="underline text-[var(--brand-accent,#2563EB)]"
            >
              {tx('Cookie Policy')}
            </a>
          </p>

          {customizing && (
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <label className="flex items-center justify-between rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-3 py-2">
                <span>{tx('Analytics (GA4)')}</span>
                <input
                  type="checkbox"
                  checked={analyticsOn}
                  onChange={(e) => setAnalyticsOn(e.target.checked)}
                  className="accent-blue-600"
                />
              </label>
              <label className="flex items-center justify-between rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-3 py-2">
                <span>{tx('Personalized Ads')}</span>
                <input
                  type="checkbox"
                  checked={adsOn}
                  onChange={(e) => setAdsOn(e.target.checked)}
                  className="accent-blue-600"
                />
              </label>
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => saveConsent(true, true)}
              className="rounded-lg bg-[var(--brand-accent,#2563EB)] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-95"
            >
              {tx('Accept all')}
            </button>
            <button
              type="button"
              onClick={() => saveConsent(false, false)}
              className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-[#334155] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {tx('Essential only')}
            </button>
            {!customizing ? (
              <button
                type="button"
                onClick={() => setCustomizing(true)}
                className="px-2.5 py-2 text-xs font-medium text-[#64748B] dark:text-slate-400 hover:text-[#111827] dark:hover:text-white"
              >
                {tx('Customize')}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => saveConsent(analyticsOn, adsOn)}
                className="rounded-lg border border-blue-500 px-3 py-2 text-xs font-semibold text-blue-600 dark:text-blue-400"
              >
                {tx('Save choices')}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
