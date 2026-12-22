import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { DEFAULT_CONTENT_PAGES } from '../data/defaultPages';
import { TOOLS_CATALOG } from '../data/tools';
import type { AdConfig, ContentPagesMap, PublicAppConfig, SeoConfig, SiteConfig, ToolDefinition, ToolOverride } from '../types';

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
};

const DEFAULT_SEO_CONFIG: SeoConfig = {
  titleTemplate: '%s | iLoveTools',
  defaultTitle: 'iLoveTools – Free Online PDF, Image & Productivity Tools',
  defaultDescription:
    'Free online tools by Thard Studio to merge, split, compress, and convert PDFs, edit images, generate QR codes, shorten URLs, and format code without signup.',
  defaultKeywords:
    'free pdf tools, merge pdf, compress pdf, image compressor, image resizer, qr code generator, url shortener, word counter, json formatter, online utilities',
  canonicalBaseUrl: 'https://ilovetools.thardstudio.com',
  ogImageUrl: '',
  twitterHandle: '',
  siteLocale: 'en_US',
  organizationSchemaEnabled: true,
  websiteSchemaEnabled: true,
  webAppSchemaEnabled: true,
  googleVerification: '',
  bingVerification: '',
  yandexVerification: '',
  robotsTxt: '',
  sitemapToolPaths: [],
};

const DEFAULT_AD_CONFIG: AdConfig = {
  enabled: true,
  adsenseClientId: '',
  showPlaceholders: true,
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
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  siteConfig: SiteConfig;
  seoConfig: SeoConfig;
  adConfig: AdConfig;
  toolOverrides: Record<string, ToolOverride>;
  pages: ContentPagesMap;
  tools: EffectiveTool[];
  enabledTools: EffectiveTool[];
  refreshConfig: () => Promise<void>;
  trackToolUsage: (payload: TrackPayload) => void;
  configLoaded: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname || '/' : '/'
  );
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
    return localStorage.getItem('ilovetools_theme') === 'dark' ? 'dark' : 'light';
  });
  const [searchOpen, setSearchOpen] = useState(false);
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [seoConfig, setSeoConfig] = useState<SeoConfig>(DEFAULT_SEO_CONFIG);
  const [adConfig, setAdConfig] = useState<AdConfig>(DEFAULT_AD_CONFIG);
  const [toolOverrides, setToolOverrides] = useState<Record<string, ToolOverride>>({});
  const [pages, setPages] = useState<ContentPagesMap>(DEFAULT_CONTENT_PAGES);
  const [configLoaded, setConfigLoaded] = useState(false);
  const trackedVisitRef = useRef(false);

  const refreshConfig = useCallback(async () => {
    try {
      const resp = await fetch('/api/config');
      if (!resp.ok) return;
      const data = (await resp.json()) as Partial<PublicAppConfig>;
      if (data.siteConfig) {
        setSiteConfig({ ...DEFAULT_SITE_CONFIG, ...data.siteConfig });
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

  // SPA navigation listener
  useEffect(() => {
    const onPop = () => {
      setPathname(window.location.pathname || '/');
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((nextPath: string) => {
    const normalized = nextPath.startsWith('/') ? nextPath : `/${nextPath}`;
    if (window.location.pathname !== normalized) {
      window.history.pushState({}, '', normalized);
    }
    setPathname(normalized);
    setSearchOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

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

  const trackToolUsage = useCallback((payload: TrackPayload) => {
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
  }, []);

  const tools = useMemo<EffectiveTool[]>(() => {
    return TOOLS_CATALOG.map((t, idx) => {
      const ov = toolOverrides[t.id];
      return {
        ...t,
        name: ov?.customName?.trim() || t.name,
        shortDescription: ov?.customDescription?.trim() || t.shortDescription,
        seoTitle: ov?.seoTitle?.trim() || t.seoTitle,
        seoDescription: ov?.seoDescription?.trim() || t.seoDescription,
        popular: typeof ov?.popular === 'boolean' ? ov.popular : t.popular,
        enabled: ov ? ov.enabled !== false : true,
        displayOrder: typeof ov?.order === 'number' ? ov.order : idx + 1,
      };
    }).sort((a, b) => a.displayOrder - b.displayOrder);
  }, [toolOverrides]);

  const enabledTools = useMemo(() => tools.filter((t) => t.enabled), [tools]);

  const value: AppContextValue = {
    pathname,
    navigate,
    theme,
    toggleTheme,
    searchOpen,
    setSearchOpen,
    siteConfig,
    seoConfig,
    adConfig,
    toolOverrides,
    pages,
    tools,
    enabledTools,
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
