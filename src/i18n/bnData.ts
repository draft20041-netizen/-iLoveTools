import type { ToolCategory } from '../types';

export const BN_STRINGS: Record<string, string> = {
  'nav.allTools': 'সব টুলস',
  'nav.pdfTools': 'PDF টুলস',
  'nav.imageTools': 'ইমেজ টুলস',
  'nav.otherTools': 'অন্যান্য টুলস',
  'nav.about': 'আমাদের সম্পর্কে',
  'nav.contact': 'যোগাযোগ',
  'nav.search': 'খুঁজুন',
  'nav.viewAllPdf': 'সব PDF টুলস দেখুন',
  'nav.viewAllImage': 'সব ইমেজ টুলস দেখুন',
  'nav.qrTools': 'QR টুলস',
  'nav.urlTools': 'URL টুলস',
  'nav.textTools': 'টেক্সট টুলস',
  'nav.developer': 'ডেভেলপার',
  'nav.language': 'ভাষা',

  'hero.badge': 'বিনামূল্যে অনলাইন টুলস',
  'hero.title': 'আপনার প্রয়োজনীয় সবকিছু, এক জায়গায়।',
  'hero.subtitle':
    'বিনামূল্যে অনলাইন PDF, ইমেজ, QR, URL এবং প্রোডাক্টিভিটি টুলসের মাধ্যমে দ্রুত কাজ করুন। কোনো অ্যাকাউন্ট ছাড়াই সরাসরি আপনার ব্রাউজারে ফাইল কনভার্ট, কমপ্রেস, এডিট ও সাজান।',
  'hero.searchPlaceholder': 'একটি টুল খুঁজুন...',
  'hero.popularLabel': 'জনপ্রিয়:',

  'smartDrop.title': 'সঠিক টুলে সরাসরি যেতে যেকোনো ফাইল এখানে ছাড়ুন',
  'smartDrop.subtitle': 'PDF, JPG, PNG, WebP, HEIC, Word, Excel, PowerPoint, JSON, CSV বা Markdown',
  'smartDrop.button': 'ফাইল নির্বাচন করুন',
  'smartDrop.privacy': 'সরাসরি আপনার ব্রাউজারে চলে — ফাইল কখনোই আপনার ডিভাইস ছাড়ে না',
  'smartDrop.detectedTitle': 'আপনার ফাইলের জন্য প্রস্তাবিত টুলস',
  'smartDrop.clear': 'ফাইল মুছুন',
  'smartDrop.addMore': 'ফাইল পরিবর্তন করুন',
  'smartDrop.openTool': 'খুলুন',
  'smartDrop.pdfHint': 'PDF শনাক্ত হয়েছে — কমপ্রেস, মার্জ, লক অথবা Word, Excel ও ছবিতে কনভার্ট করুন',
  'smartDrop.imageHint': 'ছবি শনাক্ত হয়েছে — কমপ্রেস, রিসাইজ, ব্যাকগ্রাউন্ড রিমুভ, ওয়াটারমার্ক বা PDF-এ কনভার্ট করুন',
  'smartDrop.heicHint': 'Apple HEIC ছবি শনাক্ত হয়েছে — সরাসরি JPG, PNG বা PDF-এ কনভার্ট করুন',
  'smartDrop.officeHint': 'অফিস ডকুমেন্ট শনাক্ত হয়েছে — ব্রাউজারেই পরিষ্কারভাবে PDF-এ কনভার্ট করুন',
  'smartDrop.codeHint': 'ডেটা বা টেক্সট ফাইল শনাক্ত হয়েছে — সাথে সাথে ফরম্যাট, কনভার্ট বা রূপান্তর করুন',
  'smartDrop.mixedHint': 'একাধিক ধরনের ফাইল শনাক্ত হয়েছে — আপনার প্রয়োজনীয় কাজটি বেছে নিন',

  'home.pinnedRecent': 'পিন করা ও সাম্প্রতিক টুলস',
  'home.jumpBackIn': 'আবার শুরু করুন',
  'home.clearRecent': 'সাম্প্রতিক মুছুন',
  'home.popularTitle': 'জনপ্রিয় টুলস',
  'home.popularSubtitle': 'আমাদের সবচেয়ে বেশি ব্যবহৃত অনলাইন টুলস দিয়ে শুরু করুন।',
  'home.filterAll': 'জনপ্রিয়',
  'home.filterPdf': 'PDF',
  'home.filterImage': 'ছবি',
  'home.filterQr': 'QR',
  'home.filterText': 'টেক্সট',
  'home.pdfTitle': 'PDF টুলস',
  'home.pdfSubtitle': 'PDF ডকুমেন্ট পরিচালনার জন্য প্রয়োজনীয় সবকিছু।',
  'home.viewAllPdf': 'সব PDF টুলস দেখুন',
  'home.imageTitle': 'ইমেজ টুলস',
  'home.imageSubtitle': 'সহজেই ছবি অপটিমাইজ, রিসাইজ এবং কনভার্ট করুন।',
  'home.viewAllImage': 'সব ইমেজ টুলস দেখুন',
  'home.moreTitle': 'আরও প্রয়োজনীয় টুলস',
  'home.moreSubtitle': 'QR কোড, URL ইউটিলিটি, টেক্সট এডিটর, ডেভেলপার টুলস এবং ক্যালকুলেটর।',
  'home.exploreAll': 'সব টুলস দেখুন',
  'home.whyTitle': 'কেন বেছে নেবেন',
  'home.howTitle': 'কিভাবে কাজ করে',
  'home.faqTitle': 'সাধারণ প্রশ্নোত্তর',
  'home.aboutTitle': 'সম্পর্কে',
  'home.readMore': 'আমাদের সম্পর্কে আরও পড়ুন',
  'home.contactTitle': 'যোগাযোগ করুন',
  'home.contactCta': 'যোগাযোগ পাতা',

  'tool.home': 'হোম',
  'tool.pin': 'পিন করুন',
  'tool.pinned': 'পিন করা হয়েছে',
  'tool.share': 'শেয়ার করুন',
  'tool.shareTitle': 'এই টুলটি শেয়ার করুন',
  'tool.copyLink': 'লিংক কপি',
  'tool.linkCopied': 'কপি হয়েছে!',
  'tool.shareDevice': 'ডিভাইস দিয়ে শেয়ার করুন',
  'tool.shareEmail': 'ইমেইল',
  'tool.formatsTitle': 'সমর্থিত ফরম্যাট ও সক্ষমতা',
  'tool.inputs': 'ইনপুট:',
  'tool.outputs': 'আউটপুট:',
  'tool.privacyExec': 'গোপনীয়তা ও প্রক্রিয়াকরণ',
  'tool.keyFeatures': 'মূল বৈশিষ্ট্য ও ব্যবহার',
  'tool.howToUse': 'কিভাবে ব্যবহার করবেন',
  'tool.faqs': 'সাধারণ প্রশ্নোত্তর',
  'tool.related': 'সম্পর্কিত টুলস',
  'tool.quickLinks': 'দ্রুত ক্যাটাগরি লিংক',
  'tool.pinnedRecent': 'পিন করা ও সাম্প্রতিক',
  'tool.selectFile': 'ফাইল নির্বাচন করুন',
  'tool.selectFiles': 'ফাইলসমূহ নির্বাচন করুন',
  'tool.dropDefault': 'ফাইল বেছে নিন অথবা এখানে ড্র্যাগ ও ড্রপ করুন',
  'tool.browserPrivacy': 'সরাসরি আপনার ব্রাউজারে প্রক্রিয়া করা হয়',

  'compare.title': 'ফলাফল তুলনা করুন',
  'compare.before': 'আগে',
  'compare.after': 'পরে',
  'compare.slider': 'স্লাইডার',
  'compare.sideBySide': 'পাশাপাশি',
  'compare.hint': 'মান ও বিবরণ দেখতে স্লাইডারটি টানুন অথবা বাম/ডান অ্যারো কী ব্যবহার করুন',

  'footer.tagline':
    'দ্রুত ও নিরাপদ ব্যবহারের জন্য তৈরি বিনামূল্যে অনলাইন PDF, ইমেজ, QR, URL এবং প্রোডাক্টিভিটি টুলস। কোনো অ্যাকাউন্টের প্রয়োজন নেই।',
  'footer.pdfCol': 'PDF টুলস',
  'footer.imageCol': 'ইমেজ টুলস',
  'footer.resourcesCol': 'রিসোর্স ও আরও',
  'footer.companyCol': 'কোম্পানি ও আইনি',
  'footer.aboutUs': 'আমাদের সম্পর্কে',
  'footer.contact': 'যোগাযোগ',
  'footer.privacy': 'গোপনীয়তা নীতি',
  'footer.terms': 'ব্যবহারের শর্তাবলি',
  'footer.cookies': 'কুকি নীতি',

  'retention.noticeShort': 'সার্ভারের ডেটা ও অস্থায়ী ফাইল ২৪ ঘণ্টা পর স্বয়ংক্রিয়ভাবে মুছে ফেলা হয়।',
  'retention.expiredTitle': 'এই ফাইলের মেয়াদ শেষ হয়েছে',
  'retention.expiredBody':
    'আপনার গোপনীয়তা রক্ষার জন্য আপলোড করা ফাইল, কনভার্ট করা ফলাফল এবং সার্ভারের অস্থায়ী রেকর্ড তৈরির ২৪ ঘণ্টা পর স্বয়ংক্রিয়ভাবে মুছে ফেলা হয়। শর্ট URL গুলো সক্রিয় থাকে।',
  'retention.expiresIn': 'মুছে যাবে',
  'retention.downloadBtn': 'ফাইল ডাউনলোড করুন',
  'retention.backHome': 'হোম পেজে ফিরে যান',
};

