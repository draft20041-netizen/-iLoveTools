import type {
  ContentPagesMap,
  SeoConfig,
  SitemapChangeFreq,
  SitemapEntryMeta,
  SiteConfig,
  ToolCategory,
  ToolDefinition,
  ToolOverride,
} from '../types.ts';
import { CATEGORY_META, TOOLS_CATALOG } from './tools.ts';
import { GUIDES_CATALOG } from './guides.ts';

export interface ToolFormatMeta {
  inputFormats: string[];
  outputFormats: string[];
  processingMode: string;
  useCases: string[];
  features: string[];
}

export interface LandingPageConfig {
  path: string;
  title: string;
  h1: string;
  description: string;
  intro: string;
  toolIds: string[];
  highlights: string[];
  faqs: Array<{ question: string; answer: string }>;
  relatedLinks: Array<{ label: string; path: string }>;
}

export const SEO_LANDING_PAGES: Record<string, LandingPageConfig> = {
  '/image-to-pdf': {
    path: '/image-to-pdf',
    title: 'Image to PDF Converter – JPG, PNG & WebP to PDF Online',
    h1: 'Image to PDF Converter Tools',
    description:
      'Convert JPG, PNG, and WebP images into a multi-page PDF document directly in your browser. Arrange page order, set page size, and adjust margins for free.',
    intro:
      'Turn scanned receipts, photos, design proofs, and screenshots into print-ready PDF files without uploading your images to remote servers.',
    toolIds: ['jpg-to-pdf', 'png-to-pdf', 'merge-pdf', 'compress-pdf', 'batch-watermark-pdf'],
    highlights: [
      'Combine multiple JPG, PNG, or WebP files into one ordered PDF.',
      'Choose A4, US Letter, or Auto-Fit image dimensions with custom margins.',
      'Follow up with Compress PDF or Batch PDF Watermark in one seamless workflow.',
    ],
    faqs: [
      {
        question: 'Can I combine JPG and PNG images into a single PDF?',
        answer: 'Yes. Both JPG to PDF and PNG to PDF accept multiple images, let you reorder pages, and package them into one clean PDF document.',
      },
      {
        question: 'Are my photos uploaded to an external server?',
        answer: 'No. Page layout and PDF assembly run completely inside your web browser using pdf-lib.',
      },
    ],
    relatedLinks: [
      { label: 'All PDF Tools', path: '/pdf-tools' },
      { label: 'PDF to Image Tools', path: '/pdf-to-image' },
      { label: 'All Image Tools', path: '/image-tools' },
      { label: 'Public Tools Directory', path: '/directory' },
    ],
  },
  '/pdf-to-image': {
    path: '/pdf-to-image',
    title: 'PDF to Image Converter – Export PDF Pages to JPG & PNG',
    h1: 'PDF to Image Converter Tools',
    description:
      'Convert PDF pages to high-resolution JPG or PNG images in your browser. Process single or multiple PDF files in batch and download all images as a ZIP.',
    intro:
      'Extract individual slides, crisp diagrams, or printable page images from any PDF document using high-DPI browser rendering.',
    toolIds: ['pdf-to-jpg', 'pdf-to-png', 'extract-pdf-pages', 'image-compressor', 'image-resizer'],
    highlights: [
      'Batch convert multiple PDF documents into JPG or PNG pages simultaneously.',
      'Export transparent or lossless PNG frames or compact JPG previews.',
      'Resize, crop, or adjust brightness and contrast immediately with Image Tools.',
    ],
    faqs: [
      {
        question: 'Can I convert multiple PDFs to images at once?',
        answer: 'Yes. Both PDF to JPG and PDF to PNG support multi-file batch queues and bundle your exported pages into an organized ZIP download.',
      },
      {
        question: 'Should I choose JPG or PNG for PDF page export?',
        answer: 'Choose PNG for crisp text, charts, and diagrams, or JPG when sharing scanned pages at smaller file sizes.',
      },
    ],
    relatedLinks: [
      { label: 'Image to PDF Tools', path: '/image-to-pdf' },
      { label: 'All PDF Tools', path: '/pdf-tools' },
      { label: 'All Image Tools', path: '/image-tools' },
      { label: 'Learning Guides', path: '/guides' },
    ],
  },
};

export interface StaticPageMeta {
  path: string;
  title: string;
  h1: string;
  description: string;
  priority: string;
  changefreq: string;
}

