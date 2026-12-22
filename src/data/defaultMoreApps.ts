import type { MoreAppsConfig } from '../types.ts';

function svgIcon(svgBody: string, bg = '#FFFFFF'): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" rx="22" fill="${bg}"/>${svgBody}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const DEFAULT_MORE_APPS_CONFIG: MoreAppsConfig = {
  enabled: true,
  title: 'Our More Apps & Tools',
  subtitle: 'Explore more apps, converters, and studio utilities — auto-scrolling showcase.',
  autoScrollSeconds: 6,
  showNames: true,
  items: [
    {
      id: 'app-thard-studio',
      name: 'Thard Studio',
      iconUrl: svgIcon(
        '<polygon points="48,18 72,32 72,64 48,78 24,64 24,32" fill="#EF4444"/><polygon points="42,38 60,48 42,58" fill="#FFFFFF"/>'
      ),
      linkUrl: 'https://thardstudio.com',
      position: 1,
      enabled: true,
    },
    {
      id: 'app-pdf-suite',
      name: 'PDF Suite',
      iconUrl: svgIcon(
        '<path d="M28 50 L42 64 L68 34" fill="none" stroke="#6366F1" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>'
      ),
      linkUrl: '/pdf-tools',
      position: 2,
      enabled: true,
    },
    {
      id: 'app-image-to-pdf',
      name: 'Image ↔ PDF',
      iconUrl: svgIcon(
        '<path d="M30 28 V68 M30 28 L42 28 V52 L54 52" fill="none" stroke="#EF4444" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M66 68 V42 M66 42 L52 42" fill="none" stroke="#2563EB" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><polygon points="25,64 35,64 30,72" fill="#111827"/><polygon points="61,36 71,36 66,28" fill="#2563EB"/>'
      ),
      linkUrl: '/image-to-pdf',
      position: 3,
      enabled: true,
    },
    {
      id: 'app-photo-studio',
      name: 'Photo Studio',
      iconUrl: svgIcon(
        '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#F97316"/><stop offset="50%" stop-color="#EC4899"/><stop offset="100%" stop-color="#2563EB"/></linearGradient></defs><rect width="96" height="96" rx="22" fill="url(#g)"/><rect x="26" y="20" width="44" height="56" rx="10" fill="#FFFFFF"/><circle cx="48" cy="44" r="11" fill="#3B82F6"/><rect x="34" y="60" width="28" height="6" rx="3" fill="#F59E0B"/>'
      ),
      linkUrl: '/image/passport-photo-resizer',
      position: 4,
      enabled: true,
    },
    {
      id: 'app-qr-studio',
      name: 'QR & Scanner',
      iconUrl: svgIcon(
        '<rect x="20" y="20" width="24" height="24" rx="4" fill="#111827"/><rect x="26" y="26" width="12" height="12" rx="2" fill="#FFFFFF"/><rect x="52" y="20" width="24" height="24" rx="4" fill="#111827"/><rect x="58" y="26" width="12" height="12" rx="2" fill="#FFFFFF"/><rect x="20" y="52" width="24" height="24" rx="4" fill="#111827"/><rect x="26" y="58" width="12" height="12" rx="2" fill="#FFFFFF"/><rect x="40" y="40" width="16" height="16" rx="4" fill="#2563EB"/><circle cx="48" cy="48" r="3" fill="#FFFFFF"/>'
      ),
      linkUrl: '/qr-code-generator',
      position: 5,
      enabled: true,
    },
    {
      id: 'app-app-builder',
      name: 'App Builder',
      iconUrl: svgIcon(
        '<rect x="22" y="24" width="52" height="48" rx="10" fill="#EFF6FF" stroke="#2563EB" stroke-width="4"/><path d="M38 42 L31 48 L38 54 M58 42 L65 48 L58 54 M51 39 L45 57" fill="none" stroke="#2563EB" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'
      ),
      linkUrl: '/dev/html-to-app-generator',
      position: 6,
      enabled: true,
    },
    {
      id: 'app-batch-watermark',
      name: 'Batch Stamp',
      iconUrl: svgIcon(
        '<rect x="24" y="20" width="48" height="56" rx="8" fill="#F8FAFC" stroke="#0F172A" stroke-width="4"/><line x1="34" y1="38" x2="62" y2="38" stroke="#94A3B8" stroke-width="4" stroke-linecap="round"/><line x1="34" y1="49" x2="56" y2="49" stroke="#94A3B8" stroke-width="4" stroke-linecap="round"/><circle cx="58" cy="60" r="11" fill="#10B981"/><path d="M53 60 L57 64 L64 56" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'
      ),
      linkUrl: '/pdf/batch-watermark-pdf',
      position: 7,
      enabled: true,
    },
  ],
};
