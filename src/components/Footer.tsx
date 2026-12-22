import { useApp } from '../context/AppContext';
import { Logo } from './Logo';

export function Footer() {
  const { navigate, siteConfig } = useApp();

  const handleNav = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    navigate(path);
  };

  return (
    <footer className="border-t border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-[#0F172A] mt-16">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8">
          <div className="col-span-2 md:col-span-1">
            <a href="/" onClick={(e) => handleNav(e, '/')} className="inline-block">
              <Logo brandName={siteConfig.brandName} />
            </a>
            <p className="mt-3 text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
              Free online PDF, image, QR, URL, and productivity tools built for speed and privacy. No account required.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#111827] dark:text-white mb-3">PDF Tools</h3>
            <ul className="space-y-2 text-sm text-[#64748B] dark:text-slate-400">
              {[
                ['Merge PDF', '/pdf/merge-pdf'],
                ['Split PDF', '/pdf/split-pdf'],
                ['Compress PDF', '/pdf/compress-pdf'],
                ['PDF to JPG', '/pdf/pdf-to-jpg'],
                ['JPG to PDF', '/pdf/jpg-to-pdf'],
                ['All PDF Tools', '/pdf-tools'],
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
            <h3 className="text-sm font-semibold text-[#111827] dark:text-white mb-3">Image Tools</h3>
            <ul className="space-y-2 text-sm text-[#64748B] dark:text-slate-400">
              {[
                ['Image Compressor', '/image/image-compressor'],
                ['Image Resizer', '/image/image-resizer'],
                ['Image Cropper', '/image/image-cropper'],
                ['Image Converter', '/image/image-converter'],
                ['Background Remover', '/image/background-remover'],
                ['All Image Tools', '/image-tools'],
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
            <h3 className="text-sm font-semibold text-[#111827] dark:text-white mb-3">Other Tools</h3>
            <ul className="space-y-2 text-sm text-[#64748B] dark:text-slate-400">
              {[
                ['QR Code Generator', '/qr-code-generator'],
                ['QR Code Scanner', '/qr/qr-code-scanner'],
                ['URL Shortener', '/url-shortener'],
                ['Word Counter', '/word-counter'],
                ['JSON Formatter', '/text/json-formatter'],
                ['Password Generator', '/dev/password-generator'],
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
            <h3 className="text-sm font-semibold text-[#111827] dark:text-white mb-3">Company &amp; Legal</h3>
            <ul className="space-y-2 text-sm text-[#64748B] dark:text-slate-400">
              {[
                ['About Us', '/about'],
                ['Contact', '/contact'],
                ['Privacy Policy', '/privacy-policy'],
                ['Terms of Service', '/terms-of-service'],
                ['Cookie Policy', '/cookie-policy'],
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

        <div className="mt-10 pt-6 border-t border-[#E2E8F0] dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#64748B] dark:text-slate-400">
          <p>{siteConfig.footerCopyright}</p>
          <div className="flex items-center gap-4">
            <a
              href="/sitemap.xml"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#111827] dark:hover:text-white transition-colors"
            >
              Sitemap
            </a>
            <span aria-hidden="true">·</span>
            <a
              href={siteConfig.parentUrl}
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#111827] dark:hover:text-white transition-colors"
            >
              A {siteConfig.parentBrand} product
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
