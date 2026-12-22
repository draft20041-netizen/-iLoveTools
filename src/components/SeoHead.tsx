import { useEffect } from 'react';
import { useApp } from '../context/AppContext';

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
  const { seoConfig, siteConfig } = useApp();

  useEffect(() => {
    const isHome = canonicalPath === '/' || (!canonicalPath && window.location.pathname === '/');
    const finalTitle = isHome
      ? title || seoConfig.defaultTitle
      : (seoConfig.titleTemplate || '%s | iLoveTools').replace('%s', title);
    const finalDesc = description || seoConfig.defaultDescription;
    const base = (seoConfig.canonicalBaseUrl || siteConfig.siteUrl || window.location.origin).replace(/\/+$/, '');
    const path = canonicalPath || window.location.pathname || '/';
    const canonical = `${base}${path.startsWith('/') ? path : `/${path}`}`;

    document.title = finalTitle;
    upsertMeta('name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow');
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
    if (seoConfig.siteLocale) {
      upsertMeta('property', 'og:locale', seoConfig.siteLocale);
    }
    upsertMeta('name', 'twitter:card', seoConfig.ogImageUrl ? 'summary_large_image' : 'summary');
    upsertMeta('name', 'twitter:title', finalTitle);
    upsertMeta('name', 'twitter:description', finalDesc);
    if (seoConfig.twitterHandle) {
      const handle = seoConfig.twitterHandle.startsWith('@')
        ? seoConfig.twitterHandle
        : `@${seoConfig.twitterHandle}`;
      upsertMeta('name', 'twitter:site', handle);
    }
    if (seoConfig.ogImageUrl) {
      const rawImg = seoConfig.ogImageUrl.trim();
      const safeOgImg =
        rawImg.startsWith('https://') || rawImg.startsWith('http://')
          ? rawImg
          : rawImg.startsWith('/') && !rawImg.startsWith('//')
            ? `${base}${rawImg}`
            : '';
      if (safeOgImg) {
        upsertMeta('property', 'og:image', safeOgImg);
        upsertMeta('name', 'twitter:image', safeOgImg);
      }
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

    const ldId = 'ilovetools-dynamic-ldjson';
    const existing = document.getElementById(ldId);
    if (existing) existing.remove();

    const graph: Array<Record<string, unknown>> = [];
    if (seoConfig.organizationSchemaEnabled) {
      graph.push({
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: siteConfig.parentBrand,
        url: siteConfig.parentUrl,
        brand: {
          '@type': 'Brand',
          name: siteConfig.brandName,
          url: base,
        },
      });
    }
    if (seoConfig.websiteSchemaEnabled && isHome) {
      graph.push({
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: siteConfig.brandName,
        url: base,
        description: finalDesc,
        potentialAction: {
          '@type': 'SearchAction',
          target: `${base}/all-tools?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      });
    }
    if (seoConfig.webAppSchemaEnabled && isHome) {
      graph.push({
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: siteConfig.brandName,
        url: base,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'All',
        description: finalDesc,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
      });
    }
    if (schemas.length > 0) {
      graph.push(...schemas);
    }

    if (graph.length > 0) {
      const script = document.createElement('script');
      script.id = ldId;
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(graph.length === 1 ? graph[0] : { '@context': 'https://schema.org', '@graph': graph });
      document.head.appendChild(script);
    }
  }, [title, description, canonicalPath, noIndex, structuredData, seoConfig, siteConfig]);

  return null;
}