export const STATIC_PUBLIC_PAGES: StaticPageMeta[] = [
  {
    path: '/',
    title: 'iLoveTools – Free Online PDF, Image & Productivity Tools',
    h1: 'Fast, Free & Private Online Utilities',
    description:
      'Free online tools by Thard Studio to merge, split, compress, and convert PDFs, edit images, generate QR codes, shorten URLs, and format developer data without signup.',
    priority: '1.0',
    changefreq: 'daily',
  },
  {
    path: '/all-tools',
    title: 'All Free Online Tools',
    h1: 'All Free Online Tools',
    description: 'Browse every PDF, image, QR code, URL, text, developer, and calculator tool available on iLoveTools.',
    priority: '0.9',
    changefreq: 'weekly',
  },
  {
    path: '/directory',
    title: 'Public Tools Directory & Format Index',
    h1: 'iLoveTools Public Tools Directory',
    description:
      'Complete machine- and human-readable catalog of iLoveTools utilities with supported input/output formats, processing modes, and direct tool links.',
    priority: '0.9',
    changefreq: 'weekly',
  },
  {
    path: '/guides',
    title: 'Tutorials & Practical Guides',
    h1: 'iLoveTools Learning Center & Guides',
    description:
      'Step-by-step guides on PDF compression, 300 DPI passport photo sizing, image formats (JPG/PNG/WebP/AVIF), and privacy-first browser workflows.',
    priority: '0.8',
    changefreq: 'weekly',
  },
  {
    path: '/pdf-tools',
    title: 'PDF Tools – Merge, Split, Compress & Convert PDFs',
    h1: 'Free Online PDF Tools',
    description: CATEGORY_META.pdf.description,
    priority: '0.9',
    changefreq: 'weekly',
  },
  {
    path: '/image-tools',
    title: 'Image Tools – Compress, Resize, Filter & Convert Images',
    h1: 'Free Online Image Tools',
    description: CATEGORY_META.image.description,
    priority: '0.9',
    changefreq: 'weekly',
  },
  {
    path: '/image-to-pdf',
    title: SEO_LANDING_PAGES['/image-to-pdf'].title,
    h1: SEO_LANDING_PAGES['/image-to-pdf'].h1,
    description: SEO_LANDING_PAGES['/image-to-pdf'].description,
    priority: '0.85',
    changefreq: 'weekly',
  },
  {
    path: '/pdf-to-image',
    title: SEO_LANDING_PAGES['/pdf-to-image'].title,
    h1: SEO_LANDING_PAGES['/pdf-to-image'].h1,
    description: SEO_LANDING_PAGES['/pdf-to-image'].description,
    priority: '0.85',
    changefreq: 'weekly',
  },
  {
    path: '/qr-tools',
    title: 'QR Code Tools – Generator & Scanner',
    h1: 'Free Online QR Code Tools',
    description: CATEGORY_META.qr.description,
    priority: '0.85',
    changefreq: 'weekly',
  },
  {
    path: '/url-tools',
    title: 'URL & Link Tools – Shortener, UTM Builder & Encoder',
    h1: 'Free Online URL & Link Tools',
    description: CATEGORY_META.url.description,
    priority: '0.85',
    changefreq: 'weekly',
  },
  {
    path: '/text-tools',
    title: 'Text Tools – Word Counter, Case Converter & JSON Formatter',
    h1: 'Free Online Text Tools',
    description: CATEGORY_META.text.description,
    priority: '0.8',
    changefreq: 'weekly',
  },
  {
    path: '/developer-tools',
    title: 'Developer Tools – Password, UUID, Hash & Code Minifiers',
    h1: 'Free Online Developer Tools',
    description: CATEGORY_META.dev.description,
    priority: '0.8',
    changefreq: 'weekly',
  },
  {
    path: '/about',
    title: 'About iLoveTools',
    h1: 'About iLoveTools by Thard Studio',
    description: 'Learn how iLoveTools builds fast, accessible, privacy-first browser utilities with zero accounts.',
    priority: '0.6',
    changefreq: 'monthly',
  },
  {
    path: '/contact',
    title: 'Contact Thard Studio',
    h1: 'Contact Us',
    description: 'Get in touch with the iLoveTools and Thard Studio team for feedback, bug reports, or support.',
    priority: '0.5',
    changefreq: 'monthly',
  },
  {
    path: '/privacy-policy',
    title: 'Privacy Policy',
    h1: 'Privacy Policy',
    description: 'Read how iLoveTools protects user privacy through client-side file processing and transparent consent controls.',
    priority: '0.4',
    changefreq: 'monthly',
  },
  {
    path: '/terms-of-service',
    title: 'Terms of Service',
    h1: 'Terms of Service',
    description: 'Review the terms of service for using iLoveTools online utilities.',
    priority: '0.4',
    changefreq: 'monthly',
  },
  {
    path: '/cookie-policy',
    title: 'Cookie Policy',
    h1: 'Cookie Policy',
    description: 'Understand essential storage, analytics consent choices, and cookie usage on iLoveTools.',
    priority: '0.4',
    changefreq: 'monthly',
  },
];

