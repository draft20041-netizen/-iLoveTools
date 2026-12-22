import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildDefaultSitemapEntries,
  buildLlmsTxt,
  getEffectiveToolsList,
  resolveRouteSeo,
  STATIC_PUBLIC_PAGES,
} from '../data/seoRegistry.ts';
import type {
  AdConfig,
  ContentPagesMap,
  ErrorLogEntry,
  QaFixRecord,
  QaIssue,
  QaRouteProbe,
  QaScanReport,
  QaState,
  SeoConfig,
  SiteConfig,
  ToolOverride,
} from '../types.ts';

export interface StoreLike {
  siteConfig: SiteConfig;
  seoConfig: SeoConfig;
  adConfig: AdConfig;
  toolOverrides: Record<string, ToolOverride>;
  pages: ContentPagesMap;
  adminAuth: {
    adminName: string | null;
    passwordHash: string | null;
  };
}

interface QaSnapshot {
  fixId: string;
  seoConfig: SeoConfig;
  adConfig: AdConfig;
}

export interface PersistedQaFile {
  state: QaState;
  snapshots: QaSnapshot[];
}

export function createDefaultQaFile(): PersistedQaFile {
  return {
    state: {
      lastScan: null,
      errorLogs: [],
      fixHistory: [],
      lastBackupAt: null,
      monitorHistory: [],
    },
    snapshots: [],
  };
}

export function loadQaFile(filePath: string): PersistedQaFile {
  try {
    if (!fs.existsSync(filePath)) return createDefaultQaFile();
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as Partial<PersistedQaFile>;
    const def = createDefaultQaFile();
    return {
      state: {
        lastScan: raw.state?.lastScan || null,
        errorLogs: Array.isArray(raw.state?.errorLogs) ? raw.state!.errorLogs : [],
        fixHistory: Array.isArray(raw.state?.fixHistory) ? raw.state!.fixHistory : [],
        lastBackupAt: raw.state?.lastBackupAt || null,
        monitorHistory: Array.isArray(raw.state?.monitorHistory) ? raw.state!.monitorHistory : [],
      },
      snapshots: Array.isArray(raw.snapshots) ? raw.snapshots : def.snapshots,
    };
  } catch {
    return createDefaultQaFile();
  }
}

export function saveQaFile(filePath: string, data: PersistedQaFile): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmp, filePath);
}

export function appendErrorLog(
  qaFile: PersistedQaFile,
  entry: Omit<ErrorLogEntry, 'id' | 'timestamp'>
): void {
  const item: ErrorLogEntry = {
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    ...entry,
  };
  qaFile.state.errorLogs.unshift(item);
  if (qaFile.state.errorLogs.length > 150) {
    qaFile.state.errorLogs = qaFile.state.errorLogs.slice(0, 150);
  }
}

