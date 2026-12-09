import { ArrowRight, ExternalLink } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  EDGE_KIND_META,
  type ProjectEdge,
  type ProjectNode,
} from '../data/projectGraph';
import { NodeIcon } from './NodeIcon';

interface MatrixViewProps {
  nodes: ProjectNode[];
  edges: ProjectEdge[];
  onInspectInGraph: (nodeId: string, edgeId?: string | null) => void;
}

export function MatrixView({ nodes, edges, onInspectInGraph }: MatrixViewProps) {
  const [directed, setDirected] = useState(true);
  const [selectedPair, setSelectedPair] = useState<{ source: string; target: string } | null>(() => {
    const first = edges[0];
    return first ? { source: first.source, target: first.target } : null;
  });

  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  const pairEdgeMap = useMemo(() => {
    const map = new Map<string, ProjectEdge[]>();
    for (const edge of edges) {
      const k1 = `${edge.source}::${edge.target}`;
      map.set(k1, [...(map.get(k1) ?? []), edge]);
      if (!directed) {
        const k2 = `${edge.target}::${edge.source}`;
        map.set(k2, [...(map.get(k2) ?? []), edge]);
      }
    }
    return map;
  }, [edges, directed]);

  const adjacencyList = useMemo(() => {
    const graph: Record<string, string[]> = {};
    for (const node of nodes) graph[node.id] = [];
    for (const edge of edges) {
      if (!graph[edge.source].includes(edge.target)) {
        graph[edge.source].push(edge.target);
      }
      if (!directed && !graph[edge.target].includes(edge.source)) {
        graph[edge.target].push(edge.source);
      }
    }
    return graph;
  }, [nodes, edges, directed]);

  const selectedEdges = selectedPair
    ? pairEdgeMap.get(`${selectedPair.source}::${selectedPair.target}`) ?? []
    : [];

  return (
    <div className="max-w-[1440px] mx-auto p-6 space-y-6">
      {/* Header & Mode Switch */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[var(--gb-border)]">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--gb-fg0)]">
            Adjacency Matrix & Neighbor Lists
          </h1>
          <p className="mt-1 text-sm text-[var(--gb-fg3)] max-w-2xl">
            Every file in <span className="font-mono text-[var(--gb-fg1)]">src/student</span>,{' '}
            <span className="font-mono text-[var(--gb-fg1)]">src/api</span>, and the host runtime
            mapped as a {nodes.length}×{nodes.length} matrix. Click any non-zero cell to inspect the
            code link.
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-md bg-[var(--gb-bg1)] border border-[var(--gb-border)]">
          <button
            type="button"
            onClick={() => setDirected(true)}
            className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
              directed
                ? 'bg-[var(--gb-bg0)] text-[var(--gb-fg0)] border border-[var(--gb-border-strong)]'
                : 'text-[var(--gb-fg4)] hover:text-[var(--gb-fg1)]'
            }`}
          >
            Directed (u → v)
          </button>
          <button
            type="button"
            onClick={() => setDirected(false)}
            className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
              !directed
                ? 'bg-[var(--gb-bg0)] text-[var(--gb-fg0)] border border-[var(--gb-border-strong)]'
                : 'text-[var(--gb-fg4)] hover:text-[var(--gb-fg1)]'
            }`}
          >
            Undirected (u – v)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Matrix Grid */}
        <div className="xl:col-span-8 rounded-lg border border-[var(--gb-border)] bg-[var(--gb-bg0)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--gb-border)] bg-[var(--gb-bg1)]">
                  <th className="sticky left-0 z-10 bg-[var(--gb-bg1)] px-3 py-2.5 text-left font-mono text-[11px] font-semibold text-[var(--gb-fg3)] border-r border-[var(--gb-border)]">
                    From \ To
                  </th>
                  {nodes.map((col, idx) => (
                    <th
                      key={col.id}
                      title={col.filePath}
                      className="px-2 py-2.5 text-center font-mono text-[11px] font-medium text-[var(--gb-fg2)] min-w-[44px]"
                    >
                      <span className="block tabular-nums">{idx + 1}</span>
                      <span className="block text-[10px] text-[var(--gb-fg4)] truncate max-w-[52px]">
                        {col.shortName.replace('.py', '').slice(0, 6)}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--gb-border)]">
                {nodes.map((row, rowIdx) => (
                  <tr key={row.id} className="hover:bg-[var(--gb-bg1)]/40">
                    <th className="sticky left-0 z-10 bg-[var(--gb-bg0)] px-3 py-2 text-left font-mono text-[11px] font-medium text-[var(--gb-fg1)] border-r border-[var(--gb-border)] whitespace-nowrap">
                      <span className="text-[var(--gb-fg4)] mr-2 tabular-nums">{rowIdx + 1}.</span>
                      <span>{row.shortName}</span>
                    </th>
                    {nodes.map((col) => {
                      const key = `${row.id}::${col.id}`;
                      const cellEdges = pairEdgeMap.get(key) ?? [];
                      const hasEdge = cellEdges.length > 0;
                      const isSelf = row.id === col.id;
                      const isSelected =
                        selectedPair?.source === row.id && selectedPair?.target === col.id;

                      return (
                        <td key={col.id} className="p-1 text-center">
                          <button
                            type="button"
                            disabled={!hasEdge}
                            onClick={() => setSelectedPair({ source: row.id, target: col.id })}
                            title={
                              hasEdge
                                ? `${row.shortName} → ${col.shortName}: ${cellEdges.map((e) => e.label).join(', ')}`
                                : `${row.shortName} has no direct edge to ${col.shortName}`
                            }
                            className={`w-8 h-8 rounded font-mono text-xs tabular-nums transition-colors ${
                              isSelected
                                ? 'bg-[var(--gb-orange)] text-[var(--gb-bg-hard)] font-bold cursor-pointer'
                                : hasEdge
                                ? 'bg-[var(--gb-yellow)]/20 text-[var(--gb-yellow)] hover:bg-[var(--gb-yellow)]/35 font-semibold cursor-pointer'
                                : isSelf
                                ? 'text-[var(--gb-fg4)]/40 cursor-default'
                                : 'text-[var(--gb-fg4)]/60 cursor-default'
                            }`}
                          >
                            {hasEdge ? cellEdges.length : '0'}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Side Pair Inspector + Adjacency List */}
        <div className="xl:col-span-4 space-y-5">
          {/* Selected Matrix Cell */}
          <div className="p-4 rounded-lg border border-[var(--gb-border)] bg-[var(--gb-bg0)]">
            <h2 className="font-display text-sm font-bold text-[var(--gb-fg0)] mb-3">
              Selected Matrix Cell
            </h2>

            {selectedPair && selectedEdges.length > 0 ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-mono text-[var(--gb-fg0)]">
                  <span>{nodeMap.get(selectedPair.source)?.shortName}</span>
                  <ArrowRight size={13} className="text-[var(--gb-orange)]" aria-hidden="true" />
                  <span>{nodeMap.get(selectedPair.target)?.shortName}</span>
                </div>

                <div className="divide-y divide-[var(--gb-border)] border-t border-b border-[var(--gb-border)]">
                  {selectedEdges.map((edge) => (
                    <div key={edge.id} className="py-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[var(--gb-aqua)]">
                          {EDGE_KIND_META[edge.kind].label}
                        </span>
                        <button
                          type="button"
                          onClick={() => onInspectInGraph(edge.source, edge.id)}
                          className="inline-flex items-center gap-1 text-[11px] text-[var(--gb-yellow)] hover:underline cursor-pointer"
                        >
                          <span>Open in Graph</span>
                          <ExternalLink size={11} aria-hidden="true" />
                        </button>
                      </div>
                      <p className="mt-1 text-xs text-[var(--gb-fg2)]">{edge.explanation}</p>
                      <p className="mt-1 font-mono text-[11px] text-[var(--gb-fg4)]">
                        {edge.symbols.join(' · ')}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-xs text-[var(--gb-fg4)]">
                Select any highlighted cell (1+) in the matrix to view the exact imports and contracts.
              </p>
            )}
          </div>

          {/* Adjacency List */}
          <div className="p-4 rounded-lg border border-[var(--gb-border)] bg-[var(--gb-bg0)]">
            <h2 className="font-display text-sm font-bold text-[var(--gb-fg0)] mb-3">
              Adjacency List (Degree Order)
            </h2>
            <div className="divide-y divide-[var(--gb-border)] max-h-[380px] overflow-y-auto pr-1">
              {nodes.map((node) => {
                const neighbors = adjacencyList[node.id] ?? [];
                return (
                  <div key={node.id} className="py-2.5 flex items-start gap-2.5">
                    <NodeIcon name={node.icon} accent={node.accent} size={14} className="w-6 h-6 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onInspectInGraph(node.id)}
                          className="font-mono text-xs font-semibold text-[var(--gb-fg0)] hover:text-[var(--gb-yellow)] cursor-pointer truncate"
                        >
                          {node.shortName}
                        </button>
                        <span className="font-mono text-[11px] text-[var(--gb-fg4)] tabular-nums">
                          deg {neighbors.length}
                        </span>
                      </div>
                      <div className="mt-1 font-mono text-[11px] text-[var(--gb-fg3)] leading-relaxed">
                        {neighbors.length === 0
                          ? '[]'
                          : neighbors
                              .map((id) => nodeMap.get(id)?.shortName ?? id)
                              .join(', ')}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