export function getToolFormats(tool: ToolDefinition): ToolFormatMeta {
  const id = tool.id;
  if (id === 'pdf-to-jpg') {
    return {
      inputFormats: ['PDF (.pdf)'],
      outputFormats: ['JPG (.jpg)', 'ZIP archive (batch)'],
      processingMode: 'Client-side in your browser',
      useCases: ['Share document pages on social media', 'Embed report snapshots into slides', 'Batch convert multi-page PDFs'],
      features: ['Multi-PDF batch queue', 'Adjustable DPI resolution', 'Automatic ZIP download for multiple pages'],
    };
  }
  if (id === 'pdf-to-png') {
    return {
      inputFormats: ['PDF (.pdf)'],
      outputFormats: ['PNG (.png)', 'ZIP archive (batch)'],
      processingMode: 'Client-side in your browser',
      useCases: ['Extract lossless diagrams and charts', 'Save high-sharpness page graphics', 'Batch export documentation sheets'],
      features: ['Lossless PNG export', 'Batch processing across files', 'No server upload required'],
    };
  }
  if (id === 'jpg-to-pdf' || id === 'png-to-pdf') {
    return {
      inputFormats: id === 'jpg-to-pdf' ? ['JPG / JPEG (.jpg, .jpeg)'] : ['PNG (.png)'],
      outputFormats: ['PDF (.pdf)'],
      processingMode: 'Client-side in your browser',
      useCases: ['Combine scanned receipts or notes', 'Compile portfolios into one PDF', 'Prepare printable photo documents'],
      features: ['Drag-and-drop page ordering', 'A4, US Letter, or Auto page sizing', 'Adjustable margins'],
    };
  }
  if (id === 'batch-watermark-pdf') {
    return {
      inputFormats: ['PDF (.pdf)', 'PNG / JPG / WebP / SVG (optional watermark logo)'],
      outputFormats: ['PDF (.pdf)', 'ZIP archive (batch)'],
      processingMode: 'Client-side in your browser',
      useCases: ['Stamp CONFIDENTIAL or DRAFT on client deliverables', 'Brand multi-file PDF packets with a logo', 'Protect portfolios with tiled watermarks'],
      features: ['Text & transparent image logo watermarks', '3×3 grid & repeat tile placement', 'Page target filters (all, odd, even, custom ranges)'],
    };
  }
  if (id === 'batch-pdf-metadata-editor' || id === 'pdf-metadata-editor') {
    return {
      inputFormats: ['PDF (.pdf)'],
      outputFormats: ['PDF (.pdf)', 'ZIP archive (batch)'],
      processingMode: 'Client-side in your browser',
      useCases: ['Standardize Title and Author across PDFs', 'Update SEO keywords before publishing PDFs', 'Scrub sensitive creator/producer fields'],
      features: ['Read & edit Title, Author, Subject, Keywords, Creator, Producer', 'Quick privacy metadata strip', 'Single or batch ZIP export'],
    };
  }
  if (id === 'passport-photo-resizer' || id === 'stamp-photo-maker' || id === 'id-photo-sheet-maker') {
    return {
      inputFormats: ['JPG', 'PNG', 'WebP'],
      outputFormats: ['JPG (300 DPI)', 'PNG', 'Printable 4×6 / 5×7 / A4 / Letter sheet'],
      processingMode: 'Client-side in your browser',
      useCases: ['Prepare visa and passport portraits', 'Create 20×25 mm stamp-size photos', 'Print multi-copy ID sheets at home or photo labs'],
      features: ['20+ country passport presets & custom dimensions', 'Free zoom and drag positioning', 'Optional cut guides & printable paper sheets'],
    };
  }
  if (id === 'image-filters') {
    return {
      inputFormats: ['JPG', 'PNG', 'WebP', 'GIF'],
      outputFormats: ['PNG', 'JPG', 'WebP', 'ZIP archive (batch)'],
      processingMode: 'Client-side in your browser',
      useCases: ['Tune exposure, contrast, and color vibrance', 'Apply soft blur or vintage presets', 'Batch enhance product photos'],
      features: ['Brightness, Contrast, Saturation, Blur, Hue, Sepia, Grayscale & Vignette sliders', 'Quick visual presets & Before/After toggle', 'Batch ZIP download'],
    };
  }
  if (tool.category === 'pdf') {
    return {
      inputFormats: ['PDF (.pdf)'],
      outputFormats: ['PDF (.pdf)', 'ZIP (for multi-file splits/batches)'],
      processingMode: 'Client-side in your browser',
      useCases: ['Organize reports and contracts', 'Shrink files for email or form uploads', 'Prepare clean PDFs for sharing'],
      features: ['Runs locally without uploading documents', 'Instant download', 'No watermarks or page limits'],
    };
  }
  if (tool.category === 'image') {
    return {
      inputFormats: ['JPG / JPEG', 'PNG', 'WebP', 'AVIF (browser-supported)'],
      outputFormats: ['WebP', 'JPG', 'PNG', 'ZIP archive (batch)'],
      processingMode: 'Client-side in your browser',
      useCases: ['Optimize website images for faster Core Web Vitals', 'Batch resize and enhance photos', 'Strip EXIF metadata before publishing'],
      features: ['Multi-image batch support', 'Integrated Brightness, Contrast, Saturation & Blur sliders', 'Local HTML5 Canvas rendering'],
    };
  }
  if (tool.category === 'qr') {
    return {
      inputFormats: id === 'qr-code-scanner' ? ['PNG / JPG / WebP / Camera'] : ['URL, Wi-Fi, Text, Email, Phone'],
      outputFormats: id === 'qr-code-scanner' ? ['Decoded text / URL'] : ['PNG', 'SVG vector'],
      processingMode: 'Client-side in your browser',
      useCases: ['Share Wi-Fi credentials cleanly', 'Print high-res SVG QR codes on flyers', 'Decode uploaded QR screenshots'],
      features: ['Custom foreground & background colors', 'Sharp vector SVG export', 'No tracking middlemen'],
    };
  }
  if (tool.category === 'url') {
    const isNetwork = id === 'url-shortener' || id === 'redirect-checker';
    return {
      inputFormats: ['HTTP / HTTPS URLs', 'Query / UTM parameters'],
      outputFormats: isNetwork ? ['Short link / Redirect chain JSON'] : ['Encoded / Validated URL string'],
      processingMode: isNetwork ? 'Browser + Server endpoint (required for link resolution)' : 'Client-side in your browser',
      useCases: ['Create trackable campaign links', 'Audit HTTP 301/302 redirect hops', 'Encode query strings safely'],
      features: ['Instant validation', 'Copy-ready output', 'Zero signup required'],
    };
  }
  if (tool.category === 'text' || tool.category === 'dev') {
    return {
      inputFormats: ['Plain text', 'JSON / CSV / HTML / CSS / JS / XML / YAML / SQL'],
      outputFormats: ['Formatted text / code', 'Copyable snippet or downloadable file'],
      processingMode: 'Client-side in your browser',
      useCases: ['Format and validate API payloads', 'Convert between CSV, JSON, YAML, and TypeScript', 'Generate secure passwords, UUIDs, and SHA hashes'],
      features: ['Real-time instant processing', 'Clipboard-ready output', 'Private local execution'],
    };
  }
  return {
    inputFormats: ['Numeric / Date / Unit inputs'],
    outputFormats: ['Instant calculated values'],
    processingMode: 'Client-side in your browser',
    useCases: ['Quick financial & everyday calculations', 'Unit and measurement conversions'],
    features: ['Zero latency', 'Accessible on mobile and desktop'],
  };
}

