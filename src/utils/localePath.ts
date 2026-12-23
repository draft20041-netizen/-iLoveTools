export const ALL_LOCALE_CODES = ['en', 'es', 'hi', 'bn', 'fr', 'pt', 'ar', 'de'] as const;
export type LocaleCode = (typeof ALL_LOCALE_CODES)[number];

export const NON_DEFAULT_LOCALE_CODES = ['es', 'hi', 'bn', 'fr', 'pt', 'ar', 'de'] as const;
const NON_DEFAULT_SET = new Set<string>(NON_DEFAULT_LOCALE_CODES);

export const OG_LOCALE_MAP: Record<LocaleCode, string> = {
  en: 'en_US',
  es: 'es_ES',
  hi: 'hi_IN',
  bn: 'bn_BD',
  fr: 'fr_FR',
  pt: 'pt_BR',
  ar: 'ar_AR',
  de: 'de_DE',
};

const NON_LOCALIZABLE_PREFIXES = ['/admin', '/api', '/s/', '/expired', '/files/'];

export function isLocalizablePath(rawPath: string): boolean {
  const clean = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
  return !NON_LOCALIZABLE_PREFIXES.some(
    (prefix) => clean === prefix || clean.startsWith(prefix.endsWith('/') ? prefix : `${prefix}/`)
  );
}

export function stripLangPrefix(rawPathname: string): { lang: LocaleCode | null; basePath: string } {
  const normalized = rawPathname ? (rawPathname.startsWith('/') ? rawPathname : `/${rawPathname}`) : '/';
  const segments = normalized.split('/');
  const first = (segments[1] || '').toLowerCase();
  if (NON_DEFAULT_SET.has(first)) {
    const rest = segments.slice(2).join('/');
    const basePath = rest ? `/${rest}` : '/';
    if (!isLocalizablePath(basePath)) {
      return { lang: null, basePath: normalized };
    }
    return { lang: first as LocaleCode, basePath: basePath !== '/' ? basePath.replace(/\/+$/, '') : '/' };
  }
  return { lang: null, basePath: normalized !== '/' ? normalized.replace(/\/+$/, '') : '/' };
}

export function withLangPrefix(basePath: string, lang: LocaleCode): string {
  const clean = basePath ? (basePath.startsWith('/') ? basePath : `/${basePath}`) : '/';
  const normalizedBase = clean !== '/' ? clean.replace(/\/+$/, '') : '/';
  if (lang === 'en' || !isLocalizablePath(normalizedBase)) {
    return normalizedBase;
  }
  return normalizedBase === '/' ? `/${lang}` : `/${lang}${normalizedBase}`;
}

export function buildHreflangLinks(baseUrl: string, basePath: string): Array<{ hreflang: string; href: string }> {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const { basePath: unprefixed } = stripLangPrefix(basePath);
  if (!isLocalizablePath(unprefixed)) return [];
  const defaultHref = `${cleanBase}${unprefixed === '/' ? '/' : unprefixed}`;
  return [
    ...ALL_LOCALE_CODES.map((code) => ({
      hreflang: code,
      href: `${cleanBase}${withLangPrefix(unprefixed, code)}`,
    })),
    { hreflang: 'x-default', href: defaultHref },
  ];
}
