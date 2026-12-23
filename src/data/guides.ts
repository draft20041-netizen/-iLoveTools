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
  {
    slug: 'best-free-pdf-merger-without-signup',
    title: 'Best Free PDF Merger Without Signup: Client-Side vs Cloud',
    description:
      'Compare browser-based local PDF merging against cloud upload tools across privacy, file limits, speed, watermarks, and account requirements.',
    category: 'Comparisons',
    publishedAt: '2026-03-20',
    updatedAt: '2026-04-02',
    readMinutes: 4,
    relatedToolIds: ['merge-pdf', 'split-pdf', 'compress-pdf', 'organize-pdf'],
    sections: [
      {
        heading: 'What separates a truly free PDF merger from a limited trial',
        paragraphs: [
          'Many popular online PDF sites advertise free merging but silently enforce two-file daily caps, add watermarks, force account registration, or upload confidential contracts onto shared cloud queues.',
          'Client-side PDF mergers powered by pdf-lib execute directly in browser memory. Because there is no remote file queue to pay for, merging stays free, fast, private, and watermark-free.',
        ],
      },
      {
        heading: 'Quick comparison: local browser vs cloud PDF tools',
        paragraphs: [
          'Evaluate how each approach handles your documents before uploading tax returns, resumes, or signed agreements.',
        ],
        bullets: [
          'Privacy: Client-side keeps PDF bytes on your device; cloud tools transmit files to remote servers.',
          'Signup & limits: iLoveTools requires zero account creation and adds no watermarks.',
          'Speed: Local merging skips upload and download latency completely, making small and medium PDFs nearly instantaneous.',
          'Follow-up workflow: Reorder pages, compress output size, or add page numbers right after merging.',
        ],
      },
      {
        heading: 'How to merge PDFs cleanly in three steps',
        paragraphs: [
          'Open Merge PDF, drag in two or more documents, reorder rows in your exact reading sequence, and download the combined file immediately. If the merged file exceeds a portal limit, send it directly to Compress PDF without saving twice.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Can I merge PDFs without creating an account or seeing watermarks?',
        answer: 'Yes. iLoveTools Merge PDF combines documents directly in your browser with no signup, no daily lockouts, and zero watermarks.',
      },
      {
        question: 'Does merging preserve original fonts and clickable links?',
        answer: 'Yes. Pages are copied directly at the PDF object level so vector text, resolution, and layout stay intact.',
      },
    ],
  },
  {
    slug: 'how-to-convert-heic-to-jpg-on-windows-and-android',
    title: 'How to Convert iPhone HEIC Photos to JPG on Windows & Android',
    description:
      'Convert Apple HEIC and HEIF photos into universally compatible JPG, PNG, or WebP files locally in your browser—no desktop codecs or uploads needed.',
    category: 'Image Optimization',
    publishedAt: '2026-03-26',
    updatedAt: '2026-04-06',
    readMinutes: 3,
    relatedToolIds: ['heic-to-jpg', 'image-compressor', 'image-converter', 'jpg-to-pdf'],
    sections: [
      {
        heading: 'Why HEIC files fail on portals, Windows apps, and Android phones',
        paragraphs: [
          'Modern iPhones save camera photos as HEIC (High Efficiency Image Container) to shrink storage space. However, many government upload forms, older Windows viewers, email clients, and web CMS tools still reject .heic extensions.',
        ],
      },
      {
        heading: 'Convert HEIC to JPG in seconds without uploading personal photos',
        paragraphs: [
          'Open the iLoveTools HEIC to JPG converter, drop one or multiple .heic / .heif photos, select JPG (most compatible), PNG (lossless), or WebP (smallest file), and adjust quality.',
          'Decoding happens completely inside your browser via WebAssembly (libheif), so private family or document photos never leave your device.',
        ],
        bullets: [
          'Batch-convert dozens of iPhone photos at once and download them in a single ZIP archive.',
          'Use the interactive before/after slider to confirm sharp text and natural skin tones.',
          'Choose 85%–92% JPG quality for a clean balance between sharpness and small file size.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Do I need to install Windows HEIF extensions first?',
        answer: 'No. Because decoding runs inside your browser with WebAssembly, it works on Windows, Android, Linux, macOS, and Chromebooks without installing codecs.',
      },
      {
        question: 'Can I turn converted HEIC photos into a PDF right away?',
        answer: 'Yes. After converting, click Continue with result → JPG to PDF to combine your photos into a single printable PDF.',
      },
    ],
  },
  {
    slug: 'how-to-protect-and-unlock-pdf-safely',
    title: 'How to Password-Protect or Unlock a PDF Safely Online',
    description:
      'Encrypt confidential PDFs with AES-256 open passwords and usage permissions—or remove passwords you own—locally without uploading files.',
    category: 'Security & Privacy',
    publishedAt: '2026-04-01',
    updatedAt: '2026-04-10',
    readMinutes: 4,
    relatedToolIds: ['protect-pdf', 'unlock-pdf', 'pdf-metadata-editor', 'add-watermark'],
    sections: [
      {
        heading: 'Why you should never upload unencrypted IDs or contracts to lock them',
        paragraphs: [
          'Uploading sensitive payroll slips, bank statements, or passport scans to an unknown server just to add a password defeats the goal of security.',
          'iLoveTools Protect PDF encrypts your file inside browser memory using AES-256 PDF security, letting you choose an open password plus separate toggles for printing, text copying, and editing.',
        ],
      },
      {
        heading: 'Best practices for strong PDF protection',
        paragraphs: [
          'Combine technical encryption with clean document hygiene before emailing external recipients.',
        ],
        bullets: [
          'Use at least 12 characters mixing letters, numbers, and symbols for the open password.',
          'Share the password through a separate channel (such as SMS or phone call) rather than the same email thread.',
          'Remove hidden author or software details with PDF Metadata Editor before encrypting.',
        ],
      },
      {
        heading: 'Removing passwords from files you are authorized to access',
        paragraphs: [
          'If you receive recurring password-locked bank statements or invoices and want to print or archive them freely, open Unlock PDF, enter the authorized password once, and save a clean unlocked copy directly from your browser.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Can Unlock PDF crack an unknown password?',
        answer: 'No. Unlock PDF only removes encryption or restrictions when you provide the authorized password (or when a file only carries owner restrictions without an open password).',
      },
      {
        question: 'Is AES-256 supported by Adobe Acrobat, Chrome, and Preview?',
        answer: 'Yes. Modern PDF readers including Chrome, Edge, Safari, macOS Preview, and Adobe Acrobat Reader support AES-256 encrypted PDFs.',
      },
    ],
  },
  {
    slug: 'how-to-reduce-image-size-for-online-form-uploads',
    title: 'How to Resize & Compress Photos for Online Job, Visa & Exam Forms',
    description:
      'Hit exact KB limits (20 KB, 50 KB, 100 KB, 200 KB) and pixel dimensions for passport photos, signatures, and scanned certificates without blurring.',
    category: 'Image & ID Photos',
    publishedAt: '2026-04-04',
    updatedAt: '2026-04-12',
    readMinutes: 4,
    relatedToolIds: ['image-compressor', 'image-resizer', 'passport-photo-resizer', 'stamp-photo-maker'],
    sections: [
      {
        heading: 'Why online portals reject phone camera photos',
        paragraphs: [
          'Smartphone photos often measure 4000 × 3000 pixels and 3–6 MB, whereas job, university, visa, and government exam portals commonly demand strict caps such as 300 × 300 px under 100 KB or 600 × 600 px under 240 KB.',
        ],
      },
      {
        heading: 'Two-step formula to stay sharp under strict KB caps',
        paragraphs: [
          'Always resize dimensions first, then tune JPEG quality—never drop quality to 10% on a huge 4000 px image, because oversized dimensions waste bytes on invisible pixels.',
        ],
        bullets: [
          'Step 1 (Dimensions): Use Image Resizer or Passport Photo Resizer to match the exact width × height required by the portal.',
          'Step 2 (File Size): Open Image Compressor, select JPG, and slide quality between 75% and 88% until the live output size lands cleanly below the KB cap.',
          'Step 3 (Signatures): Crop tightly around dark ink on clean white paper and remove unwanted shadows or margins.',
        ],
      },
    ],
    faqs: [
      {
        question: 'How do I check the exact new file size before downloading?',
        answer: 'Image Compressor shows the exact before and after byte counts plus percentage savings live for every uploaded file before you click Download.',
      },
      {
        question: 'Should I upload JPG or PNG for exam and visa portals?',
        answer: 'Most portals prefer JPG because it achieves much smaller KB sizes at crisp visual quality for portraits and scans.',
      },
    ],
  },
];