export function runServerQaScan(params: {
  store: StoreLike;
  isProd: boolean;
  distDir: string;
  lastBackupAt: string | null;
  errorLogsCount: number;
  adminAuthMode: 'env' | 'claimed' | 'unconfigured';
}): QaScanReport {
  const start = Date.now();
  const { store, isProd, distDir, lastBackupAt, errorLogsCount, adminAuthMode } = params;
  const issues: QaIssue[] = [];
  let totalChecks = 0;
  let passedChecks = 0;

  const checkPass = (ok: boolean, issue?: QaIssue) => {
    totalChecks += 1;
    if (ok) {
      passedChecks += 1;
    } else if (issue) {
      issues.push(issue);
    }
  };

  // 1. SEO Config Checks
  const titleLen = (store.seoConfig.defaultTitle || '').trim().length;
  checkPass(
    titleLen >= 25 && titleLen <= 70,
    {
      id: 'seo-default-title-length',
      category: 'seo',
      severity: 'medium',
      title: 'Default SEO title length outside optimal range',
      detail: `Current default title is ${titleLen} characters (recommended 25–70 chars for Google Search snippets).`,
      target: 'seoConfig.defaultTitle',
      autoFixable: titleLen < 25,
      fixActionId: 'fix-default-meta',
      fixLabel: 'Restore standard SEO title/description',
      manualReason: titleLen > 70 ? 'Trim title in SEO Manager so it fits desktop/mobile search results cleanly.' : undefined,
    }
  );

  const descLen = (store.seoConfig.defaultDescription || '').trim().length;
  checkPass(
    descLen >= 90 && descLen <= 175,
    {
      id: 'seo-default-desc-length',
      category: 'seo',
      severity: 'medium',
      title: 'Default meta description length outside optimal range',
      detail: `Current default meta description is ${descLen} characters (recommended 90–175 chars).`,
      target: 'seoConfig.defaultDescription',
      autoFixable: descLen < 90,
      fixActionId: 'fix-default-meta',
      fixLabel: 'Apply recommended description length',
      manualReason: descLen > 175 ? 'Shorten meta description in SEO Manager to prevent truncation.' : undefined,
    }
  );

  const canonicalOk = /^https:\/\/[a-z0-9.-]+/i.test(store.seoConfig.canonicalBaseUrl || '');
  checkPass(canonicalOk, {
    id: 'seo-canonical-https',
    category: 'seo',
    severity: 'high',
    title: 'Canonical base URL missing HTTPS',
    detail: `Configured canonical base URL "${store.seoConfig.canonicalBaseUrl}" should start with https://.`,
    target: 'seoConfig.canonicalBaseUrl',
    autoFixable: true,
    fixActionId: 'fix-canonical-https',
    fixLabel: 'Upgrade canonical URL to HTTPS',
  });

  const robotsTxt = store.seoConfig.robotsTxt || '';
  const robotsBlocksAdmin = /Disallow:\s*\/admin/i.test(robotsTxt) && /Disallow:\s*\/api\//i.test(robotsTxt);
  checkPass(robotsBlocksAdmin, {
    id: 'seo-robots-admin',
    category: 'security',
    severity: 'high',
    title: 'robots.txt does not disallow /admin or /api/',
    detail: 'Search engine crawlers should be explicitly instructed to skip /admin and /api/ endpoints.',
    target: '/robots.txt',
    autoFixable: true,
    fixActionId: 'fix-robots-admin',
    fixLabel: 'Harden robots.txt rules',
  });

  // 2. Sitemap & Tool Catalog Sync
  const tools = getEffectiveToolsList(store.toolOverrides);
  const liveTools = tools.filter((t) => t.enabled && !t.comingSoon);
  const livePaths = liveTools.map((t) => t.path);
  const sitemapSet = new Set(store.seoConfig.sitemapToolPaths || []);
  const missingFromSitemap = livePaths.filter((p) => !sitemapSet.has(p));

  checkPass(missingFromSitemap.length === 0, {
    id: 'seo-sitemap-sync',
    category: 'seo',
    severity: 'medium',
    title: `${missingFromSitemap.length} live tools missing from XML sitemap`,
    detail: `Missing paths include: ${missingFromSitemap.slice(0, 5).join(', ')}${missingFromSitemap.length > 5 ? '…' : ''}`,
    target: '/sitemap.xml',
    autoFixable: true,
    fixActionId: 'fix-sitemap-sync',
    fixLabel: 'Sync sitemap with all live tools',
  });

  // 3. Duplicate tool SEO titles & broken relatedIds
  const seenTitles = new Map<string, string>();
  const duplicateTitleTools: string[] = [];
  const toolIdSet = new Set(tools.map((t) => t.id));
  const brokenRelated: string[] = [];

  for (const t of liveTools) {
    const effectiveTitle = (t.seoTitle || t.name).trim().toLowerCase();
    if (seenTitles.has(effectiveTitle)) {
      duplicateTitleTools.push(`${t.id} (matches ${seenTitles.get(effectiveTitle)})`);
    } else {
      seenTitles.set(effectiveTitle, t.id);
    }
    for (const rel of t.relatedIds) {
      if (!toolIdSet.has(rel)) {
        brokenRelated.push(`${t.id} -> ${rel}`);
      }
    }
  }

  checkPass(duplicateTitleTools.length === 0, {
    id: 'seo-duplicate-titles',
    category: 'seo',
    severity: 'low',
    title: 'Duplicate tool SEO titles detected',
    detail: duplicateTitleTools.slice(0, 4).join('; '),
    target: 'toolOverrides',
    autoFixable: false,
    manualReason: 'Customize unique SEO titles per tool in Admin → Tool Manager.',
  });

  checkPass(brokenRelated.length === 0, {
    id: 'links-broken-related-ids',
    category: 'links',
    severity: 'high',
    title: 'Broken internal related tool IDs found',
    detail: brokenRelated.slice(0, 5).join(', '),
    target: 'src/data/tools.ts',
    autoFixable: false,
    manualReason: 'Internal tool definitions are source-controlled; fix invalid relatedIds in code.',
  });

  // 4. Redirect loop / self-redirect verification
  const redirects = store.seoConfig.redirects || [];
  const badRedirects = redirects.filter((r) => !r.from.startsWith('/') || r.from === r.to);
  checkPass(badRedirects.length === 0, {
    id: 'links-bad-redirects',
    category: 'links',
    severity: 'high',
    title: 'Invalid or self-referential URL redirect rule',
    detail: `${badRedirects.length} redirect rule(s) point to themselves or omit leading slash.`,
    target: 'seoConfig.redirects',
    autoFixable: true,
    fixActionId: 'fix-bad-redirects',
    fixLabel: 'Remove self-referential redirects',
  });

  // 5. Consent Mode + Ad Placement safety
  checkPass(store.adConfig.consentModeEnabled !== false, {
    id: 'security-consent-mode',
    category: 'security',
    severity: 'medium',
    title: 'Google Consent Mode banner is disabled',
    detail: 'Consent Mode v2 is recommended before loading analytics or personalized advertising tags.',
    target: 'adConfig.consentModeEnabled',
    autoFixable: true,
    fixActionId: 'fix-consent-enable',
    fixLabel: 'Enable Consent Mode v2',
  });

  // 6. Security & External Integration checks (manual-only sensitive fields)
  checkPass(adminAuthMode !== 'unconfigured', {
    id: 'security-admin-auth',
    category: 'security',
    severity: 'critical',
    title: 'Admin credentials not claimed yet',
    detail: 'Admin setup must be completed or locked via environment variables.',
    target: 'Admin Auth',
    autoFixable: false,
    manualReason: 'Admin credentials cannot be auto-modified by automated jobs for security.',
  });

  const gaConfigured = Boolean((store.seoConfig.ga4MeasurementId || '').trim());
  checkPass(gaConfigured, {
    id: 'seo-ga4-missing',
    category: 'seo',
    severity: 'low',
    title: 'Google Analytics 4 Measurement ID not configured',
    detail: 'Set your GA4 Measurement ID (G-XXXXXXXXXX) in SEO Manager to stream visitor metrics to Google Analytics.',
    target: 'seoConfig.ga4MeasurementId',
    autoFixable: false,
    manualReason: 'Requires your external Google Analytics 4 Measurement ID.',
  });

  const llmsOk = buildLlmsTxt(store.siteConfig, store.seoConfig, store.toolOverrides).length > 200;
  checkPass(llmsOk, {
    id: 'seo-llms-txt',
    category: 'seo',
    severity: 'high',
    title: '/llms.txt generation produced empty content',
    detail: 'Verify siteConfig and enabled tools.',
    target: '/llms.txt',
    autoFixable: false,
  });

  checkPass(Boolean(lastBackupAt), {
    id: 'backup-missing',
    category: 'backup',
    severity: 'low',
    title: 'No configuration backup snapshot recorded yet',
    detail: 'Create a store backup snapshot so configuration and link history can be restored if needed.',
    target: 'data/store.backup.json',
    autoFixable: true,
    fixActionId: 'fix-create-backup',
    fixLabel: 'Create backup snapshot now',
  });

  checkPass(errorLogsCount === 0, {
    id: 'runtime-error-logs',
    category: 'runtime',
    severity: errorLogsCount > 5 ? 'high' : 'low',
    title: `${errorLogsCount} runtime error(s) recorded in log`,
    detail: 'Review the Error Log table below to inspect client or server exceptions.',
    target: 'Error Logs',
    autoFixable: false,
    manualReason: 'Inspect stack traces in Error Logs before clearing resolved entries.',
  });

  // 7. Route metadata probes (simulates crawler resolution across core pages & top tools)
  const samplePaths = [
    ...STATIC_PUBLIC_PAGES.slice(0, 12).map((p) => p.path),
    ...liveTools.slice(0, 12).map((t) => t.path),
  ];
  const routeProbes: QaRouteProbe[] = samplePaths.map((p) => {
    const t0 = performance.now();
    const resolved = resolveRouteSeo(p, store.siteConfig, store.seoConfig, store.toolOverrides, store.pages);
    const latencyMs = Math.round((performance.now() - t0) * 100) / 100;
    const probeOk =
      resolved.status === 200 &&
      Boolean(resolved.title) &&
      Boolean(resolved.description) &&
      Boolean(resolved.canonicalPath) &&
      Boolean(resolved.h1);
    checkPass(probeOk, {
      id: `route-probe-${p}`,
      category: 'seo',
      severity: 'high',
      title: `Route metadata incomplete on ${p}`,
      detail: `Status ${resolved.status}, title=${Boolean(resolved.title)}, desc=${Boolean(resolved.description)}, h1=${Boolean(resolved.h1)}`,
      target: p,
      autoFixable: false,
    });
    return {
      path: p,
      status: resolved.status,
      latencyMs,
      hasTitle: Boolean(resolved.title),
      hasDescription: Boolean(resolved.description),
      hasCanonical: Boolean(resolved.canonicalPath),
      hasH1: Boolean(resolved.h1),
    };
  });

  // 8. Bundle size inspection (production dist/assets if present)
  let jsFiles = 0;
  let cssFiles = 0;
  let totalBundleKb = 0;
  let largestAssetName = isProd ? '(not found)' : 'Dev Vite ESM mode';
  let largestAssetKb = 0;
  const assetsDir = path.resolve(distDir, 'assets');
  if (fs.existsSync(assetsDir)) {
    for (const file of fs.readdirSync(assetsDir)) {
      const full = path.join(assetsDir, file);
      try {
        const stat = fs.statSync(full);
        if (!stat.isFile()) continue;
        const kb = Math.round((stat.size / 1024) * 10) / 10;
        if (file.endsWith('.js')) jsFiles += 1;
        if (file.endsWith('.css')) cssFiles += 1;
        totalBundleKb += kb;
        if (kb > largestAssetKb) {
          largestAssetKb = kb;
          largestAssetName = file;
        }
      } catch {
        // skip
      }
    }
    totalBundleKb = Math.round(totalBundleKb * 10) / 10;
  }

  const critical = issues.filter((i) => i.severity === 'critical').length;
  const high = issues.filter((i) => i.severity === 'high').length;
  const medium = issues.filter((i) => i.severity === 'medium').length;
  const low = issues.filter((i) => i.severity === 'low').length;

  const penalty = critical * 20 + high * 10 + medium * 5 + low * 2;
  const score = Math.max(0, Math.min(100, 100 - penalty));

  return {
    id: crypto.randomUUID(),
    scannedAt: new Date().toISOString(),
    durationMs: Math.max(1, Date.now() - start),
    score,
    summary: {
      critical,
      high,
      medium,
      low,
      passedChecks,
      totalChecks,
    },
    issues,
    routeProbes,
    bundleStats: {
      jsFiles,
      cssFiles,
      totalBundleKb,
      largestAssetName,
      largestAssetKb,
    },
    securityPosture: {
      adminPasscodeCustom: adminAuthMode !== 'unconfigured',
      helmetHeadersActive: true,
      robotsBlocksAdmin,
      rateLimitingActive: true,
      ga4ApiConfigured: Boolean(process.env.GA4_PROPERTY_ID?.trim()),
      adsenseApiConfigured: Boolean(process.env.ADSENSE_ACCOUNT_ID?.trim()),
    },
    lastBackupAt,
  };
}