export function getEffectiveToolsList(
  toolOverrides: Record<string, ToolOverride> = {}
): Array<ToolDefinition & { enabled: boolean }> {
  return TOOLS_CATALOG.map((t) => {
    const ov = toolOverrides[t.id];
    return {
      ...t,
      name: ov?.customName?.trim() || t.name,
      shortDescription: ov?.customDescription?.trim() || t.shortDescription,
      seoTitle: ov?.seoTitle?.trim() || t.seoTitle,
      seoDescription: ov?.seoDescription?.trim() || t.seoDescription,
      popular: ov?.popular !== undefined ? ov.popular : t.popular,
      enabled: ov ? ov.enabled !== false : true,
    };
  });
}

export function buildLlmsTxt(
  siteConfig: SiteConfig,
  seoConfig: SeoConfig,
  toolOverrides: Record<string, ToolOverride> = {}
): string {
  const baseUrl = (seoConfig.canonicalBaseUrl || siteConfig.siteUrl || 'https://ilovetools.thardstudio.com').replace(/\/+$/, '');
  const tools = getEffectiveToolsList(toolOverrides).filter((t) => t.enabled && !t.comingSoon);
  const categories = (Object.keys(CATEGORY_META) as ToolCategory[]).map((key) => {
    const meta = CATEGORY_META[key];
    const count = tools.filter((t) => t.category === key).length;
    return `- [${meta.name}](${baseUrl}${meta.path}): ${meta.description} (${count} live tools)`;
  });

  const featured = tools
    .filter((t) => t.popular)
    .slice(0, 14)
    .map((t) => `- [${t.name}](${baseUrl}${t.path}): ${t.shortDescription}`);

  return [
    `# ${siteConfig.brandName}`,
    '',
    `> ${seoConfig.defaultDescription}`,
    '',
    `- Brand: ${siteConfig.brandName} by ${siteConfig.parentBrand} (${siteConfig.parentUrl})`,
    `- Website: ${baseUrl}`,
    `- Pricing & Access: 100% free public web tools, no signup or account required`,
    `- Privacy Model: Most PDF, image, QR, text, and developer tools run locally in the user's browser`,
    `- Full Tool Catalog: ${baseUrl}/llms-full.txt`,
    `- Machine-Readable Index: ${baseUrl}/ai-index.json`,
    `- Public Tools Directory: ${baseUrl}/directory`,
    '',
    '## Categories & Landing Pages',
    ...categories,
    `- [Image to PDF Tools](${baseUrl}/image-to-pdf): ${SEO_LANDING_PAGES['/image-to-pdf'].description}`,
    `- [PDF to Image Tools](${baseUrl}/pdf-to-image): ${SEO_LANDING_PAGES['/pdf-to-image'].description}`,
    `- [Learning Center & Guides](${baseUrl}/guides): Practical tutorials covering PDF optimization, 300 DPI ID photos, and image formats.`,
    '',
    '## Popular Tools',
    ...featured,
    '',
  ].join('\n');
}

