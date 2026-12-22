export interface GuideArticle {
  slug: string;
  title: string;
  description: string;
  category: string;
  publishedAt: string;
  updatedAt: string;
  readMinutes: number;
  relatedToolIds: string[];
  sections: Array<{
    heading: string;
    paragraphs: string[];
    bullets?: string[];
  }>;
  faqs: Array<{ question: string; answer: string }>;
}

export const GUIDES_CATALOG: GuideArticle[] = [
  {
    slug: 'how-to-compress-pdf-without-losing-quality',
    title: 'How to Compress a PDF Without Losing Readability',
    description:
      'Learn when to use lossless PDF stream cleanup versus image downsampling so your documents meet email and portal upload limits while staying crisp.',
    category: 'PDF Workflows',
    publishedAt: '2026-01-12',
    updatedAt: '2026-03-04',
    readMinutes: 4,
    relatedToolIds: ['compress-pdf', 'merge-pdf', 'pdf-to-jpg', 'batch-pdf-metadata-editor'],
    sections: [
      {
        heading: 'Why PDF files get large',
        paragraphs: [
          'Most oversized PDFs are caused by uncompressed camera scans, high-DPI embedded photos, or redundant object streams left behind by desktop publishing software.',
          'Before compressing, decide whether your document is primarily vector text (reports, contracts, invoices) or raster scans (signed forms, photo portfolios).',
        ],
      },
      {
        heading: 'Choosing the right compression mode',
        paragraphs: [
          'Use Low / Lossless mode when preserving exact fonts, selectable text, and vector line art is mandatory. It optimizes PDF object streams without re-rendering pages.',
          'Use Recommended or High mode for scanned PDFs or image-heavy slide decks. Rendering pages at balanced DPI and JPEG quality often reduces file size by 60% to 85%.',
        ],
        bullets: [
          'Target 1–2 MB for job portals and scholarship applications.',
          'Keep 150 DPI or higher for documents that still need to be printed cleanly.',
          'Remove unused pages first with Delete PDF Pages before compressing.',
        ],
      },
      {
        heading: 'Check document metadata before sharing',
        paragraphs: [
          'Older PDFs frequently contain legacy author names, internal software tags, or outdated titles. Review or clear fields using the Batch PDF Metadata Editor before publishing.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Does browser-based PDF compression upload my document?',
        answer: 'No. iLoveTools processes PDF bytes locally in browser memory, so private contracts and scans stay on your device.',
      },
      {
        question: 'Why did lossless compression only shrink my text PDF by 5%?',
        answer: 'Modern PDFs with mostly text are already stream-compressed. Switch to Recommended or High compression to downsample embedded images.',
      },
    ],
  },
  {
    slug: 'passport-and-stamp-size-photo-requirements-300-dpi',
    title: 'Passport, Visa & Stamp Size Photo Dimensions Explained (300 DPI)',
    description:
      'Reference pixel dimensions at 300 DPI for US, UK/EU, Bangladesh, India, Canada, Australia, and stamp-size ID photos, plus framing and lighting tips.',
    category: 'Image & ID Photos',
    publishedAt: '2026-01-25',
    updatedAt: '2026-03-10',
    readMinutes: 5,
    relatedToolIds: ['passport-photo-resizer', 'stamp-photo-maker', 'id-photo-sheet-maker', 'background-remover'],
    sections: [
      {
        heading: 'Converting millimeters and inches to 300 DPI pixels',
        paragraphs: [
          'Most government portals and commercial photo printers require 300 pixels per inch (DPI). Multiplying inches by 300—or dividing millimeters by 25.4 and multiplying by 300—gives the exact print pixel target.',
        ],
        bullets: [
          'US / India 2 × 2 in (51 × 51 mm): 600 × 600 px at 300 DPI',
          'UK / EU / Schengen / Australia (35 × 45 mm): 413 × 531 px at 300 DPI',
          'Bangladesh Passport (45 × 55 mm): 531 × 650 px at 300 DPI',
          'Stamp Size Photo (20 × 25 mm): 236 × 295 px at 300 DPI',
        ],
      },
      {
        heading: 'Head framing, background & photo sheet printing',
        paragraphs: [
          'Keep eyes level, neutral expression, and even lighting across the face without harsh shadows behind the ears. Use Passport Photo Resizer to zoom and drag your face cleanly inside the biometric overlay.',
          'When printing at a lab or home inkjet printer, use the Passport & ID Photo Sheet Maker to tile copies onto a standard 4×6 inch or A4 sheet with cut guides.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Can I adjust brightness or contrast before printing my ID photo?',
        answer: 'Keep ID photos natural and un-stylized. Subtle exposure adjustments in Image Filters or the Resizer can fix slight underexposure, but avoid heavy color filters on official documents.',
      },
      {
        question: 'What JPEG quality should I export for passport photos?',
        answer: 'Export at 90%–95% JPEG quality (or lossless PNG if accepted by the portal) so facial edges stay artifact-free.',
      },
    ],
  },
  {
    slug: 'jpg-vs-png-vs-webp-vs-avif-format-guide',
    title: 'JPG vs PNG vs WebP vs AVIF: Which Image Format Should You Use?',
    description:
      'A practical comparison of image compression, transparency, browser support, and file size across JPG, PNG, WebP, and AVIF.',
    category: 'Image Optimization',
    publishedAt: '2026-02-05',
    updatedAt: '2026-03-14',
    readMinutes: 4,
    relatedToolIds: ['image-compressor', 'image-converter', 'jpg-to-webp', 'png-to-webp', 'image-filters'],
    sections: [
      {
        heading: 'Quick format decision table',
        paragraphs: [
          'Choosing the right image format avoids blurry UI screenshots and bloated web pages.',
        ],
        bullets: [
          'JPG (JPEG): Best for legacy compatibility on forms, email attachments, and printed photos where transparency is not needed.',
          'PNG: Lossless format ideal for UI graphics, text overlays, logos, and transparent backgrounds.',
          'WebP: Modern web standard supporting both lossy/lossless compression and alpha transparency at 25%–35% smaller sizes than JPG/PNG.',
          'AVIF: Next-generation compression with even smaller footprints for high-traffic web pages where supported.',
        ],
      },
      {
        heading: 'Batch optimization workflow',
        paragraphs: [
          'You can batch resize, apply brightness/contrast refinements, strip unnecessary EXIF metadata, and convert dozens of images simultaneously into WebP or JPG using iLoveTools Image Compressor and Image Converter.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Does converting JPG to PNG improve image quality?',
        answer: 'No. Converting a lossy JPG into PNG increases file size without restoring lost detail. Convert to PNG only when you need lossless editing or transparency.',
      },
      {
        question: 'Why remove EXIF metadata before publishing photos online?',
        answer: 'Photos taken on smartphones can store GPS coordinates, camera serial details, and timestamps. Stripping metadata protects privacy and shrinks file bytes.',
      },
    ],
  },
  {
    slug: 'privacy-first-browser-document-and-image-processing',
    title: 'How Client-Side Browser Tools Protect File Privacy',
    description:
      'Understand how modern WebAssembly and HTML5 Canvas processing lets you edit PDFs, images, and QR codes without uploading personal files to remote servers.',
    category: 'Security & Privacy',
    publishedAt: '2026-02-18',
    updatedAt: '2026-03-16',
    readMinutes: 3,
    relatedToolIds: ['merge-pdf', 'batch-watermark-pdf', 'image-metadata-remover', 'password-generator'],
    sections: [
      {
        heading: 'Local execution inside your browser sandbox',
        paragraphs: [
          'Traditional online converters transmit your documents to third-party cloud queues, store temporary copies, and email download links. In contrast, client-side tools load JavaScript and WebAssembly libraries directly into your browser tab.',
          'When you merge a PDF, apply a batch watermark, or crop a portrait on iLoveTools, file bytes never traverse the network.',
        ],
      },
      {
        heading: 'Exceptions that require a server round-trip',
        paragraphs: [
          'Only inherently networked utilities—such as creating shareable short URLs in URL Shortener or checking live HTTP redirect hops—communicate with the server. File converters, PDF editors, image filters, text formatters, and cryptographic hash generators run completely locally.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Can I verify that a tool does not upload my file?',
        answer: 'Yes. Open your browser Developer Tools Network tab while merging a PDF or compressing an image—no document upload requests are sent.',
      },
    ],
  },
];