export const BN_TOOL_LOCALIZATIONS: Record<string, { name: string; shortDescription: string }> = {
  'merge-pdf': {
    name: 'PDF মার্জ করুন',
    shortDescription: 'পছন্দমতো ক্রমে একাধিক PDF ফাইল একটি ডকুমেন্টে একত্রিত করুন।',
  },
  'split-pdf': {
    name: 'PDF স্প্লিট করুন',
    shortDescription: 'PDF-এর পৃষ্ঠাগুলো আলাদা করুন বা নির্দিষ্ট পৃষ্ঠার রেঞ্জ নতুন ফাইলে বের করুন।',
  },
  'compress-pdf': {
    name: 'PDF কমপ্রেস করুন',
    shortDescription: 'স্ট্রিম অপটিমাইজেশন বা মান নির্ধারণ করে PDF ফাইলের আকার কমান।',
  },
  'organize-pdf': {
    name: 'PDF সাজান',
    shortDescription: 'থাম্বনেইল দেখে প্রতিটি PDF পৃষ্ঠা পুনর্বিন্যাস, ঘোরান ও মুছে ফেলুন।',
  },
  'rotate-pdf': {
    name: 'PDF ঘোরান',
    shortDescription: 'সব বা নির্দিষ্ট PDF পৃষ্ঠা ৯০°, ১৮০° বা ২৭০° কোণে ঘোরান।',
  },
  'delete-pdf-pages': {
    name: 'PDF পৃষ্ঠা মুছুন',
    shortDescription: 'থাম্বনেইলে ক্লিক করে বা রেঞ্জ লিখে অপ্রয়োজনীয় PDF পৃষ্ঠা মুছে ফেলুন।',
  },
  'extract-pdf-pages': {
    name: 'PDF পৃষ্ঠা বের করুন',
    shortDescription: 'নির্বাচিত পৃষ্ঠাগুলো নিয়ে নতুন একটি স্বতন্ত্র PDF ডকুমেন্ট তৈরি করুন।',
  },
  'add-page-numbers': {
    name: 'পৃষ্ঠা নম্বর যোগ করুন',
    shortDescription: 'পছন্দমতো অবস্থানে প্রতিটি PDF পৃষ্ঠায় কাস্টম পৃষ্ঠা নম্বর বসান।',
  },
  'add-watermark': {
    name: 'ওয়াটারমার্ক যোগ করুন',
    shortDescription: 'স্বচ্ছতা, কোণ ও রঙ ঠিক করে PDF-এ কাস্টম টেক্সট ওয়াটারমার্ক বসান।',
  },
  'batch-watermark-pdf': {
    name: 'ব্যাচ PDF ওয়াটারমার্ক',
    shortDescription: 'লাইভ প্রিভিউ ও ZIP এক্সপোর্টসহ একসাথে একাধিক PDF-এ টেক্সট বা লোগো ওয়াটারমার্ক দিন।',
  },
  'crop-pdf': {
    name: 'PDF ক্রপ করুন',
    shortDescription: 'সব বা নির্বাচিত PDF পৃষ্ঠার বাইরের সাদা মার্জিন নিখুঁতভাবে ছাঁটাই করুন।',
  },
  'repair-pdf': {
    name: 'PDF মেরামত করুন',
    shortDescription: 'ক্ষতিগ্রস্ত PDF ঠিক করতে ক্রস-রেফারেন্স টেবিল ও অবজেক্ট স্ট্রিম পুনর্গঠন করুন।',
  },
  'pdf-metadata-editor': {
    name: 'PDF মেটাডেটা এডিটর',
    shortDescription: 'শিরোনাম, লেখক, বিষয়, কীওয়ার্ড ও ক্রিয়েটর তথ্য দেখুন ও পরিবর্তন করুন।',
  },
  'batch-pdf-metadata-editor': {
    name: 'ব্যাচ PDF মেটাডেটা এডিটর',
    shortDescription: 'একসাথে বা আলাদাভাবে PDF-এর শিরোনাম, লেখক, তারিখ, ভাষা ও XMP ডেটা সম্পাদনা করুন।',
  },
  'pdf-to-jpg': {
    name: 'PDF থেকে JPG',
    shortDescription: 'মান নিয়ন্ত্রণ ও ZIP এক্সপোর্টসহ PDF পৃষ্ঠাগুলো স্পষ্ট JPG ছবিতে রূপান্তর করুন।',
  },
  'pdf-to-png': {
    name: 'PDF থেকে PNG',
    shortDescription: 'একসাথে অনেক PDF পৃষ্ঠা স্পষ্ট লসলেস PNG ছবিতে কনভার্ট করুন।',
  },
  'jpg-to-pdf': {
    name: 'JPG থেকে PDF',
    shortDescription: 'পৃষ্ঠার আকার ও মার্জিন ঠিক করে এক বা একাধিক JPG ছবিকে PDF বানান।',
  },
  'png-to-pdf': {
    name: 'PNG থেকে PDF',
    shortDescription: 'PNG স্ক্রিনশট বা গ্রাফিক্স একত্রিত করে প্রিন্ট-রেডি PDF তৈরি করুন।',
  },
  'webp-to-pdf': {
    name: 'WebP থেকে PDF',
    shortDescription: 'আধুনিক WebP ছবিগুলো পরিষ্কারভাবে শেয়ারযোগ্য PDF-এ রূপান্তর করুন।',
  },
  'pdf-to-text': {
    name: 'PDF থেকে টেক্সট',
    shortDescription: 'কপি বা .txt ডাউনলোডের জন্য PDF-এর প্রতিটি পৃষ্ঠার টেক্সট বের করুন।',
  },
  'pdf-to-word': {
    name: 'PDF থেকে Word',
    shortDescription: 'আপনার ব্রাউজারেই PDF ডকুমেন্টকে এডিটযোগ্য Word (.docx) ফাইলে বদলান।',
  },
  'word-to-pdf': {
    name: 'Word থেকে PDF',
    shortDescription: 'DOCX Word ডকুমেন্ট সরাসরি ব্রাউজারে পরিষ্কার PDF ফাইলে কনভার্ট করুন।',
  },
  'pdf-to-excel': {
    name: 'PDF থেকে Excel',
    shortDescription: 'PDF-এর টেবিল ও সারিগুলো আসল Excel (.xlsx) স্প্রেডশিটে বের করুন।',
  },
  'excel-to-pdf': {
    name: 'Excel থেকে PDF',
    shortDescription: 'XLSX, XLS ও CSV ফাইলগুলো স্পষ্ট প্রিন্ট-রেডি PDF পৃষ্ঠায় রূপান্তর করুন।',
  },
  'pdf-to-powerpoint': {
    name: 'PDF থেকে PowerPoint',
    shortDescription: 'PDF পৃষ্ঠাগুলো স্পষ্ট PowerPoint (.pptx) প্রেজেন্টেশন স্লাইডে কনভার্ট করুন।',
  },
  'powerpoint-to-pdf': {
    name: 'PowerPoint থেকে PDF',
    shortDescription: 'PPTX স্লাইডগুলো শেয়ারযোগ্য মাল্টি-পেজ PDF ফাইলে রূপান্তর করুন।',
  },
  'protect-pdf': {
    name: 'PDF লক করুন',
    shortDescription: 'AES-256 পাসওয়ার্ড এনক্রিপশন ও অনুমতি নিয়ন্ত্রণ দিয়ে PDF সুরক্ষিত করুন।',
  },
  'unlock-pdf': {
    name: 'PDF আনলক করুন',
    shortDescription: 'অনুমোদিত PDF ফাইল থেকে পাসওয়ার্ড সুরক্ষা সরিয়ে ফেলুন।',
  },
  'image-compressor': {
    name: 'ইমেজ কমপ্রেসর',
    shortDescription: 'আগে-পরের তুলনাসহ JPG, PNG, WebP ও AVIF ছবির আকার কমান।',
  },
  'image-resizer': {
    name: 'ইমেজ রিসাইজার',
    shortDescription: 'অনুপাত ঠিক রেখে পিক্সেল বা শতাংশ অনুযায়ী ছবির আকার পরিবর্তন করুন।',
  },
  'image-converter': {
    name: 'ইমেজ কনভার্টার',
    shortDescription: 'মান নিয়ন্ত্রণসহ JPG, PNG, WebP ও AVIF ফরম্যাটে ছবি কনভার্ট করুন।',
  },
  'image-cropper': {
    name: 'ইমেজ ক্রপার',
    shortDescription: 'ফ্রি-ফর্ম অথবা 1:1, 4:3 ও 16:9 প্রিসেটে সহজেই ছবি ক্রপ করুন।',
  },
  'image-rotator': {
    name: 'ইমেজ রোটেটর',
    shortDescription: 'ছবিগুলো ৯০°, ১৮০°, ২৭০° বা যেকোনো কাস্টম কোণে ঘোরান।',
  },
  'image-flipper': {
    name: 'ইমেজ ফ্লিপার',
    shortDescription: 'এক ক্লিকে ছবি আনুভূমিক বা উল্লম্বভাবে উল্টে দিন।',
  },
  'jpg-to-png': {
    name: 'JPG থেকে PNG',
    shortDescription: 'গুণগত মান নষ্ট না করে JPG ছবিকে লসলেস PNG ফরম্যাটে কনভার্ট করুন।',
  },
  'png-to-jpg': {
    name: 'PNG থেকে JPG',
    shortDescription: 'স্বচ্ছ অংশে কাস্টম ব্যাকগ্রাউন্ড দিয়ে PNG ছবিকে ছোট JPG ফাইলে বদলান।',
  },
  'webp-to-jpg': {
    name: 'WebP থেকে JPG',
    shortDescription: 'WebP ছবিগুলো সর্বত্র সমর্থিত JPG ফরম্যাটে রূপান্তর করুন।',
  },
  'jpg-to-webp': {
    name: 'JPG থেকে WebP',
    shortDescription: 'ওয়েবসাইট দ্রুত লোড করতে JPG ছবিকে হালকা WebP ফরম্যাটে বদলান।',
  },
  'png-to-webp': {
    name: 'PNG থেকে WebP',
    shortDescription: 'স্বচ্ছতা বজায় রেখে PNG ছবিকে হালকা WebP ফরম্যাটে কনভার্ট করুন।',
  },
  'heic-to-jpg': {
    name: 'HEIC থেকে JPG',
    shortDescription: 'ব্রাউজারেই iPhone-এর HEIC/HEIF ছবি JPG, PNG বা WebP-এ রূপান্তর করুন।',
  },
  'image-metadata-remover': {
    name: 'ইমেজ মেটাডেটা রিমুভার',
    shortDescription: 'ছবি শেয়ারের আগে লুকানো EXIF, GPS লোকেশন ও ক্যামেরার তথ্য মুছে ফেলুন।',
  },
  'favicon-generator': {
    name: 'ফ্যাভিকন জেনারেটর',
    shortDescription: '16 থেকে 512px পর্যন্ত PNG, ICO ও HTML ট্যাগসহ ফ্যাভিকন তৈরি করুন।',
  },
  'passport-photo-resizer': {
    name: 'পাসপোর্ট ফটো রিসাইজার',
    shortDescription: '২০+ দেশের পাসপোর্ট, ভিসা ও স্ট্যাম্প সাইজ ছবি তৈরি ও প্রিন্ট শিট বানান।',
  },
  'background-remover': {
    name: 'ব্যাকগ্রাউন্ড রিমুভার',
    shortDescription: 'কালার টলারেন্স ব্যবহার করে সলিড ব্যাকগ্রাউন্ড সরিয়ে স্বচ্ছ PNG বানান।',
  },
  'image-color-picker': {
    name: 'ইমেজ কালার পিকার',
    shortDescription: 'ছবির যেকোনো স্থানে ক্লিক করে সঠিক HEX, RGB ও HSL রঙের মান বের করুন।',
  },
  'screenshot-compressor': {
    name: 'স্ক্রিনশট কমপ্রেসর',
    shortDescription: 'ডকুমেন্ট, ইমেইল বা চ্যাটের জন্য ভারী স্ক্রিনশট দ্রুত ছোট করুন।',
  },
  'qr-code-generator': {
    name: 'QR কোড জেনারেটর',
    shortDescription: 'রঙ, এরর কারেকশন ও লোগোসহ কাস্টম PNG ও SVG QR কোড তৈরি করুন।',
  },
  'url-qr-generator': {
    name: 'URL QR জেনারেটর',
    shortDescription: 'ফ্লায়ার, মেনু ও প্যাকেজিংয়ের জন্য স্ক্যানযোগ্য ওয়েব লিংক QR কোড বানান।',
  },
  'wifi-qr-generator': {
    name: 'Wi-Fi QR জেনারেটর',
    shortDescription: 'একটি QR কোড স্ক্যান করেই অতিথিদের Wi-Fi-এ যুক্ত হতে দিন।',
  },
  'text-qr-generator': {
    name: 'টেক্সট QR জেনারেটর',
    shortDescription: 'নোট, সিরিয়াল কোড বা সাধারণ বার্তা একটি ছোট QR কোডে রূপান্তর করুন।',
  },
  'email-qr-generator': {
    name: 'ইমেইল QR জেনারেটর',
    shortDescription: 'প্রাপক, বিষয় ও বার্তাসহ প্রি-ফিল্ড mailto QR কোড তৈরি করুন।',
  },
  'phone-qr-generator': {
    name: 'ফোন QR জেনারেটর',
    shortDescription: 'বিজনেস কার্ডের জন্য ক্লিক-টু-কল বা SMS QR কোড তৈরি করুন।',
  },
  'qr-code-scanner': {
    name: 'QR কোড স্ক্যানার',
    shortDescription: 'ওয়েবক্যাম বা ছবি আপলোড করে সরাসরি QR কোড স্ক্যান করুন।',
  },
  'url-shortener': {
    name: 'URL শর্টনার',
    shortDescription: 'কাস্টম এলিয়াস, QR কোড ও ক্লিক পরিসংখ্যানসহ পরিষ্কার শর্ট লিংক তৈরি করুন।',
  },
  'url-encoder': {
    name: 'URL এনকোডার',
    shortDescription: 'কোয়েরি স্ট্রিং ও API-এর জন্য বিশেষ অক্ষর নিরাপদে পার্সেন্ট-এনকোড করুন।',
  },
  'url-decoder': {
    name: 'URL ডিকোডার',
    shortDescription: 'পার্সেন্ট-এনকোড করা URL আবার পড়ার যোগ্য টেক্সটে রূপান্তর করুন।',
  },
  'utm-builder': {
    name: 'UTM বিল্ডার',
    shortDescription: 'কয়েক সেকেন্ডে Google Analytics UTM ক্যাম্পেইন লিংক তৈরি করুন।',
  },
  'redirect-checker': {
    name: 'রিডাইরেক্ট চেকার',
    shortDescription: 'HTTP 301/302 রিডাইরেক্ট চেইন ও প্রতিটি গন্তব্য নিরাপদে যাচাই করুন।',
  },
  'url-validator': {
    name: 'URL ভ্যালিডেটর',
    shortDescription: 'URL-এর সিনট্যাক্স, প্রোটোকল, হোস্ট, পাথ ও কোয়েরি প্যারামিটার পরীক্ষা করুন।',
  },
  'word-counter': {
    name: 'ওয়ার্ড কাউন্টার',
    shortDescription: 'শব্দ, অক্ষর, বাক্য, অনুচ্ছেদ, পড়ার সময় ও মূল কীওয়ার্ড গণনা করুন।',
  },
  'character-counter': {
    name: 'ক্যারেক্টার কাউন্টার',
    shortDescription: 'স্পেসসহ ও স্পেস ছাড়া অক্ষর, UTF-8 বাইট ও সোশ্যাল পোস্ট সীমা দেখুন।',
  },
  'case-converter': {
    name: 'কেস কনভার্টার',
    shortDescription: 'UPPER, lower, Title, Sentence, camelCase ও snake_case-এ টেক্সট বদলান।',
  },
  'remove-duplicate-lines': {
    name: 'ডুপ্লিকেট লাইন মুছুন',
    shortDescription: 'স্পেস ছাঁটাই, ফাঁকা লাইন বাদ ও সর্ট করার সুবিধাসহ তালিকা পরিষ্কার করুন।',
  },
  'text-reverser': {
    name: 'টেক্সট রিভার্সার',
    shortDescription: 'অক্ষর, শব্দের ক্রম বা লাইনের ক্রম সাথে সাথে উল্টে দিন।',
  },
  'text-to-slug': {
    name: 'টেক্সট থেকে স্লাগ',
    shortDescription: 'শিরোনামকে SEO-বান্ধব পরিষ্কার URL স্লাগে রূপান্তর করুন।',
  },
  'lorem-ipsum-generator': {
    name: 'লরেম ইপসাম জেনারেটর',
    shortDescription: 'প্রয়োজনমতো অনুচ্ছেদ, বাক্য বা শব্দের ডামি টেক্সট তৈরি করুন।',
  },
  'find-and-replace': {
    name: 'খুঁজুন ও প্রতিস্থাপন করুন',
    shortDescription: 'কেস সেন্সিটিভিটি ও RegEx সুবিধাসহ একসাথে অনেক টেক্সট খুঁজুন ও বদলান।',
  },
  'json-formatter': {
    name: 'JSON ফরম্যাটার',
    shortDescription: 'যেকোনো JSON ডেটা সুন্দরভাবে সাজান, মিনিফাই, ভ্যালিডেট ও সর্ট করুন।',
  },
  'json-validator': {
    name: 'JSON ভ্যালিডেটর',
    shortDescription: 'JSON সিনট্যাক্স দ্রুত যাচাই করুন ও সঠিক ত্রুটির অবস্থান দেখুন।',
  },
  'base64-encoder': {
    name: 'Base64 এনকোডার',
    shortDescription: 'UTF-8 টেক্সট বা আপলোড করা ফাইল পরিষ্কারভাবে Base64 স্ট্রিংয়ে এনকোড করুন।',
  },
  'base64-decoder': {
    name: 'Base64 ডিকোডার',
    shortDescription: 'Base64 ও URL-safe Base64 স্ট্রিংকে পড়ার যোগ্য UTF-8 টেক্সটে ডিকোড করুন।',
  },
  'password-generator': {
    name: 'পাসওয়ার্ড জেনারেটর',
    shortDescription: 'শক্তি পরিমাপসহ নিরাপদ ও এলোমেলো পাসওয়ার্ড তৈরি করুন।',
  },
  'uuid-generator': {
    name: 'UUID জেনারেটর',
    shortDescription: 'এক ক্লিকে ১ থেকে ১০০টি স্ট্যান্ডার্ড UUID v4 আইডেন্টিফায়ার তৈরি করুন।',
  },
  'hash-generator': {
    name: 'হ্যাশ জেনারেটর',
    shortDescription: 'টেক্সট বা ফাইলের জন্য SHA-1, SHA-256, SHA-384 ও SHA-512 হ্যাশ তৈরি করুন।',
  },
  'html-minifier': {
    name: 'HTML মিনিফায়ার',
    shortDescription: 'কমেন্ট ও অতিরিক্ত স্পেস মুছে HTML ফাইলের আকার উল্লেখযোগ্যভাবে কমান।',
  },
  'css-minifier': {
    name: 'CSS মিনিফায়ার',
    shortDescription: 'কমেন্ট, স্পেস ও অতিরিক্ত সেমিকোলন বাদ দিয়ে CSS মিনিফাই করুন।',
  },
  'js-minifier': {
    name: 'JavaScript মিনিফায়ার',
    shortDescription: 'কমেন্ট ও অতিরিক্ত স্পেস মুছে JavaScript কোডের আকার কমান।',
  },
  'color-picker': {
    name: 'কালার পিকার',
    shortDescription: 'WCAG কনট্রাস্ট চেকসহ HEX, RGB, HSL ও CMYK-এ রঙ রূপান্তর করুন।',
  },
  'css-gradient-generator': {
    name: 'CSS গ্রেডিয়েন্ট জেনারেটর',
    shortDescription: 'কোণ, কালার স্টপ ও কপি বাটনসহ লিনিয়ার ও রেডিয়াল CSS গ্রেডিয়েন্ট বানান।',
  },
  'timestamp-converter': {
    name: 'টাইমস্ট্যাম্প কনভার্টার',
    shortDescription: 'Unix টাইমস্ট্যাম্পকে ISO 8601, UTC ও স্থানীয় সময়ে রূপান্তর করুন।',
  },
  'percentage-calculator': {
    name: 'শতাংশ ক্যালকুলেটর',
    shortDescription: 'শতাংশের মান, অনুপাত এবং বৃদ্ধি বা হ্রাসের হার দ্রুত হিসাব করুন।',
  },
  'age-calculator': {
    name: 'বয়স ক্যালকুলেটর',
    shortDescription: 'বছর, মাস, দিন, সপ্তাহে সঠিক বয়স ও পরবর্তী জন্মদিনের কাউন্টডাউন দেখুন।',
  },
  'unit-converter': {
    name: 'ইউনিট কনভার্টার',
    shortDescription: 'দৈর্ঘ্য, ওজন, তাপমাত্রা, ক্ষেত্রফল, আয়তন, গতি, ডেটা ও সময় রূপান্তর করুন।',
  },
  calculator: {
    name: 'ক্যালকুলেটর',
    shortDescription: 'সাধারণ, সায়েন্টিফিক ও হিস্ট্রি সুবিধাসহ পরিষ্কার অনলাইন ক্যালকুলেটর।',
  },
  'image-watermark': {
    name: 'ইমেজ ওয়াটারমার্ক',
    shortDescription: 'অবস্থান, টাইলিং, স্বচ্ছতা, কোণ ও রঙ ঠিক করে ছবিতে ওয়াটারমার্ক দিন।',
  },
  'image-filters': {
    name: 'ইমেজ ফিল্টার ও ইফেক্ট',
    shortDescription: 'লাইভ প্রিভিউসহ ব্রাইটনেস, কনট্রাস্ট, স্যাচুরেশন, গ্রেস্কেল, সেপিয়া ও ব্লার দিন।',
  },
  'markdown-to-html': {
    name: 'Markdown থেকে HTML',
    shortDescription: 'লাইভ প্রিভিউ ও ডাউনলোডসহ Markdown কোড পরিষ্কার HTML-এ রূপান্তর করুন।',
  },
  'text-diff-checker': {
    name: 'টেক্সট ডিফ চেকার',
    shortDescription: 'লাইন ধরে দুটি টেক্সট তুলনা করে যুক্ত ও বাদ পড়া অংশ চিহ্নিত করুন।',
  },
  'sort-lines': {
    name: 'লাইন সর্ট করুন',
    shortDescription: 'A–Z, Z–A, দৈর্ঘ্য অনুযায়ী, উল্টো বা এলোমেলোভাবে লাইন সাজান ও পরিষ্কার করুন।',
  },
  'csv-to-json': {
    name: 'CSV থেকে JSON',
    shortDescription: 'কাস্টম ডেলিমিটার সমর্থনসহ CSV ডেটাকে ফরম্যাটেড JSON অ্যারেতে বদলান।',
  },
  'json-to-csv': {
    name: 'JSON থেকে CSV',
    shortDescription: 'যেকোনো JSON অ্যারে সঠিকভাবে এসকেপ করা CSV স্প্রেডশিটে এক্সপোর্ট করুন।',
  },
  'regex-tester': {
    name: 'Regex টেস্টার',
    shortDescription: 'ফ্ল্যাগ, ম্যাচ সংখ্যা ও হাইলাইটসহ লাইভ রেগুলার এক্সপ্রেশন পরীক্ষা করুন।',
  },
  'jwt-decoder': {
    name: 'JWT ডিকোডার',
    shortDescription: 'স্থানীয়ভাবে JWT হেডার ও পেলোড ডিকোড করুন ও মেয়াদ যাচাই করুন।',
  },
  'number-base-converter': {
    name: 'নম্বর বেস কনভার্টার',
    shortDescription: 'বাইনারি, অক্টাল, ডেসিমেল ও হেক্সাডেসিমেলের মধ্যে সাথে সাথে রূপান্তর করুন।',
  },
  'loan-calculator': {
    name: 'লোন ও EMI ক্যালকুলেটর',
    shortDescription: 'মাসিক কিস্তি (EMI), মোট সুদ এবং মোট পরিশোধের পরিমাণ হিসাব করুন।',
  },
  'bmi-calculator': {
    name: 'BMI ক্যালকুলেটর',
    shortDescription: 'মেট্রিক বা ইম্পেরিয়াল এককে বডি মাস ইনডেক্স ও স্বাস্থ্য ক্যাটাগরি জানুন।',
  },
  'tip-calculator': {
    name: 'টিপ ক্যালকুলেটর',
    shortDescription: 'দ্রুত প্রিসেটে টিপ হিসাব করুন এবং বিল সবার মধ্যে সমানভাবে ভাগ করুন।',
  },
  'stopwatch-timer': {
    name: 'স্টপওয়াচ',
    shortDescription: 'স্টার্ট, পজ, ল্যাপ রেকর্ড ও রিসেট সুবিধাসহ নিখুঁত অনলাইন স্টপওয়াচ।',
  },
  'json-to-typescript': {
    name: 'JSON থেকে TypeScript',
    shortDescription: 'যেকোনো JSON পেলোড থেকে পরিষ্কার TypeScript ইন্টারফেস বা টাইপ তৈরি করুন।',
  },
  'sql-formatter': {
    name: 'SQL ফরম্যাটার',
    shortDescription: 'কীওয়ার্ড বড় হাতের ও পরিষ্কার ইনডেন্টেশনসহ SQL কোয়েরি সাজান বা মিনিফাই করুন।',
  },
  'cron-expression-builder': {
    name: 'Cron এক্সপ্রেশন বিল্ডার',
    shortDescription: '৫-ফিল্ড Cron শিডিউল তৈরি করুন ও পরবর্তী ৫টি রান টাইম দেখুন।',
  },
  'chmod-calculator': {
    name: 'Chmod ক্যালকুলেটর',
    shortDescription: 'প্রিসেটসহ Linux/Unix অক্টাল ও সিম্বলিক ফাইল পারমিশন হিসাব করুন।',
  },
  'http-status-lookup': {
    name: 'HTTP স্ট্যাটাস কোড',
    shortDescription: 'ব্যাখ্যা ও ফিল্টারসহ 1xx–5xx HTTP স্ট্যাটাস কোডের সার্চযোগ্য তালিকা।',
  },
  'html-entity-encoder': {
    name: 'HTML এন্টিটি এনকোডার',
    shortDescription: 'বিশেষ অক্ষর HTML এন্টিটিতে এনকোড করুন অথবা আবার সাধারণ টেক্সটে ডিকোড করুন।',
  },
  'url-query-parser': {
    name: 'URL কোয়েরি পার্সার',
    shortDescription: 'যেকোনো URL ভেঙে প্রোটোকল, হোস্ট, পাথ, হ্যাশ ও কোয়েরি প্যারামিটার দেখুন।',
  },
  'css-box-shadow-generator': {
    name: 'CSS বক্স শ্যাডো জেনারেটর',
    shortDescription: 'স্লাইডার, ইনসেট ও লাইভ প্রিভিউসহ সহজেই CSS বক্স শ্যাডো ডিজাইন করুন।',
  },
  'xml-formatter': {
    name: 'XML ফরম্যাটার ও ভ্যালিডেটর',
    shortDescription: 'ব্রাউজারেই সিনট্যাক্স যাচাইসহ XML ডকুমেন্ট সাজান বা মিনিফাই করুন।',
  },
  'yaml-json-converter': {
    name: 'YAML ↔ JSON কনভার্টার',
    shortDescription: 'কনফিগারেশন ফাইল উভয় দিকে YAML ও ফরম্যাটেড JSON-এ রূপান্তর করুন।',
  },
  'hex-rgb-hsl-converter': {
    name: 'কালার কনভার্টার (HEX/RGB/HSL)',
    shortDescription: 'WCAG কনট্রাস্ট অনুপাতসহ HEX, RGB, HSL ও CMYK-এ রঙ রূপান্তর করুন।',
  },
  'lorem-json-generator': {
    name: 'মক JSON জেনারেটর',
    shortDescription: 'ইউজার, পণ্য বা ব্লগ পোস্টের জন্য বাস্তবসম্মত নমুনা JSON অ্যারে তৈরি করুন।',
  },
  'apk-bundle-debugger': {
    name: 'APK / AAB বান্ডেল ডিবাগার',
    shortDescription: 'স্থানীয়ভাবে Android .apk ও .aab ফাইল পরীক্ষা করুন: DEX, ABI, পারমিশন ও সতর্কতা।',
  },
  'html-to-app-generator': {
    name: 'HTML / ওয়েব থেকে অ্যাপ জেনারেটর',
    shortDescription: 'HTML বা HTTPS URL থেকে Capacitor, WebView, Electron বা PWA প্রজেক্ট ZIP তৈরি করুন।',
  },
  'framework-to-app-generator': {
    name: 'React / Node.js / PHP থেকে অ্যাপ',
    shortDescription: 'মোবাইল, ডেস্কটপ বা Docker-এর জন্য React, Node.js বা PHP স্টার্টার বান্ডেল তৈরি করুন।',
  },
  'pwa-manifest-builder': {
    name: 'PWA ম্যানিফেস্ট ও SW বিল্ডার',
    shortDescription: 'ইনস্টলযোগ্য ওয়েব অ্যাপের জন্য manifest.webmanifest, sw.js ও HTML ট্যাগ বানান।',
  },
  'stamp-photo-maker': {
    name: 'স্ট্যাম্প সাইজ ফটো মেকার',
    shortDescription: 'জুম, ড্র্যাগ ক্রপ ও প্রিন্ট শিটসহ নিখুঁত স্ট্যাম্প সাইজ ছবি (20×25 mm, 25×30 mm) বানান।',
  },
  'id-photo-sheet-maker': {
    name: 'পাসপোর্ট ও ID ফটো শিট মেকার',
    shortDescription: 'কাট লাইনসহ 4×6, 5×7, A4 বা Letter প্রিন্ট শিটে একাধিক পাসপোর্ট বা স্ট্যাম্প ছবি সাজান।',
  },
};