export function buildLlmsFullTxt(
  siteConfig: SiteConfig,
  seoConfig: SeoConfig,
  toolOverrides: Record<string, ToolOverride> = {}
): string {
  const baseUrl = (seoConfig.canonicalBaseUrl || siteConfig.siteUrl || 'https://ilovetools.thardstudio.com').replace(/\/+$/, '');
  const tools = getEffectiveToolsList(toolOverrides).filter((t) => t.enabled && !t.comingSoon);

  const lines: string[] = [
    `# ${siteConfig.brandName} — Complete Public Tools Documentation`,
    '',
    `Site: ${baseUrl}`,
    `Operator: ${siteConfig.parentBrand} (${siteConfig.parentUrl})`,
    `Summary: ${seoConfig.defaultDescription}`,
    `Access Policy: Public documentation and utilities require no registration, subscription, or authentication.`,
    '',
  ];

  for (const catKey of Object.keys(CATEGORY_META) as ToolCategory[]) {
    const cat = CATEGORY_META[catKey];
    const catTools = tools.filter((t) => t.category === catKey);
    if (!catTools.length) continue;
    lines.push(`## ${cat.name} (${baseUrl}${cat.path})`, '', cat.description, '');
    for (const tool of catTools) {
      const formats = getToolFormats(tool);
      lines.push(
        `### ${tool.name}`,
        `- URL: ${baseUrl}${tool.path}`,
        `- Summary: ${tool.shortDescription}`,
        `- Details: ${tool.longDescription}`,
        `- Inputs: ${formats.inputFormats.join(', ')}`,
        `- Outputs: ${formats.outputFormats.join(', ')}`,
        `- Execution: ${formats.processingMode}`,
        `- Steps: ${tool.steps.join(' -> ')}`,
        ''
      );
    }
  }

  lines.push('## Guides & Tutorials', '');
  for (const g of GUIDES_CATALOG) {
    lines.push(
      `### ${g.title}`,
      `- URL: ${baseUrl}/guides/${g.slug}`,
      `- Summary: ${g.description}`,
      `- Updated: ${g.updatedAt}`,
      ''
    );
  }

  return lines.join('\n');
}

