import { ChevronLeft, ChevronRight, ExternalLink, Pause, Play, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { FLOW_STEPS, type ProjectNode } from '../data/projectGraph';
import { CodeViewer } from './CodeViewer';
import { NodeIcon } from './NodeIcon';

interface DataFlowViewProps {
  nodes: ProjectNode[];
  onInspectInGraph: (nodeId: string) => void;
}

export function DataFlowView({ nodes, onInspectInGraph }: DataFlowViewProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  const currentStep = FLOW_STEPS[stepIndex];
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setStepIndex((prev) => {
        if (prev >= FLOW_STEPS.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 2800);
    return () => window.clearInterval(timer);
  }, [playing]);

  return (
    <div className="max-w-[1440px] mx-auto p-6 space-y-6">
      {/* Header + Step Playback Controls */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[var(--gb-border)]">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--gb-fg0)]">
            Runtime Data Flow Trace
          </h1>
          <p className="mt-1 text-sm text-[var(--gb-fg3)] max-w-2xl">
            Step through how the workbench loads <span className="font-mono text-[var(--gb-fg1)]">src/student</span>,
            enforces <span className="font-mono text-[var(--gb-fg1)]">src/api</span> contracts, and solves turns.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStepIndex((i) => Math.max(0, i - 1));
            }}
            disabled={stepIndex === 0}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-md border border-[var(--gb-border-strong)] bg-[var(--gb-bg1)] text-[var(--gb-fg0)] disabled:opacity-40 hover:bg-[var(--gb-bg2)] cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronLeft size={14} aria-hidden="true" />
            <span>Previous</span>
          </button>

          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md bg-[var(--gb-orange)] text-[var(--gb-bg-hard)] hover:opacity-90 cursor-pointer"
          >
            {playing ? (
              <>
                <Pause size={13} aria-hidden="true" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play size={13} aria-hidden="true" />
                <span>Auto Play</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStepIndex((i) => Math.min(FLOW_STEPS.length - 1, i + 1));
            }}
            disabled={stepIndex === FLOW_STEPS.length - 1}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-md border border-[var(--gb-border-strong)] bg-[var(--gb-bg1)] text-[var(--gb-fg0)] disabled:opacity-40 hover:bg-[var(--gb-bg2)] cursor-pointer disabled:cursor-not-allowed"
          >
            <span>Next</span>
            <ChevronRight size={14} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStepIndex(0);
            }}
            aria-label="Reset trace"
            className="p-1.5 rounded-md border border-[var(--gb-border-strong)] bg-[var(--gb-bg1)] text-[var(--gb-fg2)] hover:text-[var(--gb-fg0)] hover:bg-[var(--gb-bg2)] cursor-pointer"
          >
            <RotateCcw size={14} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Step Selector Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
        {FLOW_STEPS.map((step, idx) => {
          const isActive = idx === stepIndex;
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => {
                setPlaying(false);
                setStepIndex(idx);
              }}
              className={`text-left p-3 rounded-md border transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[var(--gb-bg1)] border-[var(--gb-orange)]'
                  : 'bg-[var(--gb-bg0)] border-[var(--gb-border)] hover:border-[var(--gb-border-strong)]'
              }`}
            >
              <div className="font-mono text-[11px] text-[var(--gb-yellow)] tabular-nums">
                Step 0{step.stepNumber}
              </div>
              <div className="mt-1 text-xs font-semibold text-[var(--gb-fg0)] line-clamp-2">
                {step.title}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Step Details + Active Nodes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          <div className="p-5 rounded-lg border border-[var(--gb-border)] bg-[var(--gb-bg0)]">
            <div className="text-xs font-mono text-[var(--gb-aqua)]">
              Step 0{currentStep.stepNumber} · {currentStep.subtitle}
            </div>
            <h2 className="mt-1.5 font-display text-xl font-bold text-[var(--gb-fg0)]">
              {currentStep.title}
            </h2>
            <p className="mt-2.5 text-sm text-[var(--gb-fg2)] leading-relaxed">
              {currentStep.description}
            </p>
            <div className="mt-4 pt-3 border-t border-[var(--gb-border)] text-xs text-[var(--gb-fg3)]">
              <strong className="text-[var(--gb-fg0)] font-semibold">API Invariant:</strong>{' '}
              {currentStep.apiBoundaryNote}
            </div>
          </div>

          <CodeViewer
            code={currentStep.codeExcerpt}
            fileName={`Trace Step ${currentStep.stepNumber}`}
            highlightSymbols={{}}
          />
        </div>

        {/* Participating Boxes */}
        <div className="lg:col-span-5 p-5 rounded-lg border border-[var(--gb-border)] bg-[var(--gb-bg0)]">
          <h3 className="font-display text-sm font-bold text-[var(--gb-fg0)] mb-3">
            Active Modules in This Step ({currentStep.activeNodes.length})
          </h3>
          <div className="divide-y divide-[var(--gb-border)] border-t border-b border-[var(--gb-border)]">
            {currentStep.activeNodes.map((nodeId) => {
              const node = nodeMap.get(nodeId);
              if (!node) return null;
              return (
                <div key={node.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <NodeIcon name={node.icon} accent={node.accent} size={16} className="w-8 h-8" />
                    <div className="min-w-0">
                      <div className="font-mono text-xs font-semibold text-[var(--gb-fg0)] truncate">
                        {node.filePath}
                      </div>
                      <div className="text-xs text-[var(--gb-fg3)] truncate">
                        {node.primarySymbol} · {node.owner}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onInspectInGraph(node.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border border-[var(--gb-border-strong)] bg-[var(--gb-bg1)] text-[var(--gb-fg1)] hover:text-[var(--gb-yellow)] cursor-pointer shrink-0"
                  >
                    <span>Inspect</span>
                    <ExternalLink size={11} aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