export const BN_CATEGORIES: Record<
  ToolCategory | 'all',
  { name: string; shortName: string; description: string }
> = {
  all: {
    name: 'সব অনলাইন টুলস',
    shortName: 'সব',
    description: 'এক জায়গায় সব বিনামূল্যে PDF, ইমেজ, QR, URL, টেক্সট, ডেভেলপার এবং ক্যালকুলেটর টুলস দেখুন।',
  },
  pdf: {
    name: 'PDF টুলস',
    shortName: 'PDF',
    description: 'সরাসরি আপনার ব্রাউজারে PDF ডকুমেন্ট মার্জ, স্প্লিট, কমপ্রেস, সাজানো, অ্যানোটেট ও কনভার্ট করুন।',
  },
  image: {
    name: 'ইমেজ টুলস',
    shortName: 'ছবি',
    description: 'ছবি কমপ্রেস, রিসাইজ, ক্রপ, কনভার্ট, ঘোরানো, মেটাডেটা মুছে ফেলা ও ব্যাকগ্রাউন্ড রিমুভ করুন।',
  },
  qr: {
    name: 'QR কোড টুলস',
    shortName: 'QR কোড',
    description: 'লিংক, Wi-Fi, টেক্সট, ইমেইল ও ফোনের জন্য কাস্টম QR কোড তৈরি করুন অথবা স্ক্যান করুন।',
  },
  url: {
    name: 'URL ও লিংক টুলস',
    shortName: 'URL',
    description: 'ক্লিক ট্র্যাকিংসহ লিংক ছোট করুন, এনকোড/ডিকোড করুন, UTM ট্যাগ বানান ও রিডাইরেক্ট পরীক্ষা করুন।',
  },
  text: {
    name: 'টেক্সট টুলস',
    shortName: 'টেক্সট',
    description: 'শব্দ ও অক্ষর গণনা, কেস পরিবর্তন, ডুপ্লিকেট পরিষ্কার, স্লাগ তৈরি, JSON ফরম্যাট ও Base64 এনকোড করুন।',
  },
  dev: {
    name: 'ডেভেলপার টুলস',
    shortName: 'ডেভেলপার',
    description: 'পাসওয়ার্ড, UUID ও SHA হ্যাশ তৈরি, HTML/CSS/JS মিনিফাই, রঙ ও গ্রেডিয়েন্ট ডিজাইন এবং টাইমস্ট্যাম্প রূপান্তর করুন।',
  },
  utility: {
    name: 'ক্যালকুলেটর ও ইউটিলিটি',
    shortName: 'ইউটিলিটি',
    description: 'তাৎক্ষণিক ফলাফলসহ শতাংশ, বয়স, ইউনিট কনভার্টার ও সায়েন্টিফিক ক্যালকুলেটর।',
  },
};