export function applySafeQaFix(params: {
  store: StoreLike;
  qaFile: PersistedQaFile;
  actionId: string;
  issueId: string;
  backupCallback: () => string;
}): { ok: true; record: QaFixRecord } | { ok: false; error: string } {
  const { store, qaFile, actionId, issueId, backupCallback } = params;
  const snapshot: QaSnapshot = {
    fixId: crypto.randomUUID(),
    seoConfig: JSON.parse(JSON.stringify(store.seoConfig)) as SeoConfig,
    adConfig: JSON.parse(JSON.stringify(store.adConfig)) as AdConfig,
  };

  let description = '';
  const base = (store.seoConfig.canonicalBaseUrl || store.siteConfig.siteUrl || 'https://ilovetools.thardstudio.com').replace(/\/+$/, '');

  if (actionId === 'fix-sitemap-sync') {
    const today = new Date().toISOString().slice(0, 10);
    const entries = buildDefaultSitemapEntries(
      store.toolOverrides,
      store.seoConfig.sitemapEntries,
      today
    );
    const livePaths = Object.values(entries)
      .filter((entry) => entry.type === 'tool' && entry.included)
      .map((entry) => entry.path);
    store.seoConfig.sitemapEntries = entries;
    store.seoConfig.sitemapToolPaths = livePaths;
    description = `Synced XML sitemap (${Object.values(entries).filter((e) => e.included).length} URLs, ${livePaths.length} live tools).`;
  } else if (actionId === 'fix-robots-admin') {
    store.seoConfig.robotsTxt = `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${base}/sitemap.xml`;
    description = 'Updated robots.txt to disallow /admin and /api/ and reference canonical sitemap.xml.';
  } else if (actionId === 'fix-canonical-https') {
    const clean = base.replace(/^http:\/\//i, 'https://');
    store.seoConfig.canonicalBaseUrl = clean.startsWith('https://') ? clean : `https://${clean.replace(/^https?:\/\//i, '')}`;
    description = `Updated canonicalBaseUrl to ${store.seoConfig.canonicalBaseUrl}.`;
  } else if (actionId === 'fix-bad-redirects') {
    store.seoConfig.redirects = (store.seoConfig.redirects || []).filter((r) => r.from.startsWith('/') && r.from !== r.to);
    description = 'Removed invalid or self-referential redirect entries.';
  } else if (actionId === 'fix-consent-enable') {
    store.adConfig.consentModeEnabled = true;
    description = 'Enabled Google Consent Mode v2 banner.';
  } else if (actionId === 'fix-default-meta') {
    if ((store.seoConfig.defaultTitle || '').trim().length < 25) {
      store.seoConfig.defaultTitle = `${store.siteConfig.brandName} – Free Online PDF, Image & Productivity Tools`;
    }
    if ((store.seoConfig.defaultDescription || '').trim().length < 90) {
      store.seoConfig.defaultDescription =
        'Free online tools by Thard Studio to merge, split, compress, and convert PDFs, edit images, generate QR codes, shorten URLs, and format code without signup.';
    }
    description = 'Restored optimal length default SEO title and meta description.';
  } else if (actionId === 'fix-create-backup') {
    const ts = backupCallback();
    qaFile.state.lastBackupAt = ts;
    description = 'Created store configuration backup snapshot.';
  } else {
    return { ok: false, error: 'Unsupported or restricted fix action.' };
  }

  const record: QaFixRecord = {
    id: snapshot.fixId,
    appliedAt: new Date().toISOString(),
    issueId,
    actionId,
    description,
    rolledBackAt: null,
  };

  qaFile.snapshots.unshift(snapshot);
  if (qaFile.snapshots.length > 25) qaFile.snapshots = qaFile.snapshots.slice(0, 25);
  qaFile.state.fixHistory.unshift(record);
  if (qaFile.state.fixHistory.length > 50) qaFile.state.fixHistory = qaFile.state.fixHistory.slice(0, 50);

  return { ok: true, record };
}

export function rollbackQaFix(params: {
  store: StoreLike;
  qaFile: PersistedQaFile;
  fixId: string;
}): { ok: true; record: QaFixRecord } | { ok: false; error: string } {
  const { store, qaFile, fixId } = params;
  const snap = qaFile.snapshots.find((s) => s.fixId === fixId);
  const rec = qaFile.state.fixHistory.find((r) => r.id === fixId);
  if (!snap || !rec) {
    return { ok: false, error: 'Rollback snapshot not found for this fix ID.' };
  }
  if (rec.rolledBackAt) {
    return { ok: false, error: 'This fix has already been rolled back.' };
  }
  store.seoConfig = snap.seoConfig;
  store.adConfig = snap.adConfig;
  rec.rolledBackAt = new Date().toISOString();
  return { ok: true, record: rec };
}
