import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import sanitizeHtml from 'sanitize-html';
import { createServer as createViteServer } from 'vite';
import { DEFAULT_MORE_APPS_CONFIG } from './src/data/defaultMoreApps.ts';
import { normalizeToolLayout } from './src/data/defaultToolLayout.ts';
import { GUIDES_CATALOG } from './src/data/guides.ts';
import type { MoreAppItem, MoreAppsConfig, ToolLayoutConfig } from './src/types.ts';
import {
  buildAiIndexJson,
  buildDefaultSitemapEntries,
  buildLlmsFullTxt,
  buildLlmsTxt,
  buildSitemapIndexXml,
  buildSitemapXml,
  formatSitemapPriority,
  getEffectiveToolsList,
  resolveRouteSeo,
} from './src/data/seoRegistry.ts';
import {
  OG_LOCALE_MAP,
  buildHreflangLinks,
  isLocalizablePath,
  stripLangPrefix,
  withLangPrefix,
  type LocaleCode,
} from './src/utils/localePath.ts';
import {
  appendErrorLog,
  applySafeQaFix,
  loadQaFile,
  rollbackQaFix,
  runServerQaScan,
  saveQaFile,
} from './src/server/qaMonitor.ts';

dotenv.config();

let _geminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  if (!_geminiClient) {
    _geminiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return _geminiClient;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

const STORE_BACKUP_PATH = path.resolve(DATA_DIR, 'store.backup.json');
const QA_PATH = path.resolve(DATA_DIR, 'qa-state.json');
const TEMP_UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const RETENTION_MS = 24 * 60 * 60 * 1000;
const CLEANUP_INTERVAL_MS = 60 * 60 * 1000;
const TMP_FILE_MAX_AGE_MS = 60 * 60 * 1000;

interface SiteConfig {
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

interface SeoRedirect {
  from: string;
  to: string;
  code: 301 | 302;
}

type SitemapChangeFreq =
  | 'always'
  | 'hourly'
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'yearly'
  | 'never';

interface SitemapEntryMeta {
  path: string;
  label: string;
  type: 'landing' | 'tool' | 'guide' | 'page';
  lastmod: string;
  priority: number;
  changefreq: SitemapChangeFreq;
  included: boolean;
}

interface SeoConfig {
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

type AdUnitType = 'adsense' | 'html' | 'image';

interface AdSlotConfig {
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

interface CustomAdUnit {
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

interface AdConfig {
  enabled: boolean;
  adsenseClientId: string;
  showPlaceholders: boolean;
  estimatedEcpm: number;
  consentModeEnabled: boolean;
  slots: Record<string, AdSlotConfig>;
  customUnits: CustomAdUnit[];
}

interface ToolOverride {
  enabled: boolean;
  popular?: boolean;
  order?: number;
  customName?: string;
  customDescription?: string;
  seoTitle?: string;
  seoDescription?: string;
}

interface ShortLink {
  code: string;
  targetUrl: string;
  label: string;
  createdAt: string;
  clicks: number;
  lastClickedAt: string | null;
  disabled: boolean;
  provider?: 'isgd' | 'tinyurl' | 'vgd' | 'local';
  externalUrl?: string;
}

interface ToolStat {
  runs: number;
  files: number;
  bytesIn: number;
  bytesOut: number;
  lastUsedAt: string;
}

interface DailyStat {
  runs: number;
  visits: number;
  bytesIn: number;
  bytesOut: number;
}

interface RecentEvent {
  id: string;
  timestamp: string;
  toolId: string;
  category: string;
  filesCount: number;
  bytesIn: number;
  bytesOut: number;
  status: 'ok' | 'error';
}

type ContentPageKey = 'about' | 'privacy' | 'terms' | 'cookies';

interface ContentPageData {
  title: string;
  subtitle: string;
  lastUpdated: string;
  html: string;
}

type ContentPagesMap = Record<ContentPageKey, ContentPageData>;

interface DailyAdStat {
  impressions: number;
  clicks: number;
  pageViews: number;
  sessions: number;
}

interface TempFileRecord {
  id: string;
  fileName: string;
  storedName: string;
  mimeType: string;
  size: number;
  createdAt: string;
  expiresAt: string;
}

interface StoreData {
  siteConfig: SiteConfig;
  seoConfig: SeoConfig;
  adConfig: AdConfig;
  moreAppsConfig: MoreAppsConfig;
  toolOverrides: Record<string, ToolOverride>;
  shortLinks: ShortLink[];
  tempFiles: TempFileRecord[];
  pages: ContentPagesMap;
  stats: {
    totalVisits: number;
    totalRuns: number;
    totalFilesProcessed: number;
    totalBytesIn: number;
    totalBytesOut: number;
    daily: Record<string, DailyStat>;
    toolRuns: Record<string, ToolStat>;
    recentEvents: RecentEvent[];
    pageViews: Record<string, number>;
    deviceStats: Record<string, number>;
    countryStats: Record<string, number>;
    referrerStats: Record<string, number>;
    dailyAds: Record<string, DailyAdStat>;
    adImpressionsBySlot: Record<string, number>;
    adClicksBySlot: Record<string, number>;
  };
  adminAuth: {
    adminName: string | null;
    passwordHash: string | null;
    salt: string | null;
    securityKeyHash: string | null;
    securityKeySalt: string | null;
  };
}

const DEFAULT_ROBOTS = `User-agent: *
Allow: /
Disallow: /admin
Disallow: /api/
Disallow: /expired
Disallow: /files/

# Explicit allow directives for AI search and assistant crawlers
User-agent: GPTBot
Allow: /
Disallow: /admin
Disallow: /api/
Disallow: /expired
Disallow: /files/

User-agent: OAI-SearchBot
Allow: /
Disallow: /admin
Disallow: /api/
Disallow: /expired
Disallow: /files/

User-agent: ChatGPT-User
Allow: /
Disallow: /admin
Disallow: /api/
Disallow: /expired
Disallow: /files/

User-agent: ClaudeBot
Allow: /
Disallow: /admin
Disallow: /api/
Disallow: /expired
Disallow: /files/

User-agent: PerplexityBot
Allow: /
Disallow: /admin
Disallow: /api/
Disallow: /expired
Disallow: /files/

User-agent: Google-Extended
Allow: /
Disallow: /admin
Disallow: /api/
Disallow: /expired
Disallow: /files/

User-agent: Applebot-Extended
Allow: /
Disallow: /admin
Disallow: /api/
Disallow: /expired
Disallow: /files/

User-agent: CCBot
Allow: /
Disallow: /admin
Disallow: /api/
Disallow: /expired
Disallow: /files/

Sitemap: https://ilovetools.thardstudio.com/sitemap.xml
Sitemap: https://ilovetools.thardstudio.com/sitemap-index.xml`;

const DEFAULT_TOOL_PATHS = [
  '/pdf/merge-pdf',
  '/pdf/split-pdf',
  '/pdf/compress-pdf',
  '/pdf/organize-pdf',
  '/pdf/rotate-pdf',
  '/pdf/delete-pdf-pages',
  '/pdf/extract-pdf-pages',
  '/pdf/add-page-numbers',
  '/pdf/add-watermark',
  '/pdf/batch-watermark-pdf',
  '/pdf/crop-pdf',
  '/pdf/repair-pdf',
  '/pdf/pdf-metadata-editor',
  '/pdf/batch-pdf-metadata-editor',
  '/pdf/pdf-to-jpg',
  '/pdf/pdf-to-png',
  '/pdf/jpg-to-pdf',
  '/pdf/png-to-pdf',
  '/pdf/webp-to-pdf',
  '/pdf/pdf-to-text',
  '/image/image-compressor',
  '/image/image-resizer',
  '/image/image-converter',
  '/image/image-cropper',
  '/image/image-rotator',
  '/image/image-flipper',
  '/image/jpg-to-png',
  '/image/png-to-jpg',
  '/image/webp-to-jpg',
  '/image/jpg-to-webp',
  '/image/png-to-webp',
  '/image/image-metadata-remover',
  '/image/favicon-generator',
  '/image/passport-photo-resizer',
  '/image/background-remover',
  '/image/image-color-picker',
  '/image/screenshot-compressor',
  '/qr-code-generator',
  '/qr/url-qr-generator',
  '/qr/wifi-qr-generator',
  '/qr/text-qr-generator',
  '/qr/email-qr-generator',
  '/qr/phone-qr-generator',
  '/qr/qr-code-scanner',
  '/url-shortener',
  '/url/url-encoder',
  '/url/url-decoder',
  '/url/utm-builder',
  '/url/redirect-checker',
  '/url/url-validator',
  '/word-counter',
  '/text/character-counter',
  '/text/case-converter',
  '/text/remove-duplicate-lines',
  '/text/text-reverser',
  '/text/text-to-slug',
  '/text/lorem-ipsum-generator',
  '/text/find-and-replace',
  '/text/json-formatter',
  '/text/json-validator',
  '/text/base64-encoder',
  '/text/base64-decoder',
  '/dev/password-generator',
  '/dev/uuid-generator',
  '/dev/hash-generator',
  '/dev/html-minifier',
  '/dev/css-minifier',
  '/dev/js-minifier',
  '/dev/color-picker',
  '/dev/css-gradient-generator',
  '/dev/timestamp-converter',
  '/tools/percentage-calculator',
  '/tools/age-calculator',
  '/tools/unit-converter',
  '/tools/calculator',
  '/image/image-watermark',
  '/image/image-filters',
  '/text/markdown-to-html',
  '/text/text-diff-checker',
  '/text/sort-lines',
  '/dev/csv-to-json',
  '/dev/json-to-csv',
  '/dev/regex-tester',
  '/dev/jwt-decoder',
  '/dev/number-base-converter',
  '/tools/loan-calculator',
  '/tools/bmi-calculator',
  '/tools/tip-calculator',
  '/tools/stopwatch-timer',
  '/dev/json-to-typescript',
  '/dev/sql-formatter',
  '/dev/cron-expression-builder',
  '/dev/chmod-calculator',
  '/dev/http-status-lookup',
  '/dev/html-entity-encoder',
  '/dev/url-query-parser',
  '/dev/css-box-shadow-generator',
  '/dev/xml-formatter',
  '/dev/yaml-json-converter',
  '/dev/hex-rgb-hsl-converter',
  '/dev/lorem-json-generator',
  '/dev/apk-bundle-debugger',
  '/dev/html-to-app-generator',
  '/dev/framework-to-app-generator',
  '/dev/pwa-manifest-builder',
  '/image/stamp-photo-maker',
  '/image/id-photo-sheet-maker',
];

const CONTENT_PAGE_KEYS: ContentPageKey[] = ['about', 'privacy', 'terms', 'cookies'];

function sanitizePageHtmlServer(raw: string): string {
  const input = typeof raw === 'string' ? raw.slice(0, 80_000) : '';
  return sanitizeHtml(input, {
    allowedTags: [
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'p', 'br', 'hr',
      'ul', 'ol', 'li',
      'strong', 'b', 'em', 'i', 'u', 's', 'small', 'mark', 'code', 'pre', 'blockquote',
      'a', 'span', 'div', 'section', 'article',
      'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td',
      'dl', 'dt', 'dd',
      'img', 'figure', 'figcaption',
    ],
    allowedAttributes: {
      '*': ['class', 'id', 'style', 'title'],
      a: ['href', 'target', 'rel', 'title'],
      img: ['src', 'alt', 'width', 'height', 'loading'],
      th: ['colspan', 'rowspan'],
      td: ['colspan', 'rowspan'],
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowedSchemesByTag: {
      img: ['http', 'https'],
      a: ['http', 'https', 'mailto'],
    },
    allowProtocolRelative: false,
    allowedStyles: {
      '*': {
        color: [/^#[0-9a-fA-F]{3,8}$/, /^rgb\(/, /^rgba\(/, /^[a-zA-Z]+$/],
        'background-color': [/^#[0-9a-fA-F]{3,8}$/, /^rgb\(/, /^rgba\(/, /^transparent$/, /^[a-zA-Z]+$/],
        'font-size': [/^\d+(\.\d+)?(px|em|rem|%)$/],
        'font-weight': [/^(normal|bold|bolder|lighter|[1-9]00)$/],
        'font-style': [/^(normal|italic|oblique)$/],
        'text-align': [/^(left|right|center|justify)$/],
        'text-decoration': [/^(none|underline|line-through)$/],
        'line-height': [/^\d+(\.\d+)?(px|em|rem|%)?$/],
        'letter-spacing': [/^-?\d+(\.\d+)?(px|em|rem)$/],
        margin: [/^(\d+(\.\d+)?(px|em|rem|%|auto)\s*){1,4}$/],
        'margin-top': [/^-?\d+(\.\d+)?(px|em|rem|%)$/],
        'margin-bottom': [/^-?\d+(\.\d+)?(px|em|rem|%)$/],
        'margin-left': [/^(-?\d+(\.\d+)?(px|em|rem|%)|auto)$/],
        'margin-right': [/^(-?\d+(\.\d+)?(px|em|rem|%)|auto)$/],
        padding: [/^(\d+(\.\d+)?(px|em|rem|%)\s*){1,4}$/],
        'padding-top': [/^\d+(\.\d+)?(px|em|rem|%)$/],
        'padding-bottom': [/^\d+(\.\d+)?(px|em|rem|%)$/],
        'padding-left': [/^\d+(\.\d+)?(px|em|rem|%)$/],
        'padding-right': [/^\d+(\.\d+)?(px|em|rem|%)$/],
        border: [/^[\w\s#(),.-]+$/],
        'border-left': [/^[\w\s#(),.-]+$/],
        'border-top': [/^[\w\s#(),.-]+$/],
        'border-bottom': [/^[\w\s#(),.-]+$/],
        'border-right': [/^[\w\s#(),.-]+$/],
        'border-radius': [/^(\d+(\.\d+)?(px|em|rem|%)\s*){1,4}$/],
        'max-width': [/^\d+(\.\d+)?(px|em|rem|%|ch)$/],
        width: [/^\d+(\.\d+)?(px|em|rem|%)$|^auto$/],
        display: [/^(block|inline|inline-block|flex|grid)$/],
        gap: [/^\d+(\.\d+)?(px|em|rem)$/],
        'align-items': [/^(start|center|end|stretch|baseline|flex-start|flex-end)$/],
        'justify-content': [/^(start|center|end|space-between|space-around|space-evenly|flex-start|flex-end)$/],
      },
    },
    transformTags: {
      a: (tagName, attribs) => {
        const next: Record<string, string> = { ...attribs };
        if (next.target === '_blank') {
          next.rel = 'noopener noreferrer';
        }
        return { tagName, attribs: next };
      },
      img: (tagName, attribs) => ({
        tagName,
        attribs: { ...attribs, loading: 'lazy' },
      }),
    },
  });
}

function sanitizeContentPage(input: Partial<ContentPageData> | undefined, fallback: ContentPageData): ContentPageData {
  if (!input || typeof input !== 'object') return { ...fallback };
  return {
    title: typeof input.title === 'string' && input.title.trim() ? input.title.trim().slice(0, 140) : fallback.title,
    subtitle: typeof input.subtitle === 'string' ? input.subtitle.trim().slice(0, 320) : fallback.subtitle,
    lastUpdated: typeof input.lastUpdated === 'string' && input.lastUpdated.trim() ? input.lastUpdated.trim().slice(0, 60) : fallback.lastUpdated,
    html: typeof input.html === 'string' ? sanitizePageHtmlServer(input.html) : fallback.html,
  };
}

function createDefaultPages(): ContentPagesMap {
  return {
    about: {
      title: 'About iLoveTools',
      subtitle: 'A fast, privacy-first collection of free online PDF, image, QR, URL, text, and developer utilities built by Thard Studio.',
      lastUpdated: 'December 2026',
      html: `<section class="page-callout">
  <p><strong>Our Promise:</strong> Every enabled utility on iLoveTools is completely free to use with no account walls, no subscriptions, no trial timers, and no hidden watermarks added to your files.</p>
</section>

<h2>Who We Are</h2>
<p><strong>iLoveTools</strong> is an open-access web utility platform created and maintained by <a href="https://thardstudio.com" target="_blank" rel="noopener noreferrer">Thard Studio</a>. We built it out of frustration with everyday online tools that lock simple features behind monthly paywalls, clutter screens with misleading download buttons, or force you to upload private documents just to merge two PDFs.</p>
<p>Whether you are a student combining lecture notes, a designer optimizing images for the web, a developer inspecting JSON or JWT tokens, or someone scanning a QR code on mobile, our goal is to give you reliable, straightforward tools that work in seconds.</p>

<h2>What Makes iLoveTools Different</h2>
<div class="page-grid">
  <div class="page-card">
    <h3>100% Free &amp; Open Access</h3>
    <p>All tools are supported by clearly labeled, non-intrusive advertisements instead of paid tiers, locked exports, or daily task limits.</p>
  </div>
  <div class="page-card">
    <h3>Local-First Privacy</h3>
    <p>Core PDF, image, QR, text, developer, and calculator tools run directly inside your browser using modern Web APIs, so your files never leave your device.</p>
  </div>
  <div class="page-card">
    <h3>Zero Signup Required</h3>
    <p>Open any tool and start working immediately. You never have to create an account, verify an email address, or install desktop software.</p>
  </div>
  <div class="page-card">
    <h3>Honest Engineering</h3>
    <p>Every live tool produces real, verifiable output. Features requiring specialized server workers are clearly marked instead of showing fake progress bars.</p>
  </div>
</div>

<h2>Our Tool Categories</h2>
<ul>
  <li><strong>PDF Tools:</strong> Merge, split, compress, rotate, reorder, crop, add page numbers, watermark, convert between PDF and images, and more — directly on your device.</li>
  <li><strong>Image Tools:</strong> Compress, resize, crop, convert formats (JPG, PNG, WebP), rotate/flip, remove metadata, apply filters, add watermarks, and pick colors.</li>
  <li><strong>QR Code Tools:</strong> Generate crisp PNG and SVG QR codes for URLs, Wi-Fi networks, plain text, email, and phone numbers, or scan QR codes right from your camera or uploaded images.</li>
  <li><strong>URL &amp; Link Tools:</strong> Shorten long URLs using verified third-party providers, encode/decode query strings, build UTM campaign tags, validate URLs, and inspect redirects.</li>
  <li><strong>Text &amp; Writing Tools:</strong> Count words and characters, convert text casing, compare differences, sort lines, convert Markdown to HTML, remove duplicates, and generate clean URL slugs.</li>
  <li><strong>Developer &amp; Utility Tools:</strong> Format and validate JSON, convert CSV ↔ JSON, test regular expressions, decode JWT tokens, generate secure passwords and UUIDs, calculate loans, BMI, tips, and more.</li>
</ul>

<h2>How We Keep It Free</h2>
<p>Running and continuously improving a fast, ad-honest utility platform costs time and infrastructure. Rather than charging subscriptions or placing annoying paywalls in front of your files, iLoveTools uses clearly marked advertising units placed thoughtfully around content—never obstructing tool buttons, drop zones, or downloads.</p>

<h2>Security &amp; Architecture</h2>
<p>Modern browsers are remarkably capable. By leveraging client-side technologies such as HTML5 Canvas, <code>pdf-lib</code>, <code>pdfjs-dist</code>, and Web Crypto APIs, your sensitive documents, receipts, resumes, and photos stay inside your browser memory while processing. Only network-inherent tools (such as the URL Shortener and Redirect Checker) send submitted URLs to our server to complete the request safely.</p>

<h2>Get in Touch</h2>
<p>Have a feature request, spotted a bug, or want to suggest a new free utility? We love hearing from our users. Visit our <a href="/contact">Contact page</a> or email us directly at <a href="mailto:hello@thardstudio.com">hello@thardstudio.com</a>.</p>`,
    },
    privacy: {
      title: 'Privacy Policy',
      subtitle: 'Clear, transparent details about how iLoveTools handles your files, browser data, analytics, and third-party services.',
      lastUpdated: 'December 2026',
      html: `<section class="page-callout">
  <p><strong>Privacy Summary:</strong> Most tools on iLoveTools process your files entirely inside your web browser. We do not sell personal data, we do not require accounts, and we do not store copies of your PDFs, images, or text documents.</p>
</section>

<h2>1. Overview &amp; Scope</h2>
<p>This Privacy Policy explains how <strong>iLoveTools</strong> (a product of <a href="https://thardstudio.com" target="_blank" rel="noopener noreferrer">Thard Studio</a>, accessible at <code>https://ilovetools.thardstudio.com</code>) collects, uses, and protects information when you visit or use our website and online utilities.</p>
<p>By accessing or using iLoveTools, you agree to the practices described in this policy. If you do not agree, please discontinue use of the site.</p>

<h2>2. Local Browser Processing (Files &amp; Text)</h2>
<p>Our core PDF, Image, QR Code, Text, Developer, and Calculator tools operate <strong>client-side inside your web browser</strong>. When you select, drag, or paste files or content into these tools:</p>
<ul>
  <li>Files are read into your browser's temporary local memory (RAM) only.</li>
  <li>Processing takes place locally on your computer or mobile device.</li>
  <li>We do <strong>not</strong> upload, transmit, inspect, or store the contents or filenames of those files on our servers.</li>
  <li>When you close or refresh the browser tab, temporary in-memory blobs are automatically released by your browser.</li>
</ul>

<h2>3. Server-Assisted Tools (URL Utilities)</h2>
<p>A small subset of tools inherently require network requests to function:</p>
<ul>
  <li><strong>URL Shortener:</strong> The destination URL you submit is validated on our server and forwarded to a supported third-party shortening provider (such as <code>is.gd</code>, <code>TinyURL</code>, or <code>v.gd</code>). Basic metadata (short code, destination URL, creation time, and aggregate click count) may be stored in our database to manage links.</li>
  <li><strong>Redirect Checker:</strong> Submitted URLs are inspected server-side solely to trace HTTP redirect hops and return status codes safely while blocking private/internal network addresses.</li>
</ul>
<p>Do not submit URLs containing private passwords, secret access tokens, or confidential personal information to online link tools.</p>

<h2>4. Aggregate Usage Analytics</h2>
<p>To understand which tools are most helpful and maintain platform reliability, we collect <strong>anonymous, aggregated usage metrics</strong>, including:</p>
<ul>
  <li>Total page visits and daily visit counts.</li>
  <li>Which tool ID/category was executed and whether the operation succeeded or returned an error.</li>
  <li>Numeric file counts and total byte sizes processed (for example, "1 file, 420 KB") — <strong>never</strong> filenames, file contents, or pasted text.</li>
</ul>
<p>These aggregate counters contain no account identifiers and cannot be used to reconstruct your documents.</p>

<h2>5. Browser Storage &amp; Cookies</h2>
<p>We use browser <code>localStorage</code> minimally to save interface preferences such as your selected Light or Dark color theme. We do not use authentication cookies for general site visitors because user accounts are not required. For more details on advertising and storage technologies, please read our <a href="/cookie-policy">Cookie Policy</a>.</p>

<h2>6. Advertising &amp; Third-Party Services</h2>
<p>To keep iLoveTools free for everyone, we may display advertisements provided by third-party advertising networks (such as Google AdSense or other vetted display ad partners). These third-party providers may use cookies, web beacons, or device identifiers in accordance with their own privacy policies and your regional consent preferences to deliver, cap, and measure advertisements.</p>
<p>We do not share your local browser-processed files or pasted text with advertisers.</p>

<h2>7. Data Retention &amp; Security</h2>
<p><strong>Automatic 24-Hour Deletion:</strong> Any temporary server-side user data—including uploaded files, converted or generated files, temporary records, recent tool activity logs, and runtime error logs—is automatically deleted <strong>24 hours after creation</strong> by an hourly cleanup job. When someone opens a deleted or expired item, we display &ldquo;This file has expired.&rdquo; Core browser-based tools process files locally in memory without uploading them to our servers, while short URLs, aggregate anonymized analytics, site settings, and content pages are kept so the site and shared links continue working.</p>
<p>We apply reasonable technical and organizational safeguards including HTTPS encryption in transit, strict server-side input validation, rate limiting against abuse, and SSRF protection on network utilities. Because no method of internet transmission or electronic storage is 100% infallible, we encourage users to avoid submitting highly sensitive credentials to any online URL utility.</p>

<h2>8. Children's Privacy</h2>
<p>iLoveTools is a general-audience productivity site and does not knowingly collect personal information from children under 13 (or the minimum applicable age in your jurisdiction). If you believe a child has submitted personal data to us directly, please contact us so we can remove it promptly.</p>

<h2>9. Your Privacy Rights</h2>
<p>Depending on your region (including the EEA, UK, California, and other jurisdictions), you may have rights to request access to, correction of, or deletion of any personal information you directly provided to us (for example, via email support). You can also clear local browser preferences anytime through your browser settings or manage personalized ad settings through your ad network preferences.</p>

<h2>10. Changes to This Policy</h2>
<p>We may update this Privacy Policy periodically as we add new tools or adjust platform services. Any revisions will be posted on this page with an updated "Last updated" date at the top.</p>

<h2>11. Contact Information</h2>
<p>If you have questions, feedback, or privacy requests regarding iLoveTools, please contact us via our <a href="/contact">Contact page</a> or email <a href="mailto:hello@thardstudio.com">hello@thardstudio.com</a>.</p>`,
    },
    terms: {
      title: 'Terms of Service',
      subtitle: 'Please read these terms carefully before using iLoveTools and any of our free online utilities.',
      lastUpdated: 'December 2026',
      html: `<section class="page-callout">
  <p><strong>Key Takeaway:</strong> You are free to use iLoveTools for both personal and commercial work at no cost. Please use the platform responsibly, keep backups of important files, and never use our tools for abusive, harmful, or illegal activity.</p>
</section>

<h2>1. Acceptance of Terms</h2>
<p>By accessing or using <strong>iLoveTools</strong> (operated by <a href="https://thardstudio.com" target="_blank" rel="noopener noreferrer">Thard Studio</a>), you agree to be bound by these Terms of Service and our <a href="/privacy-policy">Privacy Policy</a>. If you do not agree with any part of these terms, please do not use the website.</p>

<h2>2. Description of Service &amp; Free Access</h2>
<p>iLoveTools provides a suite of free online tools for working with PDF documents, images, QR codes, URLs, text, developer data formats, and everyday calculations. Access is provided without mandatory registration, subscriptions, or payment requirements. The platform may display clearly labeled advertisements to help cover development and hosting costs.</p>

<h2>3. Acceptable Use</h2>
<p>You agree to use iLoveTools only for lawful purposes and in compliance with all applicable regulations. You may <strong>not</strong> use the site to:</p>
<ul>
  <li>Shorten, redirect, or distribute links associated with phishing, malware, spam, fraud, illegal content, or deceptive practices.</li>
  <li>Attempt to bypass rate limits, probe private network infrastructure, exploit vulnerabilities, or launch automated denial-of-service traffic.</li>
  <li>Process or share content that infringes another party's copyright, trademark, privacy, or intellectual property rights.</li>
  <li>Interfere with, disrupt, or damage the normal operation of the website or advertising integrity.</li>
</ul>
<p>We reserve the right to disable abusive short links, restrict excessive automated requests, or block traffic that threatens platform stability or user safety.</p>

<h2>4. User Files &amp; Ownership</h2>
<p>You retain full ownership and responsibility for all files, text, images, URLs, and outputs you process with iLoveTools. We claim no rights or licenses over your documents. Because browser-based tools run locally, you are solely responsible for maintaining backups of your original files before compressing, cropping, editing, or converting them.</p>

<h2>5. Third-Party Links &amp; Services</h2>
<p>Certain tools (such as the URL Shortener) interact with independent third-party providers like <code>is.gd</code>, <code>TinyURL</code>, or <code>v.gd</code>. Advertisements and outbound links may also direct you to external websites. Thard Studio does not control and is not responsible for the availability, accuracy, content, or privacy practices of third-party websites or shortening services.</p>

<h2>6. Intellectual Property</h2>
<p>The iLoveTools brand name, logo, original UI design, custom code, and editorial content are owned by Thard Studio or its licensors and are protected by applicable intellectual property laws. You may not clone, resell, or redistribute the platform as your own product without written permission.</p>

<h2>7. Disclaimer of Warranties</h2>
<p>All tools and content on iLoveTools are provided on an <strong>"as is" and "as available"</strong> basis without warranties of any kind, whether express or implied, including but not limited to accuracy, fitness for a particular purpose, uninterrupted availability, or error-free conversion. Always verify converted documents, calculations, or formatted code before relying on them in critical legal, financial, medical, or production workflows.</p>

<h2>8. Limitation of Liability</h2>
<p>To the maximum extent permitted by applicable law, Thard Studio and its contributors shall not be liable for any indirect, incidental, special, consequential, or punitive damages—or any loss of data, revenue, profits, or documents—arising out of or related to your use of or inability to use iLoveTools.</p>

<h2>9. Availability &amp; Modifications</h2>
<p>We may add, modify, temporarily pause, or retire individual tools or features at any time without prior notice. We may also update these Terms of Service from time to time; continued use of the site after changes are posted constitutes acceptance of the revised terms.</p>

<h2>10. Contact</h2>
<p>Questions about these Terms of Service can be sent through our <a href="/contact">Contact page</a> or emailed to <a href="mailto:hello@thardstudio.com">hello@thardstudio.com</a>.</p>`,
    },
    cookies: {
      title: 'Cookie Policy',
      subtitle: 'How iLoveTools uses browser storage, essential preferences, and third-party advertising cookies.',
      lastUpdated: 'December 2026',
      html: `<section class="page-callout">
  <p><strong>Short Version:</strong> iLoveTools uses minimal browser storage solely to remember your theme preference. Third-party ad networks may set their own cookies when ads are enabled, and you can manage or block cookies anytime in your browser settings.</p>
</section>

<h2>1. What Are Cookies &amp; Local Storage?</h2>
<p>Cookies are small text files stored on your device by websites you visit. Modern web apps also use similar client-side storage technologies such as <code>localStorage</code> and <code>sessionStorage</code> to keep preferences directly in your browser without sending them back to a server on every request.</p>

<h2>2. How iLoveTools Uses Storage</h2>
<p>We aim to keep browser storage as lightweight and privacy-friendly as possible:</p>
<table>
  <thead>
    <tr>
      <th>Name / Key</th>
      <th>Type</th>
      <th>Purpose</th>
      <th>Duration</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><code>ilovetools_theme</code></td>
      <td>Local Storage (Essential)</td>
      <td>Remembers whether you chose Light Mode or Dark Mode so the interface stays consistent across visits.</td>
      <td>Persistent until cleared</td>
    </tr>
  </tbody>
</table>
<p>We do <strong>not</strong> store your uploaded PDFs, images, text snippets, or account tracking profiles in cookies.</p>

<h2>3. Advertising &amp; Third-Party Cookies</h2>
<p>Because iLoveTools is free to use with no subscriptions, the site may display clearly labeled advertisements served by third-party networks (such as Google AdSense or alternative ad partners). Depending on your browser settings and region, those partners may place or read cookies and similar identifiers to:</p>
<ul>
  <li>Deliver ads and prevent showing the same advertisement repetitively (frequency capping).</li>
  <li>Detect invalid clicks, fraud, and automated bot traffic.</li>
  <li>Measure aggregate ad performance and campaign reach.</li>
  <li>Personalize ads where permitted by law and your consent choices.</li>
</ul>
<p>Each third-party advertising partner operates under its own privacy and cookie policy. For Google advertising controls, you can review <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">Google Ad Settings</a> or learn more about how Google uses cookies in advertising.</p>

<h2>4. Analytics</h2>
<p>Our built-in tool analytics record anonymous, aggregate counts (such as total visits and how many times a tool was used) directly on our server without relying on cross-site advertising cookies or individual user profiles.</p>

<h2>5. How to Manage or Disable Cookies</h2>
<p>You have full control over cookies and browser storage at any time:</p>
<ul>
  <li><strong>Browser Settings:</strong> Use the Privacy or Site Data section of Chrome, Safari, Firefox, Edge, or Brave to view, block, or clear cookies and <code>localStorage</code>.</li>
  <li><strong>Private / Incognito Mode:</strong> Opening iLoveTools in a private window clears temporary storage automatically when you close the window.</li>
  <li><strong>Ad Personalization Controls:</strong> Visit industry opt-out portals such as <a href="https://optout.aboutads.info" target="_blank" rel="noopener noreferrer">aboutads.info</a> or <a href="https://youronlinechoices.eu" target="_blank" rel="noopener noreferrer">youronlinechoices.eu</a> to manage interest-based advertising preferences.</li>
</ul>
<p>Note that disabling <code>localStorage</code> or essential cookies will not break any PDF, image, QR, text, or developer tool—it simply means your Light/Dark mode preference may reset between visits.</p>

<h2>6. Updates to This Cookie Policy</h2>
<p>We may update this policy when adding new features, changing storage keys, or integrating advertising partners. Revisions take effect as soon as they are posted here with a refreshed "Last updated" date.</p>

<h2>7. Questions?</h2>
<p>If you have questions about cookies or data storage on iLoveTools, please reach out via our <a href="/contact">Contact page</a> or email <a href="mailto:hello@thardstudio.com">hello@thardstudio.com</a>.</p>`,
    },
  };
}

function createDefaultStore(): StoreData {
  return {
    siteConfig: {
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
      announcementText: 'All tools are 100% free forever with no account required.',
      announcementUrl: '/all-tools',
      maintenanceMode: false,
      maintenanceMessage: 'iLoveTools is undergoing brief scheduled maintenance. Please check back shortly.',
    },
    seoConfig: {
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
      ga4MeasurementId: '',
      indexNowKey: process.env.INDEXNOW_KEY?.trim() || '',
      redirects: [],
      robotsTxt: DEFAULT_ROBOTS,
      sitemapToolPaths: DEFAULT_TOOL_PATHS,
      sitemapEntries: buildDefaultSitemapEntries({}, {}, todayKey()),
    },
    adConfig: {
      enabled: true,
      adsenseClientId: '',
      showPlaceholders: true,
      estimatedEcpm: 2.5,
      consentModeEnabled: true,
      slots: {
        home_banner: {
          id: 'home_banner',
          name: 'Homepage Banner',
          enabled: true,
          type: 'adsense',
          adSlotId: '',
          customCode: '',
          imageUrl: '',
          linkUrl: '',
          imageAlt: '',
          format: 'horizontal',
          minHeight: 90,
          note: 'Responsive leaderboard below the hero section (728×90 desktop / 320×100 mobile).',
        },
        tool_top: {
          id: 'tool_top',
          name: 'Tool Page Top Banner',
          enabled: true,
          type: 'adsense',
          adSlotId: '',
          customCode: '',
          imageUrl: '',
          linkUrl: '',
          imageAlt: '',
          format: 'horizontal',
          minHeight: 90,
          note: 'Displayed above the tool workspace without obstructing uploads.',
        },
        tool_bottom: {
          id: 'tool_bottom',
          name: 'Tool Page Bottom Banner',
          enabled: true,
          type: 'adsense',
          adSlotId: '',
          customCode: '',
          imageUrl: '',
          linkUrl: '',
          imageAlt: '',
          format: 'horizontal',
          minHeight: 90,
          note: 'Displayed below the tool output and download section.',
        },
        tool_sidebar: {
          id: 'tool_sidebar',
          name: 'Desktop Sidebar Unit',
          enabled: true,
          type: 'adsense',
          adSlotId: '',
          customCode: '',
          imageUrl: '',
          linkUrl: '',
          imageAlt: '',
          format: 'rectangle',
          minHeight: 250,
          note: 'Visible only on wide desktop viewports (≥1280px) beside tool instructions.',
        },
        mobile_inline: {
          id: 'mobile_inline',
          name: 'Mobile Inline Banner',
          enabled: true,
          type: 'adsense',
          adSlotId: '',
          customCode: '',
          imageUrl: '',
          linkUrl: '',
          imageAlt: '',
          format: 'fluid',
          minHeight: 90,
          note: 'Responsive placement between homepage content sections on smaller screens.',
        },
      },
      customUnits: [],
    },
    moreAppsConfig: structuredClone(DEFAULT_MORE_APPS_CONFIG),
    toolOverrides: {},
    shortLinks: [],
    tempFiles: [],
    pages: createDefaultPages(),
    stats: {
      totalVisits: 0,
      totalRuns: 0,
      totalFilesProcessed: 0,
      totalBytesIn: 0,
      totalBytesOut: 0,
      daily: {},
      toolRuns: {},
      recentEvents: [],
      pageViews: {},
      deviceStats: {},
      countryStats: {},
      referrerStats: {},
      dailyAds: {},
      adImpressionsBySlot: {},
      adClicksBySlot: {},
    },
    adminAuth: {
      adminName: null,
      passwordHash: null,
      salt: null,
      securityKeyHash: null,
      securityKeySalt: null,
    },
  };
}

function loadStore(): StoreData {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_PATH)) {
      const fresh = createDefaultStore();
      saveStore(fresh);
      return fresh;
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    const defaults = createDefaultStore();
    const loadedOverrides = parsed.toolOverrides || {};
    const hydratedSitemapEntries = buildDefaultSitemapEntries(
      loadedOverrides,
      parsed.seoConfig?.sitemapEntries,
      todayKey()
    );
    const derivedToolPaths = Object.values(hydratedSitemapEntries)
      .filter((entry) => entry.type === 'tool' && entry.included)
      .map((entry) => entry.path);
    const mergedToolPaths = Array.from(
      new Set([
        ...(derivedToolPaths.length > 0 ? derivedToolPaths : DEFAULT_TOOL_PATHS),
      ])
    );
    const needsSitemapPersist =
      !parsed.seoConfig?.sitemapEntries ||
      Object.keys(parsed.seoConfig.sitemapEntries).length === 0 ||
      mergedToolPaths.length !== (parsed.seoConfig?.sitemapToolPaths || []).length;

    const hydrated: StoreData = {
      siteConfig: { ...defaults.siteConfig, ...(parsed.siteConfig || {}) },
      seoConfig: {
        ...defaults.seoConfig,
        ...(parsed.seoConfig || {}),
        redirects: Array.isArray(parsed.seoConfig?.redirects) ? parsed.seoConfig!.redirects : [],
        sitemapToolPaths: mergedToolPaths,
        sitemapEntries: hydratedSitemapEntries,
      },
      adConfig: {
        ...defaults.adConfig,
        ...(parsed.adConfig || {}),
        estimatedEcpm:
          typeof parsed.adConfig?.estimatedEcpm === 'number' && Number.isFinite(parsed.adConfig.estimatedEcpm)
            ? parsed.adConfig.estimatedEcpm
            : defaults.adConfig.estimatedEcpm,
        consentModeEnabled: parsed.adConfig?.consentModeEnabled !== false,
        slots: Object.fromEntries(
          Object.keys(defaults.adConfig.slots).map((k) => [
            k,
            {
              ...defaults.adConfig.slots[k],
              ...(parsed.adConfig?.slots?.[k] || {}),
            },
          ])
        ),
        customUnits: Array.isArray(parsed.adConfig?.customUnits) ? parsed.adConfig.customUnits : [],
      },
      moreAppsConfig: sanitizeMoreAppsConfig(
        parsed.moreAppsConfig && Array.isArray(parsed.moreAppsConfig.items)
          ? {
              ...parsed.moreAppsConfig,
              items: parsed.moreAppsConfig.items.map((item) => {
                const rawLink = typeof item?.linkUrl === 'string' ? item.linkUrl.trim() : '';
                const baseOrigin = (parsed.siteConfig?.siteUrl || defaults.siteConfig.siteUrl || 'https://ilovetools.thardstudio.com').replace(/\/+$/, '');
                return rawLink.startsWith('/') && !rawLink.startsWith('//')
                  ? { ...item, linkUrl: `${baseOrigin}${rawLink}` }
                  : item;
              }),
            }
          : parsed.moreAppsConfig,
        defaults.moreAppsConfig
      ),
      toolOverrides: parsed.toolOverrides || {},
      shortLinks: Array.isArray(parsed.shortLinks) ? parsed.shortLinks : [],
      tempFiles: Array.isArray(parsed.tempFiles) ? parsed.tempFiles : [],
      pages: {
        about: sanitizeContentPage(parsed.pages?.about, defaults.pages.about),
        privacy: sanitizeContentPage(parsed.pages?.privacy, defaults.pages.privacy),
        terms: sanitizeContentPage(parsed.pages?.terms, defaults.pages.terms),
        cookies: sanitizeContentPage(parsed.pages?.cookies, defaults.pages.cookies),
      },
      stats: {
        totalVisits: parsed.stats?.totalVisits || 0,
        totalRuns: parsed.stats?.totalRuns || 0,
        totalFilesProcessed: parsed.stats?.totalFilesProcessed || 0,
        totalBytesIn: parsed.stats?.totalBytesIn || 0,
        totalBytesOut: parsed.stats?.totalBytesOut || 0,
        daily: parsed.stats?.daily || {},
        toolRuns: parsed.stats?.toolRuns || {},
        recentEvents: Array.isArray(parsed.stats?.recentEvents) ? parsed.stats.recentEvents : [],
        pageViews: parsed.stats?.pageViews || {},
        deviceStats: parsed.stats?.deviceStats || {},
        countryStats: parsed.stats?.countryStats || {},
        referrerStats: parsed.stats?.referrerStats || {},
        dailyAds: parsed.stats?.dailyAds || {},
        adImpressionsBySlot: parsed.stats?.adImpressionsBySlot || {},
        adClicksBySlot: parsed.stats?.adClicksBySlot || {},
      },
      adminAuth: {
        adminName: parsed.adminAuth?.adminName || null,
        passwordHash: parsed.adminAuth?.passwordHash || null,
        salt: parsed.adminAuth?.salt || null,
        securityKeyHash: parsed.adminAuth?.securityKeyHash || null,
        securityKeySalt: parsed.adminAuth?.securityKeySalt || null,
      },
    };
    if (needsSitemapPersist) {
      saveStore(hydrated);
    }
    return hydrated;
  } catch {
    return createDefaultStore();
  }
}

function saveStore(data: StoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, STORE_PATH);
}

function createStoreBackup(data: StoreData): string {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_BACKUP_PATH}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, STORE_BACKUP_PATH);
  return new Date().toISOString();
}

let store: StoreData = loadStore();
const qaFile = loadQaFile(QA_PATH);

// Signed in-memory Bearer tokens for admin sessions
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

function signAdminToken(): string {
  const payload = Buffer.from(
    JSON.stringify({ role: 'admin', exp: Date.now() + TOKEN_TTL_MS, nonce: crypto.randomBytes(8).toString('hex') }),
    'utf-8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token: string | undefined): boolean {
  if (!token || !token.includes('.')) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      role?: string;
      exp?: number;
    };
    return decoded.role === 'admin' && typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { hash: derived, salt: actualSalt };
}

function timingSafeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getAdminAuthMode(): 'env' | 'claimed' | 'unconfigured' {
  if (
    process.env.ADMIN_NAME?.trim() &&
    process.env.ADMIN_PASSCODE?.trim() &&
    process.env.ADMIN_SECURITY_KEY?.trim()
  ) {
    return 'env';
  }
  if (
    store.adminAuth.adminName &&
    store.adminAuth.passwordHash &&
    store.adminAuth.salt &&
    store.adminAuth.securityKeyHash &&
    store.adminAuth.securityKeySalt
  ) {
    return 'claimed';
  }
  return 'unconfigured';
}

function verifyAdminCredentials(adminName: string, password: string, securityKey: string): boolean {
  const mode = getAdminAuthMode();
  const cleanName = adminName.trim();
  if (mode === 'env') {
    const nameOk = timingSafeMatch(cleanName, process.env.ADMIN_NAME!.trim());
    const pwOk = timingSafeMatch(password, process.env.ADMIN_PASSCODE!.trim());
    const keyOk = timingSafeMatch(securityKey, process.env.ADMIN_SECURITY_KEY!.trim());
    return nameOk && pwOk && keyOk;
  }
  if (
    mode === 'claimed' &&
    store.adminAuth.adminName &&
    store.adminAuth.passwordHash &&
    store.adminAuth.salt &&
    store.adminAuth.securityKeyHash &&
    store.adminAuth.securityKeySalt
  ) {
    const nameOk = timingSafeMatch(cleanName.toLowerCase(), store.adminAuth.adminName.toLowerCase());
    const { hash: pwHash } = hashPassword(password, store.adminAuth.salt);
    const pwOk = timingSafeMatch(pwHash, store.adminAuth.passwordHash);
    const { hash: keyHash } = hashPassword(securityKey, store.adminAuth.securityKeySalt);
    const keyOk = timingSafeMatch(keyHash, store.adminAuth.securityKeyHash);
    return nameOk && pwOk && keyOk;
  }
  return false;
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : undefined;
  if (!verifyAdminToken(token)) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }
  next();
}

// Simple per-IP in-memory rate limiter
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= maxRequests) {
    return false;
  }
  bucket.count += 1;
  return true;
}

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

// SSRF & URL validation helpers
function isPrivateIp(ip: string): boolean {
  const normalized = ip.toLowerCase().trim();
  if (normalized === '::1' || normalized === '0:0:0:0:0:0:0:1' || normalized === '::') return true;
  if (normalized.startsWith('fc') || normalized.startsWith('fd') || normalized.startsWith('fe80:')) return true;
  if (normalized.startsWith('::ffff:')) {
    return isPrivateIp(normalized.slice(7));
  }
  const version = net.isIP(normalized);
  if (version === 4) {
    const octets = normalized.split('.').map(Number);
    if (octets.length !== 4 || octets.some((n) => Number.isNaN(n))) return true;
    const [a, b] = octets;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
  }
  return false;
}

async function validatePublicHttpUrl(raw: string): Promise<{ ok: true; url: URL } | { ok: false; error: string }> {
  let parsed: URL;
  try {
    parsed = new URL(raw.trim());
  } catch {
    return { ok: false, error: 'Please enter a valid URL starting with http:// or https://.' };
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, error: 'Only http:// and https:// URLs are allowed.' };
  }
  const host = parsed.hostname.toLowerCase();
  if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    return { ok: false, error: 'Local and internal network addresses are not allowed.' };
  }
  if (net.isIP(host) && isPrivateIp(host)) {
    return { ok: false, error: 'Private or reserved IP addresses are not allowed.' };
  }
  if (!net.isIP(host)) {
    try {
      const addresses = await dns.lookup(host, { all: true });
      if (addresses.length === 0) {
        return { ok: false, error: 'Could not resolve hostname.' };
      }
      for (const addr of addresses) {
        if (isPrivateIp(addr.address)) {
          return { ok: false, error: 'URL resolves to a private or restricted network address.' };
        }
      }
    } catch {
      return { ok: false, error: 'Could not resolve hostname.' };
    }
  }
  return { ok: true, url: parsed };
}

function isSafeHttpSyntaxOnly(raw: string): { ok: true; url: URL } | { ok: false; error: string } {
  let parsed: URL;
  try {
    parsed = new URL(raw.trim());
  } catch {
    return { ok: false, error: 'Please enter a valid URL starting with http:// or https://.' };
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, error: 'Only http:// and https:// URLs are allowed.' };
  }
  const host = parsed.hostname.toLowerCase();
  if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    return { ok: false, error: 'Local and internal addresses cannot be shortened.' };
  }
  if (net.isIP(host) && isPrivateIp(host)) {
    return { ok: false, error: 'Private IP addresses cannot be shortened.' };
  }
  if (!host.includes('.') && !net.isIP(host)) {
    return { ok: false, error: 'Please provide a fully qualified domain name.' };
  }
  return { ok: true, url: parsed };
}

const BLOCKED_SHORTEN_DOMAINS = ['bit.ly', 'tinyurl.com', 't.co', 'is.gd', 'v.gd'];

type ExternalShortenerProvider = 'isgd' | 'tinyurl' | 'vgd';
const EXTERNAL_PROVIDER_HOSTS: Record<ExternalShortenerProvider, string> = {
  isgd: 'is.gd',
  tinyurl: 'tinyurl.com',
  vgd: 'v.gd',
};

function validateExternalShortUrl(raw: string, provider: ExternalShortenerProvider): string | null {
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:') return null;
    if (parsed.hostname.toLowerCase() !== EXTERNAL_PROVIDER_HOSTS[provider]) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

async function shortenWithProvider(
  provider: ExternalShortenerProvider,
  targetUrl: string,
  alias?: string
): Promise<{ ok: true; shortUrl: string; code: string; provider: ExternalShortenerProvider } | { ok: false; error: string; definitive?: boolean }> {
  const timeout = AbortSignal.timeout(6000);
  try {
    if (provider === 'isgd' || provider === 'vgd') {
      const endpoint = provider === 'isgd' ? 'https://is.gd/create.php' : 'https://v.gd/create.php';
      const params = new URLSearchParams({ format: 'json', url: targetUrl });
      if (alias) params.set('shorturl', alias);
      const resp = await fetch(`${endpoint}?${params.toString()}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: timeout,
      });
      const text = await resp.text();
      let data: { shorturl?: string; errormessage?: string; errorcode?: number } = {};
      try {
        data = JSON.parse(text) as typeof data;
      } catch {
        return { ok: false, error: `${EXTERNAL_PROVIDER_HOSTS[provider]} returned an unexpected response.` };
      }
      if (data.errormessage) {
        const isAliasError = alias && /alias|short|already exists|invalid|characters|long|short/i.test(data.errormessage);
        return { ok: false, error: data.errormessage, definitive: Boolean(isAliasError) };
      }
      if (!resp.ok || !data.shorturl) {
        return { ok: false, error: `${EXTERNAL_PROVIDER_HOSTS[provider]} could not shorten that URL.` };
      }
      const verified = validateExternalShortUrl(data.shorturl, provider);
      if (!verified) {
        return { ok: false, error: `${EXTERNAL_PROVIDER_HOSTS[provider]} returned an invalid link.` };
      }
      const code = new URL(verified).pathname.replace(/^\/+/, '');
      return { ok: true, shortUrl: verified, code, provider };
    }

    // TinyURL plain-text endpoint (no custom alias without API token)
    const params = new URLSearchParams({ url: targetUrl });
    const resp = await fetch(`https://tinyurl.com/api-create.php?${params.toString()}`, {
      method: 'GET',
      signal: timeout,
    });
    const text = (await resp.text()).trim();
    if (!resp.ok || !text || text.toLowerCase() === 'error') {
      return { ok: false, error: 'tinyurl.com could not shorten that URL.' };
    }
    const verified = validateExternalShortUrl(text, 'tinyurl');
    if (!verified) {
      return { ok: false, error: 'tinyurl.com returned an invalid link.' };
    }
    const code = new URL(verified).pathname.replace(/^\/+/, '');
    return { ok: true, shortUrl: verified, code, provider: 'tinyurl' };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : `${EXTERNAL_PROVIDER_HOSTS[provider]} request failed.`,
    };
  }
}

function sanitizeColor(value: unknown, fallback: string): string {
  if (typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value.trim())) {
    return value.trim().toUpperCase();
  }
  return fallback;
}

function sanitizeOptionalUrl(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const u = new URL(trimmed);
    if (u.protocol === 'http:' || u.protocol === 'https:') {
      return u.toString();
    }
  } catch {
    return '';
  }
  return '';
}

function sanitizeSafeHref(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim().slice(0, 400);
  if (!trimmed || /[\u0000-\u001f\u007f\\]/.test(trimmed)) return '';
  try {
    const u = new URL(trimmed);
    if (u.protocol === 'http:' || u.protocol === 'https:') {
      return u.toString();
    }
  } catch {
    return '';
  }
  return '';
}

function sanitizeMoreAppIconUrl(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:')) {
    if (trimmed.length <= 350_000 && /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
      return trimmed;
    }
    if (trimmed.length <= 25_000 && /^data:image\/svg\+xml(;utf8|,|;base64,)/i.test(trimmed)) {
      let decoded = '';
      if (/^data:image\/svg\+xml;base64,/i.test(trimmed)) {
        try {
          decoded = Buffer.from(trimmed.split(',')[1] || '', 'base64').toString('utf-8');
        } catch {
          return '';
        }
      } else {
        try {
          decoded = decodeURIComponent(trimmed.slice(trimmed.indexOf(',') + 1));
        } catch {
          return '';
        }
      }
      if (/<script|foreignObject|javascript:|on[a-z]+\s*=/i.test(decoded)) {
        return '';
      }
      return trimmed;
    }
    return '';
  }
  if (trimmed.length > 800 || /[\u0000-\u001f\u007f\\]/.test(trimmed)) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const u = new URL(trimmed);
    if (u.protocol === 'http:' || u.protocol === 'https:') {
      return u.toString();
    }
  } catch {
    return '';
  }
  return '';
}

function sanitizeMoreAppsConfig(raw: unknown, fallback: MoreAppsConfig): MoreAppsConfig {
  if (!raw || typeof raw !== 'object') {
    return {
      ...fallback,
      items: fallback.items.map((item) => ({ ...item })).sort((a, b) => a.position - b.position),
    };
  }
  const input = raw as Partial<MoreAppsConfig>;
  const rawSeconds = Number(input.autoScrollSeconds);
  const autoScrollSeconds = Number.isFinite(rawSeconds)
    ? Math.max(5, Math.min(10, Math.round(rawSeconds)))
    : Math.max(5, Math.min(10, fallback.autoScrollSeconds || 6));

  const title =
    typeof input.title === 'string' && input.title.trim()
      ? input.title.trim().slice(0, 80)
      : fallback.title;
  const subtitle =
    typeof input.subtitle === 'string'
      ? input.subtitle.trim().slice(0, 200)
      : fallback.subtitle;

  const rawItems = Array.isArray(input.items) ? input.items : fallback.items;
  const seenIds = new Set<string>();
  const items: MoreAppItem[] = [];

  rawItems.slice(0, 40).forEach((entry, index) => {
    if (!entry || typeof entry !== 'object') return;
    const item = entry as Partial<MoreAppItem>;
    const name = typeof item.name === 'string' ? item.name.trim().slice(0, 60) : '';
    const iconUrl = sanitizeMoreAppIconUrl(item.iconUrl);
    const linkUrl = sanitizeSafeHref(item.linkUrl);
    if (!name || !iconUrl || !linkUrl) return;

    let id =
      typeof item.id === 'string' && /^[a-zA-Z0-9_-]{2,64}$/.test(item.id.trim())
        ? item.id.trim()
        : `app-${index + 1}-${crypto.randomBytes(3).toString('hex')}`;
    while (seenIds.has(id)) {
      id = `${id.slice(0, 54)}-${crypto.randomBytes(2).toString('hex')}`;
    }
    seenIds.add(id);

    const posNum = Number(item.position);
    const position = Number.isFinite(posNum) ? Math.max(1, Math.min(999, Math.round(posNum))) : index + 1;

    items.push({
      id,
      name,
      iconUrl,
      linkUrl,
      position,
      enabled: item.enabled !== false,
    });
  });

  items.sort((a, b) => a.position - b.position);

  return {
    enabled: input.enabled !== false,
    title,
    subtitle,
    autoScrollSeconds,
    showNames: input.showNames !== false,
    items,
  };
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function generateShortCode(): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  let code = '';
  const bytes = crypto.randomBytes(6);
  for (let i = 0; i < 6; i += 1) {
    code += alphabet[bytes[i] % alphabet.length];
  }
  return code;
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Lightweight gzip compression for compressible API, XML, HTML & text payloads
  app.use((req: Request, res: Response, next: NextFunction) => {
    const acceptEnc = String(req.headers['accept-encoding'] || '');
    if (!acceptEnc.includes('gzip') || req.method === 'HEAD') {
      next();
      return;
    }
    const origSend = res.send.bind(res);
    res.send = ((body?: unknown): Response => {
      if (res.headersSent || res.getHeader('Content-Encoding')) {
        return origSend(body);
      }
      const ctype = String(res.getHeader('Content-Type') || '').toLowerCase();
      const isCompressible =
        !ctype ||
        ctype.includes('text/') ||
        ctype.includes('application/json') ||
        ctype.includes('application/javascript') ||
        ctype.includes('application/xml') ||
        ctype.includes('image/svg+xml');
      if (!isCompressible) {
        return origSend(body);
      }
      const buf = Buffer.isBuffer(body)
        ? body
        : typeof body === 'string'
          ? Buffer.from(body, 'utf-8')
          : null;
      if (!buf || buf.length < 1024) {
        return origSend(body);
      }
      try {
        const gz = zlib.gzipSync(buf, { level: 6 });
        res.setHeader('Content-Encoding', 'gzip');
        res.setHeader('Vary', 'Accept-Encoding');
        res.removeHeader('Content-Length');
        return origSend(gz);
      } catch {
        return origSend(body);
      }
    }) as Response['send'];
    next();
  });

  // Basic security headers (no X-Frame-Options so preview iframe works cleanly)
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    next();
  });

  // Health & uptime check endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      status: 'healthy',
      uptimeSec: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  // Dynamic robots.txt
  app.get('/robots.txt', (_req: Request, res: Response) => {
    const base = getCanonicalBaseUrl();
    let body = (store.seoConfig.robotsTxt || DEFAULT_ROBOTS).trimEnd();
    if (!body.includes('/sitemap.xml')) {
      body += `\n\nSitemap: ${base}/sitemap.xml`;
    }
    if (!body.includes('/sitemap-index.xml')) {
      body += `\nSitemap: ${base}/sitemap-index.xml`;
    }
    res.set('Cache-Control', 'public, max-age=3600');
    res.type('text/plain; charset=utf-8').send(body);
  });

  // AI search & assistant discovery endpoints (public, auth-free)
  app.get(['/llms.txt', '/.well-known/llms.txt'], (_req: Request, res: Response) => {
    res.set('Cache-Control', 'public, max-age=3600');
    res.type('text/plain; charset=utf-8').send(buildLlmsTxt(store.siteConfig, store.seoConfig, store.toolOverrides));
  });

  app.get('/llms-full.txt', (_req: Request, res: Response) => {
    res.set('Cache-Control', 'public, max-age=3600');
    res.type('text/plain; charset=utf-8').send(buildLlmsFullTxt(store.siteConfig, store.seoConfig, store.toolOverrides));
  });

  app.get('/ai-index.json', (_req: Request, res: Response) => {
    res.set('Cache-Control', 'public, max-age=3600');
    res.json(buildAiIndexJson(store.siteConfig, store.seoConfig, store.toolOverrides));
  });

  // IndexNow verification file route: /<key>.txt
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.method !== 'GET') {
      next();
      return;
    }
    const activeKey = (store.seoConfig.indexNowKey || process.env.INDEXNOW_KEY || '').trim();
    if (activeKey && /^[a-zA-Z0-9-]{8,128}$/.test(activeKey) && req.path === `/${activeKey}.txt`) {
      res.type('text/plain').send(activeKey);
      return;
    }
    next();
  });

  // Automated XML sitemap generator (full sitemap + sitemapindex + split pages/tools/guides snapshots)
  const SITEMAPS_DIR = path.join(DATA_DIR, 'sitemaps');
  const ALLOWED_SITEMAP_FILES = new Set([
    'sitemap.xml',
    'sitemap-index.xml',
    'sitemap-pages.xml',
    'sitemap-tools.xml',
    'sitemap-guides.xml',
  ]);
  type SitemapTrigger = 'startup' | 'scheduled' | 'manual' | 'auto-change';

  interface SitemapGenResult {
    generatedAt: string;
    trigger: SitemapTrigger;
    totalIncluded: number;
    pagesCount: number;
    toolsCount: number;
    guidesCount: number;
    files: Array<{ name: string; path: string; bytes: number; urls: number }>;
  }

  let sitemapXmlCache: Record<string, string> = {};

  function getCanonicalBaseUrl(): string {
    return (
      store.seoConfig.canonicalBaseUrl ||
      store.siteConfig.siteUrl ||
      'https://ilovetools.thardstudio.com'
    ).replace(/\/+$/, '');
  }

  function sanitizeScheduleHours(raw: unknown): number {
    const n = Number(raw);
    if (n === 1 || n === 6 || n === 12 || n === 24) return n;
    return 6;
  }

  function generateAllSitemaps(trigger: SitemapTrigger, options: { persistStore?: boolean } = {}): SitemapGenResult {
    const base = getCanonicalBaseUrl();
    const today = todayKey();
    const entriesMap = buildDefaultSitemapEntries(
      store.toolOverrides,
      store.seoConfig.sitemapEntries,
      today
    );
    const allIncluded = Object.values(entriesMap).filter((entry) => entry.included !== false);
    const pageEntries = allIncluded.filter((e) => e.type === 'landing' || e.type === 'page');
    const toolEntries = allIncluded.filter((e) => e.type === 'tool');
    const guideEntries = allIncluded.filter((e) => e.type === 'guide');

    const newestDate = (items: SitemapEntryMeta[]): string => {
      let best = '';
      for (const item of items) {
        if (item.lastmod && item.lastmod > best) best = item.lastmod;
      }
      return best || today;
    };

    const xmlOpts = {
      ogImageUrl: sanitizeOptionalUrl(store.seoConfig.ogImageUrl) || '/og-image.jpg',
      brandName: store.siteConfig.brandName || 'iLoveTools',
    };

    const fullXml = buildSitemapXml(allIncluded, base, xmlOpts);
    const pagesXml = buildSitemapXml(pageEntries, base, xmlOpts);
    const toolsXml = buildSitemapXml(toolEntries, base, xmlOpts);
    const guidesXml = buildSitemapXml(guideEntries, base, xmlOpts);
    const indexXml = buildSitemapIndexXml(base, [
      { path: '/sitemap-pages.xml', lastmod: newestDate(pageEntries) },
      { path: '/sitemap-tools.xml', lastmod: newestDate(toolEntries) },
      { path: '/sitemap-guides.xml', lastmod: newestDate(guideEntries) },
    ]);

    const bundle: Record<string, { xml: string; urls: number }> = {
      'sitemap.xml': { xml: fullXml, urls: allIncluded.length },
      'sitemap-index.xml': { xml: indexXml, urls: 3 },
      'sitemap-pages.xml': { xml: pagesXml, urls: pageEntries.length },
      'sitemap-tools.xml': { xml: toolsXml, urls: toolEntries.length },
      'sitemap-guides.xml': { xml: guidesXml, urls: guideEntries.length },
    };

    try {
      fs.mkdirSync(SITEMAPS_DIR, { recursive: true });
      for (const [filename, item] of Object.entries(bundle)) {
        const target = path.resolve(SITEMAPS_DIR, filename);
        if (target.startsWith(`${SITEMAPS_DIR}${path.sep}`)) {
          fs.writeFileSync(target, item.xml, 'utf-8');
        }
      }
    } catch {
      // Keep in-memory XML cache serving even if disk is read-only
    }

    sitemapXmlCache = Object.fromEntries(Object.entries(bundle).map(([k, v]) => [k, v.xml]));

    const generatedAt = new Date().toISOString();
    store.seoConfig.sitemapEntries = entriesMap;
    store.seoConfig.sitemapToolPaths = toolEntries.map((e) => e.path);
    store.seoConfig.sitemapAutoRegenerate = store.seoConfig.sitemapAutoRegenerate !== false;
    store.seoConfig.sitemapScheduleHours = sanitizeScheduleHours(store.seoConfig.sitemapScheduleHours);
    store.seoConfig.sitemapLastGeneratedAt = generatedAt;
    store.seoConfig.sitemapLastTrigger = trigger;

    if (options.persistStore !== false) {
      saveStore(store);
    }

    return {
      generatedAt,
      trigger,
      totalIncluded: allIncluded.length,
      pagesCount: pageEntries.length,
      toolsCount: toolEntries.length,
      guidesCount: guideEntries.length,
      files: Object.entries(bundle).map(([name, item]) => ({
        name,
        path: `/${name}`,
        bytes: Buffer.byteLength(item.xml, 'utf-8'),
        urls: item.urls,
      })),
    };
  }

  function getSitemapXmlContent(filename: string): string {
    if (!sitemapXmlCache[filename]) {
      const diskPath = path.resolve(SITEMAPS_DIR, filename);
      if (diskPath.startsWith(`${SITEMAPS_DIR}${path.sep}`) && fs.existsSync(diskPath)) {
        try {
          sitemapXmlCache[filename] = fs.readFileSync(diskPath, 'utf-8');
        } catch {
          generateAllSitemaps('startup', { persistStore: false });
        }
      } else {
        generateAllSitemaps('startup', { persistStore: false });
      }
    }
    return sitemapXmlCache[filename] || '';
  }

  for (const filename of ALLOWED_SITEMAP_FILES) {
    app.get(`/${filename}`, (_req: Request, res: Response) => {
      const xml = getSitemapXmlContent(filename);
      res.set('Cache-Control', 'public, max-age=3600');
      if (store.seoConfig.sitemapLastGeneratedAt) {
        res.set('X-Sitemap-Generated-At', store.seoConfig.sitemapLastGeneratedAt);
      }
      res.type('application/xml; charset=utf-8').send(xml);
    });
  }

  // Short URL redirect route (short URLs are kept permanently and never auto-deleted)
  app.get('/s/:code', (req: Request, res: Response) => {
    const code = String(req.params.code || '').trim().toLowerCase();
    const found = store.shortLinks.find((item) => item.code === code && !item.disabled);
    if (!found) {
      res.status(404).type('text/plain').send('Short link not found or disabled.');
      return;
    }
    found.clicks += 1;
    found.lastClickedAt = new Date().toISOString();
    saveStore(store);
    res.redirect(302, found.targetUrl);
  });

  // Temporary file metadata & download endpoints (deleted after 24 hours)
  const safeTempFilePath = (storedName: string): string | null => {
    const base = path.basename(storedName || '');
    if (!base || base === '.' || base === '..') return null;
    const resolved = path.resolve(TEMP_UPLOADS_DIR, base);
    if (!resolved.startsWith(`${TEMP_UPLOADS_DIR}${path.sep}`)) return null;
    return resolved;
  };

  const removeTempFileFromDisk = (storedName: string): boolean => {
    const filePath = safeTempFilePath(storedName);
    if (!filePath) return false;
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        return true;
      }
    } catch {
      // ignore missing/locked files
    }
    return false;
  };

  const isExpiredTimestamp = (iso: string | undefined, cutoffMs: number): boolean => {
    const parsed = typeof iso === 'string' ? Date.parse(iso) : NaN;
    return !Number.isFinite(parsed) || parsed <= cutoffMs;
  };

  const findActiveTempFile = (rawId: string): TempFileRecord | null => {
    const id = rawId.trim();
    if (!/^[a-zA-Z0-9_-]{1,80}$/.test(id)) return null;
    const idx = store.tempFiles.findIndex((item) => item.id === id);
    if (idx === -1) return null;
    const entry = store.tempFiles[idx];
    const cutoff = Date.now() - RETENTION_MS;
    const diskPath = safeTempFilePath(entry.storedName);
    if (isExpiredTimestamp(entry.createdAt, cutoff) || !diskPath || !fs.existsSync(diskPath)) {
      removeTempFileFromDisk(entry.storedName);
      store.tempFiles.splice(idx, 1);
      saveStore(store);
      return null;
    }
    return entry;
  };

  app.get('/api/files/:id/meta', (req: Request, res: Response) => {
    const entry = findActiveTempFile(String(req.params.id || ''));
    if (!entry) {
      res.status(410).json({ error: 'This file has expired', expired: true });
      return;
    }
    res.json({
      id: entry.id,
      fileName: entry.fileName,
      mimeType: entry.mimeType,
      size: entry.size,
      createdAt: entry.createdAt,
      expiresAt: entry.expiresAt,
    });
  });

  app.get('/api/files/:id', (req: Request, res: Response) => {
    const entry = findActiveTempFile(String(req.params.id || ''));
    if (!entry) {
      res.status(410).json({ error: 'This file has expired', expired: true });
      return;
    }
    const diskPath = safeTempFilePath(entry.storedName);
    if (!diskPath || !fs.existsSync(diskPath)) {
      res.status(410).json({ error: 'This file has expired', expired: true });
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.download(diskPath, path.basename(entry.fileName || entry.storedName));
  });

  // Public site configuration (never returns secrets or heavy admin sitemap tables)
  app.get('/api/config', (_req: Request, res: Response) => {
    const { sitemapEntries: _omitEntries, sitemapToolPaths: _omitPaths, ...publicSeoConfig } = store.seoConfig;
    res.json({
      siteConfig: store.siteConfig,
      seoConfig: { ...publicSeoConfig, sitemapToolPaths: [] },
      adConfig: store.adConfig,
      moreAppsConfig: {
        ...store.moreAppsConfig,
        items: store.moreAppsConfig.items
          .filter((item) => item.enabled)
          .sort((a, b) => a.position - b.position),
      },
      toolOverrides: store.toolOverrides,
      pages: store.pages,
    });
  });

  // Real-origin iframe document for configured HTML/JS ad networks (prevents about:srcdoc null-origin blocking)
  app.get('/api/ad-frame/:unitId', (req: Request, res: Response) => {
    const unitId = String(req.params.unitId || '').trim();
    const variant = String(req.query.variant || '').trim();
    if (!store.adConfig.enabled || !unitId) {
      res.status(204).end();
      return;
    }
    const slotUnit = store.adConfig.slots[unitId];
    const customUnit = (store.adConfig.customUnits || []).find((u) => u.id === unitId);
    const unit = slotUnit || customUnit;
    if (!unit || !unit.enabled || unit.type !== 'html') {
      res.status(204).end();
      return;
    }
    const bannerFallback = store.adConfig.slots.home_banner?.customCode?.trim() || '';
    let htmlSnippet = '';
    if (slotUnit && variant === 'desktop' && slotUnit.desktopCode?.trim()) {
      htmlSnippet = slotUnit.desktopCode.trim();
    } else if (unit.customCode?.trim()) {
      htmlSnippet = unit.customCode.trim();
    } else if (slotUnit && slotUnit.id === 'tool_sidebar' && slotUnit.fallbackToBanner !== false && bannerFallback) {
      htmlSnippet = bannerFallback;
    } else if (slotUnit && variant === 'desktop' && slotUnit.fallbackToBanner !== false && bannerFallback) {
      htmlSnippet = bannerFallback;
    }

    if (!htmlSnippet) {
      res.status(204).end();
      return;
    }
    const safeFrameId = String(req.query.fid || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
    res.setHeader('Cache-Control', 'no-store');
    res.type('text/html; charset=utf-8').send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="referrer" content="no-referrer-when-downgrade" />
  <style>
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      background: transparent;
      text-align: center;
      overflow: hidden;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .ad-slot-inner {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      max-width: 100%;
      margin: 0 auto;
    }
    img, iframe {
      max-width: 100%;
      border: 0;
      display: block;
      margin: 0 auto;
    }
  </style>
</head>
<body>
  <div class="ad-slot-inner">${htmlSnippet}</div>
  ${
    safeFrameId
      ? `<script>
  (function(){
    var fid = ${JSON.stringify(safeFrameId)};
    var box = document.querySelector('.ad-slot-inner');
    function sendHeight(){
      if (!box) return;
      var h = Math.round(box.getBoundingClientRect().height);
      if (h >= 44 && h <= 600) {
        try { window.parent.postMessage({ type: 'ilovetools_ad_resize', frameId: fid, height: h }, window.location.origin); } catch(e){}
      }
    }
    window.addEventListener('load', sendHeight);
    if (typeof ResizeObserver !== 'undefined' && box) {
      new ResizeObserver(sendHeight).observe(box);
    }
    setTimeout(sendHeight, 400);
    setTimeout(sendHeight, 1400);
  })();
  </script>`
      : ''
  }
</body>
</html>`);
  });

  // Client runtime error telemetry endpoint
  app.post('/api/client-error', (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`client-error:${ip}`, 20, 60_000)) {
      res.status(429).json({ error: 'Rate limit exceeded.' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const message = typeof body.message === 'string' ? body.message.trim().slice(0, 300) : '';
    const errPath = typeof body.path === 'string' ? body.path.trim().slice(0, 140) : '/';
    const stack = typeof body.stack === 'string' ? body.stack.trim().slice(0, 800) : undefined;
    if (!message) {
      res.status(400).json({ error: 'Missing message.' });
      return;
    }
    if (
      message.includes('WebSocket closed without opened') ||
      (stack && stack.includes('/@vite/client'))
    ) {
      res.json({ ok: true, ignored: true });
      return;
    }
    appendErrorLog(qaFile, {
      source: 'client',
      level: 'error',
      message,
      path: errPath,
      stack,
    });
    saveQaFile(QA_PATH, qaFile);
    res.json({ ok: true });
  });

  // Public anonymized usage, pageview & ad telemetry
  app.post('/api/track', (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`track:${ip}`, 180, 60_000)) {
      res.status(429).json({ error: 'Rate limit exceeded.' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const type = typeof body.type === 'string' ? body.type : 'run';
    const day = todayKey();
    if (!store.stats.daily[day]) {
      store.stats.daily[day] = { runs: 0, visits: 0, bytesIn: 0, bytesOut: 0 };
    }
    if (!store.stats.dailyAds[day]) {
      store.stats.dailyAds[day] = { impressions: 0, clicks: 0, pageViews: 0, sessions: 0 };
    }

    if (type === 'visit') {
      store.stats.totalVisits += 1;
      store.stats.daily[day].visits += 1;
      store.stats.dailyAds[day].sessions += 1;
      saveStore(store);
      res.json({ ok: true });
      return;
    }

    if (type === 'pageview') {
      const pagePath = typeof body.path === 'string' && body.path.startsWith('/') ? body.path.slice(0, 120) : '/';
      if (pagePath === '/admin') {
        res.json({ ok: true });
        return;
      }
      const device =
        body.device === 'Mobile' || body.device === 'Tablet' || body.device === 'Desktop'
          ? body.device
          : 'Desktop';
      const referrer =
        typeof body.referrer === 'string' && body.referrer.trim()
          ? body.referrer.trim().replace(/[^a-zA-Z0-9.:_-]/g, '').slice(0, 60)
          : 'Direct';
      const countryRaw =
        req.headers['cf-ipcountry'] ||
        req.headers['x-vercel-ip-country'] ||
        req.headers['x-country-code'] ||
        'Unknown';
      const country = String(Array.isArray(countryRaw) ? countryRaw[0] : countryRaw).trim().slice(0, 12) || 'Unknown';

      store.stats.pageViews[pagePath] = (store.stats.pageViews[pagePath] || 0) + 1;
      store.stats.deviceStats[device] = (store.stats.deviceStats[device] || 0) + 1;
      store.stats.referrerStats[referrer] = (store.stats.referrerStats[referrer] || 0) + 1;
      store.stats.countryStats[country] = (store.stats.countryStats[country] || 0) + 1;
      store.stats.dailyAds[day].pageViews += 1;
      saveStore(store);
      res.json({ ok: true });
      return;
    }

    if (type === 'ad_impression' || type === 'ad_click') {
      const slotId = typeof body.slotId === 'string' ? body.slotId.replace(/[^a-z0-9_-]/gi, '').slice(0, 40) : 'unknown';
      if (type === 'ad_impression') {
        store.stats.dailyAds[day].impressions += 1;
        store.stats.adImpressionsBySlot[slotId] = (store.stats.adImpressionsBySlot[slotId] || 0) + 1;
      } else {
        store.stats.dailyAds[day].clicks += 1;
        store.stats.adClicksBySlot[slotId] = (store.stats.adClicksBySlot[slotId] || 0) + 1;
      }
      saveStore(store);
      res.json({ ok: true });
      return;
    }

    const toolId = typeof body.toolId === 'string' ? body.toolId.slice(0, 64).replace(/[^a-z0-9-]/gi, '') : '';
    const category = typeof body.category === 'string' ? body.category.slice(0, 32) : 'utility';
    const filesCount = Math.max(0, Math.min(200, Math.floor(Number(body.filesCount) || 1)));
    const bytesIn = Math.max(0, Math.min(5_000_000_000, Math.floor(Number(body.bytesIn) || 0)));
    const bytesOut = Math.max(0, Math.min(5_000_000_000, Math.floor(Number(body.bytesOut) || 0)));
    const status: 'ok' | 'error' = body.status === 'error' ? 'error' : 'ok';

    if (!toolId) {
      res.status(400).json({ error: 'Missing toolId.' });
      return;
    }

    store.stats.totalRuns += 1;
    store.stats.totalFilesProcessed += filesCount;
    store.stats.totalBytesIn += bytesIn;
    store.stats.totalBytesOut += bytesOut;
    store.stats.daily[day].runs += 1;
    store.stats.daily[day].bytesIn += bytesIn;
    store.stats.daily[day].bytesOut += bytesOut;

    if (!store.stats.toolRuns[toolId]) {
      store.stats.toolRuns[toolId] = {
        runs: 0,
        files: 0,
        bytesIn: 0,
        bytesOut: 0,
        lastUsedAt: new Date().toISOString(),
      };
    }
    store.stats.toolRuns[toolId].runs += 1;
    store.stats.toolRuns[toolId].files += filesCount;
    store.stats.toolRuns[toolId].bytesIn += bytesIn;
    store.stats.toolRuns[toolId].bytesOut += bytesOut;
    store.stats.toolRuns[toolId].lastUsedAt = new Date().toISOString();

    store.stats.recentEvents.unshift({
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      toolId,
      category,
      filesCount,
      bytesIn,
      bytesOut,
      status,
    });
    if (store.stats.recentEvents.length > 100) {
      store.stats.recentEvents = store.stats.recentEvents.slice(0, 100);
    }

    saveStore(store);
    res.json({ ok: true });
  });

  // Public URL shortener creation via live third-party services (rate limited & validated)
  app.post('/api/shortener', async (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`shorten:${ip}`, 20, 60_000)) {
      res.status(429).json({ error: 'Too many requests. Please wait a minute and try again.' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const rawUrl = typeof body.url === 'string' ? body.url.trim() : '';
    const customAlias = typeof body.alias === 'string' ? body.alias.trim() : '';
    const label = typeof body.label === 'string' ? body.label.trim().slice(0, 80) : '';
    const requestedProvider = typeof body.provider === 'string' ? body.provider.trim().toLowerCase() : 'auto';

    if (rawUrl.length === 0 || rawUrl.length > 2048) {
      res.status(400).json({ error: 'URL must be between 1 and 2,048 characters.' });
      return;
    }

    const check = isSafeHttpSyntaxOnly(rawUrl);
    if (!check.ok) {
      res.status(400).json({ error: check.error });
      return;
    }
    const hostname = check.url.hostname.toLowerCase();
    if (BLOCKED_SHORTEN_DOMAINS.includes(hostname)) {
      res.status(400).json({ error: 'Shortening already-shortened URLs is blocked to prevent abuse.' });
      return;
    }
    // Reject loopback/private IP targets before calling public providers
    const publicCheck = await validatePublicHttpUrl(check.url.toString());
    if (!publicCheck.ok) {
      res.status(400).json({ error: publicCheck.error });
      return;
    }

    if (customAlias) {
      if (!/^[a-zA-Z0-9_]{5,30}$/.test(customAlias)) {
        res.status(400).json({
          error: 'Custom alias must be 5–30 letters, numbers, or underscores (required by is.gd and v.gd).',
        });
        return;
      }
      if (requestedProvider === 'tinyurl') {
        res.status(400).json({
          error: 'TinyURL does not support custom aliases on the free endpoint. Choose is.gd, v.gd, or Auto.',
        });
        return;
      }
    }

    const providerOrder: ExternalShortenerProvider[] =
      requestedProvider === 'isgd'
        ? ['isgd']
        : requestedProvider === 'tinyurl'
          ? ['tinyurl']
          : requestedProvider === 'vgd'
            ? ['vgd']
            : customAlias
              ? ['isgd', 'vgd']
              : ['isgd', 'tinyurl', 'vgd'];

    let result: { ok: true; shortUrl: string; code: string; provider: ExternalShortenerProvider } | null = null;
    let lastError = 'All shortening services are currently unavailable. Please try again.';

    for (const p of providerOrder) {
      const attempt = await shortenWithProvider(p, publicCheck.url.toString(), customAlias || undefined);
      if (attempt.ok) {
        result = attempt;
        break;
      }
      lastError = attempt.error;
      if (attempt.definitive && requestedProvider !== 'auto') {
        break;
      }
    }

    if (!result) {
      res.status(502).json({ error: lastError });
      return;
    }

    const link: ShortLink = {
      code: result.code,
      targetUrl: publicCheck.url.toString(),
      label,
      createdAt: new Date().toISOString(),
      clicks: 0,
      lastClickedAt: null,
      disabled: false,
      provider: result.provider,
      externalUrl: result.shortUrl,
    };
    store.shortLinks.unshift(link);
    if (store.shortLinks.length > 1000) {
      store.shortLinks = store.shortLinks.slice(0, 1000);
    }
    saveStore(store);

    res.status(201).json({
      ...link,
      shortUrl: result.shortUrl,
    });
  });

  app.get('/api/shortener/:code', (req: Request, res: Response) => {
    const code = String(req.params.code || '').trim();
    const found = store.shortLinks.find(
      (item) => item.code.toLowerCase() === code.toLowerCase() || (item.externalUrl && item.externalUrl.toLowerCase().endsWith(`/${code.toLowerCase()}`))
    );
    if (!found) {
      res.status(404).json({ error: 'Short link not found in recent records.' });
      return;
    }
    const origin = `${req.protocol}://${req.get('host')}`;
    res.json({
      ...found,
      shortUrl: found.externalUrl || `${origin}/s/${found.code}`,
    });
  });

  // Safe SSRF-hardened Redirect Checker
  app.post('/api/redirect-check', async (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`redirect:${ip}`, 15, 60_000)) {
      res.status(429).json({ error: 'Too many requests. Please wait a minute and try again.' });
      return;
    }
    const rawUrl = typeof (req.body as Record<string, unknown>)?.url === 'string' ? String((req.body as Record<string, unknown>).url).trim() : '';
    const initialCheck = await validatePublicHttpUrl(rawUrl);
    if (!initialCheck.ok) {
      res.status(400).json({ error: initialCheck.error });
      return;
    }

    const hops: Array<{ url: string; status: number; statusText: string; location: string | null }> = [];
    let current = initialCheck.url.toString();

    for (let i = 0; i < 8; i += 1) {
      const hopCheck = await validatePublicHttpUrl(current);
      if (!hopCheck.ok) {
        hops.push({
          url: current,
          status: 0,
          statusText: hopCheck.error,
          location: null,
        });
        break;
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      try {
        const resp = await fetch(hopCheck.url.toString(), {
          method: 'HEAD',
          redirect: 'manual',
          signal: controller.signal,
          headers: { 'User-Agent': 'iLoveTools-RedirectChecker/1.0' },
        });
        clearTimeout(timer);
        const location = resp.headers.get('location');
        hops.push({
          url: hopCheck.url.toString(),
          status: resp.status,
          statusText: resp.statusText || 'OK',
          location,
        });
        if (resp.status >= 300 && resp.status < 400 && location) {
          current = new URL(location, hopCheck.url).toString();
        } else {
          break;
        }
      } catch (err) {
        clearTimeout(timer);
        hops.push({
          url: hopCheck.url.toString(),
          status: 0,
          statusText: err instanceof Error && err.name === 'AbortError' ? 'Timed out' : 'Connection failed',
          location: null,
        });
        break;
      }
    }

    res.json({
      initialUrl: initialCheck.url.toString(),
      finalUrl: hops.length > 0 ? hops[hops.length - 1].url : initialCheck.url.toString(),
      hopCount: Math.max(0, hops.length - 1),
      hops,
    });
  });

  // Admin auth status
  app.get('/api/admin/status', (req: Request, res: Response) => {
    const auth = req.headers.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : undefined;
    res.json({
      mode: getAdminAuthMode(),
      authenticated: verifyAdminToken(token),
    });
  });

  // First-run admin claim (locks automatically once claimed or when env vars are set)
  app.post('/api/admin/setup', (req: Request, res: Response) => {
    if (getAdminAuthMode() !== 'unconfigured') {
      res.status(403).json({ error: 'Admin account is already configured.' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const adminName = typeof body.adminName === 'string' ? body.adminName.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const securityKey = typeof body.securityKey === 'string' ? body.securityKey.trim() : '';

    if (adminName.length < 2 || adminName.length > 48) {
      res.status(400).json({ error: 'Admin name must be between 2 and 48 characters.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }
    if (securityKey.length < 6) {
      res.status(400).json({ error: 'Security key must be at least 6 characters long.' });
      return;
    }

    const pw = hashPassword(password);
    const key = hashPassword(securityKey);
    store.adminAuth = {
      adminName,
      passwordHash: pw.hash,
      salt: pw.salt,
      securityKeyHash: key.hash,
      securityKeySalt: key.salt,
    };
    saveStore(store);
    const token = signAdminToken();
    res.json({ ok: true, token, adminName });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`admin-login:${ip}`, 10, 60_000)) {
      res.status(429).json({ error: 'Too many login attempts. Please wait a minute.' });
      return;
    }
    const mode = getAdminAuthMode();
    if (mode === 'unconfigured') {
      res.status(400).json({ error: 'Admin account has not been created yet.' });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const adminName = typeof body.adminName === 'string' ? body.adminName : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const securityKey = typeof body.securityKey === 'string' ? body.securityKey.trim() : '';

    if (!adminName.trim() || !password || securityKey.length < 6) {
      res.status(400).json({ error: 'Enter your admin name, password, and security key (min 6 characters).' });
      return;
    }
    if (!verifyAdminCredentials(adminName, password, securityKey)) {
      res.status(401).json({ error: 'Invalid admin name, password, or security key.' });
      return;
    }
    res.json({ ok: true, token: signAdminToken(), adminName: adminName.trim() });
  });

  app.post('/api/admin/logout', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // Protected admin dashboard payload
  app.get('/api/admin/dashboard', requireAdmin, (_req: Request, res: Response) => {
    res.json({
      authMode: getAdminAuthMode(),
      adminName: getAdminAuthMode() === 'env' ? process.env.ADMIN_NAME!.trim() : store.adminAuth.adminName || '',
      siteConfig: store.siteConfig,
      seoConfig: store.seoConfig,
      adConfig: store.adConfig,
      moreAppsConfig: store.moreAppsConfig,
      toolOverrides: store.toolOverrides,
      shortLinks: store.shortLinks,
      pages: store.pages,
      stats: store.stats,
    });
  });

  app.put('/api/admin/pages/:key', requireAdmin, (req: Request, res: Response) => {
    const rawKey = String(req.params.key || '').trim();
    if (!CONTENT_PAGE_KEYS.includes(rawKey as ContentPageKey)) {
      res.status(400).json({ error: 'Invalid page key.' });
      return;
    }
    const key = rawKey as ContentPageKey;
    const body = (req.body || {}) as Partial<ContentPageData>;
    const current = store.pages[key] || createDefaultPages()[key];
    store.pages[key] = sanitizeContentPage(body, current);
    const routeByKey: Record<ContentPageKey, string> = {
      about: '/about',
      privacy: '/privacy-policy',
      terms: '/terms-of-service',
      cookies: '/cookie-policy',
    };
    const mappedPath = routeByKey[key];
    if (store.seoConfig.sitemapEntries?.[mappedPath]) {
      store.seoConfig.sitemapEntries[mappedPath] = {
        ...store.seoConfig.sitemapEntries[mappedPath],
        lastmod: todayKey(),
      };
    }
    saveStore(store);
    res.json({ ok: true, key, page: store.pages[key], pages: store.pages });
  });

  app.post('/api/admin/pages/:key/reset', requireAdmin, (req: Request, res: Response) => {
    const rawKey = String(req.params.key || '').trim();
    if (!CONTENT_PAGE_KEYS.includes(rawKey as ContentPageKey)) {
      res.status(400).json({ error: 'Invalid page key.' });
      return;
    }
    const key = rawKey as ContentPageKey;
    const fresh = createDefaultPages()[key];
    store.pages[key] = fresh;
    const routeByKey: Record<ContentPageKey, string> = {
      about: '/about',
      privacy: '/privacy-policy',
      terms: '/terms-of-service',
      cookies: '/cookie-policy',
    };
    const mappedPath = routeByKey[key];
    if (store.seoConfig.sitemapEntries?.[mappedPath]) {
      store.seoConfig.sitemapEntries[mappedPath] = {
        ...store.seoConfig.sitemapEntries[mappedPath],
        lastmod: todayKey(),
      };
    }
    saveStore(store);
    res.json({ ok: true, key, page: fresh, pages: store.pages });
  });

  app.put('/api/admin/site-config', requireAdmin, (req: Request, res: Response) => {
    const body = (req.body || {}) as Partial<SiteConfig>;
    const cur = store.siteConfig;
    const incomingLayout = body.toolLayout;
    const curLayout = cur.toolLayout;
    const nextToolLayout =
      incomingLayout && typeof incomingLayout === 'object'
        ? normalizeToolLayout(incomingLayout)
        : curLayout;

    store.siteConfig = {
      brandName: typeof body.brandName === 'string' && body.brandName.trim() ? body.brandName.trim().slice(0, 40) : cur.brandName,
      tagline: typeof body.tagline === 'string' ? body.tagline.trim().slice(0, 120) : cur.tagline,
      heroBadge: typeof body.heroBadge === 'string' ? body.heroBadge.trim().slice(0, 50) : cur.heroBadge,
      heroTitle: typeof body.heroTitle === 'string' && body.heroTitle.trim() ? body.heroTitle.trim().slice(0, 120) : cur.heroTitle,
      heroSubtitle: typeof body.heroSubtitle === 'string' ? body.heroSubtitle.trim().slice(0, 320) : cur.heroSubtitle,
      parentBrand: typeof body.parentBrand === 'string' ? body.parentBrand.trim().slice(0, 60) : cur.parentBrand,
      parentUrl: sanitizeOptionalUrl(body.parentUrl) || cur.parentUrl,
      siteUrl: sanitizeOptionalUrl(body.siteUrl) || cur.siteUrl,
      accentColor: sanitizeColor(body.accentColor, cur.accentColor),
      defaultTheme: body.defaultTheme === 'dark' ? 'dark' : 'light',
      footerCopyright: typeof body.footerCopyright === 'string' ? body.footerCopyright.trim().slice(0, 160) : cur.footerCopyright,
      contactEmail: typeof body.contactEmail === 'string' ? body.contactEmail.trim().slice(0, 120) : cur.contactEmail,
      announcementEnabled: Boolean(body.announcementEnabled),
      announcementText: typeof body.announcementText === 'string' ? body.announcementText.trim().slice(0, 180) : cur.announcementText,
      announcementUrl: sanitizeOptionalUrl(body.announcementUrl),
      maintenanceMode: Boolean(body.maintenanceMode),
      maintenanceMessage: typeof body.maintenanceMessage === 'string' ? body.maintenanceMessage.trim().slice(0, 260) : cur.maintenanceMessage,
      ...(nextToolLayout ? { toolLayout: nextToolLayout } : {}),
    };
    saveStore(store);
    res.json({ ok: true, siteConfig: store.siteConfig });
  });

  app.put('/api/admin/seo-config', requireAdmin, (req: Request, res: Response) => {
    const body = (req.body || {}) as Partial<SeoConfig>;
    const cur = store.seoConfig;
    const sanitizedEntries =
      body.sitemapEntries && typeof body.sitemapEntries === 'object'
        ? buildDefaultSitemapEntries(store.toolOverrides, body.sitemapEntries, todayKey())
        : buildDefaultSitemapEntries(store.toolOverrides, cur.sitemapEntries, todayKey());
    const derivedToolPaths = Object.values(sanitizedEntries)
      .filter((entry) => entry.type === 'tool' && entry.included)
      .map((entry) => entry.path);
    store.seoConfig = {
      titleTemplate: typeof body.titleTemplate === 'string' ? body.titleTemplate.trim().slice(0, 80) : cur.titleTemplate,
      defaultTitle: typeof body.defaultTitle === 'string' && body.defaultTitle.trim() ? body.defaultTitle.trim().slice(0, 90) : cur.defaultTitle,
      defaultDescription: typeof body.defaultDescription === 'string' ? body.defaultDescription.trim().slice(0, 220) : cur.defaultDescription,
      defaultKeywords: typeof body.defaultKeywords === 'string' ? body.defaultKeywords.trim().slice(0, 400) : cur.defaultKeywords || '',
      canonicalBaseUrl: sanitizeOptionalUrl(body.canonicalBaseUrl) || cur.canonicalBaseUrl,
      ogImageUrl: sanitizeOptionalUrl(body.ogImageUrl),
      twitterHandle: typeof body.twitterHandle === 'string' ? body.twitterHandle.trim().replace(/[^a-zA-Z0-9_@]/g, '').slice(0, 40) : cur.twitterHandle || '',
      siteLocale: typeof body.siteLocale === 'string' && /^[a-z]{2}_[A-Z]{2}$/.test(body.siteLocale.trim()) ? body.siteLocale.trim() : cur.siteLocale || 'en_US',
      organizationSchemaEnabled: body.organizationSchemaEnabled !== false,
      websiteSchemaEnabled: body.websiteSchemaEnabled !== false,
      webAppSchemaEnabled: body.webAppSchemaEnabled !== false,
      googleVerification: typeof body.googleVerification === 'string' ? body.googleVerification.trim().slice(0, 120) : cur.googleVerification,
      bingVerification: typeof body.bingVerification === 'string' ? body.bingVerification.trim().slice(0, 120) : cur.bingVerification,
      yandexVerification: typeof body.yandexVerification === 'string' ? body.yandexVerification.trim().slice(0, 120) : cur.yandexVerification || '',
      ga4MeasurementId:
        typeof body.ga4MeasurementId === 'string'
          ? body.ga4MeasurementId.trim().replace(/[^a-zA-Z0-9-]/g, '').slice(0, 24)
          : cur.ga4MeasurementId || '',
      indexNowKey:
        typeof body.indexNowKey === 'string'
          ? body.indexNowKey.trim().replace(/[^a-zA-Z0-9-]/g, '').slice(0, 128)
          : cur.indexNowKey || '',
      redirects: Array.isArray(body.redirects)
        ? body.redirects
            .slice(0, 100)
            .filter(
              (r): r is SeoRedirect =>
                Boolean(r && typeof r === 'object' && typeof r.from === 'string' && typeof r.to === 'string')
            )
            .map((r) => ({
              from: r.from.trim().startsWith('/') ? r.from.trim().slice(0, 160) : `/${r.from.trim().slice(0, 159)}`,
              to: r.to.trim().startsWith('/') ? r.to.trim().slice(0, 160) : `/${r.to.trim().slice(0, 159)}`,
              code: (r.code === 302 ? 302 : 301) as 301 | 302,
            }))
        : cur.redirects || [],
      robotsTxt: typeof body.robotsTxt === 'string' ? body.robotsTxt.slice(0, 4000) : cur.robotsTxt,
      sitemapToolPaths: derivedToolPaths,
      sitemapEntries: sanitizedEntries,
      sitemapAutoRegenerate:
        typeof body.sitemapAutoRegenerate === 'boolean'
          ? body.sitemapAutoRegenerate
          : cur.sitemapAutoRegenerate !== false,
      sitemapScheduleHours:
        body.sitemapScheduleHours !== undefined
          ? sanitizeScheduleHours(body.sitemapScheduleHours)
          : sanitizeScheduleHours(cur.sitemapScheduleHours),
      sitemapLastGeneratedAt: cur.sitemapLastGeneratedAt,
      sitemapLastTrigger: cur.sitemapLastTrigger,
    };
    generateAllSitemaps('auto-change', { persistStore: true });
    res.json({ ok: true, seoConfig: store.seoConfig });
  });

  // Admin sitemap generator status + raw XML preview
  app.get('/api/admin/seo/sitemap-status', requireAdmin, (req: Request, res: Response) => {
    const scheduleHours = sanitizeScheduleHours(store.seoConfig.sitemapScheduleHours);
    const autoRegenerate = store.seoConfig.sitemapAutoRegenerate !== false;
    const lastGeneratedAt = store.seoConfig.sitemapLastGeneratedAt || '';
    const lastMs = lastGeneratedAt ? Date.parse(lastGeneratedAt) : NaN;
    const nextScheduledAt =
      autoRegenerate && Number.isFinite(lastMs)
        ? new Date(lastMs + scheduleHours * 3600_000).toISOString()
        : null;

    const files = Array.from(ALLOWED_SITEMAP_FILES).map((name) => {
      const xml = getSitemapXmlContent(name);
      const urlMatches =
        name === 'sitemap-index.xml'
          ? (xml.match(/<sitemap>/g) || []).length
          : (xml.match(/<url>/g) || []).length;
      return {
        name,
        path: `/${name}`,
        bytes: Buffer.byteLength(xml, 'utf-8'),
        urls: urlMatches,
      };
    });

    const previewFile = typeof req.query.preview === 'string' ? req.query.preview.trim() : '';
    const previewXml = ALLOWED_SITEMAP_FILES.has(previewFile)
      ? getSitemapXmlContent(previewFile)
      : undefined;

    res.json({
      ok: true,
      autoRegenerate,
      scheduleHours,
      lastGeneratedAt,
      lastTrigger: store.seoConfig.sitemapLastTrigger || 'startup',
      nextScheduledAt,
      files,
      ...(previewXml !== undefined ? { previewFile, previewXml } : {}),
    });
  });

  // Sync & regenerate all XML sitemap files (lastmod, priority, split sitemaps & sitemap-index.xml)
  app.post('/api/admin/seo/sync-sitemap', requireAdmin, (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      touchLastmod?: boolean;
      resetDefaults?: boolean;
      autoRegenerate?: boolean;
      scheduleHours?: number;
    };
    const touchLastmod = Boolean(body.touchLastmod);
    const resetDefaults = Boolean(body.resetDefaults);
    if (typeof body.autoRegenerate === 'boolean') {
      store.seoConfig.sitemapAutoRegenerate = body.autoRegenerate;
    }
    if (body.scheduleHours !== undefined) {
      store.seoConfig.sitemapScheduleHours = sanitizeScheduleHours(body.scheduleHours);
    }
    const entries = buildDefaultSitemapEntries(
      store.toolOverrides,
      store.seoConfig.sitemapEntries,
      todayKey(),
      { touchLastmod, resetDefaults }
    );
    store.seoConfig.sitemapEntries = entries;
    const result = generateAllSitemaps('manual', { persistStore: true });
    res.json({
      ok: true,
      count: result.totalIncluded,
      toolCount: result.toolsCount,
      pagesCount: result.pagesCount,
      guidesCount: result.guidesCount,
      generatedAt: result.generatedAt,
      trigger: result.trigger,
      files: result.files,
      autoRegenerate: store.seoConfig.sitemapAutoRegenerate !== false,
      scheduleHours: sanitizeScheduleHours(store.seoConfig.sitemapScheduleHours),
      sitemapToolPaths: store.seoConfig.sitemapToolPaths,
      sitemapEntries: store.seoConfig.sitemapEntries,
    });
  });

  // Submit URLs to IndexNow (SSRF-safe: strictly targets api.indexnow.org and validates canonical origin)
  app.post('/api/admin/seo/indexnow', requireAdmin, async (req: Request, res: Response) => {
    const activeKey = (store.seoConfig.indexNowKey || process.env.INDEXNOW_KEY || '').trim();
    if (!activeKey || !/^[a-zA-Z0-9-]{8,128}$/.test(activeKey)) {
      res.status(400).json({ error: 'Configure an IndexNow key (8–128 alphanumeric/hyphen chars) first.' });
      return;
    }
    const base = (store.seoConfig.canonicalBaseUrl || store.siteConfig.siteUrl || '').replace(/\/+$/, '');
    let hostUrl: URL;
    try {
      hostUrl = new URL(base);
    } catch {
      res.status(400).json({ error: 'Invalid canonicalBaseUrl configured.' });
      return;
    }
    const rawPaths = Array.isArray((req.body as { paths?: unknown[] })?.paths)
      ? ((req.body as { paths?: unknown[] }).paths as unknown[]).filter((p): p is string => typeof p === 'string')
      : ['/'];

    const urlList = rawPaths
      .slice(0, 50)
      .map((p) => {
        const clean = p.startsWith('/') ? p : `/${p}`;
        return `${hostUrl.origin}${clean}`;
      });

    try {
      const resp = await fetch('https://api.indexnow.org/indexnow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({
          host: hostUrl.hostname,
          key: activeKey,
          keyLocation: `${hostUrl.origin}/${activeKey}.txt`,
          urlList,
        }),
        signal: AbortSignal.timeout(7000),
      });
      res.json({
        ok: resp.ok,
        status: resp.status,
        submittedCount: urlList.length,
        keyLocation: `${hostUrl.origin}/${activeKey}.txt`,
        message: resp.ok
          ? `Submitted ${urlList.length} URL(s) to IndexNow (HTTP ${resp.status}).`
          : `IndexNow responded with HTTP ${resp.status}. Ensure your domain serves /${activeKey}.txt publicly.`,
      });
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'IndexNow request failed.' });
    }
  });

  // Server-side AI SEO recommendations (protected, powered by Gemini Interactions API)
  app.post('/api/admin/seo-recommendations', requireAdmin, async (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`admin-seo-ai:${ip}`, 15, 60_000)) {
      res.status(429).json({ error: 'Too many AI analysis requests. Please wait a minute.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Add GEMINI_API_KEY in Settings → Secrets to enable AI SEO recommendations.',
      });
      return;
    }

    const body = (req.body || {}) as {
      scope?: string;
      targetName?: string;
      targetPath?: string;
      currentTitle?: string;
      currentDescription?: string;
      currentKeywords?: string;
      focusTopic?: string;
    };

    const scope = body.scope === 'tool' ? 'tool' : 'site';
    const targetName = typeof body.targetName === 'string' ? body.targetName.trim().slice(0, 100) : store.siteConfig.brandName;
    const targetPath = typeof body.targetPath === 'string' ? body.targetPath.trim().slice(0, 120) : '/';
    const currentTitle = typeof body.currentTitle === 'string' ? body.currentTitle.trim().slice(0, 160) : store.seoConfig.defaultTitle;
    const currentDescription = typeof body.currentDescription === 'string' ? body.currentDescription.trim().slice(0, 400) : store.seoConfig.defaultDescription;
    const currentKeywords = typeof body.currentKeywords === 'string' ? body.currentKeywords.trim().slice(0, 400) : store.seoConfig.defaultKeywords || '';
    const focusTopic = typeof body.focusTopic === 'string' ? body.focusTopic.trim().slice(0, 160) : '';

    const prompt = [
      `Audit and generate actionable SEO recommendations for a free, no-signup online utility platform called "${store.siteConfig.brandName}" (by ${store.siteConfig.parentBrand}, URL: ${store.seoConfig.canonicalBaseUrl}).`,
      `Scope: ${scope === 'tool' ? `Individual tool page "${targetName}" (${targetPath})` : 'Homepage / site-wide SEO'}.`,
      `Current Title (${currentTitle.length} chars): "${currentTitle}"`,
      `Current Meta Description (${currentDescription.length} chars): "${currentDescription}"`,
      `Current Keywords: "${currentKeywords || '(none set)'}"`,
      focusTopic ? `Target focus keyword / audience: "${focusTopic}"` : 'Target focus keyword / audience: general organic search traffic for free online tools.',
      `Schema flags enabled: Organization=${store.seoConfig.organizationSchemaEnabled}, WebSite=${store.seoConfig.websiteSchemaEnabled}, WebApplication=${store.seoConfig.webAppSchemaEnabled !== false}, OpenGraphImage=${Boolean(store.seoConfig.ogImageUrl)}.`,
      `Indexed tool pages in sitemap: ${store.seoConfig.sitemapToolPaths.length}.`,
      `Requirements:`,
      `- Provide an honest score from 0 to 100 based on title length (30-60 ideal), description length (120-160 ideal), keyword targeting, CTR appeal, and structured data completeness.`,
      `- Write suggestedTitle strictly between 30 and 60 characters.`,
      `- Write suggestedDescription strictly between 120 and 160 characters with a natural call to action.`,
      `- Return 6 to 10 high-intent suggestedKeywords.`,
      `- Return 4 to 6 concrete quickWins ordered by priority.`,
      `- Return 3 FAQ question/answer pairs suitable for FAQ rich snippets.`,
      `- Return 3 concise internalLinkTips.`,
    ].join('\n');

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction:
          'You are a senior technical SEO strategist. Return only valid structured JSON matching the requested schema. Do not invent traffic statistics or fake metrics.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              score: { type: 'integer', description: 'SEO readiness score from 0 to 100.' },
              summary: { type: 'string', description: 'Concise 1-2 sentence audit summary.' },
              suggestedTitle: { type: 'string', description: 'Optimized page title (30-60 chars).' },
              suggestedDescription: { type: 'string', description: 'Optimized meta description (120-160 chars).' },
              suggestedKeywords: {
                type: 'array',
                items: { type: 'string' },
                description: '6-10 high-intent SEO keywords.',
              },
              titleTemplate: { type: 'string', description: 'Recommended title template containing %s.' },
              quickWins: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    priority: { type: 'string', description: 'high, medium, or low' },
                    area: { type: 'string', description: 'e.g. Metadata, Schema, Performance, Content' },
                    title: { type: 'string' },
                    action: { type: 'string' },
                  },
                  required: ['priority', 'area', 'title', 'action'],
                },
              },
              faqIdeas: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    question: { type: 'string' },
                    answer: { type: 'string' },
                  },
                  required: ['question', 'answer'],
                },
              },
              internalLinkTips: {
                type: 'array',
                items: { type: 'string' },
              },
            },
            required: [
              'score',
              'summary',
              'suggestedTitle',
              'suggestedDescription',
              'suggestedKeywords',
              'titleTemplate',
              'quickWins',
              'faqIdeas',
              'internalLinkTips',
            ],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'The AI model returned an empty response. Please try again.' });
        return;
      }
      const recommendation = JSON.parse(rawText);
      res.json({ ok: true, recommendation });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to generate AI SEO recommendations.';
      if (/403|PERMISSION_DENIED|API_KEY_INVALID/i.test(msg)) {
        res.status(403).json({
          error: 'The configured Gemini API key was rejected. Check GEMINI_API_KEY in Settings → Secrets.',
        });
        return;
      }
      if (/429|RESOURCE_EXHAUSTED/i.test(msg)) {
        res.status(429).json({
          error: 'Gemini API rate limit or quota reached. Please wait briefly or review your key quota in Settings → Secrets.',
        });
        return;
      }
      res.status(502).json({ error: msg });
    }
  });

  app.put('/api/admin/ad-config', requireAdmin, (req: Request, res: Response) => {
    const body = (req.body || {}) as Partial<AdConfig>;
    const cur = store.adConfig;
    const validPlacements = new Set(['home_banner', 'tool_top', 'tool_bottom', 'tool_sidebar', 'mobile_inline']);
    const validType = (v: unknown): AdUnitType => (v === 'html' || v === 'image' ? v : 'adsense');

    const nextSlots: Record<string, AdSlotConfig> = { ...cur.slots };
    if (body.slots && typeof body.slots === 'object') {
      for (const key of Object.keys(cur.slots)) {
        const incoming = body.slots[key];
        if (incoming && typeof incoming === 'object') {
          nextSlots[key] = {
            ...cur.slots[key],
            enabled: Boolean(incoming.enabled),
            type: validType(incoming.type),
            adSlotId: typeof incoming.adSlotId === 'string' ? incoming.adSlotId.replace(/[^0-9]/g, '').slice(0, 24) : '',
            customCode: typeof incoming.customCode === 'string' ? incoming.customCode.slice(0, 25000) : '',
            desktopCode: typeof incoming.desktopCode === 'string' ? incoming.desktopCode.slice(0, 25000) : '',
            desktopMinHeight: Math.max(40, Math.min(800, Math.floor(Number(incoming.desktopMinHeight) || cur.slots[key].desktopMinHeight || 90))),
            fallbackToBanner: incoming.fallbackToBanner !== false,
            imageUrl: sanitizeOptionalUrl(incoming.imageUrl),
            linkUrl: sanitizeOptionalUrl(incoming.linkUrl),
            imageAlt: typeof incoming.imageAlt === 'string' ? incoming.imageAlt.trim().slice(0, 120) : '',
            minHeight: Math.max(40, Math.min(800, Math.floor(Number(incoming.minHeight) || cur.slots[key].minHeight))),
            note: typeof incoming.note === 'string' ? incoming.note.trim().slice(0, 160) : cur.slots[key].note,
          };
        }
      }
    }

    const nextCustomUnits: CustomAdUnit[] = Array.isArray(body.customUnits)
      ? body.customUnits
          .slice(0, 30)
          .filter((u): u is CustomAdUnit => Boolean(u && typeof u === 'object'))
          .map((u) => {
            const placement = validPlacements.has(u.placement) ? u.placement : 'home_banner';
            return {
              id: typeof u.id === 'string' && /^[a-zA-Z0-9_-]{3,40}$/.test(u.id) ? u.id : `ad_${crypto.randomBytes(4).toString('hex')}`,
              name: typeof u.name === 'string' && u.name.trim() ? u.name.trim().slice(0, 60) : 'Custom Ad Unit',
              placement,
              type: validType(u.type),
              enabled: Boolean(u.enabled),
              adSlotId: typeof u.adSlotId === 'string' ? u.adSlotId.replace(/[^0-9]/g, '').slice(0, 24) : '',
              customCode: typeof u.customCode === 'string' ? u.customCode.slice(0, 25000) : '',
              imageUrl: sanitizeOptionalUrl(u.imageUrl),
              linkUrl: sanitizeOptionalUrl(u.linkUrl),
              imageAlt: typeof u.imageAlt === 'string' ? u.imageAlt.trim().slice(0, 120) : '',
              minHeight: Math.max(40, Math.min(800, Math.floor(Number(u.minHeight) || 90))),
            };
          })
      : cur.customUnits || [];

    store.adConfig = {
      enabled: Boolean(body.enabled),
      adsenseClientId:
        typeof body.adsenseClientId === 'string' ? body.adsenseClientId.trim().slice(0, 40) : cur.adsenseClientId,
      showPlaceholders: body.showPlaceholders !== false,
      estimatedEcpm:
        typeof body.estimatedEcpm === 'number' && Number.isFinite(body.estimatedEcpm)
          ? Math.max(0, Math.min(200, Math.round(body.estimatedEcpm * 100) / 100))
          : cur.estimatedEcpm ?? 2.5,
      consentModeEnabled: body.consentModeEnabled !== false,
      slots: nextSlots,
      customUnits: nextCustomUnits,
    };
    saveStore(store);
    res.json({ ok: true, adConfig: store.adConfig });
  });

  app.put('/api/admin/more-apps', requireAdmin, (req: Request, res: Response) => {
    store.moreAppsConfig = sanitizeMoreAppsConfig(req.body, store.moreAppsConfig);
    saveStore(store);
    res.json({ ok: true, moreAppsConfig: store.moreAppsConfig });
  });

  // Advertising & traffic analytics report (supports date range + previous period comparison)
  app.get('/api/admin/analytics/report', requireAdmin, (req: Request, res: Response) => {
    const today = todayKey();
    const parseDay = (raw: unknown, fallback: string) =>
      typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : fallback;
    const addDays = (iso: string, delta: number) => {
      const d = new Date(`${iso}T00:00:00Z`);
      d.setUTCDate(d.getUTCDate() + delta);
      return d.toISOString().slice(0, 10);
    };

    const to = parseDay(req.query.to, today);
    const from = parseDay(req.query.from, addDays(to, -6));
    const startMs = new Date(`${from}T00:00:00Z`).getTime();
    const endMs = new Date(`${to}T00:00:00Z`).getTime();
    const spanDays = Math.max(1, Math.min(90, Math.round((endMs - startMs) / 86_400_000) + 1));
    const effectiveFrom = addDays(to, -(spanDays - 1));
    const prevTo = addDays(effectiveFrom, -1);
    const prevFrom = addDays(prevTo, -(spanDays - 1));

    const ecpm = Number(store.adConfig.estimatedEcpm ?? 2.5);
    const summarizeRange = (rangeFrom: string, rangeTo: string) => {
      const series: Array<{
        date: string;
        sessions: number;
        pageViews: number;
        runs: number;
        impressions: number;
        clicks: number;
        ctr: number;
        estimatedRevenue: number;
      }> = [];
      let sessions = 0;
      let pageViews = 0;
      let runs = 0;
      let impressions = 0;
      let clicks = 0;

      for (let d = rangeFrom; d <= rangeTo; d = addDays(d, 1)) {
        const baseDay = store.stats.daily[d] || { runs: 0, visits: 0, bytesIn: 0, bytesOut: 0 };
        const adDay = store.stats.dailyAds[d] || { impressions: 0, clicks: 0, pageViews: 0, sessions: 0 };
        const dSessions = Math.max(baseDay.visits || 0, adDay.sessions || 0);
        const dPageViews = adDay.pageViews || 0;
        const dImpr = adDay.impressions || 0;
        const dClicks = adDay.clicks || 0;
        const dCtr = dImpr > 0 ? Math.round((dClicks / dImpr) * 10000) / 100 : 0;
        const dEstRev = Math.round(((dImpr / 1000) * ecpm) * 100) / 100;

        sessions += dSessions;
        pageViews += dPageViews;
        runs += baseDay.runs || 0;
        impressions += dImpr;
        clicks += dClicks;

        series.push({
          date: d,
          sessions: dSessions,
          pageViews: dPageViews,
          runs: baseDay.runs || 0,
          impressions: dImpr,
          clicks: dClicks,
          ctr: dCtr,
          estimatedRevenue: dEstRev,
        });
      }

      const estimatedRevenue = Math.round(((impressions / 1000) * ecpm) * 100) / 100;
      const ctr = impressions > 0 ? Math.round((clicks / impressions) * 10000) / 100 : 0;
      const pageRpm = pageViews > 0 ? Math.round(((estimatedRevenue / pageViews) * 1000) * 100) / 100 : 0;
      return {
        sessions,
        pageViews,
        runs,
        impressions,
        clicks,
        ctr,
        estimatedRevenue,
        pageRpm,
        impressionRpm: ecpm,
        series,
      };
    };

    const current = summarizeRange(effectiveFrom, to);
    const previous = summarizeRange(prevFrom, prevTo);
    const topPages = Object.entries(store.stats.pageViews || {})
      .sort((a, b) => b[1] - a[1])
      .slice(0, 15)
      .map(([p, views]) => ({ path: p, views }));
    const topTools = Object.entries(store.stats.toolRuns || {})
      .sort((a, b) => b[1].runs - a[1].runs)
      .slice(0, 15)
      .map(([toolId, stat]) => ({ toolId, ...stat }));

    res.json({
      from: effectiveFrom,
      to,
      prevFrom,
      prevTo,
      current,
      previous,
      topPages,
      topTools,
      devices: Object.entries(store.stats.deviceStats || {}).map(([name, count]) => ({ name, count })),
      countries: Object.entries(store.stats.countryStats || {})
        .sort((a, b) => b[1] - a[1])
        .slice(0, 15)
        .map(([name, count]) => ({ name, count })),
      referrers: Object.entries(store.stats.referrerStats || {})
        .sort((a, b) => b[1] - a[1])
        .slice(0, 15)
        .map(([name, count]) => ({ name, count })),
      slotBreakdown: Object.entries(store.stats.adImpressionsBySlot || {}).map(([slotId, impr]) => {
        const cl = store.stats.adClicksBySlot?.[slotId] || 0;
        return {
          slotId,
          impressions: impr,
          clicks: cl,
          ctr: impr > 0 ? Math.round((cl / impr) * 10000) / 100 : 0,
        };
      }),
      providerStatus: {
        ga4MeasurementConfigured: Boolean((store.seoConfig.ga4MeasurementId || '').trim()),
        ga4ApiConfigured: Boolean(process.env.GA4_PROPERTY_ID?.trim()),
        adsensePublisherConfigured: Boolean((store.adConfig.adsenseClientId || '').trim()),
        adsenseApiConfigured: Boolean(process.env.ADSENSE_ACCOUNT_ID?.trim()),
        revenueLabel: 'Estimated from measured on-site viewport ad impressions × configured eCPM (not official AdSense payout)',
      },
    });
  });

  // QA Bug Finder, Monitoring & Safe Fix Rollback Endpoints
  app.get('/api/admin/qa/state', requireAdmin, (_req: Request, res: Response) => {
    res.json(qaFile.state);
  });

  app.post('/api/admin/qa/scan', requireAdmin, (_req: Request, res: Response) => {
    const distDir = path.resolve(__dirname, 'dist');
    const report = runServerQaScan({
      store,
      isProd: IS_PROD,
      distDir,
      lastBackupAt: qaFile.state.lastBackupAt,
      errorLogsCount: qaFile.state.errorLogs.length,
      adminAuthMode: getAdminAuthMode(),
    });
    qaFile.state.lastScan = report;
    qaFile.state.monitorHistory.unshift({
      checkedAt: report.scannedAt,
      healthy: report.summary.critical === 0 && report.summary.high === 0,
      score: report.score,
      issuesCount: report.issues.length,
    });
    if (qaFile.state.monitorHistory.length > 30) {
      qaFile.state.monitorHistory = qaFile.state.monitorHistory.slice(0, 30);
    }
    saveQaFile(QA_PATH, qaFile);
    res.json({ ok: true, report, state: qaFile.state });
  });

  app.post('/api/admin/qa/apply-fix', requireAdmin, (req: Request, res: Response) => {
    const body = (req.body || {}) as { actionId?: string; issueId?: string };
    const actionId = typeof body.actionId === 'string' ? body.actionId.trim() : '';
    const issueId = typeof body.issueId === 'string' ? body.issueId.trim() : actionId;
    const outcome = applySafeQaFix({
      store,
      qaFile,
      actionId,
      issueId,
      backupCallback: () => createStoreBackup(store),
    });
    if (!outcome.ok) {
      res.status(400).json({ error: outcome.error });
      return;
    }
    saveStore(store);
    const distDir = path.resolve(__dirname, 'dist');
    qaFile.state.lastScan = runServerQaScan({
      store,
      isProd: IS_PROD,
      distDir,
      lastBackupAt: qaFile.state.lastBackupAt,
      errorLogsCount: qaFile.state.errorLogs.length,
      adminAuthMode: getAdminAuthMode(),
    });
    saveQaFile(QA_PATH, qaFile);
    res.json({
      ok: true,
      record: outcome.record,
      seoConfig: store.seoConfig,
      adConfig: store.adConfig,
      state: qaFile.state,
    });
  });

  app.post('/api/admin/qa/rollback', requireAdmin, (req: Request, res: Response) => {
    const fixId = typeof (req.body as { fixId?: string })?.fixId === 'string' ? (req.body as { fixId: string }).fixId.trim() : '';
    const outcome = rollbackQaFix({ store, qaFile, fixId });
    if (!outcome.ok) {
      res.status(400).json({ error: outcome.error });
      return;
    }
    saveStore(store);
    const distDir = path.resolve(__dirname, 'dist');
    qaFile.state.lastScan = runServerQaScan({
      store,
      isProd: IS_PROD,
      distDir,
      lastBackupAt: qaFile.state.lastBackupAt,
      errorLogsCount: qaFile.state.errorLogs.length,
      adminAuthMode: getAdminAuthMode(),
    });
    saveQaFile(QA_PATH, qaFile);
    res.json({
      ok: true,
      record: outcome.record,
      seoConfig: store.seoConfig,
      adConfig: store.adConfig,
      state: qaFile.state,
    });
  });

  app.post('/api/admin/qa/client-audit', requireAdmin, (req: Request, res: Response) => {
    const body = (req.body || {}) as { findings?: Array<{ level?: string; message?: string; path?: string }> };
    const findings = Array.isArray(body.findings) ? body.findings.slice(0, 20) : [];
    for (const f of findings) {
      if (f && typeof f.message === 'string' && f.message.trim()) {
        appendErrorLog(qaFile, {
          source: 'monitor',
          level: f.level === 'error' ? 'error' : 'warn',
          message: f.message.trim().slice(0, 300),
          path: typeof f.path === 'string' ? f.path.slice(0, 120) : '/',
        });
      }
    }
    saveQaFile(QA_PATH, qaFile);
    res.json({ ok: true, state: qaFile.state });
  });

  app.post('/api/admin/qa/clear-logs', requireAdmin, (_req: Request, res: Response) => {
    qaFile.state.errorLogs = [];
    saveQaFile(QA_PATH, qaFile);
    res.json({ ok: true, state: qaFile.state });
  });

  app.post('/api/admin/backup/create', requireAdmin, (_req: Request, res: Response) => {
    const ts = createStoreBackup(store);
    qaFile.state.lastBackupAt = ts;
    saveQaFile(QA_PATH, qaFile);
    res.json({ ok: true, lastBackupAt: ts });
  });

  app.put('/api/admin/tools', requireAdmin, (req: Request, res: Response) => {
    const incoming = (req.body as { toolOverrides?: Record<string, ToolOverride> })?.toolOverrides;
    if (!incoming || typeof incoming !== 'object') {
      res.status(400).json({ error: 'Invalid toolOverrides payload.' });
      return;
    }
    const prevTools = getEffectiveToolsList(store.toolOverrides);
    const prevById = new Map(prevTools.map((t) => [t.id, t]));
    const clean: Record<string, ToolOverride> = {};
    for (const [key, val] of Object.entries(incoming)) {
      if (!/^[a-z0-9-]{2,64}$/.test(key) || !val || typeof val !== 'object') continue;
      clean[key] = {
        enabled: val.enabled !== false,
        popular: typeof val.popular === 'boolean' ? val.popular : undefined,
        order: typeof val.order === 'number' && Number.isFinite(val.order) ? Math.floor(val.order) : undefined,
        customName: typeof val.customName === 'string' ? val.customName.trim().slice(0, 60) : undefined,
        customDescription: typeof val.customDescription === 'string' ? val.customDescription.trim().slice(0, 200) : undefined,
        seoTitle: typeof val.seoTitle === 'string' ? val.seoTitle.trim().slice(0, 90) : undefined,
        seoDescription: typeof val.seoDescription === 'string' ? val.seoDescription.trim().slice(0, 200) : undefined,
      };
    }
    store.toolOverrides = clean;
    const today = todayKey();
    const nextTools = getEffectiveToolsList(clean);
    const syncedEntries = buildDefaultSitemapEntries(
      clean,
      store.seoConfig.sitemapEntries,
      today
    );
    for (const tool of nextTools) {
      if (!tool.enabled || tool.comingSoon) continue;
      const before = prevById.get(tool.id);
      const changed =
        !before ||
        before.enabled !== tool.enabled ||
        before.name !== tool.name ||
        before.shortDescription !== tool.shortDescription ||
        before.seoTitle !== tool.seoTitle ||
        before.seoDescription !== tool.seoDescription;
      if (changed && syncedEntries[tool.path]) {
        syncedEntries[tool.path] = {
          ...syncedEntries[tool.path],
          lastmod: today,
        };
      }
    }
    store.seoConfig.sitemapEntries = syncedEntries;
    store.seoConfig.sitemapToolPaths = Object.values(syncedEntries)
      .filter((entry) => entry.type === 'tool' && entry.included)
      .map((entry) => entry.path);
    generateAllSitemaps('auto-change', { persistStore: true });
    res.json({ ok: true, toolOverrides: store.toolOverrides, seoConfig: store.seoConfig });
  });

  app.patch('/api/admin/shortener/:code', requireAdmin, (req: Request, res: Response) => {
    const code = String(req.params.code || '').trim().toLowerCase();
    const found = store.shortLinks.find((item) => item.code === code);
    if (!found) {
      res.status(404).json({ error: 'Short link not found.' });
      return;
    }
    if (typeof (req.body as Record<string, unknown>)?.disabled === 'boolean') {
      found.disabled = Boolean((req.body as Record<string, unknown>).disabled);
    }
    saveStore(store);
    res.json({ ok: true, link: found });
  });

  app.delete('/api/admin/shortener/:code', requireAdmin, (req: Request, res: Response) => {
    const code = String(req.params.code || '').trim().toLowerCase();
    const before = store.shortLinks.length;
    store.shortLinks = store.shortLinks.filter((item) => item.code !== code);
    if (store.shortLinks.length === before) {
      res.status(404).json({ error: 'Short link not found.' });
      return;
    }
    saveStore(store);
    res.json({ ok: true });
  });

  app.post('/api/admin/stats/reset', requireAdmin, (_req: Request, res: Response) => {
    store.stats = {
      totalVisits: 0,
      totalRuns: 0,
      totalFilesProcessed: 0,
      totalBytesIn: 0,
      totalBytesOut: 0,
      daily: {},
      toolRuns: {},
      recentEvents: [],
      pageViews: {},
      deviceStats: {},
      countryStats: {},
      referrerStats: {},
      dailyAds: {},
      adImpressionsBySlot: {},
      adClicksBySlot: {},
    };
    saveStore(store);
    res.json({ ok: true, stats: store.stats });
  });

  app.post('/api/admin/password', requireAdmin, (req: Request, res: Response) => {
    if (getAdminAuthMode() === 'env') {
      res.status(400).json({ error: 'Credentials are managed via environment variables.' });
      return;
    }
    const body = (req.body || {}) as {
      currentAdminName?: string;
      currentPassword?: string;
      currentSecurityKey?: string;
      newAdminName?: string;
      newPassword?: string;
      newSecurityKey?: string;
    };
    const curName = typeof body.currentAdminName === 'string' ? body.currentAdminName : '';
    const curPw = typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const curKey = typeof body.currentSecurityKey === 'string' ? body.currentSecurityKey.trim() : '';

    if (!verifyAdminCredentials(curName, curPw, curKey)) {
      res.status(401).json({ error: 'Current admin name, password, or security key is incorrect.' });
      return;
    }

    const nextName = typeof body.newAdminName === 'string' && body.newAdminName.trim() ? body.newAdminName.trim() : store.adminAuth.adminName || '';
    const nextPw = typeof body.newPassword === 'string' && body.newPassword ? body.newPassword : '';
    const nextKey = typeof body.newSecurityKey === 'string' && body.newSecurityKey.trim() ? body.newSecurityKey.trim() : '';

    if (nextName.length < 2 || nextName.length > 48) {
      res.status(400).json({ error: 'Admin name must be 2–48 characters.' });
      return;
    }
    if (nextPw && nextPw.length < 8) {
      res.status(400).json({ error: 'New password must be at least 8 characters long.' });
      return;
    }
    if (nextKey && nextKey.length < 6) {
      res.status(400).json({ error: 'New security key must be at least 6 characters long.' });
      return;
    }

    const updated = { ...store.adminAuth, adminName: nextName };
    if (nextPw) {
      const pw = hashPassword(nextPw);
      updated.passwordHash = pw.hash;
      updated.salt = pw.salt;
    }
    if (nextKey) {
      const sk = hashPassword(nextKey);
      updated.securityKeyHash = sk.hash;
      updated.securityKeySalt = sk.salt;
    }
    store.adminAuth = updated;
    saveStore(store);
    res.json({ ok: true, adminName: nextName });
  });

  // Unknown API routes return JSON 404
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Helper to inject per-route SEO tags, localized canonicals, hreflang, JSON-LD & semantic <noscript> HTML without duplicating static tags
  function injectRouteSeoHtml(templateHtml: string, reqPath: string): { html: string; status: number; noIndex: boolean } {
    const parsedRoute = stripLangPrefix(reqPath);
    const activeLang: LocaleCode = parsedRoute.lang || 'en';
    const resolved = resolveRouteSeo(
      parsedRoute.basePath,
      store.siteConfig,
      store.seoConfig,
      store.toolOverrides,
      store.pages
    );
    const base = (store.seoConfig.canonicalBaseUrl || store.siteConfig.siteUrl || 'https://ilovetools.thardstudio.com').replace(/\/+$/, '');
    const localizedCanonicalPath = withLangPrefix(resolved.canonicalPath, activeLang);
    const canonicalUrl = `${base}${localizedCanonicalPath === '/' ? '/' : localizedCanonicalPath}`;
    const rawOgImg = sanitizeOptionalUrl(store.seoConfig.ogImageUrl) || '/og-image.jpg';
    const ogImageUrl = rawOgImg.startsWith('/') ? `${base}${rawOgImg}` : rawOgImg;
    const esc = (s: string) =>
      s
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const robotsContent = resolved.noIndex
      ? 'noindex, nofollow'
      : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

    let html = templateHtml.replace(
      /<html[^>]*>/i,
      `<html lang="${activeLang}"${activeLang === 'ar' ? ' dir="rtl"' : ''}>`
    );
    html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${esc(resolved.title)}</title>`);

    // Strip static/duplicate tags that we emit authoritatively below so crawlers and scrapers see exactly one copy
    const stripTagPatterns: RegExp[] = [
      /<meta\s+[^>]*name="description"[^>]*\/?>\s*/gi,
      /<meta\s+[^>]*name="robots"[^>]*\/?>\s*/gi,
      /<link\s+[^>]*rel="canonical"[^>]*\/?>\s*/gi,
      /<link\s+[^>]*rel="alternate"[^>]*hreflang="[^"]*"[^>]*\/?>\s*/gi,
      /<meta\s+[^>]*property="og:type"[^>]*\/?>\s*/gi,
      /<meta\s+[^>]*property="og:locale"[^>]*\/?>\s*/gi,
      /<meta\s+[^>]*property="og:title"[^>]*\/?>\s*/gi,
      /<meta\s+[^>]*property="og:description"[^>]*\/?>\s*/gi,
      /<meta\s+[^>]*property="og:url"[^>]*\/?>\s*/gi,
      /<meta\s+[^>]*property="og:image(?::width|:height|:alt)?"[^>]*\/?>\s*/gi,
      /<meta\s+[^>]*name="twitter:card"[^>]*\/?>\s*/gi,
      /<meta\s+[^>]*name="twitter:title"[^>]*\/?>\s*/gi,
      /<meta\s+[^>]*name="twitter:description"[^>]*\/?>\s*/gi,
      /<meta\s+[^>]*name="twitter:image(?::alt)?"[^>]*\/?>\s*/gi,
      /<script\s+[^>]*id="ilovetools-(?:static|ssr|dynamic)-ldjson"[^>]*>[\s\S]*?<\/script>\s*/gi,
    ];
    for (const pattern of stripTagPatterns) {
      html = html.replace(pattern, '');
    }

    const hreflangTags =
      !resolved.noIndex && isLocalizablePath(resolved.canonicalPath)
        ? buildHreflangLinks(base, resolved.canonicalPath).map(
            (alt) => `<link rel="alternate" hreflang="${esc(alt.hreflang)}" href="${esc(alt.href)}" />`
          )
        : [];

    const extraHeadTags: string[] = [
      `<meta name="description" content="${esc(resolved.description)}" />`,
      `<meta name="robots" content="${robotsContent}" />`,
      `<link rel="canonical" href="${esc(canonicalUrl)}" />`,
      ...hreflangTags,
      `<meta property="og:type" content="${esc(resolved.ogType || 'website')}" />`,
      `<meta property="og:locale" content="${esc(OG_LOCALE_MAP[activeLang])}" />`,
      `<meta property="og:title" content="${esc(resolved.title)}" />`,
      `<meta property="og:description" content="${esc(resolved.description)}" />`,
      `<meta property="og:url" content="${esc(canonicalUrl)}" />`,
      `<meta property="og:image" content="${esc(ogImageUrl)}" />`,
      `<meta property="og:image:width" content="1376" />`,
      `<meta property="og:image:height" content="768" />`,
      `<meta property="og:image:alt" content="${esc(resolved.h1 || resolved.title)}" />`,
      `<meta name="twitter:card" content="summary_large_image" />`,
      `<meta name="twitter:title" content="${esc(resolved.title)}" />`,
      `<meta name="twitter:description" content="${esc(resolved.description)}" />`,
      `<meta name="twitter:image" content="${esc(ogImageUrl)}" />`,
      `<meta name="twitter:image:alt" content="${esc(resolved.h1 || resolved.title)}" />`,
    ];
    if (store.seoConfig.googleVerification) {
      extraHeadTags.push(`<meta name="google-site-verification" content="${esc(store.seoConfig.googleVerification)}" />`);
    }
    if (store.seoConfig.bingVerification) {
      extraHeadTags.push(`<meta name="msvalidate.01" content="${esc(store.seoConfig.bingVerification)}" />`);
    }
    if (store.seoConfig.yandexVerification) {
      extraHeadTags.push(`<meta name="yandex-verification" content="${esc(store.seoConfig.yandexVerification)}" />`);
    }
    if (resolved.structuredData.length > 0) {
      const ldPayload =
        resolved.structuredData.length === 1
          ? { '@context': 'https://schema.org', ...resolved.structuredData[0] }
          : { '@context': 'https://schema.org', '@graph': resolved.structuredData };
      const safeJsonLd = JSON.stringify(ldPayload).replace(/</g, '\\u003c');
      extraHeadTags.push(`<script id="ilovetools-ssr-ldjson" type="application/ld+json">${safeJsonLd}</script>`);
    }

    html = html.replace('</head>', `  ${extraHeadTags.join('\n  ')}\n  </head>`);

    if (!resolved.noIndex) {
      const sections: string[] = [
        `<h1>${esc(resolved.h1)}</h1>`,
        `<p>${esc(resolved.bodySummary)}</p>`,
      ];

      if (resolved.crawlerFormats) {
        const { inputFormats, outputFormats, processingMode } = resolved.crawlerFormats;
        const metaParts: string[] = [];
        if (inputFormats.length > 0) metaParts.push(`<strong>Inputs:</strong> ${esc(inputFormats.join(', '))}`);
        if (outputFormats.length > 0) metaParts.push(`<strong>Outputs:</strong> ${esc(outputFormats.join(', '))}`);
        if (processingMode) metaParts.push(`<strong>Processing:</strong> ${esc(processingMode)}`);
        if (metaParts.length > 0) {
          sections.push(`<p>${metaParts.join(' · ')}</p>`);
        }
      }

      if (resolved.crawlerSteps && resolved.crawlerSteps.length > 0) {
        const stepItems = resolved.crawlerSteps.map((step) => `<li>${esc(step)}</li>`).join('');
        sections.push(`<section><h2>How to use</h2><ol>${stepItems}</ol></section>`);
      }

      if (resolved.crawlerFaqs && resolved.crawlerFaqs.length > 0) {
        const faqItems = resolved.crawlerFaqs
          .map((faq) => `<article><h3>${esc(faq.question)}</h3><p>${esc(faq.answer)}</p></article>`)
          .join('');
        sections.push(`<section><h2>Frequently Asked Questions</h2>${faqItems}</section>`);
      }

      if (resolved.crawlerLinks && resolved.crawlerLinks.length > 0) {
        const linkItems = resolved.crawlerLinks
          .map((lnk) => `<a href="${esc(lnk.href)}">${esc(lnk.label)}</a>`)
          .join(' · ');
        sections.push(`<nav aria-label="Related tools"><h2>Related Tools</h2><p>${linkItems}</p></nav>`);
      }

      sections.push(
        `<p><small>Available in English, Español, हिन्दी, বাংলা (Bangla), Français, Português, العربية, and Deutsch. Server-side temporary uploads and generated files are automatically deleted after 24 hours; short URLs remain active.</small></p>`
      );
      sections.push(
        `<nav aria-label="Site navigation"><a href="/directory">Tools Directory</a> · <a href="/pdf-tools">PDF Tools</a> · <a href="/image-tools">Image Tools</a> · <a href="/url-tools">URL &amp; QR Tools</a> · <a href="/text-tools">Text Tools</a> · <a href="/developer-tools">Developer Tools</a> · <a href="/guides">Guides</a> · <a href="/llms.txt">llms.txt</a></nav>`
      );

      const noscriptFallback = `<noscript><main style="max-width:920px;margin:2rem auto;padding:1rem;font-family:system-ui,sans-serif;line-height:1.6">${sections.join('')}</main></noscript>`;
      html = html.replace('<div id="root"></div>', `<div id="root"></div>\n    ${noscriptFallback}`);
    }
    return { html, status: resolved.status, noIndex: resolved.noIndex };
  }

  // Configured SEO 301/302 redirects middleware
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.method !== 'GET') {
      next();
      return;
    }
    const clean = req.path !== '/' ? req.path.replace(/\/+$/, '') : '/';
    const match = (store.seoConfig.redirects || []).find((r) => r.from === clean);
    if (match && match.to && match.to !== clean) {
      res.redirect(match.code === 302 ? 302 : 301, match.to);
      return;
    }
    next();
  });

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);
    app.use(async (req: Request, res: Response, next: NextFunction) => {
      if (req.method !== 'GET' || !req.accepts('html')) {
        next();
        return;
      }
      try {
        const templatePath = path.resolve(__dirname, 'index.html');
        const rawTemplate = fs.readFileSync(templatePath, 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawTemplate);
        const injected = injectRouteSeoHtml(transformed, req.path);
        if (injected.noIndex) {
          res.set('X-Robots-Tag', 'noindex, nofollow');
        }
        res.status(injected.status).type('text/html').send(injected.html);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const cachedTemplate = fs.existsSync(path.resolve(distDir, 'index.html'))
      ? fs.readFileSync(path.resolve(distDir, 'index.html'), 'utf-8')
      : '';
    app.use(
      '/assets',
      express.static(path.resolve(distDir, 'assets'), {
        maxAge: '365d',
        immutable: true,
        etag: true,
      })
    );
    app.use(
      express.static(distDir, {
        index: false,
        maxAge: '1h',
        etag: true,
      })
    );
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Not found' });
        return;
      }
      try {
        const rawTemplate =
          cachedTemplate || fs.readFileSync(path.resolve(distDir, 'index.html'), 'utf-8');
        const injected = injectRouteSeoHtml(rawTemplate, req.path);
        if (injected.noIndex) {
          res.set('X-Robots-Tag', 'noindex, nofollow');
        }
        res.status(injected.status).type('text/html').send(injected.html);
      } catch (err) {
        next(err);
      }
    });
  }

  // Server 5xx error logging handler
  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    const message = err instanceof Error ? err.message : 'Unexpected server error';
    appendErrorLog(qaFile, {
      source: 'server',
      level: 'error',
      message: message.slice(0, 300),
      path: req.path,
      stack: err instanceof Error && err.stack ? err.stack.slice(0, 800) : undefined,
    });
    saveQaFile(QA_PATH, qaFile);
    if (res.headersSent) return;
    if (req.path.startsWith('/api/')) {
      res.status(500).json({ error: 'Internal server error.' });
    } else {
      res.status(500).type('text/plain').send('Internal Server Error');
    }
  });

  // Periodic background health check & backup snapshot (every 6 hours + initial check)
  const runBackgroundCheck = () => {
    try {
      const backupTs = createStoreBackup(store);
      qaFile.state.lastBackupAt = backupTs;
      const distDir = path.resolve(__dirname, 'dist');
      const report = runServerQaScan({
        store,
        isProd: IS_PROD,
        distDir,
        lastBackupAt: backupTs,
        errorLogsCount: qaFile.state.errorLogs.length,
        adminAuthMode: getAdminAuthMode(),
      });
      qaFile.state.lastScan = report;
      qaFile.state.monitorHistory.unshift({
        checkedAt: report.scannedAt,
        healthy: report.summary.critical === 0 && report.summary.high === 0,
        score: report.score,
        issuesCount: report.issues.length,
      });
      if (qaFile.state.monitorHistory.length > 30) {
        qaFile.state.monitorHistory = qaFile.state.monitorHistory.slice(0, 30);
      }
      saveQaFile(QA_PATH, qaFile);
    } catch {
      // keep background monitor non-fatal
    }
  };
  setTimeout(runBackgroundCheck, 8000).unref();
  setInterval(runBackgroundCheck, 6 * 60 * 60 * 1000).unref();

  // Hourly 24-hour server retention cleanup.
  // Deletes ONLY temporary server files, temp file records, recentEvents (>24h), errorLogs (>24h),
  // expired in-memory rate-limit buckets, and stale *.tmp files.
  // Keeps shortLinks (/s/:code), adminAuth, site/SEO/ad/app configs, pages, and ALL aggregate/daily analytics permanently.
  const runRetentionCleanup = () => {
    try {
      const now = Date.now();
      const cutoff = now - RETENTION_MS;
      let storeChanged = false;
      let qaChanged = false;

      // 1. Delete expired temporary file records & their stored files
      const activeStoredNames = new Set<string>();
      const keptTempFiles: TempFileRecord[] = [];
      let deletedTempRecords = 0;
      let deletedDiskFiles = 0;

      for (const item of store.tempFiles) {
        if (isExpiredTimestamp(item.createdAt, cutoff)) {
          if (removeTempFileFromDisk(item.storedName)) {
            deletedDiskFiles += 1;
          }
          deletedTempRecords += 1;
          storeChanged = true;
        } else {
          keptTempFiles.push(item);
          activeStoredNames.add(path.basename(item.storedName));
        }
      }
      store.tempFiles = keptTempFiles;

      // 2. Sweep expired or orphaned files in data/uploads/
      if (fs.existsSync(TEMP_UPLOADS_DIR)) {
        for (const entryName of fs.readdirSync(TEMP_UPLOADS_DIR)) {
          const fullPath = safeTempFilePath(entryName);
          if (!fullPath) continue;
          try {
            const st = fs.statSync(fullPath);
            if (!st.isFile()) continue;
            if (!activeStoredNames.has(entryName) || st.mtimeMs <= cutoff) {
              fs.unlinkSync(fullPath);
              deletedDiskFiles += 1;
            }
          } catch {
            // ignore concurrent delete
          }
        }
      }

      // 3. Delete recent tool event history older than 24 hours (aggregate & daily stats stay intact)
      const prevEventsCount = store.stats.recentEvents.length;
      store.stats.recentEvents = store.stats.recentEvents.filter(
        (ev) => !isExpiredTimestamp(ev.timestamp, cutoff)
      );
      const deletedEvents = prevEventsCount - store.stats.recentEvents.length;
      if (deletedEvents > 0) {
        storeChanged = true;
      }

      // 4. Delete runtime error logs older than 24 hours (monitorHistory, fixHistory, snapshots stay intact)
      const prevLogsCount = qaFile.state.errorLogs.length;
      qaFile.state.errorLogs = qaFile.state.errorLogs.filter(
        (log) => !isExpiredTimestamp(log.timestamp, cutoff)
      );
      const deletedErrorLogs = prevLogsCount - qaFile.state.errorLogs.length;
      if (deletedErrorLogs > 0) {
        qaChanged = true;
      }

      // 5. Purge expired in-memory rate-limit buckets
      for (const [key, bucket] of rateBuckets.entries()) {
        if (now > bucket.resetAt) {
          rateBuckets.delete(key);
        }
      }

      // 6. Remove stale *.tmp files in data/ older than 1 hour
      if (fs.existsSync(DATA_DIR)) {
        for (const name of fs.readdirSync(DATA_DIR)) {
          if (!name.endsWith('.tmp')) continue;
          const tmpFile = path.resolve(DATA_DIR, name);
          if (!tmpFile.startsWith(`${DATA_DIR}${path.sep}`)) continue;
          try {
            const st = fs.statSync(tmpFile);
            if (st.isFile() && now - st.mtimeMs > TMP_FILE_MAX_AGE_MS) {
              fs.unlinkSync(tmpFile);
            }
          } catch {
            // ignore race condition
          }
        }
      }

      if (storeChanged) {
        saveStore(store);
        createStoreBackup(store);
      }
      if (qaChanged) {
        saveQaFile(QA_PATH, qaFile);
      }

      if (deletedTempRecords > 0 || deletedDiskFiles > 0 || deletedEvents > 0 || deletedErrorLogs > 0) {
        console.log(
          `[retention-cleanup] removed tempRecords=${deletedTempRecords}, diskFiles=${deletedDiskFiles}, events=${deletedEvents}, errorLogs=${deletedErrorLogs}`
        );
      }
    } catch {
      // keep hourly cleanup job non-fatal
    }
  };
  setTimeout(runRetentionCleanup, 3000).unref();
  setInterval(runRetentionCleanup, CLEANUP_INTERVAL_MS).unref();

  // Automated sitemap.xml generator on startup + recurring schedule check every 15 minutes
  generateAllSitemaps('startup', { persistStore: true });
  const runScheduledSitemapCheck = () => {
    try {
      if (store.seoConfig.sitemapAutoRegenerate === false) return;
      const intervalMs = sanitizeScheduleHours(store.seoConfig.sitemapScheduleHours) * 3600_000;
      const lastMs = store.seoConfig.sitemapLastGeneratedAt
        ? Date.parse(store.seoConfig.sitemapLastGeneratedAt)
        : 0;
      if (!Number.isFinite(lastMs) || Date.now() - lastMs >= intervalMs) {
        const res = generateAllSitemaps('scheduled', { persistStore: true });
        console.log(
          `[sitemap-generator] regenerated ${res.totalIncluded} URLs across ${res.files.length} XML files`
        );
      }
    } catch {
      // keep background scheduler non-fatal
    }
  };
  setInterval(runScheduledSitemapCheck, 15 * 60_000).unref();

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`iLoveTools server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