export function buildAiIndexJson(
  siteConfig: SiteConfig,
  seoConfig: SeoConfig,
  toolOverrides: Record<string, ToolOverride> = {}
) {
  const baseUrl = (seoConfig.canonicalBaseUrl || siteConfig.siteUrl || 'https://ilovetools.thardstudio.com').replace(/\/+$/, '');
  const tools = getEffectiveToolsList(toolOverrides).filter((t) => t.enabled && !t.comingSoon);

  return {
    schemaVersion: '1.0',
    generatedAt: new Date().toISOString(),
    site: {
      name: siteConfig.brandName,
      parentBrand: siteConfig.parentBrand,
      parentUrl: siteConfig.parentUrl,
      url: baseUrl,
      description: seoConfig.defaultDescription,
      access: 'free-no-login',
      privacyNote: 'File processing tools execute client-side in the browser unless explicitly noted for network utilities.',
    },
    resources: {
      llmsTxt: `${baseUrl}/llms.txt`,
      llmsFullTxt: `${baseUrl}/llms-full.txt`,
      sitemapXml: `${baseUrl}/sitemap.xml`,
      directoryUrl: `${baseUrl}/directory`,
      guidesUrl: `${baseUrl}/guides`,
    },
    categories: (Object.keys(CATEGORY_META) as ToolCategory[]).map((key) => ({
      id: key,
      name: CATEGORY_META[key].name,
      url: `${baseUrl}${CATEGORY_META[key].path}`,
      description: CATEGORY_META[key].description,
      toolCount: tools.filter((t) => t.category === key).length,
    })),
    landingPages: Object.values(SEO_LANDING_PAGES).map((lp) => ({
      path: lp.path,
      url: `${baseUrl}${lp.path}`,
      title: lp.h1,
      description: lp.description,
      toolIds: lp.toolIds,
    })),
    guides: GUIDES_CATALOG.map((g) => ({
      slug: g.slug,
      url: `${baseUrl}/guides/${g.slug}`,
      title: g.title,
      description: g.description,
      category: g.category,
      updatedAt: g.updatedAt,
    })),
    tools: tools.map((tool) => {
      const fm = getToolFormats(tool);
      return {
        id: tool.id,
        name: tool.name,
        category: tool.category,
        subCategory: tool.subCategory,
        path: tool.path,
        url: `${baseUrl}${tool.path}`,
        shortDescription: tool.shortDescription,
        longDescription: tool.longDescription,
        keywords: tool.keywords,
        inputFormats: fm.inputFormats,
        outputFormats: fm.outputFormats,
        processingMode: fm.processingMode,
        steps: tool.steps,
      };
    }),
  };
}

export interface ResolvedRouteSeo {
  status: number;
  title: string;
  description: string;
  canonicalPath: string;
  noIndex: boolean;
  h1: string;
  bodySummary: string;
  structuredData: Array<Record<string, unknown>>;
  imageUrls: string[];
}

