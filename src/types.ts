export type ToolCategory = 'pdf' | 'image' | 'qr' | 'url' | 'text' | 'dev' | 'utility';

export interface ToolFaq {
  question: string;
  answer: string;
}

export interface ToolDefinition {
  id: string;
  name: string;
  shortDescription: string;
  longDescription: string;
  category: ToolCategory;
  subCategory: string;
  path: string;
  icon: string;
  iconTint: string;
  keywords: string[];
  popular?: boolean;
  comingSoon?: boolean;
  comingSoonReason?: string;
  steps: string[];
  faqs: ToolFaq[];
  relatedIds: string[];
  seoTitle?: string;
  seoDescription?: string;
}

export type ToolLayoutPresetMode = 'sidebar-right' | 'sidebar-left' | 'centered' | 'wide';
export type ToolHeaderStyle = 'standard' | 'compact';
export type ToolSurfaceStyle = 'card' | 'elevated' | 'minimal';
export type ToolMainBlockId =
  | 'header'
  | 'ad_top'
  | 'workspace'
  | 'ad_bottom'
  | 'formats'
  | 'steps'
  | 'faqs'
  | 'related';
export type ToolSidebarBlockId = 'sidebar_ad' | 'sidebar_pinned_recent' | 'sidebar_quick_links';

export interface ToolLayoutBlock<T extends string> {
  id: T;
  visible: boolean;
}

export interface ToolLayoutConfig {
  mode: ToolLayoutPresetMode;
  headerStyle: ToolHeaderStyle;
  surfaceStyle: ToolSurfaceStyle;
  showBreadcrumbs: boolean;
  showToolIcon: boolean;
  stickySidebar: boolean;
  mainBlocks: Array<ToolLayoutBlock<ToolMainBlockId>>;
  sidebarBlocks: Array<ToolLayoutBlock<ToolSidebarBlockId>>;
}

export interface SiteConfig {
  brandName: string;
  tagline: string;
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  parentBrand: string;
  parentUrl: string;
  siteUrl: string;
  accentColor: string;
  defaultTheme: 'light' | 'dark';
  footerCopyright: string;
  contactEmail: string;
  announcementEnabled: boolean;
  announcementText: string;
  announcementUrl: string;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  toolLayout?: ToolLayoutConfig;
}

export interface SeoRedirect {
  from: string;
  to: string;
  code: 301 | 302;
}

export type SitemapChangeFreq =
  | 'always'
  | 'hourly'
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'yearly'
  | 'never';

export interface SitemapEntryMeta {
  path: string;
  label: string;
  type: 'landing' | 'tool' | 'guide' | 'page';
  lastmod: string;
  priority: number;
  changefreq: SitemapChangeFreq;
  included: boolean;
}

export interface SeoConfig {
  titleTemplate: string;
  defaultTitle: string;
  defaultDescription: string;
  defaultKeywords: string;
  canonicalBaseUrl: string;
  ogImageUrl: string;
  twitterHandle: string;
  siteLocale: string;
  organizationSchemaEnabled: boolean;
  websiteSchemaEnabled: boolean;
  webAppSchemaEnabled: boolean;
  googleVerification: string;
  bingVerification: string;
  yandexVerification: string;
  ga4MeasurementId: string;
  indexNowKey: string;
  redirects: SeoRedirect[];
  robotsTxt: string;
  sitemapToolPaths: string[];
  sitemapEntries?: Record<string, SitemapEntryMeta>;
  sitemapAutoRegenerate?: boolean;
  sitemapScheduleHours?: number;
  sitemapLastGeneratedAt?: string;
  sitemapLastTrigger?: 'startup' | 'scheduled' | 'manual' | 'auto-change';
}

export interface SeoAiQuickWin {
  priority: 'high' | 'medium' | 'low';
  area: string;
  title: string;
  action: string;
}

export interface SeoAiRecommendation {
  score: number;
  summary: string;
  suggestedTitle: string;
  suggestedDescription: string;
  suggestedKeywords: string[];
  titleTemplate: string;
  quickWins: SeoAiQuickWin[];
  faqIdeas: Array<{ question: string; answer: string }>;
  internalLinkTips: string[];
}

export type AdUnitType = 'adsense' | 'html' | 'image';

export interface AdSlotConfig {
  id: string;
  name: string;
  enabled: boolean;
  type: AdUnitType;
  adSlotId: string;
  customCode: string;
  desktopCode?: string;
  desktopMinHeight?: number;
  fallbackToBanner?: boolean;
  imageUrl: string;
  linkUrl: string;
  imageAlt: string;
  format: 'horizontal' | 'rectangle' | 'vertical' | 'fluid';
  minHeight: number;
  note: string;
}

export interface CustomAdUnit {
  id: string;
  name: string;
  placement: 'home_banner' | 'tool_top' | 'tool_bottom' | 'tool_sidebar' | 'mobile_inline';
  type: AdUnitType;
  enabled: boolean;
  adSlotId: string;
  customCode: string;
  imageUrl: string;
  linkUrl: string;
  imageAlt: string;
  minHeight: number;
}

