import type {
  ToolLayoutBlock,
  ToolLayoutConfig,
  ToolMainBlockId,
  ToolSidebarBlockId,
} from '../types';

export const TOOL_MAIN_BLOCK_META: Record<
  ToolMainBlockId,
  { label: string; description: string; locked?: boolean }
> = {
  header: {
    label: 'Tool Header & Title',
    description: 'Tool name, summary, icon badge, and Pin button',
    locked: true,
  },
  ad_top: {
    label: 'Top Ad Banner',
    description: 'Horizontal banner slot above the workspace',
  },
  workspace: {
    label: 'Tool Workspace Canvas',
    description: 'Interactive upload zone, controls, preview, and download output',
    locked: true,
  },
  ad_bottom: {
    label: 'Bottom Ad Banner',
    description: 'Horizontal banner slot below the tool output',
  },
  formats: {
    label: 'Formats & Capabilities',
    description: 'Supported input/output types, privacy note, and features',
  },
  steps: {
    label: 'How-to Steps',
    description: '3-step quick start guide cards',
  },
  faqs: {
    label: 'FAQ Accordion',
    description: 'Expandable common questions for this tool',
  },
  related: {
    label: 'Related Tools Grid',
    description: 'Recommended next tools in the same workflow',
  },
};

export const TOOL_SIDEBAR_BLOCK_META: Record<
  ToolSidebarBlockId,
  { label: string; description: string }
> = {
  sidebar_ad: {
    label: 'Sidebar Ad Unit',
    description: 'Desktop 300×250 slot (falls back to banner when empty)',
  },
  sidebar_pinned_recent: {
    label: 'Pinned & Recent Tools',
    description: 'Quick-jump strip for returning users',
  },
  sidebar_quick_links: {
    label: 'Category Quick Links',
    description: 'Popular tools in the active category',
  },
};

export const DEFAULT_TOOL_LAYOUT: ToolLayoutConfig = {
  mode: 'sidebar-right',
  headerStyle: 'compact',
  surfaceStyle: 'card',
  showBreadcrumbs: true,
  showToolIcon: true,
  stickySidebar: true,
  mainBlocks: [
    { id: 'header', visible: true },
    { id: 'ad_top', visible: true },
    { id: 'workspace', visible: true },
    { id: 'ad_bottom', visible: true },
    { id: 'formats', visible: true },
    { id: 'steps', visible: true },
    { id: 'faqs', visible: true },
    { id: 'related', visible: true },
  ],
  sidebarBlocks: [
    { id: 'sidebar_ad', visible: true },
    { id: 'sidebar_pinned_recent', visible: true },
    { id: 'sidebar_quick_links', visible: true },
  ],
};

export const TOOL_LAYOUT_PRESETS: Array<{
  id: string;
  name: string;
  description: string;
  config: ToolLayoutConfig;
}> = [
  {
    id: 'balanced',
    name: 'Balanced Studio',
    description: 'Compact header, workspace + right sidebar, clean section rhythm',
    config: DEFAULT_TOOL_LAYOUT,
  },
  {
    id: 'focused',
    name: 'Centered Focus',
    description: 'Single-column distraction-free canvas centered on screen',
    config: {
      ...DEFAULT_TOOL_LAYOUT,
      mode: 'centered',
      headerStyle: 'compact',
      surfaceStyle: 'elevated',
      stickySidebar: false,
      mainBlocks: [
        { id: 'header', visible: true },
        { id: 'workspace', visible: true },
        { id: 'ad_top', visible: true },
        { id: 'steps', visible: true },
        { id: 'formats', visible: true },
        { id: 'ad_bottom', visible: true },
        { id: 'related', visible: true },
        { id: 'faqs', visible: true },
      ],
    },
  },
  {
    id: 'left-rail',
    name: 'Left Sidebar',
    description: 'Quick links & sidebar ad anchored on the left rail',
    config: {
      ...DEFAULT_TOOL_LAYOUT,
      mode: 'sidebar-left',
      headerStyle: 'standard',
      surfaceStyle: 'card',
      stickySidebar: true,
    },
  },
  {
    id: 'wide-pro',
    name: 'Wide Workspace',
    description: 'Expands workspace up to 1400px for sliders & multi-file previews',
    config: {
      ...DEFAULT_TOOL_LAYOUT,
      mode: 'wide',
      headerStyle: 'compact',
      surfaceStyle: 'elevated',
      stickySidebar: true,
      mainBlocks: [
        { id: 'header', visible: true },
        { id: 'ad_top', visible: true },
        { id: 'workspace', visible: true },
        { id: 'related', visible: true },
        { id: 'ad_bottom', visible: true },
        { id: 'formats', visible: true },
        { id: 'steps', visible: true },
        { id: 'faqs', visible: true },
      ],
    },
  },
];

const VALID_MAIN_IDS: ToolMainBlockId[] = [
  'header',
  'ad_top',
  'workspace',
  'ad_bottom',
  'formats',
  'steps',
  'faqs',
  'related',
];

const VALID_SIDEBAR_IDS: ToolSidebarBlockId[] = [
  'sidebar_ad',
  'sidebar_pinned_recent',
  'sidebar_quick_links',
];

export function normalizeToolLayout(raw?: Partial<ToolLayoutConfig> | null): ToolLayoutConfig {
  const mode =
    raw?.mode === 'sidebar-left' || raw?.mode === 'centered' || raw?.mode === 'wide'
      ? raw.mode
      : 'sidebar-right';
  const headerStyle = raw?.headerStyle === 'standard' ? 'standard' : 'compact';
  const surfaceStyle =
    raw?.surfaceStyle === 'elevated' || raw?.surfaceStyle === 'minimal' ? raw.surfaceStyle : 'card';

  const seenMain = new Set<ToolMainBlockId>();
  const mainBlocks: Array<ToolLayoutBlock<ToolMainBlockId>> = [];
  if (Array.isArray(raw?.mainBlocks)) {
    for (const entry of raw.mainBlocks) {
      if (entry && VALID_MAIN_IDS.includes(entry.id) && !seenMain.has(entry.id)) {
        seenMain.add(entry.id);
        const locked = entry.id === 'header' || entry.id === 'workspace';
        mainBlocks.push({ id: entry.id, visible: locked ? true : Boolean(entry.visible) });
      }
    }
  }
  for (const def of DEFAULT_TOOL_LAYOUT.mainBlocks) {
    if (!seenMain.has(def.id)) {
      mainBlocks.push({ ...def });
    }
  }

  const seenSidebar = new Set<ToolSidebarBlockId>();
  const sidebarBlocks: Array<ToolLayoutBlock<ToolSidebarBlockId>> = [];
  if (Array.isArray(raw?.sidebarBlocks)) {
    for (const entry of raw.sidebarBlocks) {
      if (entry && VALID_SIDEBAR_IDS.includes(entry.id) && !seenSidebar.has(entry.id)) {
        seenSidebar.add(entry.id);
        sidebarBlocks.push({ id: entry.id, visible: Boolean(entry.visible) });
      }
    }
  }
  for (const def of DEFAULT_TOOL_LAYOUT.sidebarBlocks) {
    if (!seenSidebar.has(def.id)) {
      sidebarBlocks.push({ ...def });
    }
  }

  return {
    mode,
    headerStyle,
    surfaceStyle,
    showBreadcrumbs: raw?.showBreadcrumbs !== false,
    showToolIcon: raw?.showToolIcon !== false,
    stickySidebar: raw?.stickySidebar !== false,
    mainBlocks,
    sidebarBlocks,
  };
}
