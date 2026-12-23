import { useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  ALL_LOCALE_CODES,
  OG_LOCALE_MAP,
  buildHreflangLinks,
  isLocalizablePath,
  stripLangPrefix,
  withLangPrefix,
  type LocaleCode,
} from '../utils/localePath';

interface SeoHeadProps {
  title: string;
  description: string;
  canonicalPath?: string;
  noIndex?: boolean;
  structuredData?: Record<string, unknown> | Array<Record<string, unknown>>;
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  if (!content) return;
  let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function SeoHead({ title, description, canonicalPath, noIndex, structuredData }: SeoHeadProps) {
  const { seoConfig, siteConfig, language } = useApp();

  useEffect(() => {
    const { basePath: unprefixedPath } = stripLangPrefix(canonicalPath || window.location.pathname || '/');
    const isHome = unprefixedPath === '/';
    const brand = siteConfig.brandName || 'iLoveTools';
    const rawTitle = isHome
      ? title || seoConfig.defaultTitle
      : (seoConfig.titleTemplate || `%s | ${brand}`).replace('%s', title);
    const finalTitle =
      !isHome && rawTitle.length > 62 && title.length > 0 && title.length + brand.length + 3 <= 64
        ? `${title} | ${brand}`
        : rawTitle;
    const finalDesc = description || seoConfig.defaultDescription;
    const base = (seoConfig.canonicalBaseUrl || siteConfig.siteUrl || window.location.origin).replace(/\/+$/, '');
    const localizedPath = withLangPrefix(unprefixedPath, language as LocaleCode);
    const canonical = `${base}${localizedPath}`;

    document.title = finalTitle;
    upsertMeta(
      'name',
      'robots',
      noIndex
        ? 'noindex, nofollow'
        : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
    );
    upsertMeta('name', 'description', finalDesc);
    if (seoConfig.defaultKeywords) {
      upsertMeta('name', 'keywords', seoConfig.defaultKeywords);
    }
    const schemas = structuredData
      ? Array.isArray(structuredData)
        ? structuredData
        : [structuredData]
      : [];
    const hasArticle = schemas.some((s) => s['@type'] === 'Article');
    upsertMeta('property', 'og:type', hasArticle ? 'article' : 'website');
    upsertMeta('property', 'og:title', finalTitle);
    upsertMeta('property', 'og:description', finalDesc);
    upsertMeta('property', 'og:url', canonical);
    upsertMeta('property', 'og:site_name', siteConfig.brandName);
    upsertMeta('property', 'og:locale', OG_LOCALE_MAP[language as LocaleCode] || seoConfig.siteLocale || 'en_US');

    const rawImg = (seoConfig.ogImageUrl || '/og-image.jpg').trim();
    const safeOgImg =
      rawImg.startsWith('https://') || rawImg.startsWith('http://')
        ? rawImg
        : rawImg.startsWith('/') && !rawImg.startsWith('//')
          ? `${base}${rawImg}`
          : `${base}/og-image.jpg`;

    upsertMeta('property', 'og:image', safeOgImg);
    upsertMeta('property', 'og:image:alt', finalTitle);
    if (safeOgImg.endsWith('/og-image.jpg')) {
      upsertMeta('property', 'og:image:width', '1376');
      upsertMeta('property', 'og:image:height', '768');
    }
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', finalTitle);
    upsertMeta('name', 'twitter:description', finalDesc);
    upsertMeta('name', 'twitter:image', safeOgImg);
    upsertMeta('name', 'twitter:image:alt', finalTitle);
    if (seoConfig.twitterHandle) {
      const handle = seoConfig.twitterHandle.startsWith('@')
        ? seoConfig.twitterHandle
        : `@${seoConfig.twitterHandle}`;
      upsertMeta('name', 'twitter:site', handle);
    }

    if (seoConfig.googleVerification) {
      upsertMeta('name', 'google-site-verification', seoConfig.googleVerification);
    }
    if (seoConfig.bingVerification) {
      upsertMeta('name', 'msvalidate.01', seoConfig.bingVerification);
    }
    if (seoConfig.yandexVerification) {
      upsertMeta('name', 'yandex-verification', seoConfig.yandexVerification);
    }

    let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement('link');
      link.rel = 'canonical';
      document.head.appendChild(link);
    }
    link.href = canonical;

    // Sync reciprocal hreflang alternate links (+ x-default)
    document.querySelectorAll('link[rel="alternate"][hreflang]').forEach((el) => el.remove());
    if (!noIndex && isLocalizablePath(unprefixedPath)) {
      const alternates = buildHreflangLinks(base, unprefixedPath);
      for (const alt of alternates) {
        const altEl = document.createElement('link');
        altEl.rel = 'alternate';
        altEl.hreflang = alt.hreflang;
        altEl.href = alt.href;
        document.head.appendChild(altEl);
      }
    }

    // Remove static & SSR JSON-LD blocks so there is only ONE authoritative @graph in DOM
    for (const staleId of ['ilovetools-static-ldjson', 'ilovetools-ssr-ldjson', 'ilovetools-dynamic-ldjson']) {
      document.getElementById(staleId)?.remove();
    }

    const orgId = `${base}/#organization`;
    const graph: Array<Record<string, unknown>> = [];
    if (seoConfig.organizationSchemaEnabled) {
      const sameAsLinks = Array.from(
        new Set([siteConfig.parentUrl, base].filter((u): u is string => Boolean(u && u.startsWith('http'))))
      );
      graph.push({
        '@type': 'Organization',
        '@id': orgId,
        name: siteConfig.parentBrand,
        url: siteConfig.parentUrl,
        sameAs: sameAsLinks,
        brand: {
          '@type': 'Brand',
          name: siteConfig.brandName,
          url: base,
        },
        contactPoint: {
          '@type': 'ContactPoint',
          contactType: 'customer support',
          url: `${base}/contact`,
          ...(siteConfig.contactEmail ? { email: siteConfig.contactEmail } : {}),
          availableLanguage: [...ALL_LOCALE_CODES],
        },
      });
    }
    if (seoConfig.websiteSchemaEnabled && isHome) {
      graph.push({
        '@type': 'WebSite',
        '@id': `${base}/#website`,
        name: siteConfig.brandName,
        url: base,
        inLanguage: [...ALL_LOCALE_CODES],
        description: finalDesc,
        publisher: { '@id': orgId },
        potentialAction: {
          '@type': 'SearchAction',
          target: `${base}/all-tools?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      });
    }
    if (seoConfig.webAppSchemaEnabled && isHome) {
      graph.push({
        '@type': 'WebApplication',
        '@id': `${base}/#webapp`,
        name: siteConfig.brandName,
        url: base,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'All',
        browserRequirements: 'Requires a modern web browser with JavaScript enabled.',
        isAccessibleForFree: true,
        inLanguage: [...ALL_LOCALE_CODES],
        image: safeOgImg,
        description: finalDesc,
        provider: { '@id': orgId },
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
      });
    }
    if (schemas.length > 0) {
      for (const s of schemas) {
        if (isHome && (s['@type'] === 'WebSite' || s['@type'] === 'WebApplication')) continue;
        graph.push({
          ...s,
          ...(s['@type'] === 'SoftwareApplication'
            ? {
                isAccessibleForFree: true,
                browserRequirements: 'Requires a modern web browser with JavaScript enabled.',
                inLanguage: [...ALL_LOCALE_CODES],
                image: safeOgImg,
                provider: { '@id': orgId },
              }
            : {}),
        });
      }
    }

    if (graph.length > 0) {
      const script = document.createElement('script');
      script.id = 'ilovetools-dynamic-ldjson';
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph });
      document.head.appendChild(script);
    }
  }, [title, description, canonicalPath, noIndex, structuredData, seoConfig, siteConfig, language]);

  return null;
}