export interface AdConfig {
  enabled: boolean;
  adsenseClientId: string;
  showPlaceholders: boolean;
  estimatedEcpm: number;
  consentModeEnabled: boolean;
  slots: Record<string, AdSlotConfig>;
  customUnits: CustomAdUnit[];
}

export interface ToolOverride {
  enabled: boolean;
  popular?: boolean;
  order?: number;
  customName?: string;
  customDescription?: string;
  seoTitle?: string;
  seoDescription?: string;
}

export interface ShortLink {
  code: string;
  targetUrl: string;
  label: string;
  createdAt: string;
  clicks: number;
  lastClickedAt: string | null;
  disabled: boolean;
  provider?: 'isgd' | 'tinyurl' | 'vgd' | 'local';
  externalUrl?: string;
  shortUrl?: string;
}

export interface MoreAppItem {
  id: string;
  name: string;
  iconUrl: string;
  linkUrl: string;
  position: number;
  enabled: boolean;
}

export interface MoreAppsConfig {
  enabled: boolean;
  title: string;
  subtitle: string;
  autoScrollSeconds: number;
  showNames: boolean;
  items: MoreAppItem[];
}

export interface ToolStat {
  runs: number;
  files: number;
  bytesIn: number;
  bytesOut: number;
  lastUsedAt: string;
}

export interface DailyStat {
  runs: number;
  visits: number;
  bytesIn: number;
  bytesOut: number;
}

export interface RecentEvent {
  id: string;
  timestamp: string;
  toolId: string;
  category: string;
  filesCount: number;
  bytesIn: number;
  bytesOut: number;
  status: 'ok' | 'error';
}

export interface DailyAdStat {
  impressions: number;
  clicks: number;
  pageViews: number;
  sessions: number;
}

export interface AdminStats {
  totalVisits: number;
  totalRuns: number;
  totalFilesProcessed: number;
  totalBytesIn: number;
  totalBytesOut: number;
  daily: Record<string, DailyStat>;
  toolRuns: Record<string, ToolStat>;
  recentEvents: RecentEvent[];
  pageViews?: Record<string, number>;
  deviceStats?: Record<string, number>;
  countryStats?: Record<string, number>;
  referrerStats?: Record<string, number>;
  dailyAds?: Record<string, DailyAdStat>;
  adImpressionsBySlot?: Record<string, number>;
  adClicksBySlot?: Record<string, number>;
}

export type ContentPageKey = 'about' | 'privacy' | 'terms' | 'cookies';

export interface ContentPageData {
  title: string;
  subtitle: string;
  lastUpdated: string;
  html: string;
}

export type ContentPagesMap = Record<ContentPageKey, ContentPageData>;

export interface PublicAppConfig {
  siteConfig: SiteConfig;
  seoConfig: SeoConfig;
  adConfig: AdConfig;
  moreAppsConfig?: MoreAppsConfig;
  toolOverrides: Record<string, ToolOverride>;
  pages: ContentPagesMap;
}

export type QaSeverity = 'critical' | 'high' | 'medium' | 'low';
export type QaCategory = 'seo' | 'links' | 'performance' | 'security' | 'runtime' | 'a11y' | 'backup';

export interface QaIssue {
  id: string;
  category: QaCategory;
  severity: QaSeverity;
  title: string;
  detail: string;
  target: string;
  autoFixable: boolean;
  fixActionId?: string;
  fixLabel?: string;
  manualReason?: string;
}

export interface QaRouteProbe {
  path: string;
  status: number;
  latencyMs: number;
  hasTitle: boolean;
  hasDescription: boolean;
  hasCanonical: boolean;
  hasH1?: boolean;
}

export interface QaScanReport {
  id: string;
  scannedAt: string;
  durationMs: number;
  score: number;
  summary: {
    critical: number;
    high: number;
    medium: number;
    low: number;
    passedChecks: number;
    totalChecks: number;
  };
  issues: QaIssue[];
  routeProbes: QaRouteProbe[];
  bundleStats: {
    jsFiles: number;
    cssFiles: number;
    totalBundleKb: number;
    largestAssetName: string;
    largestAssetKb: number;
  };
  securityPosture: {
    adminPasscodeCustom: boolean;
    helmetHeadersActive: boolean;
    robotsBlocksAdmin: boolean;
    rateLimitingActive: boolean;
    ga4ApiConfigured: boolean;
    adsenseApiConfigured: boolean;
  };
  lastBackupAt: string | null;
}

export interface QaFixRecord {
  id: string;
  appliedAt: string;
  issueId: string;
  actionId: string;
  description: string;
  rolledBackAt?: string | null;
}

export interface ErrorLogEntry {
  id: string;
  timestamp: string;
  source: 'client' | 'server' | 'monitor';
  level: 'error' | 'warn';
  message: string;
  path: string;
  stack?: string;
}

export interface QaState {
  lastScan: QaScanReport | null;
  errorLogs: ErrorLogEntry[];
  fixHistory: QaFixRecord[];
  lastBackupAt: string | null;
  monitorHistory: Array<{ checkedAt: string; healthy: boolean; score: number; issuesCount: number }>;
}

