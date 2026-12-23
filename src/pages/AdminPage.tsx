import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Area,
  AreaChart,
} from 'recharts';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bug,
  Check,
  Code2,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Image as ImageIcon,
  KeyRound,
  Layers,
  LayoutGrid,
  LayoutTemplate,
  Link2,
  Loader2,
  LogOut,
  Megaphone,
  Menu,
  Moon,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RefreshCw,
  Save,
  Search,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Trash2,
  TrendingUp,
  Wrench,
  X,
} from 'lucide-react';
import { AdImageBanner, AdSandboxFrame, type AdPlacementId } from '../components/AdUnit';
import { AdminAppManager } from '../components/AdminAppManager';
import { AdminAdAnalyticsPanel, AdminBugFinderPanel } from '../components/AdminOpsPanels';
import { AdminPagesEditor } from '../components/AdminPagesEditor';
import { AdminSitemapManager } from '../components/AdminSitemapManager';
import { AdminToolLayoutDesigner } from '../components/AdminToolLayoutDesigner';
import { Logo } from '../components/Logo';
import { SeoHead } from '../components/SeoHead';
import { useApp } from '../context/AppContext';
import { DEFAULT_MORE_APPS_CONFIG } from '../data/defaultMoreApps';
import { DEFAULT_CONTENT_PAGES } from '../data/defaultPages';
import { TOOLS_CATALOG } from '../data/tools';
import type {
  AdConfig,
  AdminStats,
  AdUnitType,
  ContentPageData,
  ContentPageKey,
  ContentPagesMap,
  CustomAdUnit,
  MoreAppsConfig,
  SeoAiRecommendation,
  SeoConfig,
  ShortLink,
  SiteConfig,
  SitemapEntryMeta,
  ToolOverride,
} from '../types';
import { downloadBlob, formatBytes } from '../utils/format';

type AdminTab =
  | 'dashboard'
  | 'stats'
  | 'ad-analytics'
  | 'tools'
  | 'tool-layout'
  | 'apps'
  | 'ads'
  | 'branding'
  | 'pages'
  | 'seo'
  | 'bug-finder'
  | 'links'
  | 'security';

const NAV_ITEMS: Array<{ id: AdminTab; label: string; icon: typeof LayoutGrid }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
  { id: 'stats', label: 'Statistics', icon: BarChart3 },
  { id: 'ad-analytics', label: 'Ad Analytics', icon: TrendingUp },
  { id: 'tools', label: 'Tool Manager', icon: SlidersHorizontal },
  { id: 'tool-layout', label: 'Tool Layout', icon: LayoutTemplate },
  { id: 'apps', label: 'More Apps', icon: Layers },
  { id: 'ads', label: 'Ads Manager', icon: Megaphone },
  { id: 'branding', label: 'Customization', icon: Palette },
  { id: 'pages', label: 'Pages & Legal', icon: FileText },
  { id: 'seo', label: 'SEO & AI', icon: Globe },
  { id: 'bug-finder', label: 'Bug Finder & QA', icon: Bug },
  { id: 'links', label: 'Short Links', icon: Link2 },
  { id: 'security', label: 'Security', icon: KeyRound },
];

const PLACEMENT_OPTIONS: { id: AdPlacementId; label: string }[] = [
  { id: 'home_banner', label: 'Homepage Banner' },
  { id: 'tool_top', label: 'Tool Page Top Banner' },
  { id: 'tool_bottom', label: 'Tool Page Bottom Banner' },
  { id: 'tool_sidebar', label: 'Desktop Sidebar Unit' },
  { id: 'mobile_inline', label: 'Mobile Inline Banner' },
];

const AD_TYPE_OPTIONS: { id: AdUnitType; label: string }[] = [
  { id: 'adsense', label: 'Google AdSense' },
  { id: 'html', label: 'HTML / JS / Adsterra Code' },
  { id: 'image', label: 'Direct Image Banner' },
];

