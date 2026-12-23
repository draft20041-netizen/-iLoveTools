import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { DEFAULT_CONTENT_PAGES } from '../data/defaultPages';
import { DEFAULT_MORE_APPS_CONFIG } from '../data/defaultMoreApps';
import { DEFAULT_TOOL_LAYOUT, normalizeToolLayout } from '../data/defaultToolLayout';
import { TOOLS_CATALOG } from '../data/tools';
import {
  getLanguageMeta,
  localizeToolText,
  translate,
  txForLang,
  VALID_LANGUAGE_CODES,
  type AppLanguage,
  type TranslationKey,
} from '../i18n/translations';
import {
  isLocalizablePath,
  stripLangPrefix,
  withLangPrefix,
  type LocaleCode,
} from '../utils/localePath';
import type {
  AdConfig,
  ContentPagesMap,
  MoreAppsConfig,
  PublicAppConfig,
  SeoConfig,
  SiteConfig,
  ToolDefinition,
  ToolOverride,
} from '../types';

const DEFAULT_SITE_CONFIG: SiteConfig = {
  brandName: 'iLoveTools',
  tagline: 'Everything You Need, All in One Place.',
  heroBadge: 'Free online tools',
  heroTitle: 'Everything You Need, All in One Place.',
  heroSubtitle:
    'Work faster with free online PDF, image, QR, URL, and productivity tools. Convert, compress, edit, and organize your files directly in your browser without creating an account.',
  parentBrand: 'Thard Studio',
  parentUrl: 'https://thardstudio.com',
  siteUrl: 'https://ilovetools.thardstudio.com',
  accentColor: '#2563EB',
  defaultTheme: 'light',
  footerCopyright: '© 2026 iLoveTools by Thard Studio. All rights reserved.',
  contactEmail: 'hello@thardstudio.com',
  announcementEnabled: false,
  announcementText: '',
  announcementUrl: '/all-tools',
  maintenanceMode: false,
  maintenanceMessage: '',
  toolLayout: DEFAULT_TOOL_LAYOUT,
};

const DEFAULT_SEO_CONFIG: SeoConfig = {
  titleTemplate: '%s | iLoveTools',
  defaultTitle: 'iLoveTools – Free Online PDF, Image & Productivity Tools',
  defaultDescription:
    'Free online tools by Thard Studio to merge, split, compress, and convert PDFs, edit images, generate QR codes, shorten URLs, and format code without signup.',
  defaultKeywords:
    'free pdf tools, merge pdf, compress pdf, image compressor, image resizer, qr code generator, url shortener, word counter, json formatter, online utilities',
  canonicalBaseUrl: 'https://ilovetools.thardstudio.com',
  ogImageUrl: '/og-image.jpg',
  twitterHandle: '',
  siteLocale: 'en_US',
  organizationSchemaEnabled: true,
  websiteSchemaEnabled: true,
  webAppSchemaEnabled: true,
  googleVerification: '',
  bingVerification: '',
  yandexVerification: '',
  ga4MeasurementId: '',
  indexNowKey: '',
  redirects: [],
  robotsTxt: '',
  sitemapToolPaths: [],
  sitemapEntries: {},
};

const DEFAULT_AD_CONFIG: AdConfig = {
  enabled: true,
  adsenseClientId: '',
  showPlaceholders: true,
  estimatedEcpm: 2.5,
  consentModeEnabled: true,
  slots: {
    home_banner: { id: 'home_banner', name: 'Homepage Banner', enabled: true, type: 'adsense', adSlotId: '', customCode: '', imageUrl: '', linkUrl: '', imageAlt: '', format: 'horizontal', minHeight: 90, note: '' },
    tool_top: { id: 'tool_top', name: 'Tool Page Top Banner', enabled: true, type: 'adsense', adSlotId: '', customCode: '', imageUrl: '', linkUrl: '', imageAlt: '', format: 'horizontal', minHeight: 90, note: '' },
    tool_bottom: { id: 'tool_bottom', name: 'Tool Page Bottom Banner', enabled: true, type: 'adsense', adSlotId: '', customCode: '', imageUrl: '', linkUrl: '', imageAlt: '', format: 'horizontal', minHeight: 90, note: '' },
    tool_sidebar: { id: 'tool_sidebar', name: 'Desktop Sidebar Unit', enabled: true, type: 'adsense', adSlotId: '', customCode: '', imageUrl: '', linkUrl: '', imageAlt: '', format: 'rectangle', minHeight: 250, note: '' },
    mobile_inline: { id: 'mobile_inline', name: 'Mobile Inline Banner', enabled: true, type: 'adsense', adSlotId: '', customCode: '', imageUrl: '', linkUrl: '', imageAlt: '', format: 'fluid', minHeight: 90, note: '' },
  },
  customUnits: [],
};