export function resolveRouteSeo(
  rawPathname: string,
  siteConfig: SiteConfig,
  seoConfig: SeoConfig,
  toolOverrides: Record<string, ToolOverride> = {},
  pages?: Partial<ContentPagesMap>
): ResolvedRouteSeo {
  const cleanPath = rawPathname !== '/' ? rawPathname.replace(/\/+$/, '') : '/';
  const baseUrl = (seoConfig.canonicalBaseUrl || siteConfig.siteUrl || 'https://ilovetools.thardstudio.com').replace(/\/+$/, '');
  const formatTitle = (t: string, isHome = false) =>
    isHome
      ? t || seoConfig.defaultTitle
      : (seoConfig.titleTemplate || '%s | iLoveTools').replace('%s', t);

  const commonSchemas: Array<Record<string, unknown>> = [];
  if (seoConfig.organizationSchemaEnabled) {
    commonSchemas.push({
      '@type': 'Organization',
      name: siteConfig.parentBrand,
      url: siteConfig.parentUrl,
      brand: {
        '@type': 'Brand',
        name: siteConfig.brandName,
        url: baseUrl,
      },
    });
  }

  // Admin stays private & noindex
  if (cleanPath === '/admin') {
    return {
      status: 200,
      title: formatTitle('Admin Console'),
      description: 'Private site administration panel.',
      canonicalPath: '/admin',
      noIndex: true,
      h1: 'Admin Console',
      bodySummary: 'Private admin portal.',
      structuredData: [],
      imageUrls: [],
    };
  }

  // Check static public pages
  const staticMeta = STATIC_PUBLIC_PAGES.find((p) => p.path === cleanPath);
  if (staticMeta) {
    const isHome = cleanPath === '/';
    const pageData =
      cleanPath === '/about'
        ? pages?.about
        : cleanPath === '/privacy-policy'
          ? pages?.privacy
          : cleanPath === '/terms-of-service'
            ? pages?.terms
            : cleanPath === '/cookie-policy'
              ? pages?.cookies
              : undefined;

    const title = pageData?.title ? formatTitle(pageData.title, false) : isHome ? seoConfig.defaultTitle : formatTitle(staticMeta.title, false);
    const description = pageData?.subtitle || staticMeta.description;
    const schemas = [...commonSchemas];

    if (isHome) {
      if (seoConfig.websiteSchemaEnabled) {
        schemas.push({
          '@type': 'WebSite',
          name: siteConfig.brandName,
          url: baseUrl,
          description,
          potentialAction: {
            '@type': 'SearchAction',
            target: `${baseUrl}/all-tools?q={search_term_string}`,
            'query-input': 'required name=search_term_string',
          },
        });
      }
      if (seoConfig.webAppSchemaEnabled) {
        schemas.push({
          '@type': 'WebApplication',
          name: siteConfig.brandName,
          url: baseUrl,
          applicationCategory: 'UtilitiesApplication',
          operatingSystem: 'All',
          description,
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        });
      }
    } else {
      schemas.push({
        '@type': 'WebPage',
        name: staticMeta.h1,
        url: `${baseUrl}${cleanPath}`,
        description,
      });
      schemas.push({
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
          { '@type': 'ListItem', position: 2, name: staticMeta.h1, item: `${baseUrl}${cleanPath}` },
        ],
      });
      const lp = SEO_LANDING_PAGES[cleanPath];
      if (lp && lp.faqs.length) {
        schemas.push({
          '@type': 'FAQPage',
          mainEntity: lp.faqs.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: { '@type': 'Answer', text: f.answer },
          })),
        });
      }
    }

    return {
      status: 200,
      title,
      description,
      canonicalPath: cleanPath,
      noIndex: false,
      h1: staticMeta.h1,
      bodySummary: description,
      structuredData: schemas,
      imageUrls: [],
    };
  }

  // Guide article route
  if (cleanPath.startsWith('/guides/')) {
    const slug = cleanPath.slice('/guides/'.length);
    const guide = GUIDES_CATALOG.find((g) => g.slug === slug);
    if (guide) {
      return {
        status: 200,
        title: formatTitle(guide.title),
        description: guide.description,
        canonicalPath: `/guides/${guide.slug}`,
        noIndex: false,
        h1: guide.title,
        bodySummary: `${guide.description} ${guide.sections.map((s) => `${s.heading}: ${s.paragraphs.join(' ')}`).join(' ')}`,
        structuredData: [
          ...commonSchemas,
          {
            '@type': 'Article',
            headline: guide.title,
            description: guide.description,
            datePublished: guide.publishedAt,
            dateModified: guide.updatedAt,
            author: { '@type': 'Organization', name: siteConfig.parentBrand, url: siteConfig.parentUrl },
            publisher: { '@type': 'Organization', name: siteConfig.brandName, url: baseUrl },
            mainEntityOfPage: `${baseUrl}/guides/${guide.slug}`,
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
              { '@type': 'ListItem', position: 2, name: 'Guides', item: `${baseUrl}/guides` },
              { '@type': 'ListItem', position: 3, name: guide.title, item: `${baseUrl}/guides/${guide.slug}` },
            ],
          },
          ...(guide.faqs.length
            ? [
                {
                  '@type': 'FAQPage',
                  mainEntity: guide.faqs.map((f) => ({
                    '@type': 'Question',
                    name: f.question,
                    acceptedAnswer: { '@type': 'Answer', text: f.answer },
                  })),
                },
              ]
            : []),
        ],
        imageUrls: [],
      };
    }
  }

  // Tool route
  const tools = getEffectiveToolsList(toolOverrides);
  const tool = tools.find((t) => t.path === cleanPath && t.enabled);
  if (tool) {
    const cat = CATEGORY_META[tool.category];
    const fm = getToolFormats(tool);
    const title = formatTitle(tool.seoTitle || `${tool.name} – Free Online Tool`);
    const description = tool.seoDescription || tool.shortDescription;
    const schemas: Array<Record<string, unknown>> = [
      ...commonSchemas,
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
          { '@type': 'ListItem', position: 2, name: cat.name, item: `${baseUrl}${cat.path}` },
          { '@type': 'ListItem', position: 3, name: tool.name, item: `${baseUrl}${tool.path}` },
        ],
      },
      {
        '@type': 'SoftwareApplication',
        name: tool.name,
        applicationCategory: 'UtilityApplication',
        operatingSystem: 'All',
        description: tool.seoDescription || tool.longDescription,
        url: `${baseUrl}${tool.path}`,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      },
    ];
    if (tool.faqs.length) {
      schemas.push({
        '@type': 'FAQPage',
        mainEntity: tool.faqs.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: { '@type': 'Answer', text: f.answer },
        })),
      });
    }

    return {
      status: 200,
      title,
      description,
      canonicalPath: tool.path,
      noIndex: false,
      h1: tool.name,
      bodySummary: `${tool.longDescription} Input formats: ${fm.inputFormats.join(', ')}. Output formats: ${fm.outputFormats.join(', ')}. ${tool.steps.join(' ')}`,
      structuredData: schemas,
      imageUrls: [],
    };
  }

  return {
    status: 404,
    title: formatTitle('Page Not Found (404)'),
    description: 'The requested page or tool could not be found on iLoveTools.',
    canonicalPath: cleanPath,
    noIndex: true,
    h1: '404 – Page Not Found',
    bodySummary: 'The tool or page you requested could not be found.',
    structuredData: [],
    imageUrls: [],
  };
}

