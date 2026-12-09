import { ArrowDownLeft, ArrowUpRight, Code2, ExternalLink, FileCheck2, GitFork } from 'lucide-react';
import { useState } from 'react';
import {
  EDGE_KIND_META,
  LAYER_META,
  type ProjectEdge,
  type ProjectNode,
} from '../data/projectGraph';
import { CodeViewer } from './CodeViewer';
import { NodeIcon } from './NodeIcon';

interface NodeInspectorProps {
  node: ProjectNode;
  allNodes: ProjectNode[];
  edges: ProjectEdge[];
  onSelectNode: (nodeId: string) => void;
  onSelectEdge: (edgeId: string | null) => void;
  selectedEdgeId: string | null;
}

type InspectorTab = 'connections' | 'source' | 'contracts';

export function NodeInspector({
  node,
  allNodes,
  edges,
  onSelectNode,
  onSelectEdge,
  selectedEdgeId,
}: NodeInspectorProps) {
  const [activeTab, setActiveTab] = useState<InspectorTab>('connections');
  const [expandedEdgeId, setExpandedEdgeId] = useState<string | null>(null);

  const nodeMap = new Map(allNodes.map((n) => [n.id, n]));
  const outgoingEdges = edges.filter((e) => e.source === node.id);
  const incomingEdges = edges.filter((e) => e.target === node.id);

  return (
    <aside
      aria-label="Selected module details"
      className="flex flex-col h-full bg-[var(--gb-bg0)] border-l border-[var(--gb-border)] overflow-hidden"
    >
      {/* Header */}
      <div className="p-5 border-b border-[var(--gb-border)]">
        <div className="flex items-start gap-3.5">
          <NodeIcon name={node.icon} accent={node.accent} size={20} className="w-10 h-10 mt-0.5" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-xs text-[var(--gb-fg4)] mb-1">
              <span>{LAYER_META[node.layer].label}</span>
              <span aria-hidden="true">·</span>
              <span>{node.owner}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {outgoingEdges.length} out / {incomingEdges.length} in
              </span>
            </div>
            <h2 className="font-display text-lg font-bold text-[var(--gb-fg0)] leading-snug truncate">
              {node.primarySymbol}
            </h2>
            <p className="font-mono text-xs text-[var(--gb-fg3)] truncate mt-0.5">
              {node.filePath}
            </p>
          </div>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[var(--gb-fg2)]">{node.summary}</p>

        {/* Segmented Tabs */}
        <div
          role="tablist"
          aria-label="Inspector sections"
          className="mt-4 grid grid-cols-3 gap-1 p-1 rounded-md bg-[var(--gb-bg1)] border border-[var(--gb-border)]"
        >
          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'connections'}
            onClick={() => setActiveTab('connections')}
            className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'connections'
                ? 'bg-[var(--gb-bg0)] text-[var(--gb-fg0)] border border-[var(--gb-border-strong)]'
                : 'text-[var(--gb-fg4)] hover:text-[var(--gb-fg1)]'
            }`}
          >
            <GitFork size={13} aria-hidden="true" />
            <span>Connections</span>
          </button>

          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'source'}
            onClick={() => setActiveTab('source')}
            className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'source'
                ? 'bg-[var(--gb-bg0)] text-[var(--gb-fg0)] border border-[var(--gb-border-strong)]'
                : 'text-[var(--gb-fg4)] hover:text-[var(--gb-fg1)]'
            }`}
          >
            <Code2 size={13} aria-hidden="true" />
            <span>Source Code</span>
          </button>

          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'contracts'}
            onClick={() => setActiveTab('contracts')}
            className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'contracts'
                ? 'bg-[var(--gb-bg0)] text-[var(--gb-fg0)] border border-[var(--gb-border-strong)]'
                : 'text-[var(--gb-fg4)] hover:text-[var(--gb-fg1)]'
            }`}
          >
            <FileCheck2 size={13} aria-hidden="true" />
            <span>Contracts</span>
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        {activeTab === 'connections' && (
          <>
            {/* API Imports quick list */}
            {node.apiImports.length > 0 && (
              <section>
                <h3 className="text-xs font-semibold text-[var(--gb-fg3)] mb-2">
                  Imported from src.api
                </h3>
                <div className="font-mono text-xs text-[var(--gb-yellow)] leading-relaxed">
                  {node.apiImports.map((sym, i) => (
                    <span key={sym}>
                      <span>{sym}</span>
                      {i < node.apiImports.length - 1 && (
                        <span className="text-[var(--gb-fg4)]"> · </span>
                      )}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {/* Outgoing Dependencies */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--gb-fg2)]">
                  <ArrowUpRight size={14} className="text-[var(--gb-orange)]" aria-hidden="true" />
                  <span>Uses & Connects To ({outgoingEdges.length})</span>
                </h3>
              </div>

              {outgoingEdges.length === 0 ? (
                <p className="text-xs text-[var(--gb-fg4)]">
                  Leaf boundary module — no outgoing dependencies inside src/student or src/api.
                </p>
              ) : (
                <div className="divide-y divide-[var(--gb-border)] border-t border-b border-[var(--gb-border)]">
                  {outgoingEdges.map((edge) => {
                    const target = nodeMap.get(edge.target);
                    if (!target) return null;
                    const isFocused = selectedEdgeId === edge.id;
                    return (
                      <div
                        key={edge.id}
                        onMouseEnter={() => onSelectEdge(edge.id)}
                        onMouseLeave={() => onSelectEdge(null)}
                        className={`py-3 transition-colors ${
                          isFocused ? 'bg-[var(--gb-bg1)]/60 -mx-2 px-2 rounded' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onSelectNode(target.id)}
                            className="inline-flex items-center gap-2 text-left group cursor-pointer min-w-0"
                          >
                            <NodeIcon
                              name={target.icon}
                              accent={target.accent}
                              size={14}
                              className="w-6 h-6"
                            />
                            <span className="font-mono text-xs font-semibold text-[var(--gb-fg0)] group-hover:text-[var(--gb-yellow)] truncate">
                              {target.shortName}
                            </span>
                            <ExternalLink
                              size={11}
                              className="text-[var(--gb-fg4)] group-hover:text-[var(--gb-yellow)] shrink-0"
                              aria-hidden="true"
                            />
                          </button>
                          <span className="text-[11px] font-medium text-[var(--gb-aqua)] shrink-0">
                            {EDGE_KIND_META[edge.kind].label}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-[var(--gb-fg2)] leading-relaxed">
                          {edge.explanation}
                        </p>
                        <div className="mt-1.5 font-mono text-[11px] text-[var(--gb-fg4)]">
                          {edge.symbols.join(' · ')}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Incoming Consumers */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--gb-fg2)]">
                  <ArrowDownLeft size={14} className="text-[var(--gb-blue)]" aria-hidden="true" />
                  <span>Used By / Referenced By ({incomingEdges.length})</span>
                </h3>
              </div>

              {incomingEdges.length === 0 ? (
                <p className="text-xs text-[var(--gb-fg4)]">
                  Entry-point runner — invoked by the host CLI / GUI workbench.
                </p>
              ) : (
                <div className="divide-y divide-[var(--gb-border)] border-t border-b border-[var(--gb-border)]">
                  {incomingEdges.map((edge) => {
                    const source = nodeMap.get(edge.source);
                    if (!source) return null;
                    const isFocused = selectedEdgeId === edge.id;
                    return (
                      <div
                        key={edge.id}
                        onMouseEnter={() => onSelectEdge(edge.id)}
                        onMouseLeave={() => onSelectEdge(null)}
                        className={`py-3 transition-colors ${
                          isFocused ? 'bg-[var(--gb-bg1)]/60 -mx-2 px-2 rounded' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onSelectNode(source.id)}
                            className="inline-flex items-center gap-2 text-left group cursor-pointer min-w-0"
                          >
                            <NodeIcon
                              name={source.icon}
                              accent={source.accent}
                              size={14}
                              className="w-6 h-6"
                            />
                            <span className="font-mono text-xs font-semibold text-[var(--gb-fg0)] group-hover:text-[var(--gb-yellow)] truncate">
                              {source.shortName}
                            </span>
                            <ExternalLink
                              size={11}
                              className="text-[var(--gb-fg4)] group-hover:text-[var(--gb-yellow)] shrink-0"
                              aria-hidden="true"
                            />
                          </button>
                          <span className="text-[11px] font-medium text-[var(--gb-blue)] shrink-0">
                            {EDGE_KIND_META[edge.kind].label}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-[var(--gb-fg2)] leading-relaxed">
                          {edge.explanation}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}

        {activeTab === 'source' && (
          <div className="space-y-3">
            <p className="text-xs text-[var(--gb-fg3)]">
              Click any underlined <span className="font-mono text-[var(--gb-yellow)]">src.api</span> symbol inside the code to jump to its definition.
            </p>
            <CodeViewer
              code={node.sourceCode}
              fileName={node.filePath}
              highlightSymbols={node.highlightSymbols}
              onNavigateNode={onSelectNode}
            />
          </div>
        )}

        {activeTab === 'contracts' && (
          <div className="space-y-5">
            {node.contracts.map((item) => (
              <div key={item.name} className="pb-4 border-b border-[var(--gb-border)] last:border-b-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-semibold text-[var(--gb-fg0)]">
                    {item.name}
                  </span>
                  <span className="font-mono text-[11px] text-[var(--gb-purple)]">
                    {item.kind}
                  </span>
                </div>
                <pre className="mt-2 p-2.5 rounded bg-[var(--gb-bg-hard)] border border-[var(--gb-border)] font-mono text-[11px] text-[var(--gb-aqua)] overflow-x-auto">
                  {item.signature}
                </pre>
                <p className="mt-2 text-xs text-[var(--gb-fg2)] leading-relaxed">{item.summary}</p>
                {item.fields && item.fields.length > 0 && (
                  <ul className="mt-2.5 space-y-1">
                    {item.fields.map((field) => (
                      <li
                        key={field}
                        className="font-mono text-[11px] text-[var(--gb-fg3)] leading-snug"
                      >
                        {field}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
