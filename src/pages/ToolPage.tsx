import { Clock } from 'lucide-react';
import { ToolWorkspaceLayout } from '../components/ToolWorkspaceLayout';
import type { EffectiveTool } from '../context/AppContext';
import { useApp } from '../context/AppContext';
import { ImageToolRouter } from '../tools/ImageTools';
import { PdfToolRouter } from '../tools/PdfTools';
import { QrToolRouter } from '../tools/QrTools';
import { TextDevToolRouter } from '../tools/TextDevTools';
import { UrlToolRouter } from '../tools/UrlTools';
import { EXTRA_TOOL_IDS, ExtraToolRouter } from '../tools/ExtraTools';
import { DEV_EXTRA_TOOL_IDS, DevExtraToolRouter } from '../tools/DevToolsExtra';
import { APP_BUILDER_TOOL_IDS, AppBuilderToolRouter } from '../tools/AppBuilderTools';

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
  if (APP_BUILDER_TOOL_IDS.has(tool.id)) workspace = <AppBuilderToolRouter toolId={tool.id} />;
  else if (DEV_EXTRA_TOOL_IDS.has(tool.id)) workspace = <DevExtraToolRouter toolId={tool.id} />;
  else if (EXTRA_TOOL_IDS.has(tool.id)) workspace = <ExtraToolRouter toolId={tool.id} />;
  else if (tool.category === 'pdf') workspace = <PdfToolRouter toolId={tool.id} />;
  else if (tool.category === 'image') workspace = <ImageToolRouter toolId={tool.id} />;
  else if (tool.category === 'qr') workspace = <QrToolRouter toolId={tool.id} />;
  else if (tool.category === 'url') workspace = <UrlToolRouter toolId={tool.id} />;
  else workspace = <TextDevToolRouter toolId={tool.id} />;

  return <ToolWorkspaceLayout tool={tool}>{workspace}</ToolWorkspaceLayout>;
}
