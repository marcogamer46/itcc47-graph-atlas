import {
  BookOpen,
  Boxes,
  Code2,
  ExternalLink,
  FileCode2,
  GraduationCap,
  Maximize2,
  Minimize2,
  Search,
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ANNOTATED_PY_FILES, type AnnotatedPyFile } from '../data/annotatedCode';
import { CodeViewer } from './CodeViewer';

interface AnnotatedCodeViewProps {
  onInspectInGraph: (nodeId: string) => void;
}

type LayerFilter = 'all' | 'student' | 'api' | 'runtime';

export function AnnotatedCodeView({ onInspectInGraph }: AnnotatedCodeViewProps) {
  const [selectedFileId, setSelectedFileId] = useState<string>(ANNOTATED_PY_FILES[0].id);
  const [layerFilter, setLayerFilter] = useState<LayerFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [commentMode, setCommentMode] = useState<'commented' | 'clean'>('commented');
  const [isWorkspaceFullscreen, setIsWorkspaceFullscreen] = useState(false);

  useEffect(() => {
    if (!isWorkspaceFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsWorkspaceFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isWorkspaceFullscreen]);

  const filteredFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ANNOTATED_PY_FILES.filter((file) => {
      if (layerFilter !== 'all' && file.layer !== layerFilter) return false;
      if (!q) return true;
      return (
        file.filePath.toLowerCase().includes(q) ||
        file.summary.toLowerCase().includes(q) ||
        file.oopTakeaway.toLowerCase().includes(q) ||
        file.functions.some((fn) => fn.name.toLowerCase().includes(q)) ||
        file.oopConcepts.some((c) => c.concept.toLowerCase().includes(q))
      );
    });
  }, [layerFilter, searchQuery]);

  const activeFile: AnnotatedPyFile =
    filteredFiles.find((f) => f.id === selectedFileId) ??
    filteredFiles[0] ??
    ANNOTATED_PY_FILES[0];

  const accentDotClass = (accent: AnnotatedPyFile['accent']) => {
    switch (accent) {
      case 'green':
        return 'bg-[var(--gb-green)]';
      case 'yellow':
        return 'bg-[var(--gb-yellow)]';
      case 'orange':
        return 'bg-[var(--gb-orange)]';
      case 'blue':
        return 'bg-[var(--gb-blue)]';
      case 'purple':
        return 'bg-[var(--gb-purple)]';
      case 'aqua':
        return 'bg-[var(--gb-aqua)]';
      case 'red':
        return 'bg-[var(--gb-red)]';
    }
  };

  return (
    <div
      className={
        isWorkspaceFullscreen
          ? 'fixed inset-0 z-40 flex flex-col bg-[var(--gb-bg0)] overflow-y-auto'
          : 'flex-1 bg-[var(--gb-bg0)]'
      }
    >
      <div className="max-w-[1440px] w-full mx-auto p-6 space-y-6">
        {/* Header Bar */}
        <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[var(--gb-border)]">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-[var(--gb-green)] mb-1">
              <GraduationCap size={15} aria-hidden="true" />
              <span>OOP &amp; Function Guide · Every .py File Explained With Comments</span>
            </div>
            <h1 className="font-display text-2xl font-bold text-[var(--gb-fg0)]">
              Annotated Python Files &amp; OOP Explorer
            </h1>
            <p className="mt-1 text-sm text-[var(--gb-fg3)] max-w-3xl">
              Learn how Object-Oriented Programming (classes, <code className="text-[var(--gb-yellow)]">@property</code>, protocols, dependency injection, frozen dataclasses) and every helper function works across all <code className="text-[var(--gb-yellow)]">.py</code> files.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Toggle Commented vs Clean */}
            <div className="flex items-center gap-1 p-1 rounded-md bg-[var(--gb-bg1)] border border-[var(--gb-border)]">
              <button
                type="button"
                onClick={() => setCommentMode('commented')}
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  commentMode === 'commented'
                    ? 'bg-[var(--gb-bg0)] text-[var(--gb-fg0)] border border-[var(--gb-border-strong)] shadow-sm'
                    : 'text-[var(--gb-fg4)] hover:text-[var(--gb-fg1)]'
                }`}
              >
                <BookOpen size={13} className="text-[var(--gb-green)]" aria-hidden="true" />
                <span>OOP Comments ON</span>
              </button>
              <button
                type="button"
                onClick={() => setCommentMode('clean')}
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  commentMode === 'clean'
                    ? 'bg-[var(--gb-bg0)] text-[var(--gb-fg0)] border border-[var(--gb-border-strong)] shadow-sm'
                    : 'text-[var(--gb-fg4)] hover:text-[var(--gb-fg1)]'
                }`}
              >
                <Code2 size={13} className="text-[var(--gb-aqua)]" aria-hidden="true" />
                <span>Original .py</span>
              </button>
            </div>

            {/* Fullscreen Workspace Toggle */}
            <button
              type="button"
              onClick={() => setIsWorkspaceFullscreen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md border border-[var(--gb-border-strong)] bg-[var(--gb-bg1)] text-[var(--gb-fg0)] hover:bg-[var(--gb-bg2)] transition-colors cursor-pointer whitespace-nowrap"
            >
              {isWorkspaceFullscreen ? (
                <>
                  <Minimize2 size={14} className="text-[var(--gb-orange)]" aria-hidden="true" />
                  <span>Exit Fullscreen (Esc)</span>
                </>
              ) : (
                <>
                  <Maximize2 size={14} className="text-[var(--gb-yellow)]" aria-hidden="true" />
                  <span>Fullscreen Reader</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Main 2-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Sidebar: File List & Filter */}
          <aside className="lg:col-span-4 xl:col-span-3 space-y-4 lg:sticky lg:top-20">
            <div className="p-4 rounded-lg border border-[var(--gb-border)] bg-[var(--gb-bg0)] space-y-3">
              {/* Search Box */}
              <div className="relative">
                <Search
                  size={14}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--gb-fg4)]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search file, function, or OOP..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded border border-[var(--gb-border)] bg-[var(--gb-bg-hard)] text-[var(--gb-fg0)] placeholder:text-[var(--gb-fg4)] focus:outline-none focus:border-[var(--gb-yellow)]"
                />
              </div>

              {/* Layer Filter */}
              <div className="grid grid-cols-4 gap-1 p-1 rounded bg-[var(--gb-bg1)] border border-[var(--gb-border)]">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'student', label: 'Student' },
                    { id: 'api', label: 'API' },
                    { id: 'runtime', label: 'Host' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setLayerFilter(tab.id)}
                    className={`py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer ${
                      layerFilter === tab.id
                        ? 'bg-[var(--gb-bg0)] text-[var(--gb-fg0)] border border-[var(--gb-border-strong)]'
                        : 'text-[var(--gb-fg4)] hover:text-[var(--gb-fg1)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* File List */}
              <div className="space-y-1 max-h-[520px] overflow-y-auto pr-0.5">
                {filteredFiles.length === 0 ? (
                  <p className="py-4 text-center text-xs text-[var(--gb-fg4)]">
                    No matching .py files.
                  </p>
                ) : (
                  filteredFiles.map((file) => {
                    const isSelected = file.id === activeFile.id;
                    return (
                      <button
                        key={file.id}
                        type="button"
                        onClick={() => setSelectedFileId(file.id)}
                        className={`w-full text-left p-2.5 rounded-md border transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[var(--gb-bg1)] border-[var(--gb-orange)] text-[var(--gb-fg0)]'
                            : 'bg-[var(--gb-bg-hard)]/60 border-[var(--gb-border)] text-[var(--gb-fg3)] hover:bg-[var(--gb-bg1)]/60 hover:text-[var(--gb-fg1)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 ${accentDotClass(file.accent)}`}
                            />
                            <span className="font-mono text-xs font-semibold truncate text-[var(--gb-fg0)]">
                              {file.shortName}
                            </span>
                          </div>
                          <span className="text-[10px] font-mono text-[var(--gb-fg4)] shrink-0">
                            {file.layer}
                          </span>
                        </div>
                        <div className="mt-1 text-[11px] text-[var(--gb-fg3)] truncate pl-4">
                          {file.moduleTag}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </aside>

          {/* Right Main Content: OOP Guide + Function Table + Commented Code */}
          <div className="lg:col-span-8 xl:col-span-9 space-y-5 min-w-0">
            {/* File Overview Card */}
            <div className="p-5 rounded-lg border border-[var(--gb-border)] bg-[var(--gb-bg0)] space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[var(--gb-border)]">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[var(--gb-fg4)] mb-1">
                    <span className={`w-2.5 h-2.5 rounded-full ${accentDotClass(activeFile.accent)}`} />
                    <span className="font-mono text-[var(--gb-yellow)]">{activeFile.filePath}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeFile.moduleTag}</span>
                  </div>
                  <h2 className="font-display text-xl font-bold text-[var(--gb-fg0)]">
                    {activeFile.shortName}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setIsWorkspaceFullscreen(false);
                    onInspectInGraph(activeFile.graphNodeId);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-semibold rounded border border-[var(--gb-border-strong)] bg-[var(--gb-bg1)] text-[var(--gb-yellow)] hover:bg-[var(--gb-bg2)] cursor-pointer shrink-0"
                >
                  <span>Inspect in Graph</span>
                  <ExternalLink size={12} aria-hidden="true" />
                </button>
              </div>

              <p className="text-sm text-[var(--gb-fg2)] leading-relaxed">{activeFile.summary}</p>

              {/* Main OOP Lesson Highlight */}
              <div className="p-3.5 rounded-md border border-[var(--gb-green)]/40 bg-[var(--gb-green)]/10 text-xs leading-relaxed text-[var(--gb-fg1)] flex items-start gap-2.5">
                <Sparkles size={16} className="text-[var(--gb-green)] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <strong className="text-[var(--gb-green)] font-semibold">Core OOP Lesson: </strong>
                  {activeFile.oopTakeaway}
                </div>
              </div>
            </div>

            {/* OOP Concepts Cards */}
            <div className="p-5 rounded-lg border border-[var(--gb-border)] bg-[var(--gb-bg0)] space-y-3">
              <div className="flex items-center gap-2">
                <Boxes size={16} className="text-[var(--gb-purple)]" aria-hidden="true" />
                <h3 className="font-display text-sm font-bold text-[var(--gb-fg0)]">
                  OOP Concepts Used in {activeFile.shortName}
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {activeFile.oopConcepts.map((item) => (
                  <div
                    key={item.concept}
                    className="p-3.5 rounded-md border border-[var(--gb-border)] bg-[var(--gb-bg-hard)] space-y-1.5"
                  >
                    <div className="font-semibold text-xs text-[var(--gb-yellow)]">
                      {item.concept}
                    </div>
                    <p className="text-xs text-[var(--gb-fg2)] leading-relaxed">
                      {item.explanation}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Functions & Methods Breakdown */}
            {activeFile.functions.length > 0 && (
              <div className="p-5 rounded-lg border border-[var(--gb-border)] bg-[var(--gb-bg0)] space-y-3">
                <div className="flex items-center gap-2">
                  <FileCode2 size={16} className="text-[var(--gb-aqua)]" aria-hidden="true" />
                  <h3 className="font-display text-sm font-bold text-[var(--gb-fg0)]">
                    Classes, Methods &amp; Functions ({activeFile.functions.length})
                  </h3>
                </div>

                <div className="divide-y divide-[var(--gb-border)] border-t border-b border-[var(--gb-border)]">
                  {activeFile.functions.map((fn) => (
                    <div key={fn.name} className="py-3 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-[var(--gb-fg0)]">
                          {fn.name}
                        </span>
                        <span className="font-mono text-[11px] text-[var(--gb-purple)]">
                          {fn.kind} · {fn.oopConcept}
                        </span>
                      </div>
                      <div className="font-mono text-[11px] text-[var(--gb-aqua)]">
                        {fn.signature}
                      </div>
                      <p className="text-xs text-[var(--gb-fg2)] leading-relaxed">
                        {fn.whatItDoes}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Commented vs Clean Python Source Code */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--gb-fg2)]">
                  {commentMode === 'commented'
                    ? 'Annotated Source Code (Green [OOP] / [FUNC] lines explain each step)'
                    : 'Original Clean Source Code'}
                </span>
                <span className="text-[11px] font-mono text-[var(--gb-fg4)]">
                  Tip: Click "Fullscreen" on the code box below for distraction-free reading
                </span>
              </div>

              <CodeViewer
                code={commentMode === 'commented' ? activeFile.commentedCode : activeFile.cleanCode}
                fileName={`${activeFile.filePath} (${commentMode === 'commented' ? 'OOP Comments' : 'Clean'})`}
                highlightSymbols={{}}
                allowFullscreen={true}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
