import { ArrowRight, Check, Code2, Copy, ExternalLink, GitBranch, GitCommit, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  BRANCH_SCENARIOS,
  type BranchScenario,
  type CodeSnippet,
} from '../data/projectGraph';
import { CodeViewer } from './CodeViewer';

interface BranchConnectionsViewProps {
  onInspectInGraph: (nodeId: string) => void;
}

export function BranchConnectionsView({ onInspectInGraph }: BranchConnectionsViewProps) {
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(
    BRANCH_SCENARIOS[0].id
  );
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [copiedSnippet, setCopiedSnippet] = useState<string | null>(null);

  const categories = useMemo(() => {
    const set = new Set(BRANCH_SCENARIOS.map((s) => s.category));
    return ['all', ...Array.from(set)];
  }, []);

  const visibleScenarios = useMemo(() => {
    if (filterCategory === 'all') return BRANCH_SCENARIOS;
    return BRANCH_SCENARIOS.filter((s) => s.category === filterCategory);
  }, [filterCategory]);

  const activeScenario =
    BRANCH_SCENARIOS.find((s) => s.id === selectedScenarioId) ?? BRANCH_SCENARIOS[0];

  const handleCopyCode = (snippet: CodeSnippet, key: string) => {
    navigator.clipboard.writeText(snippet.code).catch(() => {});
    setCopiedSnippet(key);
    window.setTimeout(() => setCopiedSnippet(null), 1600);
  };

  return (
    <div className="max-w-[1440px] mx-auto p-6 space-y-6">
      {/* Top Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[var(--gb-border)]">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-[var(--gb-orange)] mb-1">
            <GitBranch size={14} aria-hidden="true" />
            <span>Code Branches &amp; Inter-Module Connections</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-[var(--gb-fg0)]">
            Branch Connections &amp; Cross-Module Bridges
          </h1>
          <p className="mt-1 text-sm text-[var(--gb-fg3)] max-w-2xl">
            Inspect the exact code connecting one branch or module to another: from
            injected generator delegation and degree-3 tree branches to Dijkstra state-space
            search and the Git deployment bridge to GitHub Pages.
          </p>
        </div>

        {/* Category Filter */}
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-md bg-[var(--gb-bg1)] border border-[var(--gb-border)]">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCategory(cat)}
              className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                filterCategory === cat
                  ? 'bg-[var(--gb-bg0)] text-[var(--gb-fg0)] border border-[var(--gb-border-strong)]'
                  : 'text-[var(--gb-fg4)] hover:text-[var(--gb-fg1)]'
              }`}
            >
              {cat === 'all' ? 'All Branches' : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid: Left selector + Right dual code bridge */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left List */}
        <div className="lg:col-span-4 space-y-2">
          {visibleScenarios.map((scenario) => {
            const isSelected = scenario.id === activeScenario.id;
            return (
              <button
                key={scenario.id}
                type="button"
                onClick={() => setSelectedScenarioId(scenario.id)}
                className={`w-full text-left p-4 rounded-lg border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[var(--gb-bg1)] border-[var(--gb-orange)] shadow-[0_0_0_1px_rgba(254,128,25,0.2)]'
                    : 'bg-[var(--gb-bg0)] border-[var(--gb-border)] hover:border-[var(--gb-border-strong)]'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-mono text-[var(--gb-aqua)] font-semibold">
                    {scenario.category}
                  </span>
                  {scenario.sourceNodeId && (
                    <span className="text-[var(--gb-fg4)] font-mono">Graph Connected</span>
                  )}
                </div>
                <h3 className="font-display text-sm font-bold text-[var(--gb-fg0)] leading-snug">
                  {scenario.title}
                </h3>
                <p className="mt-1 text-xs text-[var(--gb-fg3)] line-clamp-2">
                  {scenario.summary}
                </p>
                <div className="mt-2.5 pt-2 border-t border-[var(--gb-border)]/60 flex items-center gap-1.5 font-mono text-[11px] text-[var(--gb-fg2)] truncate">
                  <span className="truncate">{scenario.sourceModule.split('/').pop()}</span>
                  <ArrowRight size={12} className="text-[var(--gb-orange)] shrink-0" aria-hidden="true" />
                  <span className="truncate">{scenario.targetModule.split('/').pop()}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Detail Pane */}
        <div className="lg:col-span-8 space-y-6">
          {/* Scenario Overview Banner */}
          <div className="p-5 rounded-lg border border-[var(--gb-border)] bg-[var(--gb-bg0)]">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
              <span className="font-mono text-xs font-semibold text-[var(--gb-aqua)]">
                {activeScenario.category}
              </span>
              {activeScenario.sourceNodeId && (
                <button
                  type="button"
                  onClick={() => onInspectInGraph(activeScenario.sourceNodeId!)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded border border-[var(--gb-border-strong)] bg-[var(--gb-bg1)] text-[var(--gb-fg0)] hover:text-[var(--gb-yellow)] cursor-pointer"
                >
                  <span>Locate in Architecture Graph</span>
                  <ExternalLink size={12} aria-hidden="true" />
                </button>
              )}
            </div>

            <h2 className="font-display text-xl font-bold text-[var(--gb-fg0)]">
              {activeScenario.title}
            </h2>
            <p className="mt-2 text-sm text-[var(--gb-fg2)] leading-relaxed">
              {activeScenario.summary}
            </p>

            {/* Path Header */}
            <div className="mt-4 p-3 rounded-md bg-[var(--gb-bg1)] border border-[var(--gb-border)] flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
              <div className="text-[var(--gb-fg0)]">
                <span className="text-[var(--gb-fg4)]">Caller / Source: </span>
                <span className="font-semibold text-[var(--gb-yellow)]">{activeScenario.sourceModule}</span>
              </div>
              <ArrowRight size={14} className="text-[var(--gb-orange)] shrink-0" aria-hidden="true" />
              <div className="text-[var(--gb-fg0)]">
                <span className="text-[var(--gb-fg4)]">Target / Branch: </span>
                <span className="font-semibold text-[var(--gb-aqua)]">{activeScenario.targetModule}</span>
              </div>
            </div>
          </div>

          {/* Caller Code Snippet */}
          <div className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <Code2 size={15} className="text-[var(--gb-yellow)]" aria-hidden="true" />
                <h3 className="font-display text-sm font-semibold text-[var(--gb-fg0)]">
                  1. Caller Branch Code ({activeScenario.callerSnippet.file})
                </h3>
                {activeScenario.callerSnippet.lineRange && (
                  <span className="font-mono text-xs text-[var(--gb-fg4)]">
                    · {activeScenario.callerSnippet.lineRange}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleCopyCode(activeScenario.callerSnippet, 'caller')}
                className="inline-flex items-center gap-1 text-xs font-mono text-[var(--gb-fg3)] hover:text-[var(--gb-fg0)] cursor-pointer"
              >
                {copiedSnippet === 'caller' ? (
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
            </div>
            <CodeViewer
              code={activeScenario.callerSnippet.code}
              fileName={activeScenario.callerSnippet.symbol}
              highlightSymbols={{}}
            />
            {activeScenario.callerSnippet.explanation && (
              <p className="text-xs text-[var(--gb-fg3)] px-1">
                {activeScenario.callerSnippet.explanation}
              </p>
            )}
          </div>

          {/* Connection Bridge Divider */}
          <div className="flex items-center justify-center my-2">
            <div className="px-4 py-2 rounded-full border border-[var(--gb-border-strong)] bg-[var(--gb-bg1)] font-mono text-xs text-[var(--gb-orange)] flex items-center gap-2">
              <GitCommit size={14} aria-hidden="true" />
              <span>Cross-Branch Call &amp; Data Handshake</span>
            </div>
          </div>

          {/* Callee Code Snippet */}
          <div className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <Code2 size={15} className="text-[var(--gb-aqua)]" aria-hidden="true" />
                <h3 className="font-display text-sm font-semibold text-[var(--gb-fg0)]">
                  2. Callee / Target Branch Code ({activeScenario.calleeSnippet.file})
                </h3>
                {activeScenario.calleeSnippet.lineRange && (
                  <span className="font-mono text-xs text-[var(--gb-fg4)]">
                    · {activeScenario.calleeSnippet.lineRange}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleCopyCode(activeScenario.calleeSnippet, 'callee')}
                className="inline-flex items-center gap-1 text-xs font-mono text-[var(--gb-fg3)] hover:text-[var(--gb-fg0)] cursor-pointer"
              >
                {copiedSnippet === 'callee' ? (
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
            </div>
            <CodeViewer
              code={activeScenario.calleeSnippet.code}
              fileName={activeScenario.calleeSnippet.symbol}
              highlightSymbols={{}}
            />
            {activeScenario.calleeSnippet.explanation && (
              <p className="text-xs text-[var(--gb-fg3)] px-1">
                {activeScenario.calleeSnippet.explanation}
              </p>
            )}
          </div>

          {/* Data Contract & Graph Theory Notes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-lg border border-[var(--gb-border)] bg-[var(--gb-bg0)] space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--gb-fg0)]">
                <ShieldCheck size={15} className="text-[var(--gb-green)]" aria-hidden="true" />
                <span>Interface Invariants &amp; Types</span>
              </div>
              <div>
                <span className="text-[11px] font-mono text-[var(--gb-fg4)] uppercase">Inputs:</span>
                <ul className="mt-1 space-y-1">
                  {activeScenario.dataContract.inputs.map((inp) => (
                    <li key={inp} className="font-mono text-xs text-[var(--gb-fg2)]">
                      • {inp}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <span className="text-[11px] font-mono text-[var(--gb-fg4)] uppercase">Outputs:</span>
                <ul className="mt-1 space-y-1">
                  {activeScenario.dataContract.outputs.map((out) => (
                    <li key={out} className="font-mono text-xs text-[var(--gb-fg2)]">
                      • {out}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="pt-2 border-t border-[var(--gb-border)]">
                <span className="text-[11px] font-mono text-[var(--gb-fg4)] uppercase">Guarantees:</span>
                <ul className="mt-1 space-y-1">
                  {activeScenario.dataContract.invariants.map((inv) => (
                    <li key={inv} className="text-xs text-[var(--gb-fg3)] leading-snug">
                      • {inv}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="p-4 rounded-lg border border-[var(--gb-border)] bg-[var(--gb-bg0)] space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--gb-fg0)]">
                <GitBranch size={15} className="text-[var(--gb-purple)]" aria-hidden="true" />
                <span>Graph Theory Principle (Module 7)</span>
              </div>
              <p className="text-xs leading-relaxed text-[var(--gb-fg2)]">
                {activeScenario.graphPrinciple}
              </p>
              <div className="p-2.5 rounded bg-[var(--gb-bg1)] border border-[var(--gb-border)] text-xs text-[var(--gb-fg3)] leading-relaxed">
                <strong className="text-[var(--gb-fg1)]">Key takeaway:</strong> When a search
                explores multiple branches, each decision advances state along an outgoing edge.
                Tracking visited sets or contracts ensures no infinite cycles occur and
                deterministic results are certified.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