export const BN_SUBCATEGORIES: Record<string, string> = {
  Organize: 'সাজান',
  Optimize: 'অপটিমাইজ',
  Edit: 'এডিট',
  Convert: 'কনভার্ট',
  Security: 'নিরাপত্তা',
  Create: 'তৈরি',
  Generate: 'জেনারেট',
  Scan: 'স্ক্যান',
  Links: 'লিংক',
  Encode: 'এনকোড',
  Inspect: 'পরীক্ষা',
  Analyze: 'বিশ্লেষণ',
  Transform: 'রূপান্তর',
  Data: 'ডেটা',
  Minify: 'মিনিফাই',
  Design: 'ডিজাইন',
  Time: 'সময়',
  Calculators: 'ক্যালকুলেটর',
  Format: 'ফরম্যাট',
  Clean: 'পরিষ্কার',
  Builders: 'বিল্ডার',
  'ID & Print': 'ID ও প্রিন্ট',
};

export const BN_PHRASE_MAP: Record<string, string> = {
  // Common / Nav / Footer / Ad
  'Home': 'হোম',
  'All': 'সব',
  'Search': 'খুঁজুন',
  'Close search': 'সার্চ বন্ধ করুন',
  'Search tools': 'টুলস খুঁজুন',
  'Main navigation': 'মূল নেভিগেশন',
  'Switch to light mode': 'লাইট মোডে যান',
  'Switch to dark mode': 'ডার্ক মোডে যান',
  'Open navigation menu': 'নেভিগেশন মেনু খুলুন',
  'Close navigation menu': 'নেভিগেশন মেনু বন্ধ করুন',
  'Coming soon': 'শীঘ্রই আসছে',
  '· Coming soon': '· শীঘ্রই আসছে',
  'Advertisement': 'বিজ্ঞাপন',
  'Advertisements': 'বিজ্ঞাপনসমূহ',
  'Pinned': 'পিন করা',
  'Recent': 'সাম্প্রতিক',
  'Remove from favorites': 'পছন্দের তালিকা থেকে সরান',
  'Pin to favorites': 'পছন্দের তালিকায় পিন করুন',
  'Remove {name} from favorites': 'পছন্দের তালিকা থেকে {name} সরান',
  'Pin {name} to favorites': 'পছন্দের তালিকায় {name} পিন করুন',
  'A {brand} product': '{brand}-এর একটি পণ্য',
  'PDF to Image': 'PDF থেকে ছবি',
  'Image to PDF': 'ছবি থেকে PDF',
  'Public Tools Directory': 'পাবলিক টুলস ডিরেক্টরি',
  'Learning Guides': 'সহায়িকা গাইড',
  'Image Filters': 'ইমেজ ফিল্টার',
  'Breadcrumb': 'ব্রেডক্রাম্ব',

  // SearchModal
  'Search for a tool (e.g., merge pdf, compress, qr code)...': 'একটি টুল খুঁজুন (যেমন: merge pdf, compress, qr code)...',
  'Popular Tools': 'জনপ্রিয় টুলস',
  'Matches ({count})': 'মিল পাওয়া গেছে ({count})',
  'No tools found for “{query}”': '“{query}”-এর জন্য কোনো টুল পাওয়া যায়নি',
  'Try searching for PDF, image, QR, URL, JSON, or calculator.': 'PDF, ছবি, QR, URL, JSON অথবা ক্যালকুলেটর লিখে খুঁজে দেখুন।',
  'Use ↑ ↓ to navigate · Enter to open': '↑ ↓ দিয়ে নেভিগেট করুন · Enter চেপে খুলুন',
  'Esc to close': 'বন্ধ করতে Esc চাপুন',

  // ConsentBanner
  'Cookie and privacy consent': 'কুকি ও গোপনীয়তা সম্মতি',
  'Your privacy & consent preferences': 'আপনার গোপনীয়তা ও সম্মতি পছন্দ',
  'iLoveTools processes PDFs and images locally in your browser. With your permission, we use cookies for Google Analytics and privacy-respecting ads that keep all tools free.':
    'iLoveTools আপনার ব্রাউজারেই স্থানীয়ভাবে PDF ও ছবি প্রক্রিয়া করে। আপনার অনুমতিতে আমরা সব টুল বিনামূল্যে রাখতে Google Analytics এবং গোপনীয়তা-বান্ধব বিজ্ঞাপনের জন্য কুকি ব্যবহার করি।',
  'Cookie Policy': 'কুকি নীতি',
  'Analytics (GA4)': 'অ্যানালিটিক্স (GA4)',
  'Personalized Ads': 'ব্যক্তিগতকৃত বিজ্ঞাপন',
  'Accept all': 'সব গ্রহণ করুন',
  'Essential only': 'শুধু প্রয়োজনীয়',
  'Customize': 'কাস্টমাইজ করুন',
  'Save choices': 'পছন্দ সংরক্ষণ করুন',

  // MoreAppsCarousel
  'Our More Apps & Tools': 'আমাদের আরও অ্যাপ ও টুলস',
  'Available on Google Play': 'Google Play-তে পাওয়া যাচ্ছে',
  '{name} — Install on Google Play': '{name} — Google Play থেকে ইনস্টল করুন',
  'Scroll apps left': 'বামে স্ক্রল করুন',
  'Scroll apps right': 'ডানে স্ক্রল করুন',
  'More free apps and utilities built by Thard Studio': 'Thard Studio নির্মিত আরও বিনামূল্যে অ্যাপ ও ইউটিলিটি',

  // HomePage
  'Built by {brand} to keep everyday digital tasks fast, open, and private.':
    'দৈনন্দিন ডিজিটাল কাজ দ্রুত, উন্মুক্ত ও ব্যক্তিগত রাখতে {brand} এটি তৈরি করেছে।',
  'Always Free': 'সবসময় বিনামূল্যে',
  'Use our online tools without subscriptions, paywalls, or payment details.':
    'কোনো সাবস্ক্রিপশন, পেওয়াল বা পেমেন্ট তথ্য ছাড়াই আমাদের অনলাইন টুলস ব্যবহার করুন।',
  'Easy to Use': 'ব্যবহারে সহজ',
  'Clean, distraction-free interfaces designed for everyone on desktop and mobile.':
    'ডেস্কটপ ও মোবাইলে সবার জন্য তৈরি পরিষ্কার ও ঝামেলামুক্ত ইন্টারফেস।',
  'Privacy Focused': 'গোপনীয়তা কেন্দ্রিক',
  'PDF, image, QR, and text tools run locally in your browser so files stay on your device.':
    'PDF, ছবি, QR ও টেক্সট টুলস সরাসরি আপনার ব্রাউজারে চলে, তাই ফাইল আপনার ডিভাইসেই থাকে।',
  'No Installation': 'ইনস্টলেশন লাগে না',
  'Open any utility directly in your browser without downloads or creating an account.':
    'কোনো ডাউনলোড বা অ্যাকাউন্ট তৈরি ছাড়াই ব্রাউজারে সরাসরি যেকোনো টুল ব্যবহার করুন।',
  'Choose a tool': 'একটি টুল বেছে নিন',
  'Browse categories or press Ctrl+K to jump straight to any PDF, image, QR, or developer utility.':
    'ক্যাটাগরি ব্রাউজ করুন অথবা Ctrl+K চেপে সরাসরি যেকোনো PDF, ছবি, QR বা ডেভেলপার টুলে যান।',
  'Upload or enter content': 'ফাইল আপলোড বা লেখা দিন',
  'Drag and drop your files or paste text, URLs, or code with zero signup required.':
    'কোনো সাইনআপ ছাড়াই ফাইল ড্র্যাগ ও ড্রপ করুন অথবা টেক্সট, URL বা কোড পেস্ট করুন।',
  'Process and download': 'প্রক্রিয়া ও ডাউনলোড করুন',
  'Run the operation right away and download real, watermark-free results.':
    'সাথে সাথে কাজটি সম্পন্ন করুন এবং ওয়াটারমার্কমুক্ত আসল ফলাফল ডাউনলোড করুন।',
  '{brand} is a free online utility platform built by {parent} to keep essential PDF, image, QR, URL, text, and developer tools fast, open, and local-first—without mandatory signups or subscriptions.':
    '{brand} হলো {parent} নির্মিত একটি বিনামূল্যে অনলাইন ইউটিলিটি প্ল্যাটফর্ম, যা বাধ্যতামূলক সাইনআপ বা সাবস্ক্রিপশন ছাড়াই প্রয়োজনীয় PDF, ছবি, QR, URL, টেক্সট ও ডেভেলপার টুলগুলোকে দ্রুত ও নিরাপদ রাখে।',
  'Have feedback, spotted an issue, or want to request a new free tool? Reach out to our team directly and we will be glad to help.':
    'কোনো মতামত আছে, সমস্যা চোখে পড়েছে অথবা নতুন কোনো ফ্রি টুলের অনুরোধ করতে চান? সরাসরি আমাদের টিমের সাথে যোগাযোগ করুন, আমরা সাহায্য করতে পেরে খুশি হব।',

  // HomePage FAQs
  'Is iLoveTools completely free?': 'iLoveTools কি সম্পূর্ণ বিনামূল্যে?',
  'Yes. Every tool on iLoveTools is free to use with no subscriptions, paid plans, or locked features. The platform is supported by clearly labeled, non-intrusive advertisements.':
    'হ্যাঁ। iLoveTools-এর প্রতিটি টুল কোনো সাবস্ক্রিপশন, পেইড প্ল্যান বা লক করা ফিচার ছাড়াই বিনামূল্যে ব্যবহার করা যায়। পরিষ্কারভাবে চিহ্নিত ও বিরক্তিহীন বিজ্ঞাপনের মাধ্যমে প্ল্যাটফর্মটি পরিচালিত হয়।',
  'Do I need to create an account?': 'আমার কি অ্যাকাউন্ট তৈরি করতে হবে?',
  'No. You can open any PDF, image, QR, URL, text, or developer tool and start working right away without signing up or sharing an email address.':
    'না। সাইনআপ বা ইমেইল ঠিকানা ছাড়াই আপনি যেকোনো PDF, ছবি, QR, URL, টেক্সট বা ডেভেলপার টুল খুলে সাথে সাথে কাজ শুরু করতে পারেন।',
  'Are my uploaded files secure?': 'আমার আপলোড করা ফাইল কি নিরাপদ?',
  'All PDF, image, QR, text, and developer tools run directly inside your browser using modern Web APIs, so your files stay on your device. Only the URL Shortener and Redirect Checker send URLs to the server for validation and routing.':
    'সব PDF, ছবি, QR, টেক্সট ও ডেভেলপার টুল আধুনিক Web API ব্যবহার করে সরাসরি আপনার ব্রাউজারে চলে, তাই ফাইল আপনার ডিভাইসেই থাকে। শুধুমাত্র URL শর্টনার এবং রিডাইরেক্ট চেকার যাচাই ও রাউটিংয়ের জন্য URL সার্ভারে পাঠায়।',
  'Can I use iLoveTools on mobile?': 'আমি কি মোবাইলে iLoveTools ব্যবহার করতে পারি?',
  'Yes. The entire site is responsive and tested across phones, tablets, and desktop screens with touch-friendly upload areas and controls.':
    'হ্যাঁ। পুরো সাইটটি রেসপনসিভ এবং টাচ-ফ্রেন্ডলি কন্ট্রোলসহ ফোন, ট্যাবলেট ও ডেস্কটপে সুন্দরভাবে কাজ করে।',
  'What file formats are supported?': 'কোন কোন ফাইল ফরম্যাট সমর্থিত?',
  'PDF tools support standard PDF documents plus JPG, PNG, and WebP images. Image tools support JPG, JPEG, PNG, WebP, and AVIF encoding where supported by your browser.':
    'PDF টুলগুলো সাধারণ PDF ডকুমেন্টসহ JPG, PNG ও WebP ছবি সমর্থন করে। ইমেজ টুলগুলো ব্রাউজার সমর্থন অনুযায়ী JPG, JPEG, PNG, WebP ও AVIF এনকোডিং সমর্থন করে।',
  'How long are uploaded files stored?': 'আপলোড করা ফাইল কতক্ষণ সংরক্ষিত থাকে?',
  'Browser-processed files are never uploaded to our server at all. Any temporary server records or files are automatically deleted 24 hours after creation.':
    'ব্রাউজারে প্রক্রিয়া করা ফাইল কখনোই আমাদের সার্ভারে আপলোড হয় না। সার্ভারের যেকোনো অস্থায়ী রেকর্ড বা ফাইল তৈরির ২৪ ঘণ্টা পর স্বয়ংক্রিয়ভাবে মুছে ফেলা হয়।',
  'Browser-processed files are never uploaded to our server at all. When you close or refresh the page, temporary in-memory blobs are cleared automatically.':
    'ব্রাউজারে প্রক্রিয়া করা ফাইল কখনোই আমাদের সার্ভারে আপলোড হয় না। পেজ বন্ধ বা রিফ্রেশ করলে অস্থায়ী ফাইল স্বয়ংক্রিয়ভাবে মুছে যায়।',
  'Can I process multiple files at once?': 'আমি কি একসাথে একাধিক ফাইল প্রক্রিয়া করতে পারি?',
  'Yes. Tools such as Merge PDF, JPG/PNG/WebP to PDF, Image Compressor, Image Converter, and Metadata Remover support multi-file uploads and ZIP downloads.':
    'হ্যাঁ। Merge PDF, JPG/PNG/WebP to PDF, Image Compressor, Image Converter এবং Metadata Remover-এর মতো টুলগুলো একাধিক ফাইল আপলোড ও ZIP ডাউনলোড সমর্থন করে।',
  'Does iLoveTools require installation?': 'iLoveTools কি ইনস্টল করতে হয়?',
  'No. Everything runs right in your modern web browser without plugins or desktop installers.':
    'না। কোনো প্লাগইন বা ডেস্কটপ ইনস্টলার ছাড়াই সবকিছু সরাসরি আপনার আধুনিক ওয়েব ব্রাউজারে চলে।',

  // CategoryPage
  '{count} live tool(s) available · Free with no signup · {brand}':
    '{count}টি সক্রিয় টুল উপলব্ধ · সাইনআপ ছাড়াই বিনামূল্যে · {brand}',
  'Filter tools...': 'টুল ফিল্টার করুন...',
  'No tools match “{query}”.': '“{query}”-এর সাথে মিলে এমন কোনো টুল নেই।',
  'Reset filters': 'ফিল্টার রিসেট করুন',

  // InfoPages
  'Last updated:': 'সর্বশেষ হালনাগাদ:',
  'Related pages': 'সম্পর্কিত পাতাগুলো',
  'Explore tools': 'টুলস দেখুন',
  'About Us': 'আমাদের সম্পর্কে',
  'Privacy Policy': 'গোপনীয়তা নীতি',
  'Terms of Service': 'ব্যবহারের শর্তাবলি',
  'Contact': 'যোগাযোগ',
  'Contact Us': 'যোগাযোগ করুন',
  'Have feedback, spotted a bug, or want to suggest a new free tool? Email us at':
    'কোনো মতামত আছে, বাগ খুঁজে পেয়েছেন অথবা নতুন কোনো ফ্রি টুলের পরামর্শ দিতে চান? আমাদের ইমেইল করুন',
  'or compose a quick draft below.': 'অথবা নিচে একটি দ্রুত বার্তা লিখুন।',
  'Your email client should open with your message addressed to {email}. Thank you for reaching out.':
    '{email} ঠিকানায় আপনার বার্তাসহ ইমেইল অ্যাপটি খোলা উচিত। যোগাযোগ করার জন্য ধন্যবাদ।',
  'Your name': 'আপনার নাম',
  'Email address': 'ইমেইল ঠিকানা',
  'Message': 'বার্তা',
  'Send via Email': 'ইমেইলে পাঠান',

  // LandingGuidesPages
  'Recommended tools': 'প্রস্তাবিত টুলস',
  'Key capabilities': 'মূল সক্ষমতাসমূহ',
  'Frequently asked questions': 'সাধারণ প্রশ্নোত্তর',
  'Complete open-access index of {count} live utilities with supported input/output formats and browser privacy execution details.':
    'সমর্থিত ইনপুট/আউটপুট ফরম্যাট ও ব্রাউজার গোপনীয়তা বিবরণসহ {count}টি সক্রিয় ইউটিলিটির সম্পূর্ণ তালিকা।',
  'Filter directory by tool name, format, or keyword...': 'টুলের নাম, ফরম্যাট বা কীওয়ার্ড দিয়ে খুঁজুন...',
  'Tool': 'টুল',
  'Category': 'ক্যাটাগরি',
  'Input Formats': 'ইনপুট ফরম্যাট',
  'Output Formats': 'আউটপুট ফরম্যাট',
  'Processing': 'প্রক্রিয়াকরণ',
  'Learning Center': 'লার্নিং সেন্টার',
  'Practical Guides & Workflows': 'ব্যবহারিক গাইড ও ওয়ার্কফ্লো',
  'Clear, step-by-step reference guides for PDF compression, 300 DPI passport sizing, image optimization, and client-side privacy.':
    'PDF কমপ্রেশন, 300 DPI পাসপোর্ট সাইজিং, ছবি অপটিমাইজেশন ও ক্লায়েন্ট-সাইড গোপনীয়তার ধাপে ধাপে সহজ গাইড।',
  'Read guide': 'গাইড পড়ুন',
  'Guide not found': 'গাইড পাওয়া যায়নি',
  'Browse all guides': 'সব গাইড দেখুন',
  'Guides': 'গাইডসমূহ',
  'Try these tools now': 'এই টুলগুলো এখনই ব্যবহার করুন',
  '{min} min read': 'পড়তে {min} মিনিট',
  'Updated {date}': 'হালনাগাদ {date}',
  'Published {date}': 'প্রকাশিত {date}',
};

export function txForLang(
  lang: string,
  enText: string,
  vars?: Record<string, string | number>
): string {
  const template = lang === 'bn' ? BN_PHRASE_MAP[enText] || enText : enText;
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : `{${key}}`
  );
}

export function localizeCategoryMeta(
  category: ToolCategory | 'all',
  lang: string,
  fallback: { name: string; shortName?: string; description: string }
): { name: string; shortName: string; description: string } {
  if (lang === 'bn' && BN_CATEGORIES[category]) {
    return BN_CATEGORIES[category];
  }
  return {
    name: fallback.name,
    shortName: fallback.shortName || fallback.name,
    description: fallback.description,
  };
}

export function localizeSubCategory(sub: string, lang: string): string {
  if (lang === 'bn' && BN_SUBCATEGORIES[sub]) {
    return BN_SUBCATEGORIES[sub];
  }
  return sub;
}
