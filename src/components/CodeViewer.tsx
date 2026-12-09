import { Check, Copy, Maximize2, Minimize2 } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';

interface CodeViewerProps {
  code: string;
  fileName: string;
  highlightSymbols: Record<string, string>;
  onNavigateNode?: (nodeId: string) => void;
  allowFullscreen?: boolean;
}

const PY_KEYWORDS = new Set([
  'from',
  'import',
  'class',
  'def',
  'return',
  'if',
  'elif',
  'else',
  'for',
  'in',
  'while',
  'not',
  'and',
  'or',
  'is',
  'try',
  'except',
  'raise',
  'continue',
  'break',
  'pass',
  'as',
]);

const PY_CONSTANTS = new Set(['None', 'True', 'False', 'self', 'cls']);

export function CodeViewer({
  code,
  fileName,
  highlightSymbols,
  onNavigateNode,
  allowFullscreen = true,
}: CodeViewerProps) {
  const [copied, setCopied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen]);

  const handleCopy = () => {
    navigator.clipboard.writeText(code).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const tokenizeLine = (line: string): ReactNode[] => {
    const commentIndex = line.indexOf('#');
    const codePart = commentIndex >= 0 ? line.slice(0, commentIndex) : line;
    const commentPart = commentIndex >= 0 ? line.slice(commentIndex) : '';

    const tokens: ReactNode[] = [];
    const regex = /(""".*?"""|'''[^']*'''|"[^"]*"|'[^']*'|@[A-Za-z_][A-Za-z0-9_]*|\b\d+\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    let keyIdx = 0;

    while ((match = regex.exec(codePart)) !== null) {
      if (match.index > lastIndex) {
        tokens.push(codePart.slice(lastIndex, match.index));
      }

      const word = match[0];
      const targetNodeId = highlightSymbols[word];

      if (word.startsWith('"') || word.startsWith("'")) {
        tokens.push(
          <span key={keyIdx++} className="text-[#79740e] dark:text-[#b8bb26]">
            {word}
          </span>
        );
      } else if (word.startsWith('@')) {
        tokens.push(
          <span key={keyIdx++} className="text-[#8f3f71] dark:text-[#d3869b]">
            {word}
          </span>
        );
      } else if (/^\d+$/.test(word)) {
        tokens.push(
          <span key={keyIdx++} className="text-[#8f3f71] dark:text-[#d3869b]">
            {word}
          </span>
        );
      } else if (PY_KEYWORDS.has(word)) {
        tokens.push(
          <span key={keyIdx++} className="text-[#9d0006] dark:text-[#fb4934] font-medium">
            {word}
          </span>
        );
      } else if (PY_CONSTANTS.has(word)) {
        tokens.push(
          <span key={keyIdx++} className="text-[#af3a03] dark:text-[#fe8019]">
            {word}
          </span>
        );
      } else if (targetNodeId && onNavigateNode) {
        tokens.push(
          <button
            key={keyIdx++}
            type="button"
            onClick={() => onNavigateNode(targetNodeId)}
            title={`Inspect definition in ${targetNodeId}`}
            className="underline decoration-dotted underline-offset-2 text-[#b57614] dark:text-[#fabd2f] hover:text-[#af3a03] dark:hover:text-[#fe8019] cursor-pointer font-medium"
          >
            {word}
          </button>
        );
      } else if (/^[A-Z][A-Za-z0-9_]*$/.test(word)) {
        tokens.push(
          <span key={keyIdx++} className="text-[#b57614] dark:text-[#fabd2f]">
            {word}
          </span>
        );
      } else {
        tokens.push(word);
      }

      lastIndex = regex.lastIndex;
    }

    if (lastIndex < codePart.length) {
      tokens.push(codePart.slice(lastIndex));
    }

    if (commentPart) {
      const isTeachingComment = /^#\s*\[(OOP|FUNC|CONTRACT|GUARD|SECURITY|IMPORT|ADAPTER|DETERMINISM|GRAPH RULE|EXPLICIT PUBLIC API|PYTHON PACKAGE MARKER)/.test(
        commentPart
      );
      tokens.push(
        <span
          key="comment"
          className={
            isTeachingComment
              ? 'italic text-[#427b58] dark:text-[#8ec07c] font-medium'
              : 'italic text-[#7c6f64] dark:text-[#928374]'
          }
        >
          {commentPart}
        </span>
      );
    }

    return tokens;
  };

  const lines = code.split('\n');

  const viewerContent = (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 flex flex-col bg-[var(--gb-bg-hard)] overflow-hidden'
          : 'rounded-md border border-[var(--gb-border)] bg-[var(--gb-bg-hard)] overflow-hidden'
      }
    >
      <div className="flex items-center justify-between gap-4 px-3.5 py-2 border-b border-[var(--gb-border)] bg-[var(--gb-bg1)] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-mono text-xs text-[var(--gb-fg2)] truncate">{fileName}</span>
          {isFullscreen && (
            <span className="text-[11px] font-mono text-[var(--gb-fg4)] hidden sm:inline">
              · {lines.length} lines · Press Esc to exit
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded border border-[var(--gb-border-strong)] bg-[var(--gb-bg0)] text-[var(--gb-fg1)] hover:bg-[var(--gb-bg2)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? (
              <>
                <Check size={12} className="text-[var(--gb-green)]" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy size={12} aria-hidden="true" />
                <span>Copy</span>
              </>
            )}
          </button>

          {allowFullscreen && (
            <button
              type="button"
              onClick={() => setIsFullscreen((prev) => !prev)}
              aria-label={isFullscreen ? 'Exit fullscreen code view' : 'Expand code to fullscreen'}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded border border-[var(--gb-border-strong)] bg-[var(--gb-bg0)] text-[var(--gb-fg1)] hover:bg-[var(--gb-bg2)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 size={12} className="text-[var(--gb-orange)]" aria-hidden="true" />
                  <span>Exit Fullscreen</span>
                </>
              ) : (
                <>
                  <Maximize2 size={12} className="text-[var(--gb-yellow)]" aria-hidden="true" />
                  <span>Fullscreen</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      <div
        className={`overflow-auto p-3 font-mono leading-[1.6] ${
          isFullscreen ? 'flex-1 text-[13px] p-5' : 'text-[12px]'
        }`}
      >
        <table className="w-full border-collapse">
          <tbody>
            {lines.map((line, idx) => (
              <tr key={idx} className="hover:bg-[var(--gb-bg1)]/50">
                <td className="select-none pr-3 text-right text-[var(--gb-fg4)] w-8 align-top tabular-nums">
                  {idx + 1}
                </td>
                <td className="whitespace-pre text-[var(--gb-fg1)]">{tokenizeLine(line)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  return viewerContent;
}
