import DOMPurify from 'dompurify';

const SAFE_URL_REGEX = /^(?:https?:\/\/|mailto:|\/|#)/i;

let hooksConfigured = false;

function ensureHooks() {
  if (hooksConfigured || typeof window === 'undefined') return;
  hooksConfigured = true;
  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (node.tagName === 'A') {
      const href = node.getAttribute('href') || '';
      if (href && !SAFE_URL_REGEX.test(href.trim())) {
        node.removeAttribute('href');
      }
      if (node.getAttribute('target') === '_blank') {
        node.setAttribute('rel', 'noopener noreferrer');
      }
    }
    if (node.tagName === 'IMG') {
      const src = node.getAttribute('src') || '';
      if (src && !/^(?:https?:\/\/|\/)/i.test(src.trim())) {
        node.removeAttribute('src');
      }
      node.setAttribute('loading', 'lazy');
    }
    if (node.hasAttribute('style')) {
      const raw = node.getAttribute('style') || '';
      // Strip any CSS values that could invoke remote fetches, expressions, or break page layout
      if (/url\s*\(|expression\s*\(|javascript:|behavior:|@import/i.test(raw)) {
        node.removeAttribute('style');
      } else {
        const cleaned = raw
          .split(';')
          .map((part) => part.trim())
          .filter((part) => {
            if (!part) return false;
            const colonIdx = part.indexOf(':');
            if (colonIdx === -1) return false;
            const prop = part.slice(0, colonIdx).trim().toLowerCase();
            const val = part.slice(colonIdx + 1).trim().toLowerCase();
            if (prop === 'position' && (val.includes('fixed') || val.includes('absolute'))) return false;
            if (prop === 'z-index') return false;
            return true;
          })
          .join('; ');
        if (cleaned) {
          node.setAttribute('style', cleaned);
        } else {
          node.removeAttribute('style');
        }
      }
    }
  });
}

export function sanitizePageHtml(rawHtml: string): string {
  if (!rawHtml) return '';
  if (typeof window === 'undefined') return '';
  ensureHooks();
  return DOMPurify.sanitize(rawHtml, {
    ALLOWED_TAGS: [
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'p', 'br', 'hr',
      'ul', 'ol', 'li',
      'strong', 'b', 'em', 'i', 'u', 's', 'small', 'mark', 'code', 'pre', 'blockquote',
      'a', 'span', 'div', 'section', 'article',
      'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td',
      'dl', 'dt', 'dd',
      'img', 'figure', 'figcaption',
    ],
    ALLOWED_ATTR: [
      'class', 'id', 'style', 'href', 'target', 'rel', 'title',
      'src', 'alt', 'width', 'height', 'loading',
      'colspan', 'rowspan',
    ],
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'textarea', 'select', 'svg', 'math', 'meta', 'link', 'base'],
    ALLOW_DATA_ATTR: false,
  });
}