export const SITEMAP_CHANGE_FREQS: SitemapChangeFreq[] = [
  'always',
  'hourly',
  'daily',
  'weekly',
  'monthly',
  'yearly',
  'never',
];

const LANDING_HUB_PATHS = new Set([
  '/',
  '/all-tools',
  '/directory',
  '/guides',
  '/pdf-tools',
  '/image-tools',
  '/image-to-pdf',
  '/pdf-to-image',
  '/qr-tools',
  '/url-tools',
  '/text-tools',
  '/developer-tools',
]);

export function sanitizeSitemapDate(val: unknown, fallback: string): string {
  if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val.trim())) {
    return val.trim();
  }
  return fallback;
}

export function clampSitemapPriority(val: unknown, fallback: number): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.round(Math.max(0, Math.min(1, n)) * 100) / 100;
}

export function formatSitemapPriority(priority: number): string {
  const clamped = clampSitemapPriority(priority, 0.8);
  return clamped.toFixed(2).replace(/(\.\d)0$/, '$1');
}

export function buildDefaultSitemapEntries(
  toolOverrides: Record<string, ToolOverride> = {},
  existingEntries?: Record<string, Partial<SitemapEntryMeta>> | null,
  today = new Date().toISOString().slice(0, 10),
  options: { touchLastmod?: boolean; resetDefaults?: boolean } = {}
): Record<string, SitemapEntryMeta> {
  const result: Record<string, SitemapEntryMeta> = {};
  const existing = options.resetDefaults ? {} : existingEntries || {};

  const mergeEntry = (
    path: string,
    defaults: SitemapEntryMeta
  ): SitemapEntryMeta => {
    const prev = existing[path];
    if (!prev || typeof prev !== 'object') {
      return options.touchLastmod ? { ...defaults, lastmod: today } : defaults;
    }
    const freq = SITEMAP_CHANGE_FREQS.includes(prev.changefreq as SitemapChangeFreq)
      ? (prev.changefreq as SitemapChangeFreq)
      : defaults.changefreq;
    return {
      path,
      label: defaults.label,
      type: defaults.type,
      lastmod: options.touchLastmod
        ? today
        : sanitizeSitemapDate(prev.lastmod, defaults.lastmod),
      priority: clampSitemapPriority(prev.priority, defaults.priority),
      changefreq: freq,
      included: typeof prev.included === 'boolean' ? prev.included : defaults.included,
    };
  };

  for (const page of STATIC_PUBLIC_PAGES) {
    const type: SitemapEntryMeta['type'] = LANDING_HUB_PATHS.has(page.path)
      ? 'landing'
      : 'page';
    const defaultPriority = clampSitemapPriority(Number(page.priority), 0.8);
    const defaultFreq = SITEMAP_CHANGE_FREQS.includes(page.changefreq as SitemapChangeFreq)
      ? (page.changefreq as SitemapChangeFreq)
      : 'weekly';
    result[page.path] = mergeEntry(page.path, {
      path: page.path,
      label: page.path === '/' ? 'Homepage (/)' : page.h1,
      type,
      lastmod: today,
      priority: defaultPriority,
      changefreq: defaultFreq,
      included: true,
    });
  }

  for (const guide of GUIDES_CATALOG) {
    const guidePath = `/guides/${guide.slug}`;
    result[guidePath] = mergeEntry(guidePath, {
      path: guidePath,
      label: guide.title,
      type: 'guide',
      lastmod: sanitizeSitemapDate(guide.updatedAt, today),
      priority: 0.8,
      changefreq: 'monthly',
      included: true,
    });
  }

  const liveTools = getEffectiveToolsList(toolOverrides).filter(
    (t) => t.enabled && !t.comingSoon
  );
  for (const tool of liveTools) {
    if (result[tool.path]) continue;
    result[tool.path] = mergeEntry(tool.path, {
      path: tool.path,
      label: tool.name,
      type: 'tool',
      lastmod: today,
      priority: tool.popular ? 0.9 : 0.8,
      changefreq: 'weekly',
      included: true,
    });
  }

  return result;
}

