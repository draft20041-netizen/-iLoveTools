import { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  Eraser,
  FileArchive,
  FileJson,
  FileText,
  Layers,
  Loader2,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Tag,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { FileUploadZone } from '../components/FileUploadZone';
import { useApp } from '../context/AppContext';
import { downloadBlob, formatBytes, stripExt } from '../utils/format';
import { zipFiles } from '../utils/imageUtils';
import { applyAdvancedPdfMetadata, readAdvancedPdfMetadata } from '../utils/pdfUtils';
import type { AdvancedPdfMetadata } from '../utils/pdfUtils';

interface QueuedMetaDoc {
  id: string;
  file: File;
  original: AdvancedPdfMetadata;
  draft: AdvancedPdfMetadata;
  loadError?: string;
}

type FieldAction = 'keep' | 'set' | 'clear';
type KeywordAction = 'keep' | 'set' | 'append' | 'clear';

interface BatchRuleConfig {
  titleMode: FieldAction;
  titleValue: string;
  authorMode: FieldAction;
  authorValue: string;
  subjectMode: FieldAction;
  subjectValue: string;
  keywordsMode: KeywordAction;
  keywordsValue: string;
  creatorMode: FieldAction;
  creatorValue: string;
  producerMode: FieldAction;
  producerValue: string;
  languageMode: FieldAction;
  languageValue: string;
  creationDateMode: FieldAction;
  creationDateValue: string;
  modificationDateMode: FieldAction;
  modificationDateValue: string;
  showInWindowTitleBar: 'keep' | 'yes' | 'no';
  stripXmpMetadata: boolean;
}

interface MetadataResultItem {
  id: string;
  file: File;
  outName: string;
  blob?: Blob;
  applied?: AdvancedPdfMetadata;
  outputSize?: number;
  error?: string;
}

const LANGUAGE_SUGGESTIONS = [
  { code: '', label: 'Unset / Not specified' },
  { code: 'en-US', label: 'English (US)' },
  { code: 'en-GB', label: 'English (UK)' },
  { code: 'bn-BD', label: 'Bengali (BD)' },
  { code: 'hi-IN', label: 'Hindi (IN)' },
  { code: 'es-ES', label: 'Spanish (ES)' },
  { code: 'fr-FR', label: 'French (FR)' },
  { code: 'de-DE', label: 'German (DE)' },
  { code: 'ar-SA', label: 'Arabic (SA)' },
  { code: 'ja-JP', label: 'Japanese (JP)' },
];

const INITIAL_BATCH_RULES: BatchRuleConfig = {
  titleMode: 'keep',
  titleValue: '',
  authorMode: 'keep',
  authorValue: '',
  subjectMode: 'keep',
  subjectValue: '',
  keywordsMode: 'keep',
  keywordsValue: '',
  creatorMode: 'keep',
  creatorValue: '',
  producerMode: 'keep',
  producerValue: '',
  languageMode: 'keep',
  languageValue: '',
  creationDateMode: 'keep',
  creationDateValue: '',
  modificationDateMode: 'keep',
  modificationDateValue: '',
  showInWindowTitleBar: 'keep',
  stripXmpMetadata: false,
};

function expandTemplate(raw: string, file: File, index: number): string {
  const cleanName = stripExt(file.name).replace(/[_-]+/g, ' ').trim();
  return raw
    .replace(/\{filename\}/gi, cleanName)
    .replace(/\{rawfilename\}/gi, stripExt(file.name))
    .replace(/\{index\}/gi, String(index + 1));
}

function nowDatetimeLocal(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function isDocModified(doc: QueuedMetaDoc): boolean {
  const a = doc.original;
  const b = doc.draft;
  return (
    a.title !== b.title ||
    a.author !== b.author ||
    a.subject !== b.subject ||
    a.keywords !== b.keywords ||
    a.creator !== b.creator ||
    a.producer !== b.producer ||
    a.language !== b.language ||
    a.creationDate !== b.creationDate ||
    a.modificationDate !== b.modificationDate ||
    a.showInWindowTitleBar !== b.showInWindowTitleBar ||
    b.stripXmpMetadata
  );
}

function mergeKeywords(existing: string, added: string): string {
  const toList = (str: string) =>
    str
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  const combined = [...toList(existing)];
  const seen = new Set(combined.map((k) => k.toLowerCase()));
  for (const tag of toList(added)) {
    if (!seen.has(tag.toLowerCase())) {
      seen.add(tag.toLowerCase());
      combined.push(tag);
    }
  }
  return combined.join(', ');
}

export function BatchPdfMetadataTool() {
  const { trackToolUsage } = useApp();

  const [docs, setDocs] = useState<QueuedMetaDoc[]>([]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [editMode, setEditMode] = useState<'individual' | 'batch'>('individual');
  const [batchRules, setBatchRules] = useState<BatchRuleConfig>(INITIAL_BATCH_RULES);
  const [keywordInput, setKeywordInput] = useState('');

  const [loadingFiles, setLoadingFiles] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentLabel, setCurrentLabel] = useState('');
  const [error, setError] = useState('');
  const [results, setResults] = useState<MetadataResultItem[]>([]);
  const idCounterRef = useRef(0);

  const selectedDoc = docs[selectedIdx] || docs[0] || null;

  const handleAddFiles = async (incoming: File[]) => {
    setError('');
    setResults([]);
    const pdfs = incoming.filter((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
    if (pdfs.length === 0) {
      setError('Please upload valid PDF documents.');
      return;
    }

    setLoadingFiles(true);
    try {
      const loaded: QueuedMetaDoc[] = [];
      for (const f of pdfs) {
        idCounterRef.current += 1;
        const id = `meta-pdf-${idCounterRef.current}`;
        try {
          const meta = await readAdvancedPdfMetadata(f);
          loaded.push({ id, file: f, original: { ...meta }, draft: { ...meta } });
        } catch (err) {
          const empty: AdvancedPdfMetadata = {
            title: '',
            author: '',
            subject: '',
            keywords: '',
            creator: '',
            producer: '',
            language: '',
            creationDate: '',
            modificationDate: '',
            showInWindowTitleBar: false,
            stripXmpMetadata: false,
            hasXmpMetadata: false,
            pageCount: 0,
          };
          loaded.push({
            id,
            file: f,
            original: { ...empty },
            draft: { ...empty },
            loadError: err instanceof Error ? err.message : 'Unable to parse PDF header.',
          });
        }
      }
      setDocs((prev) => {
        const next = [...prev, ...loaded];
        if (next.length > 1 && prev.length === 0) {
          setEditMode('batch');
        }
        return next;
      });
    } finally {
      setLoadingFiles(false);
    }
  };

  const removeDoc = (id: string) => {
    setDocs((prev) => {
      const next = prev.filter((d) => d.id !== id);
      if (selectedIdx >= next.length) {
        setSelectedIdx(Math.max(0, next.length - 1));
      }
      return next;
    });
    setResults([]);
  };

  const clearAllDocs = () => {
    setDocs([]);
    setSelectedIdx(0);
    setResults([]);
    setProgress(0);
    setError('');
    setBatchRules(INITIAL_BATCH_RULES);
  };

  const updateSelectedDraft = (patch: Partial<AdvancedPdfMetadata>) => {
    if (!selectedDoc) return;
    setDocs((prev) =>
      prev.map((d) => (d.id === selectedDoc.id ? { ...d, draft: { ...d.draft, ...patch } } : d))
    );
    setResults([]);
  };

  const scrubSelectedDoc = () => {
    if (!selectedDoc) return;
    updateSelectedDraft({
      author: '',
      subject: '',
      keywords: '',
      creator: '',
      producer: '',
      creationDate: '',
      modificationDate: '',
      stripXmpMetadata: true,
    });
  };

  const resetSelectedDoc = () => {
    if (!selectedDoc) return;
    setDocs((prev) =>
      prev.map((d) => (d.id === selectedDoc.id ? { ...d, draft: { ...d.original } } : d))
    );
    setResults([]);
  };

  const copyFromPreviousDoc = () => {
    if (!selectedDoc || selectedIdx <= 0) return;
    const prevDoc = docs[selectedIdx - 1];
    if (!prevDoc) return;
    updateSelectedDraft({
      author: prevDoc.draft.author,
      subject: prevDoc.draft.subject,
      keywords: prevDoc.draft.keywords,
      creator: prevDoc.draft.creator,
      producer: prevDoc.draft.producer,
      language: prevDoc.draft.language,
      showInWindowTitleBar: prevDoc.draft.showInWindowTitleBar,
      stripXmpMetadata: prevDoc.draft.stripXmpMetadata,
    });
  };

  const computeBatchAppliedMeta = (doc: QueuedMetaDoc, idx: number, rules: BatchRuleConfig): AdvancedPdfMetadata => {
    const next: AdvancedPdfMetadata = { ...doc.draft };

    const applyField = (mode: FieldAction, current: string, value: string, allowTemplate = false): string => {
      if (mode === 'clear') return '';
      if (mode === 'set') return allowTemplate ? expandTemplate(value, doc.file, idx) : value;
      return current;
    };

    next.title = applyField(rules.titleMode, next.title, rules.titleValue, true);
    next.author = applyField(rules.authorMode, next.author, rules.authorValue, true);
    next.subject = applyField(rules.subjectMode, next.subject, rules.subjectValue, true);
    next.creator = applyField(rules.creatorMode, next.creator, rules.creatorValue, false);
    next.producer = applyField(rules.producerMode, next.producer, rules.producerValue, false);
    next.language = applyField(rules.languageMode, next.language, rules.languageValue, false);
    next.creationDate = applyField(rules.creationDateMode, next.creationDate, rules.creationDateValue, false);
    next.modificationDate = applyField(
      rules.modificationDateMode,
      next.modificationDate,
      rules.modificationDateValue,
      false
    );

    if (rules.keywordsMode === 'clear') {
      next.keywords = '';
    } else if (rules.keywordsMode === 'set') {
      next.keywords = rules.keywordsValue;
    } else if (rules.keywordsMode === 'append') {
      next.keywords = mergeKeywords(next.keywords, rules.keywordsValue);
    }

    if (rules.showInWindowTitleBar === 'yes') next.showInWindowTitleBar = true;
    if (rules.showInWindowTitleBar === 'no') next.showInWindowTitleBar = false;
    if (rules.stripXmpMetadata) next.stripXmpMetadata = true;

    return next;
  };

  const applyBatchRulesToDrafts = () => {
    setDocs((prev) =>
      prev.map((d, idx) => ({
        ...d,
        draft: computeBatchAppliedMeta(d, idx, batchRules),
      }))
    );
    setResults([]);
    setEditMode('individual');
  };

  const applyPrivacyScrubAll = () => {
    const scrubRules: BatchRuleConfig = {
      ...INITIAL_BATCH_RULES,
      authorMode: 'clear',
      subjectMode: 'clear',
      keywordsMode: 'clear',
      creatorMode: 'clear',
      producerMode: 'clear',
      creationDateMode: 'clear',
      modificationDateMode: 'clear',
      stripXmpMetadata: true,
    };
    setBatchRules(scrubRules);
    setDocs((prev) =>
      prev.map((d, idx) => ({
        ...d,
        draft: computeBatchAppliedMeta(d, idx, scrubRules),
      }))
    );
    setResults([]);
  };

  const syncTitlesFromFilenames = () => {
    const titleRules: BatchRuleConfig = {
      ...batchRules,
      titleMode: 'set',
      titleValue: '{filename}',
    };
    setBatchRules(titleRules);
    setDocs((prev) =>
      prev.map((d, idx) => ({
        ...d,
        draft: { ...d.draft, title: expandTemplate('{filename}', d.file, idx) },
      }))
    );
    setResults([]);
  };

  const resetAllDrafts = () => {
    setDocs((prev) => prev.map((d) => ({ ...d, draft: { ...d.original } })));
    setBatchRules(INITIAL_BATCH_RULES);
    setResults([]);
  };

  const handleSaveAll = async () => {
    if (docs.length === 0) return;
    setBusy(true);
    setError('');
    setProgress(0);
    setResults([]);

    const out: MetadataResultItem[] = [];
    const usedNames = new Map<string, number>();
    let totalIn = 0;
    let totalOut = 0;

    try {
      for (let i = 0; i < docs.length; i += 1) {
        const entry = docs[i];
        setCurrentLabel(`${i + 1}/${docs.length}: ${entry.file.name}`);

        const baseName = `${stripExt(entry.file.name)}_metadata`;
        const seen = usedNames.get(baseName) || 0;
        usedNames.set(baseName, seen + 1);
        const outName = seen === 0 ? `${baseName}.pdf` : `${baseName}_${seen + 1}.pdf`;

        const targetMeta =
          editMode === 'batch' ? computeBatchAppliedMeta(entry, i, batchRules) : entry.draft;

        try {
          if (entry.loadError) {
            throw new Error(entry.loadError);
          }
          const blob = await applyAdvancedPdfMetadata(entry.file, targetMeta);
          out.push({
            id: entry.id,
            file: entry.file,
            outName,
            blob,
            applied: targetMeta,
            outputSize: blob.size,
          });
          totalIn += entry.file.size;
          totalOut += blob.size;
        } catch (err) {
          out.push({
            id: entry.id,
            file: entry.file,
            outName,
            error: err instanceof Error ? err.message : 'Unable to save metadata.',
          });
        }

        setProgress(Math.round(((i + 1) / docs.length) * 100));
        setResults([...out]);
      }

      const succeeded = out.filter((item) => Boolean(item.blob)).length;
      if (succeeded > 0) {
        trackToolUsage({
          toolId: 'batch-pdf-metadata-editor',
          category: 'pdf',
          filesCount: succeeded,
          bytesIn: totalIn,
          bytesOut: totalOut,
        });
      }
      if (succeeded === 0 && out.length > 0) {
        setError('Could not update metadata on the queued PDFs. See per-file messages below.');
      }
    } finally {
      setBusy(false);
      setCurrentLabel('');
    }
  };

  const handleExportAuditJson = () => {
    const payload = docs.map((d, idx) => {
      const effective =
        editMode === 'batch' ? computeBatchAppliedMeta(d, idx, batchRules) : d.draft;
      return {
        fileName: d.file.name,
        sizeBytes: d.file.size,
        pageCount: d.original.pageCount,
        original: d.original,
        pending: effective,
      };
    });
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    downloadBlob(blob, 'pdf-metadata-report.json');
  };

  const completed = results.filter((r) => Boolean(r.blob));
  const totalPages = useMemo(() => docs.reduce((s, d) => s + d.original.pageCount, 0), [docs]);
  const totalBytes = useMemo(() => docs.reduce((s, d) => s + d.file.size, 0), [docs]);

  const handleDownloadAllZip = async () => {
    if (completed.length === 0) return;
    if (completed.length === 1 && completed[0].blob) {
      downloadBlob(completed[0].blob, completed[0].outName);
      return;
    }
    const zip = await zipFiles(
      completed.map((item) => ({ name: item.outName, blob: item.blob! }))
    );
    downloadBlob(zip, 'updated-metadata-pdfs.zip');
  };

  const selectedKeywordsList = useMemo(() => {
    if (!selectedDoc) return [];
    return selectedDoc.draft.keywords
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);
  }, [selectedDoc]);

  const addKeywordTag = () => {
    const raw = keywordInput.trim();
    if (!raw || !selectedDoc) return;
    updateSelectedDraft({ keywords: mergeKeywords(selectedDoc.draft.keywords, raw) });
    setKeywordInput('');
  };

  const removeKeywordTag = (tagToRemove: string) => {
    if (!selectedDoc) return;
    const filtered = selectedKeywordsList.filter((t) => t !== tagToRemove);
    updateSelectedDraft({ keywords: filtered.join(', ') });
  };

  return (
    <div className="space-y-6">
      <FileUploadZone
        accept="application/pdf,.pdf"
        multiple
        label={docs.length ? 'Add more PDFs to inspect & edit metadata' : 'Upload one or multiple PDFs to edit metadata'}
        hint="Inspect and edit Title, Author, Subject, Keywords, Creator, Producer, Language, Dates, and XMP privacy streams"
        onFiles={handleAddFiles}
      />

      {loadingFiles && (
        <div className="flex items-center gap-2 text-sm text-[#64748B] dark:text-slate-400 py-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Reading PDF metadata dictionaries...
        </div>
      )}

      {docs.length > 0 && (
        <>
          {/* Queue Header & Quick Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/40 px-4 py-3">
            <div className="text-xs text-[#475569] dark:text-slate-300 tabular-nums">
              <strong className="text-[#111827] dark:text-white">{docs.length} PDF{docs.length === 1 ? '' : 's'}</strong>{' '}
              · {totalPages} pages · {formatBytes(totalBytes)}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={syncTitlesFromFilenames}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Sparkles className="w-3.5 h-3.5 text-blue-600" /> Titles from Filenames
              </button>
              <button
                type="button"
                onClick={applyPrivacyScrubAll}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Eraser className="w-3.5 h-3.5 text-rose-500" /> Privacy Scrub All
              </button>
              <button
                type="button"
                onClick={handleExportAuditJson}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <FileJson className="w-3.5 h-3.5 text-emerald-600" /> Export JSON
              </button>
              <button
                type="button"
                onClick={resetAllDrafts}
                className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-white px-2"
              >
                Reset Edits
              </button>
              <button
                type="button"
                onClick={clearAllDocs}
                className="text-xs font-medium text-slate-500 hover:text-rose-600 px-1"
              >
                Clear All
              </button>
            </div>
          </div>

          {/* Mode Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl bg-[#F1F5F9] dark:bg-slate-800 p-1">
              <button
                type="button"
                onClick={() => setEditMode('individual')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                  editMode === 'individual'
                    ? 'bg-white dark:bg-slate-900 text-[#111827] dark:text-white shadow-xs'
                    : 'text-[#64748B] dark:text-slate-400 hover:text-[#111827] dark:hover:text-white'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" /> Edit Individually ({docs.length})
              </button>
              <button
                type="button"
                onClick={() => setEditMode('batch')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                  editMode === 'batch'
                    ? 'bg-white dark:bg-slate-900 text-[#111827] dark:text-white shadow-xs'
                    : 'text-[#64748B] dark:text-slate-400 hover:text-[#111827] dark:hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5" /> Batch Apply Rules
              </button>
            </div>
            {editMode === 'batch' && (
              <span className="text-xs text-[#64748B] dark:text-slate-400">
                Supports <code className="font-mono bg-slate-100 dark:bg-slate-800 px-1 rounded">{'{filename}'}</code> and{' '}
                <code className="font-mono bg-slate-100 dark:bg-slate-800 px-1 rounded">{'{index}'}</code> variables
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Document Selector List */}
            <div className="lg:col-span-4 space-y-2">
              <div className="max-h-[460px] overflow-y-auto divide-y divide-[#E2E8F0] dark:divide-slate-800 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900">
                {docs.map((doc, idx) => {
                  const isSel = idx === selectedIdx && editMode === 'individual';
                  const modified = isDocModified(doc);
                  return (
                    <div
                      key={doc.id}
                      className={`flex items-start gap-2.5 p-3 text-xs transition-colors ${
                        isSel ? 'bg-blue-50/80 dark:bg-blue-950/30' : 'hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedIdx(idx);
                          if (editMode === 'batch') setEditMode('individual');
                        }}
                        className="flex items-start gap-2.5 min-w-0 flex-1 text-left"
                      >
                        <FileText className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-[#111827] dark:text-white truncate">{doc.file.name}</p>
                          <p className="text-[11px] text-[#64748B] dark:text-slate-400 tabular-nums">
                            {doc.original.pageCount}p · {formatBytes(doc.file.size)}
                          </p>
                          <p className="text-[11px] text-[#475569] dark:text-slate-300 truncate mt-0.5">
                            {doc.draft.title ? `Title: ${doc.draft.title}` : 'No title set'}
                          </p>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {modified && (
                              <span className="inline-block rounded bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 px-1.5 py-0.5 text-[10px] font-semibold">
                                Edited
                              </span>
                            )}
                            {doc.original.hasXmpMetadata && !doc.draft.stripXmpMetadata && (
                              <span className="inline-block rounded bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 px-1.5 py-0.5 text-[10px] font-medium">
                                XMP Stream
                              </span>
                            )}
                            {doc.draft.stripXmpMetadata && (
                              <span className="inline-block rounded bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.5 text-[10px] font-medium">
                                XMP Scrub
                              </span>
                            )}
                            {doc.loadError && (
                              <span className="inline-block rounded bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300 px-1.5 py-0.5 text-[10px] font-medium">
                                Read Error
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => removeDoc(doc.id)}
                        className="text-slate-400 hover:text-rose-600 p-1 disabled:opacity-40"
                        aria-label={`Remove ${doc.file.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Editor Panel */}
            <div className="lg:col-span-8 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 space-y-5">
              {editMode === 'individual' && selectedDoc ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] dark:border-slate-800 pb-3">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-[#111827] dark:text-white truncate">
                        {selectedDoc.file.name}
                      </h3>
                      <p className="text-xs text-[#64748B] tabular-nums">
                        Document {selectedIdx + 1} of {docs.length} · {selectedDoc.original.pageCount} pages
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {selectedIdx > 0 && (
                        <button
                          type="button"
                          onClick={copyFromPreviousDoc}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          <Copy className="w-3.5 h-3.5" /> Copy Author/Tags from Previous
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={scrubSelectedDoc}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                      >
                        <Eraser className="w-3.5 h-3.5" /> Scrub Private Info
                      </button>
                      <button
                        type="button"
                        onClick={resetSelectedDoc}
                        className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        Revert
                      </button>
                    </div>
                  </div>

                  {selectedDoc.loadError && (
                    <div className="flex items-start gap-2 rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-700 dark:text-rose-300">
                      <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{selectedDoc.loadError}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="text-sm sm:col-span-2">
                      <span className="block font-medium mb-1">Title</span>
                      <input
                        type="text"
                        value={selectedDoc.draft.title}
                        onChange={(e) => updateSelectedDraft({ title: e.target.value })}
                        placeholder="e.g. Annual Financial Report 2026"
                        className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                      />
                    </label>

                    <label className="text-sm">
                      <span className="block font-medium mb-1">Author</span>
                      <input
                        type="text"
                        value={selectedDoc.draft.author}
                        onChange={(e) => updateSelectedDraft({ author: e.target.value })}
                        placeholder="Author or organization"
                        className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                      />
                    </label>

                    <label className="text-sm">
                      <span className="block font-medium mb-1">Subject</span>
                      <input
                        type="text"
                        value={selectedDoc.draft.subject}
                        onChange={(e) => updateSelectedDraft({ subject: e.target.value })}
                        placeholder="Brief document summary or topic"
                        className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                      />
                    </label>

                    <div className="sm:col-span-2 space-y-2">
                      <label className="block text-sm">
                        <span className="block font-medium mb-1">Keywords (comma-separated or add tag)</span>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={selectedDoc.draft.keywords}
                            onChange={(e) => updateSelectedDraft({ keywords: e.target.value })}
                            placeholder="invoice, finance, 2026, confidential"
                            className="flex-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                          />
                        </div>
                      </label>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {selectedKeywordsList.map((tag) => (
                          <span
                            key={tag}
                            className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 px-2 py-0.5 text-xs"
                          >
                            <Tag className="w-3 h-3 text-blue-500" />
                            {tag}
                            <button
                              type="button"
                              onClick={() => removeKeywordTag(tag)}
                              className="text-slate-400 hover:text-rose-600 ml-0.5"
                              aria-label={`Remove keyword ${tag}`}
                            >
                              ×
                            </button>
                          </span>
                        ))}
                        <div className="inline-flex items-center gap-1">
                          <input
                            type="text"
                            value={keywordInput}
                            onChange={(e) => setKeywordInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                addKeywordTag();
                              }
                            }}
                            placeholder="+ Add tag"
                            className="w-28 rounded-md border border-dashed border-slate-300 dark:border-slate-700 bg-transparent px-2 py-0.5 text-xs focus:outline-none focus:border-blue-500"
                          />
                          {keywordInput.trim() && (
                            <button
                              type="button"
                              onClick={addKeywordTag}
                              className="rounded bg-blue-600 px-2 py-0.5 text-[11px] font-semibold text-white"
                            >
                              Add
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <label className="text-sm">
                      <span className="block font-medium mb-1">Creator (Application)</span>
                      <input
                        type="text"
                        value={selectedDoc.draft.creator}
                        onChange={(e) => updateSelectedDraft({ creator: e.target.value })}
                        placeholder="e.g. Microsoft Word, Figma"
                        className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                      />
                    </label>

                    <label className="text-sm">
                      <span className="block font-medium mb-1">Producer (PDF Engine)</span>
                      <input
                        type="text"
                        value={selectedDoc.draft.producer}
                        onChange={(e) => updateSelectedDraft({ producer: e.target.value })}
                        placeholder="e.g. iLoveTools PDF Engine"
                        className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                      />
                    </label>

                    <label className="text-sm">
                      <span className="block font-medium mb-1">Document Language (RFC 3066)</span>
                      <select
                        value={LANGUAGE_SUGGESTIONS.some((l) => l.code === selectedDoc.draft.language) ? selectedDoc.draft.language : '__custom'}
                        onChange={(e) => {
                          if (e.target.value !== '__custom') {
                            updateSelectedDraft({ language: e.target.value });
                          }
                        }}
                        className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                      >
                        {LANGUAGE_SUGGESTIONS.map((lang) => (
                          <option key={lang.code || 'unset'} value={lang.code}>
                            {lang.label}
                          </option>
                        ))}
                        {!LANGUAGE_SUGGESTIONS.some((l) => l.code === selectedDoc.draft.language) && (
                          <option value="__custom">{selectedDoc.draft.language}</option>
                        )}
                      </select>
                    </label>

                    <label className="text-sm">
                      <span className="block font-medium mb-1">Custom Language Code</span>
                      <input
                        type="text"
                        value={selectedDoc.draft.language}
                        onChange={(e) => updateSelectedDraft({ language: e.target.value })}
                        placeholder="e.g. en-US, pt-BR"
                        className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono"
                      />
                    </label>

                    <label className="text-sm">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium">Creation Date</span>
                        <button
                          type="button"
                          onClick={() => updateSelectedDraft({ creationDate: nowDatetimeLocal() })}
                          className="text-[11px] font-medium text-blue-600 hover:underline"
                        >
                          Set Now
                        </button>
                      </div>
                      <input
                        type="datetime-local"
                        value={selectedDoc.draft.creationDate}
                        onChange={(e) => updateSelectedDraft({ creationDate: e.target.value })}
                        className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono"
                      />
                    </label>

                    <label className="text-sm">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium">Modification Date</span>
                        <button
                          type="button"
                          onClick={() => updateSelectedDraft({ modificationDate: nowDatetimeLocal() })}
                          className="text-[11px] font-medium text-blue-600 hover:underline"
                        >
                          Set Now
                        </button>
                      </div>
                      <input
                        type="datetime-local"
                        value={selectedDoc.draft.modificationDate}
                        onChange={(e) => updateSelectedDraft({ modificationDate: e.target.value })}
                        className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono"
                      />
                    </label>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-1 border-t border-[#E2E8F0] dark:border-slate-800">
                    <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer pt-2">
                      <input
                        type="checkbox"
                        checked={selectedDoc.draft.showInWindowTitleBar}
                        onChange={(e) => updateSelectedDraft({ showInWindowTitleBar: e.target.checked })}
                        className="rounded border-slate-300 accent-blue-600"
                      />
                      Display Title in PDF Reader Window Bar
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer pt-2">
                      <input
                        type="checkbox"
                        checked={selectedDoc.draft.stripXmpMetadata}
                        onChange={(e) => updateSelectedDraft({ stripXmpMetadata: e.target.checked })}
                        className="rounded border-slate-300 accent-rose-600"
                      />
                      Strip embedded XMP XML metadata stream {selectedDoc.original.hasXmpMetadata ? '(Detected)' : ''}
                    </label>
                  </div>
                </>
              ) : (
                /* BATCH APPLY MODE */
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] dark:border-slate-800 pb-3">
                    <div>
                      <h3 className="text-sm font-bold text-[#111827] dark:text-white">
                        Batch Metadata Rules ({docs.length} PDFs)
                      </h3>
                      <p className="text-xs text-[#64748B] dark:text-slate-400">
                        Choose Keep, Set, Append (keywords), or Clear for each field across every queued PDF.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={applyBatchRulesToDrafts}
                      className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-700"
                    >
                      Apply Preview to Individual List
                    </button>
                  </div>

                  {/* Helper row component logic inline for clarity */}
                  {(
                    [
                      {
                        label: 'Title',
                        modeKey: 'titleMode' as const,
                        valKey: 'titleValue' as const,
                        placeholder: 'e.g. {filename} - Official Copy',
                        allowVars: true,
                      },
                      {
                        label: 'Author',
                        modeKey: 'authorMode' as const,
                        valKey: 'authorValue' as const,
                        placeholder: 'Author or Company Name',
                        allowVars: false,
                      },
                      {
                        label: 'Subject',
                        modeKey: 'subjectMode' as const,
                        valKey: 'subjectValue' as const,
                        placeholder: 'Document category or subject',
                        allowVars: true,
                      },
                      {
                        label: 'Creator',
                        modeKey: 'creatorMode' as const,
                        valKey: 'creatorValue' as const,
                        placeholder: 'e.g. Acme Docs Suite',
                        allowVars: false,
                      },
                      {
                        label: 'Producer',
                        modeKey: 'producerMode' as const,
                        valKey: 'producerValue' as const,
                        placeholder: 'e.g. iLoveTools PDF Engine',
                        allowVars: false,
                      },
                      {
                        label: 'Language',
                        modeKey: 'languageMode' as const,
                        valKey: 'languageValue' as const,
                        placeholder: 'e.g. en-US',
                        allowVars: false,
                      },
                    ]
                  ).map((row) => {
                    const currentMode = batchRules[row.modeKey];
                    return (
                      <div key={row.label} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <span className="sm:col-span-2 text-xs font-semibold text-[#111827] dark:text-slate-200">
                          {row.label}
                        </span>
                        <select
                          value={currentMode}
                          onChange={(e) =>
                            setBatchRules((prev) => ({ ...prev, [row.modeKey]: e.target.value as FieldAction }))
                          }
                          className="sm:col-span-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs"
                        >
                          <option value="keep">Keep original</option>
                          <option value="set">Set new value</option>
                          <option value="clear">Clear field</option>
                        </select>
                        <div className="sm:col-span-7">
                          <input
                            type="text"
                            disabled={currentMode !== 'set'}
                            value={batchRules[row.valKey]}
                            onChange={(e) =>
                              setBatchRules((prev) => ({ ...prev, [row.valKey]: e.target.value }))
                            }
                            placeholder={currentMode === 'clear' ? 'Will be cleared across all PDFs' : row.placeholder}
                            className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs disabled:opacity-45"
                          />
                        </div>
                      </div>
                    );
                  })}

                  {/* Keywords row with Append */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <span className="sm:col-span-2 text-xs font-semibold text-[#111827] dark:text-slate-200">
                      Keywords
                    </span>
                    <select
                      value={batchRules.keywordsMode}
                      onChange={(e) =>
                        setBatchRules((prev) => ({ ...prev, keywordsMode: e.target.value as KeywordAction }))
                      }
                      className="sm:col-span-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs"
                    >
                      <option value="keep">Keep original</option>
                      <option value="append">Append tags</option>
                      <option value="set">Replace all tags</option>
                      <option value="clear">Clear keywords</option>
                    </select>
                    <div className="sm:col-span-7">
                      <input
                        type="text"
                        disabled={batchRules.keywordsMode !== 'set' && batchRules.keywordsMode !== 'append'}
                        value={batchRules.keywordsValue}
                        onChange={(e) =>
                          setBatchRules((prev) => ({ ...prev, keywordsValue: e.target.value }))
                        }
                        placeholder="comma, separated, keywords"
                        className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs disabled:opacity-45"
                      />
                    </div>
                  </div>

                  {/* Creation & Modification Dates */}
                  {(
                    [
                      { label: 'Created Date', modeKey: 'creationDateMode' as const, valKey: 'creationDateValue' as const },
                      { label: 'Modified Date', modeKey: 'modificationDateMode' as const, valKey: 'modificationDateValue' as const },
                    ]
                  ).map((dRow) => {
                    const m = batchRules[dRow.modeKey];
                    return (
                      <div key={dRow.label} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <span className="sm:col-span-2 text-xs font-semibold text-[#111827] dark:text-slate-200">
                          {dRow.label}
                        </span>
                        <select
                          value={m}
                          onChange={(e) =>
                            setBatchRules((prev) => ({ ...prev, [dRow.modeKey]: e.target.value as FieldAction }))
                          }
                          className="sm:col-span-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs"
                        >
                          <option value="keep">Keep original</option>
                          <option value="set">Set timestamp</option>
                          <option value="clear">Clear date</option>
                        </select>
                        <div className="sm:col-span-7 flex gap-2">
                          <input
                            type="datetime-local"
                            disabled={m !== 'set'}
                            value={batchRules[dRow.valKey]}
                            onChange={(e) =>
                              setBatchRules((prev) => ({ ...prev, [dRow.valKey]: e.target.value }))
                            }
                            className="flex-1 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-mono disabled:opacity-45"
                          />
                          {m === 'set' && (
                            <button
                              type="button"
                              onClick={() =>
                                setBatchRules((prev) => ({ ...prev, [dRow.valKey]: nowDatetimeLocal() }))
                              }
                              className="rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-2.5 py-1 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
                            >
                              Now
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {/* Extra batch toggles */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2E8F0] dark:border-slate-800 text-xs">
                    <label className="flex items-center gap-2">
                      <span className="font-medium">Show Title in Window Bar:</span>
                      <select
                        value={batchRules.showInWindowTitleBar}
                        onChange={(e) =>
                          setBatchRules((prev) => ({
                            ...prev,
                            showInWindowTitleBar: e.target.value as 'keep' | 'yes' | 'no',
                          }))
                        }
                        className="rounded border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1"
                      >
                        <option value="keep">Keep existing</option>
                        <option value="yes">Enable for all</option>
                        <option value="no">Disable for all</option>
                      </select>
                    </label>
                    <label className="inline-flex items-center gap-2 font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={batchRules.stripXmpMetadata}
                        onChange={(e) =>
                          setBatchRules((prev) => ({ ...prev, stripXmpMetadata: e.target.checked }))
                        }
                        className="rounded border-slate-300 accent-rose-600"
                      />
                      Strip XMP XML streams from all PDFs
                    </label>
                  </div>
                </div>
              )}
            </div>
          </div>

          {busy && (
            <div className="space-y-1.5">
              <div className="flex justify-between gap-2 text-xs text-[#64748B] dark:text-slate-400 tabular-nums">
                <span className="truncate">Updating {currentLabel || 'PDF metadata...'}</span>
                <span>{progress}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-[var(--brand-accent,#2563EB)] transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleSaveAll}
              disabled={busy || docs.length === 0}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-6 py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              {busy
                ? `Saving (${progress}%)...`
                : docs.length === 1
                  ? 'Save Updated PDF Metadata'
                  : `Save Metadata for ${docs.length} PDFs`}
            </button>

            {completed.length > 1 && !busy && (
              <button
                type="button"
                onClick={handleDownloadAllZip}
                className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 px-5 py-3 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-700"
              >
                <FileArchive className="w-4 h-4" /> Download All as ZIP
              </button>
            )}
          </div>

          {results.length > 0 && !busy && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-display text-base font-bold text-[#111827] dark:text-white">
                      Updated metadata on {completed.length} of {results.length} PDF{results.length === 1 ? '' : 's'}
                    </h3>
                    <p className="text-xs text-[#475569] dark:text-slate-300 tabular-nums mt-0.5">
                      {formatBytes(completed.reduce((s, r) => s + r.file.size, 0))} →{' '}
                      {formatBytes(completed.reduce((s, r) => s + (r.outputSize || 0), 0))}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {completed.length > 0 && (
                    <button
                      type="button"
                      onClick={handleDownloadAllZip}
                      className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-95"
                    >
                      {completed.length > 1 ? <FileArchive className="w-4 h-4" /> : <Download className="w-4 h-4" />}
                      {completed.length > 1 ? 'Download All as ZIP' : 'Download PDF'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={clearAllDocs}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-xs font-semibold"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Start Over
                  </button>
                </div>
              </div>

              <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                {results.map((item) => (
                  <div key={item.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-[#111827] dark:text-white truncate">{item.outName}</p>
                      {item.error ? (
                        <p className="text-xs text-rose-600 dark:text-rose-400 mt-0.5">{item.error}</p>
                      ) : (
                        <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5 truncate">
                          {item.applied?.title ? `Title: "${item.applied.title}"` : 'Title: (empty)'} ·{' '}
                          {item.applied?.author ? `Author: ${item.applied.author}` : 'Author: (empty)'} ·{' '}
                          <span className="tabular-nums">{formatBytes(item.outputSize || 0)}</span>
                        </p>
                      )}
                    </div>
                    {item.blob && (
                      <button
                        type="button"
                        onClick={() => downloadBlob(item.blob!, item.outName)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <Download className="w-3.5 h-3.5" /> Save
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
