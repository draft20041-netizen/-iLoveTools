import { lazy, Suspense } from 'react';
import { Clock } from 'lucide-react';
import { ToolWorkspaceLayout } from '../components/ToolWorkspaceLayout';
import type { EffectiveTool } from '../context/AppContext';
import { useApp } from '../context/AppContext';

const OfficeAndSecurityToolRouter = lazy(() =>
  import('../tools/OfficeAndSecurityTools').then((m) => ({ default: m.OfficeAndSecurityToolRouter }))
);
const IdPhotoToolRouter = lazy(() =>
  import('../tools/IdPhotoStudioTool').then((m) => ({ default: m.IdPhotoToolRouter }))
);
const AppBuilderToolRouter = lazy(() =>
  import('../tools/AppBuilderTools').then((m) => ({ default: m.AppBuilderToolRouter }))
);
const DevExtraToolRouter = lazy(() =>
  import('../tools/DevToolsExtra').then((m) => ({ default: m.DevExtraToolRouter }))
);
const ExtraToolRouter = lazy(() =>
  import('../tools/ExtraTools').then((m) => ({ default: m.ExtraToolRouter }))
);
const PdfToolRouter = lazy(() =>
  import('../tools/PdfTools').then((m) => ({ default: m.PdfToolRouter }))
);
const ImageToolRouter = lazy(() =>
  import('../tools/ImageTools').then((m) => ({ default: m.ImageToolRouter }))
);
const QrToolRouter = lazy(() =>
  import('../tools/QrTools').then((m) => ({ default: m.QrToolRouter }))
);
const UrlToolRouter = lazy(() =>
  import('../tools/UrlTools').then((m) => ({ default: m.UrlToolRouter }))
);
const TextDevToolRouter = lazy(() =>
  import('../tools/TextDevTools').then((m) => ({ default: m.TextDevToolRouter }))
);

const OFFICE_AND_SECURITY_TOOL_IDS = new Set([
  'heic-to-jpg',
  'protect-pdf',
  'unlock-pdf',
  'pdf-to-word',
  'word-to-pdf',
  'pdf-to-excel',
  'excel-to-pdf',
  'pdf-to-powerpoint',
  'powerpoint-to-pdf',
]);

const ID_PHOTO_TOOL_IDS = new Set([
  'passport-photo-resizer',
  'stamp-photo-maker',
  'id-photo-sheet-maker',
]);

const APP_BUILDER_TOOL_IDS = new Set([
  'apk-bundle-debugger',
  'html-to-app-generator',
  'framework-to-app-generator',
  'pwa-manifest-builder',
]);

const DEV_EXTRA_TOOL_IDS = new Set([
  'json-to-typescript',
  'sql-formatter',
  'cron-expression-builder',
  'chmod-calculator',
  'http-status-lookup',
  'html-entity-encoder',
  'url-query-parser',
  'css-box-shadow-generator',
  'xml-formatter',
  'yaml-json-converter',
  'hex-rgb-hsl-converter',
  'lorem-json-generator',
]);

const EXTRA_TOOL_IDS = new Set([
  'image-watermark',
  'image-filters',
  'markdown-to-html',
  'text-diff-checker',
  'sort-lines',
  'csv-to-json',
  'json-to-csv',
  'regex-tester',
  'jwt-decoder',
  'number-base-converter',
  'loan-calculator',
  'bmi-calculator',
  'tip-calculator',
  'stopwatch-timer',
]);

export function ToolPage({ tool }: { tool: EffectiveTool }) {
  const { navigate } = useApp();

  if (tool.comingSoon) {
    return (
      <ToolWorkspaceLayout tool={tool}>
        <div className="py-10 text-center max-w-lg mx-auto">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400">
            <Clock className="w-6 h-6" />
          </div>
          <h2 className="mt-4 font-display text-xl font-semibold text-[#111827] dark:text-white">
            {tool.name} is coming soon
          </h2>
          <p className="mt-2 text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
            {tool.comingSoonReason ||
              'This tool requires a dedicated server-side conversion worker and is currently being prepared.'}
          </p>
          <p className="mt-3 text-xs text-[#64748B] dark:text-slate-400">
            We never display fake processing results or placeholder downloads. Try one of our working alternatives below.
          </p>
          <button
            type="button"
            onClick={() => navigate('/all-tools')}
            className="mt-6 inline-flex items-center rounded-lg bg-[var(--brand-accent,#2563EB)] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95"
          >
            Browse all live tools
          </button>
        </div>
      </ToolWorkspaceLayout>
    );
  }

  let workspace: React.ReactNode = null;
  if (OFFICE_AND_SECURITY_TOOL_IDS.has(tool.id)) workspace = <OfficeAndSecurityToolRouter toolId={tool.id} />;
  else if (ID_PHOTO_TOOL_IDS.has(tool.id)) workspace = <IdPhotoToolRouter toolId={tool.id} />;
  else if (APP_BUILDER_TOOL_IDS.has(tool.id)) workspace = <AppBuilderToolRouter toolId={tool.id} />;
  else if (DEV_EXTRA_TOOL_IDS.has(tool.id)) workspace = <DevExtraToolRouter toolId={tool.id} />;
  else if (EXTRA_TOOL_IDS.has(tool.id)) workspace = <ExtraToolRouter toolId={tool.id} />;
  else if (tool.category === 'pdf') workspace = <PdfToolRouter toolId={tool.id} />;
  else if (tool.category === 'image') workspace = <ImageToolRouter toolId={tool.id} />;
  else if (tool.category === 'qr') workspace = <QrToolRouter toolId={tool.id} />;
  else if (tool.category === 'url') workspace = <UrlToolRouter toolId={tool.id} />;
  else workspace = <TextDevToolRouter toolId={tool.id} />;

  return (
    <ToolWorkspaceLayout tool={tool}>
      <Suspense
        fallback={
          <div className="py-16 flex items-center justify-center">
            <div
              className="h-6 w-6 animate-spin rounded-full border-2 border-[#2563EB] border-t-transparent"
              aria-label="Loading tool workspace"
            />
          </div>
        }
      >
        {workspace}
      </Suspense>
    </ToolWorkspaceLayout>
  );
}
