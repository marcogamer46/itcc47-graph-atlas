import { Maximize2, RotateCcw, Search, X, ZoomIn, ZoomOut } from 'lucide-react';
import { useMemo, useRef, useState, type MouseEvent as ReactMouseEvent, type WheelEvent as ReactWheelEvent } from 'react';
import {
  EDGE_KIND_META,
  LAYER_META,
  type EdgeKind,
  type NodeLayer,
  type ProjectEdge,
  type ProjectNode,
} from '../data/projectGraph';
import { NodeIcon } from './NodeIcon';

interface GraphCanvasProps {
  nodes: ProjectNode[];
  edges: ProjectEdge[];
  selectedNodeId: string;
  selectedEdgeId: string | null;
  onSelectNode: (nodeId: string) => void;
  onSelectEdge: (edgeId: string | null) => void;
}

const NODE_WIDTH = 264;
const NODE_HEIGHT = 96;

const EDGE_COLOR_VAR: Record<EdgeKind, string> = {
  imports: 'var(--gb-yellow)',
  implements: 'var(--gb-purple)',
  instantiates: 'var(--gb-blue)',
  adapts: 'var(--gb-aqua)',
  delegates: 'var(--gb-orange)',
  guards: 'var(--gb-red)',
};

export function GraphCanvas({
  nodes,
  edges,
  selectedNodeId,
  selectedEdgeId,
  onSelectNode,
  onSelectEdge,
}: GraphCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>(() =>
    Object.fromEntries(nodes.map((n) => [n.id, { x: n.x, y: n.y }]))
  );
  const [layerFilter, setLayerFilter] = useState<'all' | NodeLayer>('all');
  const [edgeFilter, setEdgeFilter] = useState<'all' | EdgeKind>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null);

  const [zoom, setZoom] = useState(0.86);
  const [pan, setPan] = useState({ x: 24, y: 24 });

  // Drag state
  const dragRef = useRef<{
    type: 'node' | 'pan';
    nodeId?: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);

  const focusNodeId = hoveredNodeId ?? selectedNodeId;
  const activeEdgeId = hoveredEdgeId ?? selectedEdgeId;

  const visibleNodes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return nodes.filter((node) => {
      if (layerFilter !== 'all' && node.layer !== layerFilter) return false;
      if (!q) return true;
      return (
        node.shortName.toLowerCase().includes(q) ||
        node.primarySymbol.toLowerCase().includes(q) ||
        node.owner.toLowerCase().includes(q) ||
        node.apiImports.some((sym) => sym.toLowerCase().includes(q)) ||
        node.contracts.some((c) => c.name.toLowerCase().includes(q))
      );
    });
  }, [nodes, layerFilter, searchQuery]);

  const visibleNodeIds = useMemo(() => new Set(visibleNodes.map((n) => n.id)), [visibleNodes]);

  const visibleEdges = useMemo(() => {
    return edges.filter((edge) => {
      if (!visibleNodeIds.has(edge.source) || !visibleNodeIds.has(edge.target)) return false;
      if (edgeFilter !== 'all' && edge.kind !== edgeFilter) return false;
      return true;
    });
  }, [edges, visibleNodeIds, edgeFilter]);

  // Connected neighbor set for highlighting
  const connectedNodeIds = useMemo(() => {
    const set = new Set<string>([focusNodeId]);
    for (const edge of visibleEdges) {
      if (edge.source === focusNodeId) set.add(edge.target);
      if (edge.target === focusNodeId) set.add(edge.source);
    }
    return set;
  }, [focusNodeId, visibleEdges]);

  const handleResetLayout = () => {
    setPositions(Object.fromEntries(nodes.map((n) => [n.id, { x: n.x, y: n.y }])));
    setZoom(0.86);
    setPan({ x: 24, y: 24 });
  };

  const handleFitView = () => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || visibleNodes.length === 0) return;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const n of visibleNodes) {
      const p = positions[n.id];
      minX = Math.min(minX, p.x);
      minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x + NODE_WIDTH);
      maxY = Math.max(maxY, p.y + NODE_HEIGHT);
    }
    const contentW = maxX - minX + 80;
    const contentH = maxY - minY + 100;
    const nextZoom = Math.max(0.48, Math.min(1.1, Math.min(rect.width / contentW, rect.height / contentH)));
    setZoom(Number(nextZoom.toFixed(2)));
    setPan({
      x: Math.round((rect.width - (maxX - minX) * nextZoom) / 2 - minX * nextZoom),
      y: Math.round(Math.max(28, (rect.height - (maxY - minY) * nextZoom) / 2 - minY * nextZoom)),
    });
  };

  const handleCanvasMouseDown = (e: ReactMouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-node-box="true"]')) return;
    dragRef.current = {
      type: 'pan',
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: pan.x,
      origY: pan.y,
      moved: false,
    };
  };

  const handleNodeMouseDown = (e: ReactMouseEvent<HTMLDivElement>, nodeId: string) => {
    e.stopPropagation();
    const pos = positions[nodeId];
    dragRef.current = {
      type: 'node',
      nodeId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: pos.x,
      origY: pos.y,
      moved: false,
    };
  };

  const handleMouseMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startClientX;
    const dy = e.clientY - drag.startClientY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      drag.moved = true;
    }
    if (drag.type === 'pan') {
      setPan({ x: drag.origX + dx, y: drag.origY + dy });
    } else if (drag.type === 'node' && drag.nodeId) {
      const id = drag.nodeId;
      setPositions((prev) => ({
        ...prev,
        [id]: {
          x: Math.round(drag.origX + dx / zoom),
          y: Math.round(drag.origY + dy / zoom),
        },
      }));
    }
  };

  const handleMouseUp = () => {
    const drag = dragRef.current;
    if (drag?.type === 'node' && drag.nodeId && !drag.moved) {
      onSelectNode(drag.nodeId);
    }
    dragRef.current = null;
  };

  const handleWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.08 : -0.08;
      setZoom((z) => Math.max(0.45, Math.min(1.5, Number((z + delta).toFixed(2)))));
    }
  };

  const activeEdge = visibleEdges.find((e) => e.id === activeEdgeId) ?? null;

  // Compute cubic bezier curves between node boxes
  const computeEdgeGeometry = (edge: ProjectEdge, indexOffset: number) => {
    const src = positions[edge.source];
    const tgt = positions[edge.target];
    if (!src || !tgt) return null;

    const srcCx = src.x + NODE_WIDTH / 2;
    const srcCy = src.y + NODE_HEIGHT / 2;
    const tgtCx = tgt.x + NODE_WIDTH / 2;
    const tgtCy = tgt.y + NODE_HEIGHT / 2;

    const horizontalGap = Math.abs(tgtCx - srcCx);
    let x1: number;
    let y1: number;
    let x2: number;
    let y2: number;
    let path: string;

    if (horizontalGap > 140) {
      // Connect left/right edges
      const goingRight = tgtCx >= srcCx;
      x1 = goingRight ? src.x + NODE_WIDTH : src.x;
      x2 = goingRight ? tgt.x : tgt.x + NODE_WIDTH;
      y1 = srcCy + (indexOffset % 3 - 1) * 10;
      y2 = tgtCy + (indexOffset % 3 - 1) * 8;
      const dx = Math.max(70, Math.abs(x2 - x1) * 0.45);
      const cx1 = goingRight ? x1 + dx : x1 - dx;
      const cx2 = goingRight ? x2 - dx : x2 + dx;
      path = `M ${x1} ${y1} C ${cx1} ${y1}, ${cx2} ${y2}, ${x2} ${y2}`;
    } else {
      // Same column: curve cleanly around the right side
      x1 = src.x + NODE_WIDTH;
      y1 = srcCy;
      x2 = tgt.x + NODE_WIDTH;
      y2 = tgtCy;
      const bulge = Math.max(75, Math.abs(y2 - y1) * 0.35);
      path = `M ${x1} ${y1} C ${x1 + bulge} ${y1}, ${x2 + bulge} ${y2}, ${x2} ${y2}`;
    }

    return { path, x1, y1, x2, y2 };
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Workspace Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-[var(--gb-border)] bg-[var(--gb-bg0)]">
        <div className="flex flex-wrap items-center gap-2">
          {/* Layer segmented control */}
          <div className="inline-flex items-center p-0.5 rounded-md bg-[var(--gb-bg1)] border border-[var(--gb-border)]">
            {(
              [
                { id: 'all', label: 'All Layers' },
                { id: 'student', label: 'src/student' },
                { id: 'api', label: 'src/api' },
                { id: 'runtime', label: 'Host Runtime' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLayerFilter(item.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  layerFilter === item.id
                    ? 'bg-[var(--gb-bg0)] text-[var(--gb-fg0)] border border-[var(--gb-border-strong)]'
                    : 'text-[var(--gb-fg4)] hover:text-[var(--gb-fg1)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Edge kind selector */}
          <label className="sr-only" htmlFor="edge-kind-filter">
            Filter connection type
          </label>
          <select
            id="edge-kind-filter"
            value={edgeFilter}
            onChange={(e) => setEdgeFilter(e.target.value as 'all' | EdgeKind)}
            className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-[var(--gb-border)] bg-[var(--gb-bg1)] text-[var(--gb-fg1)] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--gb-yellow)]"
          >
            <option value="all">All Connections ({edges.length})</option>
            {(Object.keys(EDGE_KIND_META) as EdgeKind[]).map((kind) => (
              <option key={kind} value={kind}>
                {EDGE_KIND_META[kind].label}
              </option>
            ))}
          </select>
        </div>

        {/* Search & Zoom */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search
              size={13}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--gb-fg4)] pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Find file or API symbol..."
              aria-label="Filter graph nodes by file or API symbol"
              className="w-48 sm:w-56 pl-8 pr-7 py-1.5 text-xs rounded-md border border-[var(--gb-border)] bg-[var(--gb-bg-hard)] text-[var(--gb-fg0)] placeholder:text-[var(--gb-fg4)] focus:outline-none focus:border-[var(--gb-yellow)]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--gb-fg4)] hover:text-[var(--gb-fg0)] cursor-pointer"
              >
                <X size={12} aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="inline-flex items-center rounded-md border border-[var(--gb-border)] bg-[var(--gb-bg1)]">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.1).toFixed(2))))}
              aria-label="Zoom out"
              className="p-1.5 text-[var(--gb-fg2)] hover:text-[var(--gb-fg0)] hover:bg-[var(--gb-bg2)] rounded-l-md cursor-pointer"
            >
              <ZoomOut size={14} aria-hidden="true" />
            </button>
            <span className="px-2 font-mono text-[11px] text-[var(--gb-fg2)] tabular-nums select-none">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.1).toFixed(2))))}
              aria-label="Zoom in"
              className="p-1.5 text-[var(--gb-fg2)] hover:text-[var(--gb-fg0)] hover:bg-[var(--gb-bg2)] cursor-pointer"
            >
              <ZoomIn size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleFitView}
              title="Fit graph to viewport"
              aria-label="Fit graph to viewport"
              className="p-1.5 text-[var(--gb-fg2)] hover:text-[var(--gb-fg0)] hover:bg-[var(--gb-bg2)] border-l border-[var(--gb-border)] cursor-pointer"
            >
              <Maximize2 size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleResetLayout}
              title="Reset box positions"
              aria-label="Reset box positions"
              className="p-1.5 text-[var(--gb-fg2)] hover:text-[var(--gb-fg0)] hover:bg-[var(--gb-bg2)] border-l border-[var(--gb-border)] rounded-r-md cursor-pointer"
            >
              <RotateCcw size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Pan/Zoom Canvas */}
      <div
        ref={containerRef}
        onMouseDown={handleCanvasMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        className="relative flex-1 min-h-[540px] gb-canvas-grid overflow-hidden select-none cursor-grab active:cursor-grabbing"
      >
        {/* Transformed Plane */}
        <div
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: '0 0',
          }}
          className="absolute inset-0"
        >
          {/* Architectural Layer Labels on Canvas */}
          {(layerFilter === 'all' || layerFilter === 'student') && (
            <div
              style={{ left: 70, top: 24 }}
              className="absolute pointer-events-none font-display text-sm font-semibold text-[var(--gb-fg3)]"
            >
              {LAYER_META.student.label} · 6 Components
            </div>
          )}
          {(layerFilter === 'all' || layerFilter === 'api') && (
            <div
              style={{ left: 495, top: 24 }}
              className="absolute pointer-events-none font-display text-sm font-semibold text-[var(--gb-fg3)]"
            >
              {LAYER_META.api.label} · Public Contracts & Values
            </div>
          )}
          {(layerFilter === 'all' || layerFilter === 'runtime') && (
            <div
              style={{ left: 910, top: 24 }}
              className="absolute pointer-events-none font-display text-sm font-semibold text-[var(--gb-fg3)]"
            >
              {LAYER_META.runtime.label} · Sandbox & Worker
            </div>
          )}

          {/* SVG Directed Edges */}
          <svg
            width={1400}
            height={960}
            className="absolute top-0 left-0 overflow-visible pointer-events-none"
          >
            <defs>
              {(Object.keys(EDGE_COLOR_VAR) as EdgeKind[]).map((kind) => (
                <marker
                  key={kind}
                  id={`arrow-${kind}`}
                  viewBox="0 0 10 10"
                  refX="8.5"
                  refY="5"
                  markerWidth="6.5"
                  markerHeight="6.5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill={EDGE_COLOR_VAR[kind]} />
                </marker>
              ))}
              <marker
                id="arrow-dim"
                viewBox="0 0 10 10"
                refX="8.5"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="var(--gb-bg3)" />
              </marker>
            </defs>

            {visibleEdges.map((edge, idx) => {
              const geom = computeEdgeGeometry(edge, idx);
              if (!geom) return null;

              const touchesFocus =
                edge.source === focusNodeId || edge.target === focusNodeId;
              const isExplicitlyActive = activeEdgeId === edge.id;
              const isHighlighted = touchesFocus || isExplicitlyActive;

              const strokeColor = isHighlighted
                ? EDGE_COLOR_VAR[edge.kind]
                : 'var(--gb-bg3)';
              const marker = isHighlighted ? `url(#arrow-${edge.kind})` : 'url(#arrow-dim)';

              return (
                <g key={edge.id} className="pointer-events-auto cursor-pointer">
                  {/* Invisible wider hit target */}
                  <path
                    d={geom.path}
                    fill="none"
                    stroke="transparent"
                    strokeWidth={14}
                    onMouseEnter={() => setHoveredEdgeId(edge.id)}
                    onMouseLeave={() => setHoveredEdgeId(null)}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectEdge(edge.id);
                      onSelectNode(edge.source);
                    }}
                  />
                  <path
                    d={geom.path}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={isExplicitlyActive ? 3 : isHighlighted ? 2.2 : 1.25}
                    strokeDasharray={edge.kind === 'implements' ? '5 4' : undefined}
                    opacity={isHighlighted ? 0.95 : 0.32}
                    markerEnd={marker}
                    style={{ transition: 'opacity 150ms ease, stroke-width 150ms ease' }}
                  />
                </g>
              );
            })}
          </svg>

          {/* Interactive Node Boxes */}
          {visibleNodes.map((node) => {
            const pos = positions[node.id];
            const isSelected = selectedNodeId === node.id;
            const isConnected = connectedNodeIds.has(node.id);
            const outCount = visibleEdges.filter((e) => e.source === node.id).length;
            const inCount = visibleEdges.filter((e) => e.target === node.id).length;

            return (
              <div
                key={node.id}
                data-node-box="true"
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                aria-label={`${node.filePath}: ${node.primarySymbol}`}
                onMouseDown={(e) => handleNodeMouseDown(e, node.id)}
                onMouseEnter={() => setHoveredNodeId(node.id)}
                onMouseLeave={() => setHoveredNodeId(null)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectNode(node.id);
                  }
                }}
                style={{
                  left: pos.x,
                  top: pos.y,
                  width: NODE_WIDTH,
                  height: NODE_HEIGHT,
                  opacity: isConnected ? 1 : 0.36,
                  transition: 'opacity 150ms ease, transform 150ms ease, border-color 150ms ease',
                }}
                className={`absolute flex flex-col justify-between p-3.5 rounded-lg border cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--gb-yellow)] ${
                  isSelected
                    ? 'bg-[var(--gb-bg1)] border-[var(--gb-orange)] shadow-[0_0_0_2px_rgba(254,128,25,0.22)]'
                    : isConnected
                    ? 'bg-[var(--gb-bg0)] border-[var(--gb-border-strong)] hover:border-[var(--gb-yellow)]'
                    : 'bg-[var(--gb-bg0)] border-[var(--gb-border)]'
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <NodeIcon name={node.icon} accent={node.accent} size={17} className="w-8 h-8" />
                  <div className="min-w-0 flex-1">
                    <div className="font-mono text-xs font-semibold text-[var(--gb-fg0)] truncate">
                      {node.shortName}
                    </div>
                    <div className="text-xs text-[var(--gb-fg3)] truncate mt-0.5">
                      {node.primarySymbol}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-[var(--gb-fg4)] pt-1.5 border-t border-[var(--gb-border)]/70">
                  <span className="truncate">{node.owner}</span>
                  <span className="font-mono tabular-nums shrink-0">
                    {outCount} out · {inCount} in
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Empty filter state */}
        {visibleNodes.length === 0 && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center pointer-events-auto">
            <p className="text-sm font-medium text-[var(--gb-fg1)]">
              No modules match "{searchQuery}"
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setLayerFilter('all');
                setEdgeFilter('all');
              }}
              className="mt-3 px-3.5 py-1.5 text-xs font-semibold rounded-md border border-[var(--gb-border-strong)] bg-[var(--gb-bg1)] text-[var(--gb-fg0)] hover:bg-[var(--gb-bg2)] cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        )}

        {/* Bottom Canvas Legend & Active Edge Tooltip */}
        <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-3 pointer-events-none">
          <div className="pointer-events-auto inline-flex flex-wrap items-center gap-x-4 gap-y-1 px-3 py-1.5 rounded-md border border-[var(--gb-border)] bg-[var(--gb-bg0)]/95 text-[11px] text-[var(--gb-fg2)]">
            {(Object.keys(EDGE_KIND_META) as EdgeKind[]).map((kind) => (
              <button
                key={kind}
                type="button"
                onClick={() => setEdgeFilter((prev) => (prev === kind ? 'all' : kind))}
                className={`inline-flex items-center gap-1.5 cursor-pointer transition-opacity ${
                  edgeFilter !== 'all' && edgeFilter !== kind ? 'opacity-40' : 'opacity-100'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="inline-block w-3 h-0.5 rounded-full"
                  style={{ backgroundColor: EDGE_COLOR_VAR[kind] }}
                />
                <span>{EDGE_KIND_META[kind].label}</span>
              </button>
            ))}
          </div>

          {activeEdge && (
            <div className="pointer-events-auto max-w-md px-3.5 py-2 rounded-md border border-[var(--gb-border-strong)] bg-[var(--gb-bg0)]/95 text-xs text-[var(--gb-fg1)]">
              <div className="font-mono text-[11px] font-semibold text-[var(--gb-yellow)]">
                {activeEdge.label}
              </div>
              <p className="mt-0.5 text-[11px] text-[var(--gb-fg2)]">{activeEdge.explanation}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