export function AdminPage() {
  const { refreshConfig, navigate, siteConfig, theme, toggleTheme } = useApp();
  const [authMode, setAuthMode] = useState<'loading' | 'unconfigured' | 'claimed' | 'env'>('loading');
  const [token, setToken] = useState<string | null>(null);
  const [adminNameDisplay, setAdminNameDisplay] = useState('');
  const [adminNameInput, setAdminNameInput] = useState('');
  const [passInput, setPassInput] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [securityKeyInput, setSecurityKeyInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

  const [siteDraft, setSiteDraft] = useState<SiteConfig | null>(null);
  const [seoDraft, setSeoDraft] = useState<SeoConfig | null>(null);
  const [adDraft, setAdDraft] = useState<AdConfig | null>(null);
  const [moreAppsDraft, setMoreAppsDraft] = useState<MoreAppsConfig>(DEFAULT_MORE_APPS_CONFIG);
  const [previewOpen, setPreviewOpen] = useState<Record<string, boolean>>({});
  const [toolOverrides, setToolOverrides] = useState<Record<string, ToolOverride>>({});
  const [shortLinks, setShortLinks] = useState<ShortLink[]>([]);
  const [pagesDraft, setPagesDraft] = useState<ContentPagesMap>(DEFAULT_CONTENT_PAGES);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [toolQuery, setToolQuery] = useState('');

  const [curAdminName, setCurAdminName] = useState('');
  const [curPw, setCurPw] = useState('');
  const [curKey, setCurKey] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [newPw, setNewPw] = useState('');
  const [newKey, setNewKey] = useState('');
  const [pwMsg, setPwMsg] = useState('');

  const [seoAiScope, setSeoAiScope] = useState<'site' | 'tool'>('site');
  const [seoAiToolId, setSeoAiToolId] = useState(TOOLS_CATALOG[0]?.id || 'merge-pdf');
  const [seoAiFocus, setSeoAiFocus] = useState('');
  const [seoAiBusy, setSeoAiBusy] = useState(false);
  const [seoAiError, setSeoAiError] = useState('');
  const [seoAiResult, setSeoAiResult] = useState<SeoAiRecommendation | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  };

  useEffect(() => {
    fetch('/api/admin/status')
      .then((r) => r.json())
      .then((d: { mode: 'unconfigured' | 'claimed' | 'env' }) => setAuthMode(d.mode))
      .catch(() => setAuthMode('claimed'));
  }, []);

  const loadDashboard = useCallback(async (bearer: string) => {
    const resp = await fetch('/api/admin/dashboard', {
      headers: { Authorization: `Bearer ${bearer}` },
    });
    if (resp.status === 401) {
      setToken(null);
      return;
    }
    const data = (await resp.json()) as {
      authMode: 'unconfigured' | 'claimed' | 'env';
      adminName?: string;
      siteConfig: SiteConfig;
      seoConfig: SeoConfig;
      adConfig: AdConfig;
      moreAppsConfig?: MoreAppsConfig;
      toolOverrides: Record<string, ToolOverride>;
      shortLinks: ShortLink[];
      pages?: ContentPagesMap;
      stats: AdminStats;
    };
    setAuthMode(data.authMode);
    if (data.adminName) {
      setAdminNameDisplay(data.adminName);
      setCurAdminName((prev) => prev || data.adminName || '');
      setNewAdminName((prev) => prev || data.adminName || '');
    }
    setSiteDraft(data.siteConfig);
    setSeoDraft({
      ...data.seoConfig,
      defaultKeywords: data.seoConfig.defaultKeywords ?? '',
      ogImageUrl: data.seoConfig.ogImageUrl ?? '',
      twitterHandle: data.seoConfig.twitterHandle ?? '',
      siteLocale: data.seoConfig.siteLocale || 'en_US',
      webAppSchemaEnabled: data.seoConfig.webAppSchemaEnabled ?? true,
      yandexVerification: data.seoConfig.yandexVerification ?? '',
      ga4MeasurementId: data.seoConfig.ga4MeasurementId ?? '',
      indexNowKey: data.seoConfig.indexNowKey ?? '',
      redirects: Array.isArray(data.seoConfig.redirects) ? data.seoConfig.redirects : [],
      sitemapEntries:
        data.seoConfig.sitemapEntries && typeof data.seoConfig.sitemapEntries === 'object'
          ? data.seoConfig.sitemapEntries
          : {},
    });
    setAdDraft({
      ...data.adConfig,
      estimatedEcpm: data.adConfig.estimatedEcpm ?? 2.5,
      consentModeEnabled: data.adConfig.consentModeEnabled !== false,
      customUnits: Array.isArray(data.adConfig.customUnits) ? data.adConfig.customUnits : [],
    });
    if (data.moreAppsConfig) {
      setMoreAppsDraft({
        ...DEFAULT_MORE_APPS_CONFIG,
        ...data.moreAppsConfig,
        items: Array.isArray(data.moreAppsConfig.items)
          ? [...data.moreAppsConfig.items].sort((a, b) => a.position - b.position)
          : DEFAULT_MORE_APPS_CONFIG.items,
      });
    }
    setToolOverrides(data.toolOverrides || {});
    setShortLinks(data.shortLinks || []);
    if (data.pages) {
      setPagesDraft({
        about: { ...DEFAULT_CONTENT_PAGES.about, ...(data.pages.about || {}) },
        privacy: { ...DEFAULT_CONTENT_PAGES.privacy, ...(data.pages.privacy || {}) },
        terms: { ...DEFAULT_CONTENT_PAGES.terms, ...(data.pages.terms || {}) },
        cookies: { ...DEFAULT_CONTENT_PAGES.cookies, ...(data.pages.cookies || {}) },
      });
    }
    setStats(data.stats);
  }, []);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const trimmedName = adminNameInput.trim();
    const trimmedKey = securityKeyInput.trim();
    if (trimmedName.length < 2) {
      setAuthError('Admin name must be at least 2 characters.');
      return;
    }
    if (trimmedKey.length < 6) {
      setAuthError('Security key must be at least 6 characters.');
      return;
    }
    if (authMode === 'unconfigured' && passInput !== confirmPass) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthBusy(true);
    try {
      const endpoint = authMode === 'unconfigured' ? '/api/admin/setup' : '/api/admin/login';
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminName: trimmedName,
          password: passInput,
          securityKey: trimmedKey,
        }),
      });
      const json = (await resp.json()) as { token?: string; adminName?: string; error?: string };
      if (!resp.ok || !json.token) {
        throw new Error(json.error || 'Authentication failed.');
      }
      setToken(json.token);
      if (json.adminName) setAdminNameDisplay(json.adminName);
      setAdminNameInput('');
      setPassInput('');
      setConfirmPass('');
      setSecurityKeyInput('');
      await loadDashboard(json.token);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const apiMutate = async (url: string, method: string, body?: unknown) => {
    if (!token) return null;
    setSaving(true);
    try {
      const resp = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Save failed.');
      await refreshConfig();
      return json;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed');
      return null;
    } finally {
      setSaving(false);
    }
  };

  const dailySeries = useMemo(() => {
    if (!stats) return [];
    const entries = Object.entries(stats.daily).sort(([a], [b]) => a.localeCompare(b));
    if (entries.length === 0) {
      return [{ day: new Date().toISOString().slice(5, 10), runs: 0, visits: 0 }];
    }
    return entries.slice(-14).map(([date, val]) => ({
      day: date.slice(5),
      runs: val.runs,
      visits: val.visits,
    }));
  }, [stats]);

  const topTools = useMemo(() => {
    if (!stats) return [];
    return Object.entries(stats.toolRuns)
      .map(([toolId, val]) => ({
        name: TOOLS_CATALOG.find((t) => t.id === toolId)?.name || toolId,
        runs: val.runs,
        bytesIn: val.bytesIn,
      }))
      .sort((a, b) => b.runs - a.runs)
      .slice(0, 8);
  }, [stats]);

  const filteredTools = useMemo(() => {
    const q = toolQuery.trim().toLowerCase();
    return TOOLS_CATALOG.filter((t) => !q || `${t.name} ${t.id} ${t.category}`.toLowerCase().includes(q));
  }, [toolQuery]);

  if (!token) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12 bg-[#F9FAFB] dark:bg-[#0B1120]">
        <SeoHead title="Admin Portal" description="Private administration portal." canonicalPath="/admin" noIndex />
        <div className="w-full max-w-md rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-8 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <Logo brandName={siteConfig.brandName} />
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E7EB] dark:border-slate-700 text-[#64748B] hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-[#111827] dark:bg-slate-800 dark:text-white">
            <Shield className="w-5 h-5" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-[#111827] dark:text-white">
            {authMode === 'unconfigured' ? 'Create Admin Credentials' : 'Admin Console Sign In'}
          </h1>
          <p className="mt-1.5 text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
            {authMode === 'unconfigured'
              ? 'First-run setup: set your Admin Name, Password (8+ characters), and Security Key (6+ characters) to protect the console.'
              : 'Enter your Admin Name, Password, and Security Key to manage advertisements, tools, branding, SEO, and analytics.'}
          </p>

          {authMode === 'loading' ? (
            <div className="mt-6 flex items-center gap-2 text-sm text-[#64748B]">
              <Loader2 className="w-4 h-4 animate-spin" /> Checking configuration...
            </div>
          ) : (
            <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
              <label className="block text-sm">
                <span className="block font-medium mb-1">Admin name</span>
                <input
                  type="text"
                  required
                  autoComplete="username"
                  minLength={2}
                  maxLength={48}
                  placeholder="e.g. admin"
                  value={adminNameInput}
                  onChange={(e) => setAdminNameInput(e.target.value)}
                  className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm"
                />
              </label>
              <label className="block text-sm">
                <span className="block font-medium mb-1">Password</span>
                <input
                  type="password"
                  required
                  autoComplete={authMode === 'unconfigured' ? 'new-password' : 'current-password'}
                  minLength={authMode === 'unconfigured' ? 8 : 1}
                  placeholder={authMode === 'unconfigured' ? 'Minimum 8 characters' : 'Enter password'}
                  value={passInput}
                  onChange={(e) => setPassInput(e.target.value)}
                  className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm"
                />
              </label>
              {authMode === 'unconfigured' && (
                <label className="block text-sm">
                  <span className="block font-medium mb-1">Confirm password</span>
                  <input
                    type="password"
                    required
                    autoComplete="new-password"
                    minLength={8}
                    placeholder="Re-enter password"
                    value={confirmPass}
                    onChange={(e) => setConfirmPass(e.target.value)}
                    className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm"
                  />
                </label>
              )}
              <label className="block text-sm">
                <span className="block font-medium mb-1">Security key (min 6 characters)</span>
                <input
                  type="password"
                  required
                  autoComplete="off"
                  minLength={6}
                  placeholder="Minimum 6 characters"
                  value={securityKeyInput}
                  onChange={(e) => setSecurityKeyInput(e.target.value)}
                  className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm font-mono"
                />
              </label>
              {authError && <p className="text-sm text-rose-600 dark:text-rose-400">{authError}</p>}
              <button
                type="submit"
                disabled={authBusy}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
              >
                {authBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                {authMode === 'unconfigured' ? 'Claim Admin Access' : 'Sign In'}
              </button>
            </form>
          )}
          <button
            type="button"
            onClick={() => navigate('/')}
            className="mt-5 text-xs font-medium text-[#64748B] hover:text-[#111827] dark:hover:text-white"
          >
            ← Back to public tools
          </button>
        </div>
      </div>
    );
  }

  const savedBytes = stats ? Math.max(0, stats.totalBytesIn - stats.totalBytesOut) : 0;
  const activeToolsCount = TOOLS_CATALOG.filter((t) => toolOverrides[t.id]?.enabled !== false).length;
  const currentNav = NAV_ITEMS.find((item) => item.id === tab) || NAV_ITEMS[0];
  const initials = (adminNameDisplay || 'AD')
    .split(/\s+/)
    .map((part) => part[0] || '')
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = () => {
    fetch('/api/admin/logout', { method: 'POST' }).catch(() => {});
    setToken(null);
  };

  const handleSelectTab = (next: AdminTab) => {
    setTab(next);
    setMobileNavOpen(false);
  };

  const renderSidebarContent = (collapsed: boolean) => (
    <div className="flex h-full flex-col">
      {/* Sidebar Brand Header */}
      <div className={`flex h-16 shrink-0 items-center border-b border-[#E5E7EB] dark:border-slate-800 ${collapsed ? 'justify-center px-2' : 'justify-between px-4'}`}>
        {!collapsed && (
          <div className="flex items-center gap-2.5 min-w-0">
            <Logo iconOnly brandName={siteConfig.brandName} />
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-bold text-[#111827] dark:text-white">{siteConfig.brandName}</p>
              <p className="truncate text-[11px] text-[#64748B] dark:text-slate-400">Admin Portal</p>
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={() => {
            if (mobileNavOpen) {
              setMobileNavOpen(false);
            } else {
              setSidebarCollapsed((prev) => !prev);
            }
          }}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E7EB] dark:border-slate-700 text-[#64748B] hover:bg-[#F3F4F6] dark:hover:bg-slate-800 hover:text-[#111827] dark:hover:text-white shrink-0"
        >
          {mobileNavOpen ? (
            <X className="w-4 h-4" />
          ) : collapsed ? (
            <PanelLeftOpen className="w-4 h-4" />
          ) : (
            <PanelLeftClose className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Sidebar Vertical Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Admin navigation">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              title={collapsed ? label : undefined}
              onClick={() => handleSelectTab(id)}
              className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                collapsed ? 'justify-center' : ''
              } ${
                active
                  ? 'bg-[#111827] text-white dark:bg-white dark:text-[#111827] shadow-xs'
                  : 'text-[#4B5563] dark:text-slate-300 hover:bg-[#F3F4F6] dark:hover:bg-slate-800/80 hover:text-[#111827] dark:hover:text-white'
              }`}
            >
              <Icon className="w-[18px] h-[18px] shrink-0" />
              {!collapsed && <span className="truncate">{label}</span>}
            </button>
          );
        })}
      </nav>

      {/* Sidebar Footer Account & Sign Out */}
      <div className="shrink-0 border-t border-[#E5E7EB] dark:border-slate-800 p-3 space-y-2">
        <div className={`flex items-center gap-3 rounded-xl px-2 py-1.5 ${collapsed ? 'justify-center' : ''}`}>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#111827] text-xs font-bold text-white dark:bg-white dark:text-[#111827]">
            {initials}
          </div>
          {!collapsed && (
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-semibold text-[#111827] dark:text-white">
                {adminNameDisplay || 'Admin'}
              </p>
              <p className="truncate text-[11px] text-[#64748B] dark:text-slate-400">Administrator</p>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={handleLogout}
          title={collapsed ? 'Sign out' : undefined}
          className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-[#4B5563] dark:text-slate-300 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/30 dark:hover:text-rose-400 transition-colors ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!collapsed && <span>Sign out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F9FAFB] dark:bg-[#0B1120] text-[#111827] dark:text-[#F1F5F9]">
      <SeoHead title={`${currentNav.label} - Admin`} description="Private administration portal." canonicalPath="/admin" noIndex />

      {/* Desktop Fixed Vertical Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col shrink-0 sticky top-0 h-screen border-r border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-[#0F172A] transition-[width] duration-200 ${
          sidebarCollapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {renderSidebarContent(sidebarCollapsed)}
      </aside>

      {/* Mobile Slide-Over Sidebar Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 flex w-64 max-w-[82vw] flex-col bg-white dark:bg-[#0F172A] border-r border-[#E5E7EB] dark:border-slate-800 shadow-xl">
            {renderSidebarContent(false)}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Portal Top Header */}
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[#E5E7EB] dark:border-slate-800 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open menu"
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E7EB] dark:border-slate-700 text-[#4B5563] dark:text-slate-300"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0 leading-tight">
              <p className="text-[11px] font-medium text-[#9CA3AF] dark:text-slate-400">
                Admin / {currentNav.label}
              </p>
              <h1 className="truncate font-display text-lg font-bold text-[#111827] dark:text-white">
                {currentNav.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {toast && (
              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 mr-1">
                <Check className="w-4 h-4" /> {toast}
              </span>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#4B5563] dark:text-slate-300 hover:bg-[#F3F4F6] dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-[#111827] dark:text-white hover:bg-[#F3F4F6] dark:hover:bg-slate-800"
            >
              <span>View site</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        {/* Scrollable Workspace Body */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1280px] w-full mx-auto space-y-6">
          {/* DASHBOARD OVERVIEW */}
          {tab === 'dashboard' && stats && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-[#64748B] dark:text-slate-400">
                  Live snapshot across tools, traffic, advertisements, and shortened links.
                </p>
                <button
                  type="button"
                  onClick={() => loadDashboard(token)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold hover:bg-[#F3F4F6] dark:hover:bg-slate-800"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Refresh
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 tabular-nums">
                {[
                  { label: 'Tool Runs', value: stats.totalRuns.toLocaleString(), sub: `${stats.totalFilesProcessed.toLocaleString()} files processed`, icon: Activity },
                  { label: 'Page Visits', value: stats.totalVisits.toLocaleString(), sub: 'View full statistics', icon: Eye, onClick: () => handleSelectTab('stats') },
                  { label: 'Active Tools', value: activeToolsCount.toLocaleString(), sub: `of ${TOOLS_CATALOG.length} catalog tools`, icon: Wrench, onClick: () => handleSelectTab('tools') },
                  { label: 'Short Links', value: shortLinks.length.toLocaleString(), sub: `${formatBytes(savedBytes)} saved`, icon: Link2, onClick: () => handleSelectTab('links') },
                ].map((card) => {
                  const CardIcon = card.icon;
                  return (
                    <button
                      key={card.label}
                      type="button"
                      onClick={card.onClick}
                      className={`text-left rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 transition-colors ${
                        card.onClick ? 'hover:border-[#CBD5E1] dark:hover:border-slate-700 cursor-pointer' : 'cursor-default'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[#64748B] dark:text-slate-400">{card.label}</span>
                        <CardIcon className="w-4 h-4 text-[#94A3B8]" />
                      </div>
                      <p className="mt-3 font-display text-3xl font-bold text-[#111827] dark:text-white">{card.value}</p>
                      <p className="mt-1.5 text-xs text-[#64748B] dark:text-slate-400">{card.sub}</p>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-display text-sm font-semibold text-[#111827] dark:text-white">
                    <SlidersHorizontal className="w-4 h-4 text-[#2563EB]" />
                    Management Command Center
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectTab('stats')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
                  >
                    Open Statistics <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    { id: 'tools' as AdminTab, label: 'Tool Manager', icon: Wrench },
                    { id: 'ads' as AdminTab, label: 'Ads Manager', icon: Megaphone },
                    { id: 'seo' as AdminTab, label: 'SEO & Sitemap', icon: Globe },
                    { id: 'security' as AdminTab, label: 'Security & Keys', icon: Shield },
                  ].map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleSelectTab(id)}
                      className="flex items-center gap-2.5 rounded-xl border border-[#E5E7EB] dark:border-slate-800 px-4 py-3 text-xs font-semibold text-[#111827] dark:text-white hover:bg-[#F9FAFB] dark:hover:bg-slate-800/70 transition-colors"
                    >
                      <Icon className="w-4 h-4 text-[#2563EB] dark:text-blue-400 shrink-0" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                  <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#E5E7EB] dark:border-slate-800">
                    <h2 className="font-display text-sm font-semibold text-[#111827] dark:text-white">Recent Activity</h2>
                    <button
                      type="button"
                      onClick={() => handleSelectTab('stats')}
                      className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
                    >
                      View statistics
                    </button>
                  </div>
                  {stats.recentEvents.length === 0 ? (
                    <p className="py-10 text-center text-xs text-[#64748B] dark:text-slate-400">No tool activity recorded yet.</p>
                  ) : (
                    <ul className="divide-y divide-[#E5E7EB] dark:divide-slate-800">
                      {stats.recentEvents.slice(0, 6).map((ev) => (
                        <li key={ev.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[#111827] dark:text-white">{ev.toolId}</p>
                            <p className="text-[#64748B] dark:text-slate-400 capitalize">{ev.category} · {ev.filesCount} file(s)</p>
                          </div>
                          <span className="shrink-0 font-mono text-[11px] text-[#94A3B8]">
                            {new Date(ev.timestamp).toLocaleDateString()}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                  <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#E5E7EB] dark:border-slate-800">
                    <h2 className="font-display text-sm font-semibold text-[#111827] dark:text-white">Recent Short Links</h2>
                    <button
                      type="button"
                      onClick={() => handleSelectTab('links')}
                      className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
                    >
                      Manage links
                    </button>
                  </div>
                  {shortLinks.length === 0 ? (
                    <p className="py-10 text-center text-xs text-[#64748B] dark:text-slate-400">No short links created yet.</p>
                  ) : (
                    <ul className="divide-y divide-[#E5E7EB] dark:divide-slate-800">
                      {shortLinks.slice(0, 6).map((link) => (
                        <li key={link.code} className="flex items-center justify-between gap-3 py-3 text-xs">
                          <div className="min-w-0">
                            <p className="truncate font-mono font-semibold text-[#111827] dark:text-white">
                              {link.externalUrl ? link.externalUrl.replace(/^https?:\/\//, '') : link.code}
                            </p>
                            <p className="truncate text-[#64748B] dark:text-slate-400">{link.targetUrl}</p>
                          </div>
                          <span className="shrink-0 text-[11px] text-[#94A3B8] capitalize">
                            {link.provider === 'isgd' ? 'is.gd' : link.provider === 'vgd' ? 'v.gd' : link.provider === 'tinyurl' ? 'TinyURL' : 'Local'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </>
          )}
          {/* STATISTICS */}
          {tab === 'stats' && stats && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 tabular-nums">
                {[
                  ['Total Visits', stats.totalVisits.toLocaleString()],
                  ['Tool Runs', stats.totalRuns.toLocaleString()],
                  ['Files Processed', stats.totalFilesProcessed.toLocaleString()],
                  ['Input Data', formatBytes(stats.totalBytesIn)],
                  ['Bytes Saved', formatBytes(savedBytes)],
                  ['Short Links', shortLinks.length.toLocaleString()],
                ].map(([label, val]) => (
                  <div key={label} className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <span className="block text-xs text-[#64748B] dark:text-slate-400">{label}</span>
                    <span className="mt-1 block font-mono text-2xl font-bold text-[#111827] dark:text-white">{val}</span>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                  <h2 className="font-display text-sm font-semibold text-[#111827] dark:text-white mb-4">Daily Activity (last 14 days)</h2>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={dailySeries}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Area type="monotone" dataKey="runs" stroke="#2563EB" fill="#DBEAFE" name="Tool Runs" />
                        <Area type="monotone" dataKey="visits" stroke="#16A34A" fill="#DCFCE7" name="Visits" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                  <h2 className="font-display text-sm font-semibold text-[#111827] dark:text-white mb-4">Top Used Tools</h2>
                  {topTools.length === 0 ? (
                    <div className="h-56 flex items-center justify-center text-sm text-[#64748B]">
                      Run any tool on the site to see real usage data here.
                    </div>
                  ) : (
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={topTools} layout="vertical" margin={{ left: 20 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                          <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                          <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Bar dataKey="runs" fill="#2563EB" radius={[0, 4, 4, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[#E2E8F0] dark:border-slate-800">
                  <h2 className="font-display text-sm font-semibold text-[#111827] dark:text-white">Recent Anonymized Activity</h2>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        downloadBlob(
                          new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), stats }, null, 2)], { type: 'application/json' }),
                          'ilovetools-stats.json'
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-3 py-1.5 text-xs font-semibold"
                    >
                      <Download className="w-3.5 h-3.5" /> Export JSON
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await apiMutate('/api/admin/stats/reset', 'POST');
                        if (res?.stats) {
                          setStats(res.stats);
                          showToast('Statistics reset');
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 dark:border-rose-900/60 px-3 py-1.5 text-xs font-semibold text-rose-600"
                    >
                      Reset stats
                    </button>
                  </div>
                </div>
                {stats.recentEvents.length === 0 ? (
                  <p className="px-5 py-8 text-sm text-[#64748B] text-center">No tool events recorded yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs tabular-nums">
                      <thead className="bg-[#F8FAFC] dark:bg-slate-800/50 text-[#64748B]">
                        <tr>
                          <th className="px-4 py-2.5 font-medium">Time</th>
                          <th className="px-4 py-2.5 font-medium">Tool</th>
                          <th className="px-4 py-2.5 font-medium">Category</th>
                          <th className="px-4 py-2.5 font-medium text-right">Files</th>
                          <th className="px-4 py-2.5 font-medium text-right">Input</th>
                          <th className="px-4 py-2.5 font-medium text-right">Output</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                        {stats.recentEvents.slice(0, 25).map((ev) => (
                          <tr key={ev.id}>
                            <td className="px-4 py-2.5 font-mono text-[#64748B] whitespace-nowrap">{new Date(ev.timestamp).toLocaleString()}</td>
                            <td className="px-4 py-2.5 font-medium text-[#111827] dark:text-white">{ev.toolId}</td>
                            <td className="px-4 py-2.5 text-[#64748B] capitalize">{ev.category}</td>
                            <td className="px-4 py-2.5 text-right font-mono">{ev.filesCount}</td>
                            <td className="px-4 py-2.5 text-right font-mono">{formatBytes(ev.bytesIn)}</td>
                            <td className="px-4 py-2.5 text-right font-mono">{formatBytes(ev.bytesOut)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}

          {/* BRANDING & CUSTOMIZATION */}
          {tab === 'branding' && siteDraft && (
            <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-lg font-semibold text-[#111827] dark:text-white">Brand &amp; Layout Customization</h2>
                <button
                  type="button"
                  onClick={() => setTab('tool-layout')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-[var(--brand-accent,#2563EB)] hover:bg-[#F8FAFC] dark:hover:bg-slate-800"
                >
                  <LayoutTemplate className="w-3.5 h-3.5" /> Open Drag-and-Drop Tool Layout Designer
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <label><span className="block font-medium mb-1">Brand Name</span><input type="text" value={siteDraft.brandName} onChange={(e) => setSiteDraft({ ...siteDraft, brandName: e.target.value })} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" /></label>
                <label><span className="block font-medium mb-1">Parent Brand</span><input type="text" value={siteDraft.parentBrand} onChange={(e) => setSiteDraft({ ...siteDraft, parentBrand: e.target.value })} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" /></label>
                <label className="sm:col-span-2"><span className="block font-medium mb-1">Hero Title</span><input type="text" value={siteDraft.heroTitle} onChange={(e) => setSiteDraft({ ...siteDraft, heroTitle: e.target.value })} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" /></label>
                <label className="sm:col-span-2"><span className="block font-medium mb-1">Hero Subtitle</span><textarea rows={2} value={siteDraft.heroSubtitle} onChange={(e) => setSiteDraft({ ...siteDraft, heroSubtitle: e.target.value })} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" /></label>
                <label><span className="block font-medium mb-1">Hero Badge Text</span><input type="text" value={siteDraft.heroBadge} onChange={(e) => setSiteDraft({ ...siteDraft, heroBadge: e.target.value })} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" /></label>
                <label><span className="block font-medium mb-1">Primary Accent Color</span><div className="flex gap-2 items-center"><input type="color" value={siteDraft.accentColor} onChange={(e) => setSiteDraft({ ...siteDraft, accentColor: e.target.value })} className="h-10 w-16 rounded border cursor-pointer" /><input type="text" value={siteDraft.accentColor} onChange={(e) => setSiteDraft({ ...siteDraft, accentColor: e.target.value })} className="flex-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono" /></div></label>
                <label><span className="block font-medium mb-1">Site URL</span><input type="url" value={siteDraft.siteUrl} onChange={(e) => setSiteDraft({ ...siteDraft, siteUrl: e.target.value })} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" /></label>
                <label><span className="block font-medium mb-1">Contact Email</span><input type="email" value={siteDraft.contactEmail} onChange={(e) => setSiteDraft({ ...siteDraft, contactEmail: e.target.value })} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" /></label>
                <label className="sm:col-span-2"><span className="block font-medium mb-1">Footer Copyright</span><input type="text" value={siteDraft.footerCopyright} onChange={(e) => setSiteDraft({ ...siteDraft, footerCopyright: e.target.value })} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" /></label>
                <label><span className="block font-medium mb-1">Default Theme</span><select value={siteDraft.defaultTheme} onChange={(e) => setSiteDraft({ ...siteDraft, defaultTheme: e.target.value as 'light' | 'dark' })} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"><option value="light">Light mode</option><option value="dark">Dark mode</option></select></label>
              </div>

              <div className="pt-4 border-t border-[#E2E8F0] dark:border-slate-800 space-y-3 text-sm">
                <label className="inline-flex items-center gap-2 font-medium"><input type="checkbox" checked={siteDraft.announcementEnabled} onChange={(e) => setSiteDraft({ ...siteDraft, announcementEnabled: e.target.checked })} className="accent-blue-600" /> Show top announcement banner</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input type="text" value={siteDraft.announcementText} onChange={(e) => setSiteDraft({ ...siteDraft, announcementText: e.target.value })} placeholder="Announcement message..." className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
                  <input type="text" value={siteDraft.announcementUrl} onChange={(e) => setSiteDraft({ ...siteDraft, announcementUrl: e.target.value })} placeholder="/all-tools" className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
                </div>
              </div>

              <div className="pt-4 border-t border-[#E2E8F0] dark:border-slate-800 space-y-3 text-sm">
                <label className="inline-flex items-center gap-2 font-medium text-amber-700 dark:text-amber-400"><input type="checkbox" checked={siteDraft.maintenanceMode} onChange={(e) => setSiteDraft({ ...siteDraft, maintenanceMode: e.target.checked })} className="accent-amber-600" /> Maintenance mode (shows banner notice on public pages)</label>
                <input type="text" value={siteDraft.maintenanceMessage} onChange={(e) => setSiteDraft({ ...siteDraft, maintenanceMessage: e.target.value })} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={async () => {
                  const res = await apiMutate('/api/admin/site-config', 'PUT', siteDraft);
                  if (res) showToast('Brand settings saved');
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-5 py-2.5 text-sm font-semibold text-white"
              >
                <Save className="w-4 h-4" /> Save Customization
              </button>
            </div>
          )}

          {/* TOOL PAGE LAYOUT DESIGNER */}
          {tab === 'tool-layout' && siteDraft && (
            <AdminToolLayoutDesigner
              siteDraft={siteDraft}
              setSiteDraft={setSiteDraft}
              saving={saving}
              onSave={async (nextSite) => {
                const res = await apiMutate('/api/admin/site-config', 'PUT', nextSite);
                if (res?.siteConfig) {
                  setSiteDraft(res.siteConfig as SiteConfig);
                  showToast('Tool page layout saved');
                }
              }}
            />
          )}

          {/* TOOL MANAGER */}
          {tab === 'tools' && (
            <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[#E2E8F0] dark:border-slate-800">
                <div className="relative w-full sm:w-72">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8]" />
                  <input type="text" value={toolQuery} onChange={(e) => setToolQuery(e.target.value)} placeholder="Search tools..." className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 pl-9 pr-3 py-1.5 text-sm" />
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={async () => {
                    const res = await apiMutate('/api/admin/tools', 'PUT', { toolOverrides });
                    if (res) {
                      if (res.seoConfig) {
                        setSeoDraft(res.seoConfig as SeoConfig);
                      }
                      showToast('Tool configuration saved');
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand-accent,#2563EB)] px-4 py-2 text-xs font-semibold text-white"
                >
                  <Save className="w-3.5 h-3.5" /> Save Tool Changes
                </button>
              </div>
              <div className="overflow-x-auto max-h-[560px] overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-[#F8FAFC] dark:bg-slate-800 text-[#64748B]">
                    <tr>
                      <th className="px-4 py-2.5">Tool</th>
                      <th className="px-4 py-2.5">Category</th>
                      <th className="px-4 py-2.5">Custom Name</th>
                      <th className="px-4 py-2.5 text-center">Enabled</th>
                      <th className="px-4 py-2.5 text-center">Popular</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                    {filteredTools.map((t) => {
                      const ov = toolOverrides[t.id] || { enabled: true };
                      return (
                        <tr key={t.id}>
                          <td className="px-4 py-2.5">
                            <p className="font-semibold text-[#111827] dark:text-white">{t.name}</p>
                            <p className="font-mono text-[11px] text-[#94A3B8]">{t.path}</p>
                          </td>
                          <td className="px-4 py-2.5 capitalize text-[#64748B]">{t.category}</td>
                          <td className="px-4 py-2.5">
                            <input
                              type="text"
                              value={ov.customName || ''}
                              placeholder={t.name}
                              onChange={(e) =>
                                setToolOverrides((prev) => ({
                                  ...prev,
                                  [t.id]: { ...ov, enabled: ov.enabled !== false, customName: e.target.value },
                                }))
                              }
                              className="w-40 rounded border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-xs"
                            />
                          </td>
                          <td className="px-4 py-2.5 text-center">
                            <input
                              type="checkbox"
                              checked={ov.enabled !== false}
                              onChange={(e) =>
                                setToolOverrides((prev) => ({
                                  ...prev,
                                  [t.id]: { ...ov, enabled: e.target.checked },
                                }))
                              }
                              className="accent-blue-600"
                            />
                          </td>
                          <td className="px-4 py-2.5 text-center">
                            <input
                              type="checkbox"
                              checked={typeof ov.popular === 'boolean' ? ov.popular : Boolean(t.popular)}
                              onChange={(e) =>
                                setToolOverrides((prev) => ({
                                  ...prev,
                                  [t.id]: { ...ov, enabled: ov.enabled !== false, popular: e.target.checked },
                                }))
                              }
                              className="accent-blue-600"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* MORE APPS */}
          {tab === 'apps' && (
            <AdminAppManager
              draft={moreAppsDraft}
              setDraft={setMoreAppsDraft}
              saving={saving}
              onSaveConfig={async (nextConfig) => {
                const res = await apiMutate('/api/admin/more-apps', 'PUT', nextConfig);
                if (res?.moreAppsConfig) {
                  setMoreAppsDraft(res.moreAppsConfig as MoreAppsConfig);
                  showToast('More Apps updated');
                }
              }}
            />
          )}

          {/* ADS MANAGER */}
          {tab === 'ads' && adDraft && (
            <div className="space-y-6">
              <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#111827] dark:text-white">
                      Ads Manager
                    </h2>
                    <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
                      Configure Google AdSense, HTML / JavaScript networks (like Adsterra, Monetag, Propellers), or direct image banners. Custom code runs inside a sandboxed iframe to keep tool pages isolated.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={async () => {
                      const res = await apiMutate('/api/admin/ad-config', 'PUT', adDraft);
                      if (res?.adConfig) {
                        setAdDraft({
                          ...res.adConfig,
                          customUnits: Array.isArray(res.adConfig.customUnits) ? res.adConfig.customUnits : [],
                        });
                        showToast('Ads Manager saved');
                      }
                    }}
                    className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-4 py-2 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" /> Save All Ads
                  </button>
                </div>

                <div className="flex flex-wrap gap-6 text-sm pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
                  <label className="inline-flex items-center gap-2 font-medium">
                    <input
                      type="checkbox"
                      checked={adDraft.enabled}
                      onChange={(e) => setAdDraft({ ...adDraft, enabled: e.target.checked })}
                      className="accent-blue-600"
                    />
                    Enable ads globally
                  </label>
                  <label className="inline-flex items-center gap-2 font-medium">
                    <input
                      type="checkbox"
                      checked={adDraft.showPlaceholders}
                      onChange={(e) => setAdDraft({ ...adDraft, showPlaceholders: e.target.checked })}
                      className="accent-blue-600"
                    />
                    Show labeled placeholders when a placement is empty
                  </label>
                  <label className="inline-flex items-center gap-2 font-medium">
                    <input
                      type="checkbox"
                      checked={adDraft.consentModeEnabled !== false}
                      onChange={(e) => setAdDraft({ ...adDraft, consentModeEnabled: e.target.checked })}
                      className="accent-blue-600"
                    />
                    Enable Google Consent Mode v2 banner
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl text-sm">
                  <label className="block">
                    <span className="block font-medium mb-1">Global Google AdSense Publisher ID</span>
                    <input
                      type="text"
                      value={adDraft.adsenseClientId}
                      onChange={(e) => setAdDraft({ ...adDraft, adsenseClientId: e.target.value })}
                      placeholder="ca-pub-XXXXXXXXXXXXXXXX"
                      className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm"
                    />
                  </label>
                  <label className="block">
                    <span className="block font-medium mb-1">Estimated eCPM Rate ($ USD)</span>
                    <input
                      type="number"
                      step="0.1"
                      min={0}
                      max={200}
                      value={adDraft.estimatedEcpm ?? 2.5}
                      onChange={(e) =>
                        setAdDraft({ ...adDraft, estimatedEcpm: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm"
                    />
                  </label>
                </div>
              </div>

              {/* Built-in Placements */}
              <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
                <div>
                  <h3 className="font-display text-base font-semibold text-[#111827] dark:text-white">
                    Standard Ad Placements
                  </h3>
                  <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
                    Choose a format and paste your ad code for each placement across the site.
                  </p>
                </div>

                <div className="space-y-4">
                  {Object.values(adDraft.slots).map((slot) => {
                    const unitType: AdUnitType = slot.type || 'adsense';
                    const isPreview = Boolean(previewOpen[slot.id]);
                    const updateSlot = (patch: Partial<typeof slot>) =>
                      setAdDraft({
                        ...adDraft,
                        slots: {
                          ...adDraft.slots,
                          [slot.id]: { ...slot, ...patch },
                        },
                      });

                    return (
                      <div
                        key={slot.id}
                        className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC]/60 dark:bg-slate-950/40 p-4 space-y-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <label className="inline-flex items-center gap-2 font-semibold text-sm text-[#111827] dark:text-white">
                              <input
                                type="checkbox"
                                checked={slot.enabled}
                                onChange={(e) => updateSlot({ enabled: e.target.checked })}
                                className="accent-blue-600"
                              />
                              {slot.name}
                            </label>
                            <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">{slot.note}</p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <select
                              value={unitType}
                              onChange={(e) => updateSlot({ type: e.target.value as AdUnitType })}
                              aria-label={`${slot.name} format`}
                              className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium"
                            >
                              {AD_TYPE_OPTIONS.map((opt) => (
                                <option key={opt.id} value={opt.id}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>

                            <label className="inline-flex items-center gap-1.5 text-xs text-[#64748B]">
                              Height
                              <input
                                type="number"
                                min={40}
                                max={800}
                                value={slot.minHeight}
                                onChange={(e) => updateSlot({ minHeight: Number(e.target.value) || 90 })}
                                className="w-16 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 text-xs font-mono"
                              />
                              px
                            </label>

                            {(unitType === 'html' || unitType === 'image') && (
                              <button
                                type="button"
                                onClick={() => setPreviewOpen((p) => ({ ...p, [slot.id]: !p[slot.id] }))}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
                              >
                                {isPreview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                {isPreview ? 'Hide Preview' : 'Preview'}
                              </button>
                            )}
                          </div>
                        </div>

                        {unitType === 'adsense' && (
                          <div className="max-w-xs text-xs">
                            <span className="block font-medium mb-1 text-[#475569] dark:text-slate-300">
                              AdSense Slot ID (digits)
                            </span>
                            <input
                              type="text"
                              placeholder="e.g. 1234567890"
                              value={slot.adSlotId || ''}
                              onChange={(e) => updateSlot({ adSlotId: e.target.value })}
                              className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-xs"
                            />
                          </div>
                        )}

                        {unitType === 'html' && (
                          <div className="space-y-3 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 font-medium text-[#475569] dark:text-slate-300">
                                <Code2 className="w-3.5 h-3.5" />
                                {slot.id === 'tool_sidebar'
                                  ? 'Desktop Sidebar 300×250 HTML / JS Code'
                                  : slot.format === 'horizontal'
                                    ? 'Primary / Mobile 320×50 HTML / JS Code'
                                    : 'HTML / JavaScript / Adsterra / iframe ad code'}
                              </div>
                              {slot.id === 'tool_sidebar' && (
                                <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#475569] dark:text-slate-300">
                                  <input
                                    type="checkbox"
                                    checked={slot.fallbackToBanner !== false}
                                    onChange={(e) => updateSlot({ fallbackToBanner: e.target.checked })}
                                    className="accent-blue-600"
                                  />
                                  Fallback to Homepage Banner when empty
                                </label>
                              )}
                            </div>
                            <textarea
                              rows={4}
                              spellCheck={false}
                              value={slot.customCode || ''}
                              onChange={(e) => updateSlot({ customCode: e.target.value })}
                              placeholder={
                                slot.id === 'tool_sidebar'
                                  ? 'Paste 300×250 ad script here (or leave blank to use Homepage Banner fallback)'
                                  : '<script>\n  atOptions = { ... };\n</script>\n<script src="https://..."></script>'
                              }
                              className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 p-3 font-mono text-xs leading-relaxed"
                            />

                            {slot.format === 'horizontal' && (
                              <div className="rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-white/80 dark:bg-slate-900/60 p-3 space-y-2">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="font-medium text-[#475569] dark:text-slate-300">
                                    Desktop 728×90 Leaderboard Override (Optional — falls back to primary script above)
                                  </span>
                                  <label className="inline-flex items-center gap-1.5 text-[11px] text-[#64748B]">
                                    Desktop Height
                                    <input
                                      type="number"
                                      min={50}
                                      max={400}
                                      value={slot.desktopMinHeight || 90}
                                      onChange={(e) => updateSlot({ desktopMinHeight: Number(e.target.value) || 90 })}
                                      className="w-16 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs font-mono"
                                    />
                                    px
                                  </label>
                                </div>
                                <textarea
                                  rows={3}
                                  spellCheck={false}
                                  value={slot.desktopCode || ''}
                                  onChange={(e) => updateSlot({ desktopCode: e.target.value })}
                                  placeholder="Optional 728×90 script for desktop viewports (>=768px)"
                                  className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 font-mono text-xs leading-relaxed"
                                />
                              </div>
                            )}

                            <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                              Rendered inside a real-origin sandboxed iframe so third-party scripts initialize properly and stay isolated.
                            </p>
                            {isPreview && (
                              <div className="pt-2">
                                <span className="block text-[11px] font-medium text-[#64748B] mb-1">
                                  Live Sandboxed Preview
                                </span>
                                {(slot.customCode?.trim() || slot.desktopCode?.trim()) ? (
                                  <AdSandboxFrame
                                    code={slot.customCode || slot.desktopCode || ''}
                                    title={`Preview - ${slot.name}`}
                                    minHeight={slot.minHeight || 90}
                                  />
                                ) : (
                                  <p className="text-xs text-[#94A3B8] italic">Paste ad code above to preview it.</p>
                                )}
                              </div>
                            )}
                          </div>
                        )}

                        {unitType === 'image' && (
                          <div className="space-y-3 text-xs">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                              <label>
                                <span className="flex items-center gap-1 font-medium mb-1 text-[#475569] dark:text-slate-300">
                                  <ImageIcon className="w-3.5 h-3.5" /> Banner Image URL
                                </span>
                                <input
                                  type="url"
                                  placeholder="https://example.com/banner.png"
                                  value={slot.imageUrl || ''}
                                  onChange={(e) => updateSlot({ imageUrl: e.target.value })}
                                  className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                                />
                              </label>
                              <label>
                                <span className="block font-medium mb-1 text-[#475569] dark:text-slate-300">
                                  Click-through Link URL
                                </span>
                                <input
                                  type="url"
                                  placeholder="https://sponsor-site.com"
                                  value={slot.linkUrl || ''}
                                  onChange={(e) => updateSlot({ linkUrl: e.target.value })}
                                  className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                                />
                              </label>
                              <label>
                                <span className="block font-medium mb-1 text-[#475569] dark:text-slate-300">
                                  Alt Text
                                </span>
                                <input
                                  type="text"
                                  placeholder="Sponsored banner"
                                  value={slot.imageAlt || ''}
                                  onChange={(e) => updateSlot({ imageAlt: e.target.value })}
                                  className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                                />
                              </label>
                            </div>
                            {isPreview && (
                              <div className="pt-1">
                                <span className="block text-[11px] font-medium text-[#64748B] mb-1">
                                  Banner Preview
                                </span>
                                {slot.imageUrl?.trim() ? (
                                  <AdImageBanner
                                    imageUrl={slot.imageUrl}
                                    linkUrl={slot.linkUrl}
                                    imageAlt={slot.imageAlt || slot.name}
                                    minHeight={slot.minHeight || 90}
                                  />
                                ) : (
                                  <p className="text-xs text-[#94A3B8] italic">Enter a valid image URL to preview.</p>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Custom Ad Units */}
              <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#111827] dark:text-white">
                      Custom Ad Units ({(adDraft.customUnits || []).length})
                    </h3>
                    <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
                      Add extra Adsterra, HTML/JS, AdSense, or direct banner units and assign them to any placement.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const newUnit: CustomAdUnit = {
                        id: `ad_${Date.now().toString(36)}`,
                        name: `Custom Unit ${(adDraft.customUnits || []).length + 1}`,
                        placement: 'home_banner',
                        type: 'html',
                        enabled: true,
                        adSlotId: '',
                        customCode: '',
                        imageUrl: '',
                        linkUrl: '',
                        imageAlt: '',
                        minHeight: 90,
                      };
                      setAdDraft({
                        ...adDraft,
                        customUnits: [...(adDraft.customUnits || []), newUnit],
                      });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Ad Unit
                  </button>
                </div>

                {(adDraft.customUnits || []).length === 0 ? (
                  <p className="rounded-xl border border-dashed border-[#CBD5E1] dark:border-slate-700 px-4 py-6 text-center text-xs text-[#64748B] dark:text-slate-400">
                    No custom ad units added yet. Click &ldquo;Add Ad Unit&rdquo; to attach additional Adsterra, HTML/JS, AdSense, or banner ads.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {(adDraft.customUnits || []).map((unit) => {
                      const isPreview = Boolean(previewOpen[unit.id]);
                      const updateUnit = (patch: Partial<CustomAdUnit>) =>
                        setAdDraft({
                          ...adDraft,
                          customUnits: (adDraft.customUnits || []).map((u) =>
                            u.id === unit.id ? { ...u, ...patch } : u
                          ),
                        });
                      const removeUnit = () =>
                        setAdDraft({
                          ...adDraft,
                          customUnits: (adDraft.customUnits || []).filter((u) => u.id !== unit.id),
                        });

                      return (
                        <div
                          key={unit.id}
                          className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC]/60 dark:bg-slate-950/40 p-4 space-y-4"
                        >
                          <div className="flex flex-wrap items-center gap-3">
                            <input
                              type="checkbox"
                              checked={unit.enabled}
                              onChange={(e) => updateUnit({ enabled: e.target.checked })}
                              className="accent-blue-600"
                              aria-label={`Enable ${unit.name}`}
                            />
                            <input
                              type="text"
                              value={unit.name}
                              onChange={(e) => updateUnit({ name: e.target.value })}
                              placeholder="Unit name"
                              className="flex-1 min-w-[160px] rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm font-medium"
                            />
                            <select
                              value={unit.placement}
                              onChange={(e) => updateUnit({ placement: e.target.value as AdPlacementId })}
                              aria-label="Placement"
                              className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium"
                            >
                              {PLACEMENT_OPTIONS.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.label}
                                </option>
                              ))}
                            </select>
                            <select
                              value={unit.type}
                              onChange={(e) => updateUnit({ type: e.target.value as AdUnitType })}
                              aria-label="Ad type"
                              className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium"
                            >
                              {AD_TYPE_OPTIONS.map((opt) => (
                                <option key={opt.id} value={opt.id}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                            <label className="inline-flex items-center gap-1 text-xs text-[#64748B]">
                              <input
                                type="number"
                                min={40}
                                max={800}
                                value={unit.minHeight}
                                onChange={(e) => updateUnit({ minHeight: Number(e.target.value) || 90 })}
                                className="w-16 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 text-xs font-mono"
                              />
                              px
                            </label>
                            {(unit.type === 'html' || unit.type === 'image') && (
                              <button
                                type="button"
                                onClick={() => setPreviewOpen((p) => ({ ...p, [unit.id]: !p[unit.id] }))}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium"
                              >
                                {isPreview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                {isPreview ? 'Hide' : 'Preview'}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={removeUnit}
                              aria-label={`Delete ${unit.name}`}
                              className="inline-flex items-center justify-center rounded-lg border border-rose-200 dark:border-rose-900/60 p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {unit.type === 'adsense' && (
                            <input
                              type="text"
                              placeholder="AdSense Slot ID (digits)"
                              value={unit.adSlotId}
                              onChange={(e) => updateUnit({ adSlotId: e.target.value })}
                              className="w-full max-w-xs rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-xs"
                            />
                          )}

                          {unit.type === 'html' && (
                            <div className="space-y-2">
                              <textarea
                                rows={5}
                                spellCheck={false}
                                value={unit.customCode}
                                onChange={(e) => updateUnit({ customCode: e.target.value })}
                                placeholder="Paste HTML / JS / Adsterra / iframe code here..."
                                className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 p-3 font-mono text-xs leading-relaxed"
                              />
                              {isPreview && unit.customCode.trim() && (
                                <AdSandboxFrame
                                  code={unit.customCode}
                                  title={`Preview - ${unit.name}`}
                                  minHeight={unit.minHeight || 90}
                                />
                              )}
                            </div>
                          )}

                          {unit.type === 'image' && (
                            <div className="space-y-3">
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                                <input
                                  type="url"
                                  placeholder="Banner Image URL (https://...)"
                                  value={unit.imageUrl}
                                  onChange={(e) => updateUnit({ imageUrl: e.target.value })}
                                  className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2"
                                />
                                <input
                                  type="url"
                                  placeholder="Click-through URL (https://...)"
                                  value={unit.linkUrl}
                                  onChange={(e) => updateUnit({ linkUrl: e.target.value })}
                                  className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2"
                                />
                                <input
                                  type="text"
                                  placeholder="Alt text"
                                  value={unit.imageAlt}
                                  onChange={(e) => updateUnit({ imageAlt: e.target.value })}
                                  className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2"
                                />
                              </div>
                              {isPreview && unit.imageUrl.trim() && (
                                <AdImageBanner
                                  imageUrl={unit.imageUrl}
                                  linkUrl={unit.linkUrl}
                                  imageAlt={unit.imageAlt || unit.name}
                                  minHeight={unit.minHeight || 90}
                                />
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="pt-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={async () => {
                      const res = await apiMutate('/api/admin/ad-config', 'PUT', adDraft);
                      if (res?.adConfig) {
                        setAdDraft({
                          ...res.adConfig,
                          customUnits: Array.isArray(res.adConfig.customUnits) ? res.adConfig.customUnits : [],
                        });
                        showToast('Ads Manager saved');
                      }
                    }}
                    className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" /> Save Ad Settings
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* AD ANALYTICS */}
          {tab === 'ad-analytics' && adDraft && token && (
            <AdminAdAnalyticsPanel
              token={token}
              adDraft={adDraft}
              setAdDraft={setAdDraft}
              apiMutate={apiMutate}
              showToast={showToast}
            />
          )}

          {/* AUTOMATED BUG FINDER & QA */}
          {tab === 'bug-finder' && token && (
            <AdminBugFinderPanel
              token={token}
              setSeoDraft={(next) => setSeoDraft(next)}
              setAdDraft={(next) => setAdDraft(next)}
              refreshConfig={refreshConfig}
              showToast={showToast}
            />
          )}

          {/* SEO & AI RECOMMENDATIONS */}
          {tab === 'seo' && seoDraft && (
            <div className="space-y-6">
              {/* AI SEO Recommendations Card */}
              <div className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-[#111827] dark:text-white">
                      <Sparkles className="w-5 h-5 text-[#2563EB] dark:text-blue-400" />
                      AI SEO Recommendations
                    </h2>
                    <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
                      Analyze your homepage or any individual tool page to get optimized titles, meta descriptions, high-intent keywords, FAQ ideas, and prioritized action items.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                  <label className="block">
                    <span className="block text-xs font-medium mb-1 text-[#475569] dark:text-slate-300">Audit Scope</span>
                    <select
                      value={seoAiScope}
                      onChange={(e) => {
                        setSeoAiScope(e.target.value as 'site' | 'tool');
                        setSeoAiResult(null);
                      }}
                      className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    >
                      <option value="site">Homepage / Site-wide SEO</option>
                      <option value="tool">Specific Tool Page</option>
                    </select>
                  </label>

                  {seoAiScope === 'tool' ? (
                    <label className="block">
                      <span className="block text-xs font-medium mb-1 text-[#475569] dark:text-slate-300">Select Tool</span>
                      <select
                        value={seoAiToolId}
                        onChange={(e) => {
                          setSeoAiToolId(e.target.value);
                          setSeoAiResult(null);
                        }}
                        className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                      >
                        {TOOLS_CATALOG.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : (
                    <div className="hidden md:block" />
                  )}

                  <label className="block">
                    <span className="block text-xs font-medium mb-1 text-[#475569] dark:text-slate-300">Focus Keyword (optional)</span>
                    <input
                      type="text"
                      value={seoAiFocus}
                      onChange={(e) => setSeoAiFocus(e.target.value)}
                      placeholder="e.g. free pdf merger online"
                      className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={seoAiBusy || !token}
                    onClick={async () => {
                      setSeoAiError('');
                      setSeoAiBusy(true);
                      try {
                        const selectedTool = seoAiScope === 'tool' ? TOOLS_CATALOG.find((t) => t.id === seoAiToolId) : null;
                        const toolOv = selectedTool ? toolOverrides[selectedTool.id] : null;
                        const resp = await fetch('/api/admin/seo-recommendations', {
                          method: 'POST',
                          headers: {
                            'Content-Type': 'application/json',
                            Authorization: `Bearer ${token}`,
                          },
                          body: JSON.stringify({
                            scope: seoAiScope,
                            targetName: selectedTool ? selectedTool.name : siteDraft?.brandName || 'iLoveTools',
                            targetPath: selectedTool ? selectedTool.path : '/',
                            currentTitle: selectedTool
                              ? toolOv?.seoTitle || `${selectedTool.name} – Free Online Tool`
                              : seoDraft.defaultTitle,
                            currentDescription: selectedTool
                              ? toolOv?.seoDescription || selectedTool.shortDescription
                              : seoDraft.defaultDescription,
                            currentKeywords: selectedTool ? selectedTool.keywords.join(', ') : seoDraft.defaultKeywords || '',
                            focusTopic: seoAiFocus.trim(),
                          }),
                        });
                        const data = await resp.json();
                        if (!resp.ok || !data.recommendation) {
                          throw new Error(data.error || 'Could not generate AI recommendations.');
                        }
                        setSeoAiResult(data.recommendation as SeoAiRecommendation);
                      } catch (err) {
                        setSeoAiError(err instanceof Error ? err.message : 'AI analysis failed.');
                      } finally {
                        setSeoAiBusy(false);
                      }
                    }}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#111827] dark:bg-white px-4 py-2.5 text-sm font-semibold text-white dark:text-[#111827] hover:opacity-90 disabled:opacity-50"
                  >
                    {seoAiBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    {seoAiBusy ? 'Analyzing SEO...' : 'Analyze with AI'}
                  </button>
                  {seoAiError && <p className="text-xs text-rose-600 dark:text-rose-400">{seoAiError}</p>}
                </div>

                {seoAiResult && (
                  <div className="space-y-5 pt-4 border-t border-[#E5E7EB] dark:border-slate-800">
                    {/* Score + Summary */}
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-[#F9FAFB] dark:bg-slate-950/60 p-4">
                      <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-900">
                        <span
                          className={`font-mono text-2xl font-bold tabular-nums ${
                            seoAiResult.score >= 80
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : seoAiResult.score >= 60
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {seoAiResult.score}
                        </span>
                        <span className="text-[10px] font-medium text-[#64748B]">/ 100</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B] dark:text-slate-400">
                          AI Audit Summary
                        </p>
                        <p className="mt-1 text-sm text-[#111827] dark:text-slate-100 leading-relaxed">
                          {seoAiResult.summary}
                        </p>
                      </div>
                    </div>

                    {/* Suggested Title & Description */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      <div className="rounded-xl border border-[#E5E7EB] dark:border-slate-800 p-4 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#111827] dark:text-white">
                            Suggested Title ({seoAiResult.suggestedTitle.length} chars)
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              if (seoAiScope === 'site') {
                                setSeoDraft({ ...seoDraft, defaultTitle: seoAiResult.suggestedTitle });
                                showToast('Title applied to draft — click Save SEO Settings');
                              } else {
                                const next = {
                                  ...toolOverrides,
                                  [seoAiToolId]: {
                                    ...(toolOverrides[seoAiToolId] || { enabled: true }),
                                    enabled: toolOverrides[seoAiToolId]?.enabled !== false,
                                    seoTitle: seoAiResult.suggestedTitle,
                                  },
                                };
                                setToolOverrides(next);
                                const res = await apiMutate('/api/admin/tools', 'PUT', { toolOverrides: next });
                                if (res) showToast('Tool SEO title saved');
                              }
                            }}
                            className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
                          >
                            Apply title
                          </button>
                        </div>
                        <p className="text-sm text-[#334155] dark:text-slate-200">{seoAiResult.suggestedTitle}</p>
                      </div>

                      <div className="rounded-xl border border-[#E5E7EB] dark:border-slate-800 p-4 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#111827] dark:text-white">
                            Suggested Description ({seoAiResult.suggestedDescription.length} chars)
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              if (seoAiScope === 'site') {
                                setSeoDraft({ ...seoDraft, defaultDescription: seoAiResult.suggestedDescription });
                                showToast('Description applied to draft — click Save SEO Settings');
                              } else {
                                const next = {
                                  ...toolOverrides,
                                  [seoAiToolId]: {
                                    ...(toolOverrides[seoAiToolId] || { enabled: true }),
                                    enabled: toolOverrides[seoAiToolId]?.enabled !== false,
                                    seoDescription: seoAiResult.suggestedDescription,
                                  },
                                };
                                setToolOverrides(next);
                                const res = await apiMutate('/api/admin/tools', 'PUT', { toolOverrides: next });
                                if (res) showToast('Tool SEO description saved');
                              }
                            }}
                            className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
                          >
                            Apply description
                          </button>
                        </div>
                        <p className="text-sm text-[#334155] dark:text-slate-200 leading-relaxed">
                          {seoAiResult.suggestedDescription}
                        </p>
                      </div>
                    </div>

                    {/* Suggested Keywords & Title Template */}
                    <div className="rounded-xl border border-[#E5E7EB] dark:border-slate-800 p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#111827] dark:text-white">
                          Recommended Keywords
                        </span>
                        {seoAiScope === 'site' && (
                          <button
                            type="button"
                            onClick={() => {
                              setSeoDraft({
                                ...seoDraft,
                                defaultKeywords: seoAiResult.suggestedKeywords.join(', '),
                                ...(seoAiResult.titleTemplate.includes('%s')
                                  ? { titleTemplate: seoAiResult.titleTemplate }
                                  : {}),
                              });
                              showToast('Keywords applied to draft — click Save SEO Settings');
                            }}
                            className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
                          >
                            Apply keywords
                          </button>
                        )}
                      </div>
                      <p className="text-xs font-mono text-[#475569] dark:text-slate-300 leading-relaxed">
                        {seoAiResult.suggestedKeywords.join(', ')}
                      </p>
                    </div>

                    {/* Prioritized Quick Wins */}
                    {seoAiResult.quickWins?.length > 0 && (
                      <div className="space-y-2.5">
                        <h3 className="text-xs font-semibold uppercase tracking-wide text-[#64748B] dark:text-slate-400">
                          Prioritized Action Checklist
                        </h3>
                        <div className="divide-y divide-[#E5E7EB] dark:divide-slate-800 rounded-xl border border-[#E5E7EB] dark:border-slate-800 overflow-hidden">
                          {seoAiResult.quickWins.map((win, idx) => (
                            <div key={idx} className="p-3.5 bg-white dark:bg-slate-900 flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-4 text-xs">
                              <span
                                className={`shrink-0 font-semibold uppercase tracking-wide w-16 ${
                                  win.priority === 'high'
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : win.priority === 'medium'
                                      ? 'text-amber-600 dark:text-amber-400'
                                      : 'text-emerald-600 dark:text-emerald-400'
                                }`}
                              >
                                {win.priority}
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="font-semibold text-[#111827] dark:text-white">
                                  {win.title} <span className="font-normal text-[#94A3B8]">· {win.area}</span>
                                </p>
                                <p className="mt-0.5 text-[#475569] dark:text-slate-300 leading-relaxed">{win.action}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* FAQ Ideas & Internal Linking */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      {seoAiResult.faqIdeas?.length > 0 && (
                        <div className="rounded-xl border border-[#E5E7EB] dark:border-slate-800 p-4 space-y-3">
                          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#64748B] dark:text-slate-400">
                            FAQ Rich Snippet Ideas
                          </h3>
                          <ul className="space-y-3 text-xs">
                            {seoAiResult.faqIdeas.map((faq, idx) => (
                              <li key={idx}>
                                <p className="font-semibold text-[#111827] dark:text-white">{faq.question}</p>
                                <p className="mt-0.5 text-[#475569] dark:text-slate-300 leading-relaxed">{faq.answer}</p>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {seoAiResult.internalLinkTips?.length > 0 && (
                        <div className="rounded-xl border border-[#E5E7EB] dark:border-slate-800 p-4 space-y-3">
                          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#64748B] dark:text-slate-400">
                            Internal Linking Tips
                          </h3>
                          <ul className="list-disc pl-4 space-y-2 text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
                            {seoAiResult.internalLinkTips.map((tip, idx) => (
                              <li key={idx}>{tip}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Google Search Preview */}
              <div className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
                <span className="block text-xs font-semibold uppercase tracking-wide text-[#64748B] dark:text-slate-400">
                  Search Result Snippet Preview
                </span>
                <div className="max-w-xl rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-[#F9FAFB] dark:bg-slate-950 p-4 space-y-1">
                  <p className="text-xs text-[#475569] dark:text-slate-400 truncate">
                    {seoDraft.canonicalBaseUrl || 'https://ilovetools.thardstudio.com'}
                  </p>
                  <p className="text-lg font-medium text-[#1D4ED8] dark:text-blue-400 leading-snug">
                    {seoDraft.defaultTitle || 'Your site title'}
                  </p>
                  <p className="text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
                    {seoDraft.defaultDescription || 'Your meta description will appear here.'}
                  </p>
                </div>
              </div>

              {/* Full SEO Settings Form */}
              <div className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display text-lg font-semibold text-[#111827] dark:text-white">
                    SEO, AI Crawlers, Analytics &amp; Sitemap
                  </h2>
                  <div className="flex flex-wrap gap-3 text-xs font-semibold">
                    <a href="/sitemap.xml" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[var(--brand-accent,#2563EB)] hover:underline">sitemap.xml <ExternalLink className="w-3.5 h-3.5" /></a>
                    <a href="/robots.txt" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[var(--brand-accent,#2563EB)] hover:underline">robots.txt <ExternalLink className="w-3.5 h-3.5" /></a>
                    <a href="/llms.txt" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[var(--brand-accent,#2563EB)] hover:underline">llms.txt <ExternalLink className="w-3.5 h-3.5" /></a>
                    <a href="/llms-full.txt" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[var(--brand-accent,#2563EB)] hover:underline">llms-full.txt <ExternalLink className="w-3.5 h-3.5" /></a>
                    <a href="/ai-index.json" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[var(--brand-accent,#2563EB)] hover:underline">ai-index.json <ExternalLink className="w-3.5 h-3.5" /></a>
                    <a href="/directory" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[var(--brand-accent,#2563EB)] hover:underline">/directory <ExternalLink className="w-3.5 h-3.5" /></a>
                    <a href="/guides" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[var(--brand-accent,#2563EB)] hover:underline">/guides <ExternalLink className="w-3.5 h-3.5" /></a>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <label>
                    <span className="block font-medium mb-1">Title Template (%s = page title)</span>
                    <input type="text" value={seoDraft.titleTemplate} onChange={(e) => setSeoDraft({ ...seoDraft, titleTemplate: e.target.value })} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
                  </label>
                  <label>
                    <span className="block font-medium mb-1">Canonical Base URL</span>
                    <input type="url" value={seoDraft.canonicalBaseUrl} onChange={(e) => setSeoDraft({ ...seoDraft, canonicalBaseUrl: e.target.value })} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
                  </label>
                  <label className="sm:col-span-2">
                    <span className="flex items-center justify-between font-medium mb-1">
                      <span>Default Homepage Title</span>
                      <span className={`font-mono text-xs ${seoDraft.defaultTitle.length >= 30 && seoDraft.defaultTitle.length <= 60 ? 'text-emerald-600' : 'text-amber-600'}`}>
                        {seoDraft.defaultTitle.length} / 60 chars
                      </span>
                    </span>
                    <input type="text" value={seoDraft.defaultTitle} onChange={(e) => setSeoDraft({ ...seoDraft, defaultTitle: e.target.value })} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
                  </label>
                  <label className="sm:col-span-2">
                    <span className="flex items-center justify-between font-medium mb-1">
                      <span>Default Meta Description</span>
                      <span className={`font-mono text-xs ${seoDraft.defaultDescription.length >= 120 && seoDraft.defaultDescription.length <= 160 ? 'text-emerald-600' : 'text-amber-600'}`}>
                        {seoDraft.defaultDescription.length} / 160 chars
                      </span>
                    </span>
                    <textarea rows={2} value={seoDraft.defaultDescription} onChange={(e) => setSeoDraft({ ...seoDraft, defaultDescription: e.target.value })} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
                  </label>
                  <label className="sm:col-span-2">
                    <span className="block font-medium mb-1">Default Meta Keywords (comma-separated)</span>
                    <input type="text" value={seoDraft.defaultKeywords || ''} onChange={(e) => setSeoDraft({ ...seoDraft, defaultKeywords: e.target.value })} placeholder="free pdf tools, merge pdf, image compressor..." className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
                  </label>
                  <label>
                    <span className="block font-medium mb-1">OpenGraph / Social Share Image URL</span>
                    <input type="url" value={seoDraft.ogImageUrl || ''} onChange={(e) => setSeoDraft({ ...seoDraft, ogImageUrl: e.target.value })} placeholder="https://example.com/og-cover.png" className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <label>
                      <span className="block font-medium mb-1">Twitter / X Handle</span>
                      <input type="text" value={seoDraft.twitterHandle || ''} onChange={(e) => setSeoDraft({ ...seoDraft, twitterHandle: e.target.value })} placeholder="@thardstudio" className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
                    </label>
                    <label>
                      <span className="block font-medium mb-1">Site Locale</span>
                      <select value={seoDraft.siteLocale || 'en_US'} onChange={(e) => setSeoDraft({ ...seoDraft, siteLocale: e.target.value })} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2">
                        <option value="en_US">en_US</option>
                        <option value="en_GB">en_GB</option>
                        <option value="es_ES">es_ES</option>
                        <option value="fr_FR">fr_FR</option>
                        <option value="de_DE">de_DE</option>
                      </select>
                    </label>
                  </div>
                  <label>
                    <span className="block font-medium mb-1">Google Analytics 4 Measurement ID</span>
                    <input type="text" value={seoDraft.ga4MeasurementId || ''} onChange={(e) => setSeoDraft({ ...seoDraft, ga4MeasurementId: e.target.value })} placeholder="G-XXXXXXXXXX" className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-xs" />
                  </label>
                  <label>
                    <span className="block font-medium mb-1">IndexNow API Key (8–128 chars)</span>
                    <input type="text" value={seoDraft.indexNowKey || ''} onChange={(e) => setSeoDraft({ ...seoDraft, indexNowKey: e.target.value })} placeholder="your-indexnow-key" className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-xs" />
                    {seoDraft.indexNowKey?.trim() && (
                      <span className="mt-1 block text-[11px] text-[#64748B] font-mono">
                        Verification file served at /{seoDraft.indexNowKey.trim()}.txt
                      </span>
                    )}
                  </label>
                  <label>
                    <span className="block font-medium mb-1">Google Search Console Meta Code</span>
                    <input type="text" value={seoDraft.googleVerification} onChange={(e) => setSeoDraft({ ...seoDraft, googleVerification: e.target.value })} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-xs" />
                  </label>
                  <label>
                    <span className="block font-medium mb-1">Bing Webmaster Verification Code</span>
                    <input type="text" value={seoDraft.bingVerification} onChange={(e) => setSeoDraft({ ...seoDraft, bingVerification: e.target.value })} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-xs" />
                  </label>
                  <label className="sm:col-span-2 max-w-sm">
                    <span className="block font-medium mb-1">Yandex Verification Code</span>
                    <input type="text" value={seoDraft.yandexVerification || ''} onChange={(e) => setSeoDraft({ ...seoDraft, yandexVerification: e.target.value })} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-xs" />
                  </label>
                </div>

                {/* URL Redirect Rules (301 / 302) */}
                <div className="pt-3 border-t border-[#E5E7EB] dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-[#111827] dark:text-white">
                        URL Redirects (301 / 302)
                      </h3>
                      <p className="text-xs text-[#64748B] dark:text-slate-400">
                        Preserve search equity when tool slugs or page paths move.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setSeoDraft({
                          ...seoDraft,
                          redirects: [...(seoDraft.redirects || []), { from: '/old-path', to: '/all-tools', code: 301 }],
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Redirect
                    </button>
                  </div>
                  {(seoDraft.redirects || []).length > 0 && (
                    <div className="space-y-2">
                      {(seoDraft.redirects || []).map((rule, idx) => (
                        <div key={idx} className="flex flex-wrap items-center gap-2 text-xs">
                          <input
                            type="text"
                            value={rule.from}
                            placeholder="/old-path"
                            onChange={(e) => {
                              const next = [...(seoDraft.redirects || [])];
                              next[idx] = { ...rule, from: e.target.value };
                              setSeoDraft({ ...seoDraft, redirects: next });
                            }}
                            className="flex-1 min-w-[140px] rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 font-mono"
                          />
                          <ArrowRight className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
                          <input
                            type="text"
                            value={rule.to}
                            placeholder="/new-path"
                            onChange={(e) => {
                              const next = [...(seoDraft.redirects || [])];
                              next[idx] = { ...rule, to: e.target.value };
                              setSeoDraft({ ...seoDraft, redirects: next });
                            }}
                            className="flex-1 min-w-[140px] rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 font-mono"
                          />
                          <select
                            value={rule.code}
                            onChange={(e) => {
                              const next = [...(seoDraft.redirects || [])];
                              next[idx] = { ...rule, code: e.target.value === '302' ? 302 : 301 };
                              setSeoDraft({ ...seoDraft, redirects: next });
                            }}
                            className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5 font-mono"
                          >
                            <option value={301}>301</option>
                            <option value={302}>302</option>
                          </select>
                          <button
                            type="button"
                            onClick={() =>
                              setSeoDraft({
                                ...seoDraft,
                                redirects: (seoDraft.redirects || []).filter((_, i) => i !== idx),
                              })
                            }
                            aria-label="Remove redirect"
                            className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-6 text-sm pt-2 border-t border-[#E5E7EB] dark:border-slate-800">
                  <label className="inline-flex items-center gap-2"><input type="checkbox" checked={seoDraft.organizationSchemaEnabled} onChange={(e) => setSeoDraft({ ...seoDraft, organizationSchemaEnabled: e.target.checked })} className="accent-blue-600" /> Organization JSON-LD</label>
                  <label className="inline-flex items-center gap-2"><input type="checkbox" checked={seoDraft.websiteSchemaEnabled} onChange={(e) => setSeoDraft({ ...seoDraft, websiteSchemaEnabled: e.target.checked })} className="accent-blue-600" /> WebSite + SearchAction JSON-LD</label>
                  <label className="inline-flex items-center gap-2"><input type="checkbox" checked={seoDraft.webAppSchemaEnabled !== false} onChange={(e) => setSeoDraft({ ...seoDraft, webAppSchemaEnabled: e.target.checked })} className="accent-blue-600" /> WebApplication JSON-LD</label>
                </div>

                <label className="block text-sm">
                  <span className="block font-medium mb-1">robots.txt</span>
                  <textarea rows={5} value={seoDraft.robotsTxt} onChange={(e) => setSeoDraft({ ...seoDraft, robotsTxt: e.target.value })} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 p-3 font-mono text-xs" />
                </label>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={async () => {
                      const res = await apiMutate('/api/admin/seo-config', 'PUT', seoDraft);
                      if (res) showToast('SEO settings saved');
                    }}
                    className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" /> Save SEO Settings
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={async () => {
                      const res = await apiMutate('/api/admin/seo/sync-sitemap', 'POST');
                    if (res) {
                        if (Array.isArray(res.sitemapToolPaths)) {
                          setSeoDraft({
                            ...seoDraft,
                            sitemapToolPaths: res.sitemapToolPaths as string[],
                            sitemapEntries:
                              (res.sitemapEntries as Record<string, SitemapEntryMeta>) ||
                              seoDraft.sitemapEntries,
                          });
                        }
                        showToast(
                          `Synced ${res.count || 0} URLs (${res.toolCount || 0} active tools) to sitemap.xml`
                        );
                      }
                    }}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Sync XML Sitemap
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={async () => {
                      const res = await apiMutate('/api/admin/seo/indexnow', 'POST', {
                        paths: ['/', '/directory', '/pdf-tools', '/image-tools', '/guides', ...(seoDraft.sitemapToolPaths || []).slice(0, 20)],
                      });
                      if (res) showToast(String(res.message || 'IndexNow submitted'));
                    }}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-2.5 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
                  >
                    <Globe className="w-3.5 h-3.5" /> Ping IndexNow
                  </button>
                </div>
              </div>

              {/* Automated Sitemap Manager */}
              <AdminSitemapManager
                seoDraft={seoDraft}
                toolOverrides={toolOverrides}
                saving={saving}
                onChangeEntries={(nextEntries, nextToolPaths) =>
                  setSeoDraft({
                    ...seoDraft,
                    sitemapEntries: nextEntries,
                    sitemapToolPaths: nextToolPaths,
                  })
                }
                onChangeSchedule={(patch) =>
                  setSeoDraft({
                    ...seoDraft,
                    ...patch,
                  })
                }
                onSaveSeo={async () => {
                  const res = await apiMutate('/api/admin/seo-config', 'PUT', seoDraft);
                  if (res) {
                    if (res.seoConfig) {
                      setSeoDraft(res.seoConfig as SeoConfig);
                    }
                    showToast('Sitemap & SEO settings saved');
                  }
                }}
                onSyncSitemap={async (opts) => {
                  const res = await apiMutate('/api/admin/seo/sync-sitemap', 'POST', opts || {});
                  if (res) {
                    setSeoDraft({
                      ...seoDraft,
                      sitemapToolPaths: Array.isArray(res.sitemapToolPaths)
                        ? (res.sitemapToolPaths as string[])
                        : seoDraft.sitemapToolPaths,
                      sitemapEntries:
                        (res.sitemapEntries as Record<string, SitemapEntryMeta>) ||
                        seoDraft.sitemapEntries,
                      sitemapAutoRegenerate:
                        typeof res.autoRegenerate === 'boolean'
                          ? res.autoRegenerate
                          : seoDraft.sitemapAutoRegenerate,
                      sitemapScheduleHours:
                        typeof res.scheduleHours === 'number'
                          ? res.scheduleHours
                          : seoDraft.sitemapScheduleHours,
                      sitemapLastGeneratedAt:
                        typeof res.generatedAt === 'string'
                          ? res.generatedAt
                          : seoDraft.sitemapLastGeneratedAt,
                      sitemapLastTrigger:
                        typeof res.trigger === 'string'
                          ? (res.trigger as SeoConfig['sitemapLastTrigger'])
                          : seoDraft.sitemapLastTrigger,
                    });
                    showToast(
                      opts?.resetDefaults
                        ? `Reset & generated ${res.count || 0} URLs across 5 XML sitemaps`
                        : `Generated ${res.count || 0} URLs (${res.toolCount || 0} active tools) across 5 XML sitemaps`
                    );
                  }
                }}
              />
            </div>
          )}

          {/* PAGES & LEGAL HTML EDITOR */}
          {tab === 'pages' && (
            <AdminPagesEditor
              pages={pagesDraft}
              saving={saving}
              onOpenPath={(path) => navigate(path)}
              onSavePage={async (key: ContentPageKey, data: ContentPageData) => {
                const res = await apiMutate(`/api/admin/pages/${key}`, 'PUT', data);
                if (res?.pages) {
                  setPagesDraft(res.pages as ContentPagesMap);
                  showToast(`${key.charAt(0).toUpperCase() + key.slice(1)} page saved`);
                  return (res.page as ContentPageData) || null;
                }
                return null;
              }}
              onResetPage={async (key: ContentPageKey) => {
                const res = await apiMutate(`/api/admin/pages/${key}/reset`, 'POST');
                if (res?.pages) {
                  setPagesDraft(res.pages as ContentPagesMap);
                  showToast(`${key.charAt(0).toUpperCase() + key.slice(1)} page reset to default`);
                  return (res.page as ContentPageData) || null;
                }
                return null;
              }}
            />
          )}

          {/* SHORT LINKS */}
          {tab === 'links' && (
            <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-slate-800">
                <h2 className="font-display text-sm font-semibold text-[#111827] dark:text-white">Shortened URLs ({shortLinks.length})</h2>
              </div>
              {shortLinks.length === 0 ? (
                <p className="p-8 text-center text-sm text-[#64748B]">No short links created yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs tabular-nums">
                    <thead className="bg-[#F8FAFC] dark:bg-slate-800/50 text-[#64748B]">
                      <tr>
                        <th className="px-4 py-2.5">Short Link</th>
                        <th className="px-4 py-2.5">Provider</th>
                        <th className="px-4 py-2.5">Target URL</th>
                        <th className="px-4 py-2.5 text-center">Status</th>
                        <th className="px-4 py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                      {shortLinks.map((link) => (
                        <tr key={link.code}>
                          <td className="px-4 py-2.5 font-mono font-semibold whitespace-nowrap">
                            {link.externalUrl ? (
                              <a href={link.externalUrl} target="_blank" rel="noreferrer noopener" className="text-[var(--brand-accent,#2563EB)] hover:underline">
                                {link.externalUrl.replace(/^https?:\/\//, '')}
                              </a>
                            ) : (
                              link.code
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-[#64748B] capitalize">{link.provider === 'isgd' ? 'is.gd' : link.provider === 'vgd' ? 'v.gd' : link.provider === 'tinyurl' ? 'TinyURL' : 'Local'}</td>
                          <td className="px-4 py-2.5 max-w-xs truncate text-[#475569] dark:text-slate-300">{link.targetUrl}</td>
                          <td className="px-4 py-2.5 text-center">{link.disabled ? 'Disabled' : 'Active'}</td>
                          <td className="px-4 py-2.5 text-right space-x-2 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await apiMutate(`/api/admin/shortener/${link.code}`, 'PATCH', { disabled: !link.disabled });
                                if (res?.link) {
                                  setShortLinks((prev) => prev.map((x) => (x.code === link.code ? res.link : x)));
                                }
                              }}
                              className="text-blue-600 hover:underline font-medium"
                            >
                              {link.disabled ? 'Enable' : 'Disable'}
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await apiMutate(`/api/admin/shortener/${link.code}`, 'DELETE');
                                if (res) setShortLinks((prev) => prev.filter((x) => x.code !== link.code));
                              }}
                              className="text-rose-600 hover:text-rose-700"
                              aria-label="Delete link"
                            >
                              <Trash2 className="w-3.5 h-3.5 inline" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* SECURITY */}
          {tab === 'security' && (
            <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 max-w-lg space-y-4">
              <h2 className="font-display text-lg font-semibold text-[#111827] dark:text-white">
                Admin Credentials &amp; Security Key
              </h2>
              {authMode === 'env' ? (
                <p className="text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
                  Admin authentication is currently controlled via server environment variables (<code className="font-mono">ADMIN_NAME</code>, <code className="font-mono">ADMIN_PASSCODE</code>, and <code className="font-mono">ADMIN_SECURITY_KEY</code>). Update them in your deployment settings to change credentials.
                </p>
              ) : (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setPwMsg('');
                    const res = await apiMutate('/api/admin/password', 'POST', {
                      currentAdminName: curAdminName.trim(),
                      currentPassword: curPw,
                      currentSecurityKey: curKey.trim(),
                      newAdminName: newAdminName.trim() || undefined,
                      newPassword: newPw || undefined,
                      newSecurityKey: newKey.trim() || undefined,
                    });
                    if (res) {
                      if (res.adminName) {
                        setAdminNameDisplay(res.adminName);
                        setCurAdminName(res.adminName);
                        setNewAdminName(res.adminName);
                      }
                      setCurPw('');
                      setCurKey('');
                      setNewPw('');
                      setNewKey('');
                      setPwMsg('Admin credentials updated successfully.');
                    }
                  }}
                  className="space-y-4 text-sm"
                >
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    Verify your current credentials below to update your Admin Name, Password, or Security Key. Leave any new field blank to keep it unchanged.
                  </p>
                  <div className="space-y-3 pb-3 border-b border-[#E2E8F0] dark:border-slate-800">
                    <label className="block">
                      <span className="block font-medium mb-1">Current admin name</span>
                      <input
                        type="text"
                        required
                        value={curAdminName}
                        onChange={(e) => setCurAdminName(e.target.value)}
                        className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
                      />
                    </label>
                    <label className="block">
                      <span className="block font-medium mb-1">Current password</span>
                      <input
                        type="password"
                        required
                        value={curPw}
                        onChange={(e) => setCurPw(e.target.value)}
                        className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
                      />
                    </label>
                    <label className="block">
                      <span className="block font-medium mb-1">Current security key</span>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={curKey}
                        onChange={(e) => setCurKey(e.target.value)}
                        className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono"
                      />
                    </label>
                  </div>

                  <div className="space-y-3">
                    <label className="block">
                      <span className="block font-medium mb-1">New admin name</span>
                      <input
                        type="text"
                        minLength={2}
                        maxLength={48}
                        value={newAdminName}
                        onChange={(e) => setNewAdminName(e.target.value)}
                        className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
                      />
                    </label>
                    <label className="block">
                      <span className="block font-medium mb-1">New password (optional, 8+ chars)</span>
                      <input
                        type="password"
                        minLength={8}
                        value={newPw}
                        onChange={(e) => setNewPw(e.target.value)}
                        placeholder="Leave blank to keep current password"
                        className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
                      />
                    </label>
                    <label className="block">
                      <span className="block font-medium mb-1">New security key (optional, 6+ chars)</span>
                      <input
                        type="password"
                        minLength={6}
                        value={newKey}
                        onChange={(e) => setNewKey(e.target.value)}
                        placeholder="Leave blank to keep current security key"
                        className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono"
                      />
                    </label>
                  </div>

                  {pwMsg && <p className="text-emerald-600 dark:text-emerald-400 font-medium">{pwMsg}</p>}
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-[var(--brand-accent,#2563EB)] px-5 py-2.5 font-semibold text-white hover:opacity-95 disabled:opacity-50"
                  >
                    Update Credentials
                  </button>
                </form>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
