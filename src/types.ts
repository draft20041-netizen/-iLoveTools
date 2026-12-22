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
  robotsTxt: string;
  sitemapToolPaths: string[];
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

export interface AdminStats {
  totalVisits: number;
  totalRuns: number;
  totalFilesProcessed: number;
  totalBytesIn: number;
  totalBytesOut: number;
  daily: Record<string, DailyStat>;
  toolRuns: Record<string, ToolStat>;
  recentEvents: RecentEvent[];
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
  toolOverrides: Record<string, ToolOverride>;
  pages: ContentPagesMap;
}
