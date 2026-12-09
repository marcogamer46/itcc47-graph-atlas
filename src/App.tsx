import { useEffect, useState } from 'react';
import { AnnotatedCodeView } from './components/AnnotatedCodeView';
import { BranchConnectionsView } from './components/BranchConnectionsView';
import { DataFlowView } from './components/DataFlowView';
import { GameSimulationView } from './components/GameSimulationView';
import { GeneratorExplorerView } from './components/GeneratorExplorerView';
import { GraphCanvas } from './components/GraphCanvas';
import { Header, type AppView } from './components/Header';
import { MatrixView } from './components/MatrixView';
import { NodeInspector } from './components/NodeInspector';
import { PROJECT_EDGES, PROJECT_NODES } from './data/projectGraph';

const THEME_STORAGE_KEY = 'itcc47_gruvbox_theme';

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // ignore storage unavailability
    }
    return 'dark';
  });

  const [activeView, setActiveView] = useState<AppView>('graph');
  const [selectedNodeId, setSelectedNodeId] = useState<string>('student-level');
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage unavailability
    }
  }, [theme]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedEdgeId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const selectedNode =
    PROJECT_NODES.find((n) => n.id === selectedNodeId) ?? PROJECT_NODES[0];

  const handleInspectInGraph = (nodeId: string, edgeId: string | null = null) => {
    setSelectedNodeId(nodeId);
    setSelectedEdgeId(edgeId);
    setActiveView('graph');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--gb-bg0)] text-[var(--gb-fg1)] transition-colors duration-200">
      <Header
        activeView={activeView}
        onSelectView={setActiveView}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
      />

      <main className="flex-1 flex flex-col min-h-0">
        {activeView === 'graph' && (
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_430px] xl:grid-cols-[1fr_470px] min-h-[calc(100vh-57px)]">
            <GraphCanvas
              nodes={PROJECT_NODES}
              edges={PROJECT_EDGES}
              selectedNodeId={selectedNode.id}
              selectedEdgeId={selectedEdgeId}
              onSelectNode={(id) => {
                setSelectedNodeId(id);
                setSelectedEdgeId(null);
              }}
              onSelectEdge={setSelectedEdgeId}
            />
            <div className="lg:h-[calc(100vh-57px)] lg:sticky lg:top-[57px]">
              <NodeInspector
                node={selectedNode}
                allNodes={PROJECT_NODES}
                edges={PROJECT_EDGES}
                onSelectNode={(id) => {
                  setSelectedNodeId(id);
                  setSelectedEdgeId(null);
                }}
                onSelectEdge={setSelectedEdgeId}
                selectedEdgeId={selectedEdgeId}
              />
            </div>
          </div>
        )}

        {activeView === 'game' && (
          <GameSimulationView onInspectInGraph={handleInspectInGraph} />
        )}

        {activeView === 'generator' && (
          <GeneratorExplorerView onInspectInGraph={handleInspectInGraph} />
        )}

        {activeView === 'annotated' && (
          <AnnotatedCodeView onInspectInGraph={(nodeId) => handleInspectInGraph(nodeId, null)} />
        )}

        {activeView === 'branches' && (
          <BranchConnectionsView onInspectInGraph={handleInspectInGraph} />
        )}

        {activeView === 'matrix' && (
          <MatrixView
            nodes={PROJECT_NODES}
            edges={PROJECT_EDGES}
            onInspectInGraph={handleInspectInGraph}
          />
        )}

        {activeView === 'flow' && (
          <DataFlowView
            nodes={PROJECT_NODES}
            onInspectInGraph={(nodeId) => handleInspectInGraph(nodeId, null)}
          />
        )}
      </main>
    </div>
  );
}
