import { Globe } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SUPPORTED_LANGUAGES } from '../i18n/translations';
import { Logo } from './Logo';

export function Footer() {
  const { navigate, siteConfig, language, setLanguage, t, tx, enabledTools } = useApp();

  const toolLabel = (id: string, fallback: string) => {
    const found = enabledTools.find((item) => item.id === id);
    return found ? found.name : tx(fallback);
  };

  const handleNav = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    navigate(path);
  };

  return (
    <footer className="border-t border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-[#0F172A] mt-8">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
          <div className="col-span-2 md:col-span-1">
            <a href="/" onClick={(e) => handleNav(e, '/')} className="inline-block">
              <Logo brandName={siteConfig.brandName} />
            </a>
            <p className="mt-3 text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
              {t('footer.tagline')}
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#111827] dark:text-white mb-3">{t('footer.pdfCol')}</h3>
            <ul className="space-y-2 text-sm text-[#64748B] dark:text-slate-400">
              {[
                [toolLabel('merge-pdf', 'Merge PDF'), '/pdf/merge-pdf'],
                [toolLabel('split-pdf', 'Split PDF'), '/pdf/split-pdf'],
                [toolLabel('compress-pdf', 'Compress PDF'), '/pdf/compress-pdf'],
                [tx('PDF to Image'), '/pdf-to-image'],
                [tx('Image to PDF'), '/image-to-pdf'],
                [t('nav.viewAllPdf'), '/pdf-tools'],
              ].map(([label, path]) => (
                <li key={path}>
                  <a href={path} onClick={(e) => handleNav(e, path)} className="hover:text-[#111827] dark:hover:text-white transition-colors">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#111827] dark:text-white mb-3">{t('footer.imageCol')}</h3>
            <ul className="space-y-2 text-sm text-[#64748B] dark:text-slate-400">
              {[
                [toolLabel('image-compressor', 'Image Compressor'), '/image/image-compressor'],
                [toolLabel('image-resizer', 'Image Resizer'), '/image/image-resizer'],
                [toolLabel('heic-to-jpg', 'HEIC to JPG'), '/image/heic-to-jpg'],
                [tx('Image Filters'), '/image/image-filters'],
                [toolLabel('background-remover', 'Background Remover'), '/image/background-remover'],
                [t('nav.viewAllImage'), '/image-tools'],
              ].map(([label, path]) => (
                <li key={path}>
                  <a href={path} onClick={(e) => handleNav(e, path)} className="hover:text-[#111827] dark:hover:text-white transition-colors">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#111827] dark:text-white mb-3">{t('footer.resourcesCol')}</h3>
            <ul className="space-y-2 text-sm text-[#64748B] dark:text-slate-400">
              {[
                [tx('Public Tools Directory'), '/directory'],
                [tx('Learning Guides'), '/guides'],
                [tx('Sitemap'), '/sitemap'],
                [toolLabel('qr-code-generator', 'QR Code Generator'), '/qr-code-generator'],
                [toolLabel('url-shortener', 'URL Shortener'), '/url-shortener'],
                [toolLabel('json-formatter', 'JSON Formatter'), '/text/json-formatter'],
                [toolLabel('password-generator', 'Password Generator'), '/dev/password-generator'],
              ].map(([label, path]) => (
                <li key={path}>
                  <a href={path} onClick={(e) => handleNav(e, path)} className="hover:text-[#111827] dark:hover:text-white transition-colors">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#111827] dark:text-white mb-3">{t('footer.companyCol')}</h3>
            <ul className="space-y-2 text-sm text-[#64748B] dark:text-slate-400">
              {[
                [t('footer.aboutUs'), '/about'],
                [t('footer.contact'), '/contact'],
                [t('footer.privacy'), '/privacy-policy'],
                [t('footer.terms'), '/terms-of-service'],
                [t('footer.cookies'), '/cookie-policy'],
              ].map(([label, path]) => (
                <li key={path}>
                  <a href={path} onClick={(e) => handleNav(e, path)} className="hover:text-[#111827] dark:hover:text-white transition-colors">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-5 border-t border-[#E2E8F0] dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#64748B] dark:text-slate-400">
          <div className="space-y-1">
            <p>{siteConfig.footerCopyright}</p>
            <p className="text-[11px] text-[#64748B] dark:text-slate-400">{t('retention.noticeShort')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-[#64748B]" />
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as typeof language)}
                aria-label={t('nav.language')}
                className="rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs text-[#334155] dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeLabel} ({lang.shortCode})
                  </option>
                ))}
              </select>
            </label>
            <a
              href={siteConfig.parentUrl}
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#111827] dark:hover:text-white transition-colors"
            >
              {tx('A {brand} product', { brand: siteConfig.parentBrand })}
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