export interface EffectiveTool extends ToolDefinition {
  enabled: boolean;
  displayOrder: number;
}

interface TrackPayload {
  toolId: string;
  category: string;
  filesCount?: number;
  bytesIn?: number;
  bytesOut?: number;
  status?: 'ok' | 'error';
}

interface AppContextValue {
  pathname: string;
  navigate: (path: string) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  t: (key: TranslationKey) => string;
  tx: (enText: string, vars?: Record<string, string | number>) => string;
  dir: 'ltr' | 'rtl';
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  siteConfig: SiteConfig;
  seoConfig: SeoConfig;
  adConfig: AdConfig;
  moreAppsConfig: MoreAppsConfig;
  toolOverrides: Record<string, ToolOverride>;
  pages: ContentPagesMap;
  tools: EffectiveTool[];
  enabledTools: EffectiveTool[];
  recentToolIds: string[];
  favoriteToolIds: string[];
  toggleFavoriteTool: (toolId: string) => void;
  clearRecentTools: () => void;
  sendFilesToTool: (targetPath: string, files: File[]) => void;
  consumeHandoffFiles: (path: string) => File[];
  refreshConfig: () => Promise<void>;
  trackToolUsage: (payload: TrackPayload) => void;
  configLoaded: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [pathname, setPathname] = useState<string>(() => {
    if (typeof window === 'undefined') return '/';
    return stripLangPrefix(window.location.pathname || '/').basePath;
  });
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
    return localStorage.getItem('ilovetools_theme') === 'dark' ? 'dark' : 'light';
  });
  const [language, setLanguageState] = useState<AppLanguage>(() => {
    if (typeof window === 'undefined') return 'en';
    const urlLang = stripLangPrefix(window.location.pathname || '/').lang;
    if (urlLang && VALID_LANGUAGE_CODES.has(urlLang)) return urlLang;
    const saved = localStorage.getItem('ilovetools_lang') as AppLanguage | null;
    if (saved && VALID_LANGUAGE_CODES.has(saved)) return saved;
    const browserLang = (navigator.language || '').slice(0, 2).toLowerCase() as AppLanguage;
    return VALID_LANGUAGE_CODES.has(browserLang) ? browserLang : 'en';
  });
  const [searchOpen, setSearchOpen] = useState(false);
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [seoConfig, setSeoConfig] = useState<SeoConfig>(DEFAULT_SEO_CONFIG);
  const [adConfig, setAdConfig] = useState<AdConfig>(DEFAULT_AD_CONFIG);
  const [moreAppsConfig, setMoreAppsConfig] = useState<MoreAppsConfig>(DEFAULT_MORE_APPS_CONFIG);
  const [toolOverrides, setToolOverrides] = useState<Record<string, ToolOverride>>({});
  const [pages, setPages] = useState<ContentPagesMap>(DEFAULT_CONTENT_PAGES);
  const [configLoaded, setConfigLoaded] = useState(false);
  const [recentToolIds, setRecentToolIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = JSON.parse(localStorage.getItem('ilovetools_recent_tools') || '[]');
      return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string').slice(0, 8) : [];
    } catch {
      return [];
    }
  });
  const [favoriteToolIds, setFavoriteToolIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = JSON.parse(localStorage.getItem('ilovetools_favorite_tools') || '[]');
      return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string').slice(0, 24) : [];
    } catch {
      return [];
    }
  });
  const pendingHandoffRef = useRef<{ path: string; files: File[] } | null>(null);
  const trackedVisitRef = useRef(false);

  const refreshConfig = useCallback(async () => {
    try {
      const resp = await fetch('/api/config');
      if (!resp.ok) return;
      const data = (await resp.json()) as Partial<PublicAppConfig>;
      if (data.siteConfig) {
        setSiteConfig({
          ...DEFAULT_SITE_CONFIG,
          ...data.siteConfig,
          toolLayout: normalizeToolLayout(data.siteConfig.toolLayout),
        });
        if (data.siteConfig.accentColor) {
          document.documentElement.style.setProperty('--brand-accent', data.siteConfig.accentColor);
        }
        if (!localStorage.getItem('ilovetools_theme') && data.siteConfig.defaultTheme) {
          setTheme(data.siteConfig.defaultTheme);
        }
      }
      if (data.seoConfig) {
        setSeoConfig({ ...DEFAULT_SEO_CONFIG, ...data.seoConfig });
      }
      if (data.adConfig) {
        const mergedSlots = { ...DEFAULT_AD_CONFIG.slots };
        for (const [k, v] of Object.entries(data.adConfig.slots || {})) {
          mergedSlots[k] = {
            ...(DEFAULT_AD_CONFIG.slots[k] || {
              id: k,
              name: k,
              enabled: false,
              type: 'adsense',
              adSlotId: '',
              customCode: '',
              imageUrl: '',
              linkUrl: '',
              imageAlt: '',
              format: 'horizontal',
              minHeight: 90,
              note: '',
            }),
            ...v,
          };
        }
        setAdConfig({
          ...DEFAULT_AD_CONFIG,
          ...data.adConfig,
          slots: mergedSlots,
          customUnits: Array.isArray(data.adConfig.customUnits) ? data.adConfig.customUnits : [],
        });
      }
      if (data.moreAppsConfig) {
        setMoreAppsConfig({
          ...DEFAULT_MORE_APPS_CONFIG,
          ...data.moreAppsConfig,
          items: Array.isArray(data.moreAppsConfig.items)
            ? data.moreAppsConfig.items
                .filter((item) => item.enabled)
                .sort((a, b) => a.position - b.position)
            : [],
        });
      }
      if (data.toolOverrides) {
        setToolOverrides(data.toolOverrides);
      }
      if (data.pages) {
        setPages({
          about: { ...DEFAULT_CONTENT_PAGES.about, ...(data.pages.about || {}) },
          privacy: { ...DEFAULT_CONTENT_PAGES.privacy, ...(data.pages.privacy || {}) },
          terms: { ...DEFAULT_CONTENT_PAGES.terms, ...(data.pages.terms || {}) },
          cookies: { ...DEFAULT_CONTENT_PAGES.cookies, ...(data.pages.cookies || {}) },
        });
      }
    } catch {
      // keep defaults cleanly
    } finally {
      setConfigLoaded(true);
    }
  }, []);

  useEffect(() => {
    refreshConfig();
  }, [refreshConfig]);

  // Record a single visit per browser session load
  useEffect(() => {
    if (trackedVisitRef.current) return;
    trackedVisitRef.current = true;
    fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'visit' }),
    }).catch(() => {});
  }, []);

  // Track individual page views (excluding /admin)
  const lastTrackedPathRef = useRef<string>('');
  useEffect(() => {
    if (!pathname || pathname === '/admin' || lastTrackedPathRef.current === pathname) return;
    lastTrackedPathRef.current = pathname;
    const width = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const device = width < 640 ? 'Mobile' : width < 1024 ? 'Tablet' : 'Desktop';
    let referrer = 'Direct';
    try {
      if (document.referrer) {
        const refUrl = new URL(document.referrer);
        if (refUrl.origin !== window.location.origin) {
          referrer = refUrl.hostname;
        } else {
          referrer = 'Internal';
        }
      }
    } catch {
      referrer = 'Direct';
    }
    fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'pageview', path: pathname, device, referrer }),
    }).catch(() => {});
  }, [pathname]);

  // Capture unexpected runtime JS errors for the admin Bug Finder log
  useEffect(() => {
    const sent = new Set<string>();
    const sendError = (message: string, stack?: string) => {
      const cleanMsg = String(message || 'Unknown client error').slice(0, 300);
      if (sent.has(cleanMsg) || sent.size >= 10) return;
      // Ignore noisy external browser extension errors & Vite disabled-HMR WebSocket noise
      if (
        cleanMsg.includes('chrome-extension://') ||
        cleanMsg.includes('moz-extension://') ||
        cleanMsg.includes('WebSocket closed without opened') ||
        (stack &&
          (stack.includes('chrome-extension://') ||
            stack.includes('moz-extension://') ||
            stack.includes('/@vite/client')))
      ) {
        return;
      }
      sent.add(cleanMsg);
      fetch('/api/client-error', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: cleanMsg,
          path: window.location.pathname || '/',
          stack: stack ? String(stack).slice(0, 800) : '',
        }),
      }).catch(() => {});
    };

    const onError = (ev: ErrorEvent) => {
      if (
        ev.filename &&
        (ev.filename.startsWith('chrome-extension://') || ev.filename.startsWith('moz-extension://'))
      ) {
        return;
      }
      sendError(ev.message, ev.error instanceof Error ? ev.error.stack : undefined);
    };
    const onRejection = (ev: PromiseRejectionEvent) => {
      const reason = ev.reason;
      const msg = reason instanceof Error ? reason.message : String(reason || 'Unhandled promise rejection');
      const stack = reason instanceof Error ? reason.stack : undefined;
      sendError(msg, stack);
    };
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }, []);

  // Apply theme class cleanly to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('ilovetools_theme', theme);
    } catch {
      // ignore storage quota errors
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const dir = getLanguageMeta(language).dir;

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = dir;
    try {
      localStorage.setItem('ilovetools_lang', language);
    } catch {
      // ignore storage quota errors
    }
  }, [language, dir]);

  const setLanguage = useCallback(
    (nextLang: AppLanguage) => {
      if (!VALID_LANGUAGE_CODES.has(nextLang)) return;
      setLanguageState(nextLang);
      if (typeof window !== 'undefined') {
        const { basePath } = stripLangPrefix(window.location.pathname || '/');
        if (isLocalizablePath(basePath)) {
          const nextUrlPath = withLangPrefix(basePath, nextLang as LocaleCode);
          if (window.location.pathname !== nextUrlPath) {
            window.history.replaceState({}, '', `${nextUrlPath}${window.location.search}${window.location.hash}`);
          }
        }
      }
    },
    []
  );

  const t = useCallback((key: TranslationKey) => translate(language, key), [language]);
  const tx = useCallback(
    (enText: string, vars?: Record<string, string | number>) => txForLang(language, enText, vars),
    [language]
  );

  // SPA navigation listener
  useEffect(() => {
    const onPop = () => {
      const parsed = stripLangPrefix(window.location.pathname || '/');
      setPathname(parsed.basePath);
      if (parsed.lang && VALID_LANGUAGE_CODES.has(parsed.lang)) {
        setLanguageState(parsed.lang);
      }
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback(
    (nextPath: string) => {
      const { basePath } = stripLangPrefix(nextPath.startsWith('/') ? nextPath : `/${nextPath}`);
      const targetUrlPath = withLangPrefix(basePath, language as LocaleCode);
      if (window.location.pathname !== targetUrlPath) {
        window.history.pushState({}, '', targetUrlPath);
      }
      setPathname(basePath);
      setSearchOpen(false);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [language]
  );

  // Global Ctrl+K / Cmd+K search shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const recordRecentTool = useCallback((toolId: string) => {
    if (!toolId) return;
    setRecentToolIds((prev) => {
      const next = [toolId, ...prev.filter((id) => id !== toolId)].slice(0, 8);
      try {
        localStorage.setItem('ilovetools_recent_tools', JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  const toggleFavoriteTool = useCallback((toolId: string) => {
    if (!toolId) return;
    setFavoriteToolIds((prev) => {
      const next = prev.includes(toolId)
        ? prev.filter((id) => id !== toolId)
        : [toolId, ...prev].slice(0, 24);
      try {
        localStorage.setItem('ilovetools_favorite_tools', JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  const clearRecentTools = useCallback(() => {
    setRecentToolIds([]);
    try {
      localStorage.removeItem('ilovetools_recent_tools');
    } catch {
      // ignore
    }
  }, []);

  const sendFilesToTool = useCallback(
    (targetPath: string, files: File[]) => {
      const normalized = targetPath.startsWith('/') ? targetPath : `/${targetPath}`;
      if (files.length > 0) {
        pendingHandoffRef.current = { path: normalized, files };
      }
      navigate(normalized);
    },
    [navigate]
  );

  const consumeHandoffFiles = useCallback((path: string): File[] => {
    const clean = path !== '/' ? path.replace(/\/+$/, '') : '/';
    const pending = pendingHandoffRef.current;
    if (pending && pending.path === clean && pending.files.length > 0) {
      pendingHandoffRef.current = null;
      return pending.files;
    }
    return [];
  }, []);

  const trackToolUsage = useCallback(
    (payload: TrackPayload) => {
      recordRecentTool(payload.toolId);
      fetch('/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'run',
          toolId: payload.toolId,
          category: payload.category,
          filesCount: payload.filesCount ?? 1,
          bytesIn: payload.bytesIn ?? 0,
          bytesOut: payload.bytesOut ?? 0,
          status: payload.status ?? 'ok',
        }),
      }).catch(() => {});
    },
    [recordRecentTool]
  );

  const tools = useMemo<EffectiveTool[]>(() => {
    return TOOLS_CATALOG.map((t, idx) => {
      const ov = toolOverrides[t.id];
      const baseName = ov?.customName?.trim() || t.name;
      const baseDesc = ov?.customDescription?.trim() || t.shortDescription;
      const localized = localizeToolText(
        t.id,
        language,
        baseName,
        baseDesc,
        Boolean(ov?.customName?.trim() || ov?.customDescription?.trim())
      );
      return {
        ...t,
        name: localized.name,
        shortDescription: localized.shortDescription,
        seoTitle: ov?.seoTitle?.trim() || t.seoTitle,
        seoDescription: ov?.seoDescription?.trim() || t.seoDescription,
        popular: typeof ov?.popular === 'boolean' ? ov.popular : t.popular,
        enabled: ov ? ov.enabled !== false : true,
        displayOrder: typeof ov?.order === 'number' ? ov.order : idx + 1,
      };
    }).sort((a, b) => a.displayOrder - b.displayOrder);
  }, [toolOverrides, language]);

  const enabledTools = useMemo(() => tools.filter((t) => t.enabled), [tools]);

  // Automatically record tool page visits in Recent Tools
  useEffect(() => {
    const clean = pathname !== '/' ? pathname.replace(/\/+$/, '') : '/';
    const match = enabledTools.find((t) => t.path === clean && !t.comingSoon);
    if (match) {
      recordRecentTool(match.id);
    }
  }, [pathname, enabledTools, recordRecentTool]);

  const value: AppContextValue = {
    pathname,
    navigate,
    theme,
    toggleTheme,
    language,
    setLanguage,
    t,
    tx,
    dir,
    searchOpen,
    setSearchOpen,
    siteConfig,
    seoConfig,
    adConfig,
    moreAppsConfig,
    toolOverrides,
    pages,
    tools,
    enabledTools,
    recentToolIds,
    favoriteToolIds,
    toggleFavoriteTool,
    clearRecentTools,
    sendFilesToTool,
    consumeHandoffFiles,
    refreshConfig,
    trackToolUsage,
    configLoaded,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
