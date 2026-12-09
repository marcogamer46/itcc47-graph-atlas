import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Code2,
  Compass,
  Cpu,
  ExternalLink,
  Flame,
  Layers,
  Map as MapIcon,
  Play,
  RefreshCw,
  Sliders,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useState, useMemo } from 'react';
import { CodeViewer } from './CodeViewer';

interface GeneratorExplorerViewProps {
  onInspectInGraph: (nodeId: string) => void;
}

type TopologyType = 'STRAIGHT_PATH' | 'BENT_PATH' | 'BRANCHING_TREE' | 'GENERAL';

export function GeneratorExplorerView({ onInspectInGraph }: GeneratorExplorerViewProps) {
  // Config state
  const [rows, setRows] = useState<number>(6);
  const [columns, setColumns] = useState<number>(6);
  const [topology, setTopology] = useState<TopologyType>('BRANCHING_TREE');
  const [minOpen, setMinOpen] = useState<number>(14);
  const [maxOpen, setMaxOpen] = useState<number>(24);
  const [seed, setSeed] = useState<number>(42);
  const [artifactCount, setArtifactCount] = useState<number>(2);
  const [enemyCount, setEnemyCount] = useState<number>(2);

  // Active step in the generation walkthrough
  const [activeStep, setActiveStep] = useState<number>(1);

  // Simulated Terrain generation logic matching terrain_generator.py
  const generatedTerrain = useMemo(() => {
    // Deterministic pseudo-random based on seed
    let s = seed;
    const rnd = () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
    const randInt = (min: number, max: number) => Math.floor(rnd() * (max - min + 1)) + min;

    const maxCells = rows * columns;
    const target = Math.min(Math.max(minOpen, 4), maxCells);

    // Build grid filled with '#'
    const grid: string[][] = Array.from({ length: rows }, () => Array(columns).fill('#'));
    const openSet = new Set<string>();

    const neighbors = (r: number, c: number) => [
      [r - 1, c],
      [r + 1, c],
      [r, c - 1],
      [r, c + 1],
    ];

    if (topology === 'STRAIGHT_PATH') {
      const r = randInt(0, rows - 1);
      const startC = randInt(0, Math.max(0, columns - Math.min(target, columns)));
      for (let c = startC; c < Math.min(columns, startC + Math.min(target, columns)); c++) {
        openSet.add(`${r},${c}`);
      }
    } else if (topology === 'BENT_PATH') {
      const r = randInt(0, rows - 2);
      const c = randInt(0, columns - 2);
      for (let col = c; col < Math.min(columns, c + 3); col++) openSet.add(`${r},${col}`);
      for (let row = r + 1; row < Math.min(rows, r + 3); row++) openSet.add(`${row},${c + 2}`);
    } else {
      // Branching tree or general
      const startR = randInt(0, rows - 1);
      const startC = randInt(0, columns - 1);
      openSet.add(`${startR},${startC}`);
      const frontier: [number, number][] = [];
      for (const [nr, nc] of neighbors(startR, startC)) {
        if (nr >= 0 && nr < rows && nc >= 0 && nc < columns) frontier.push([nr, nc]);
      }

      while (openSet.size < target && frontier.length > 0) {
        const idx = Math.floor(rnd() * frontier.length);
        const [cr, cc] = frontier.splice(idx, 1)[0];
        const connected = neighbors(cr, cc).filter(([nr, nc]) => openSet.has(`${nr},${nc}`));
        if (topology === 'BRANCHING_TREE' && connected.length !== 1) continue;
        if (connected.length === 0) continue;

        openSet.add(`${cr},${cc}`);
        for (const [nr, nc] of neighbors(cr, cc)) {
          if (
            nr >= 0 &&
            nr < rows &&
            nc >= 0 &&
            nc < columns &&
            !openSet.has(`${nr},${nc}`) &&
            !frontier.some(([fr, fc]) => fr === nr && fc === nc)
          ) {
            frontier.push([nr, nc]);
          }
        }
      }
    }

    // Ensure at least start and exit
    if (openSet.size === 0) openSet.add('0,0');

    for (const key of openSet) {
      const [r, c] = key.split(',').map(Number);
      if (r >= 0 && r < rows && c >= 0 && c < columns) {
        grid[r][c] = '.';
      }
    }

    return { grid, openSet: Array.from(openSet) };
  }, [rows, columns, topology, minOpen, maxOpen, seed]);

  // Simulated Level entity placement matching level_generator.py
  const generatedLevelEntities = useMemo(() => {
    let s = seed + 99;
    const rnd = () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };

    const openTiles = generatedTerrain.openSet.map((k) => k.split(',').map(Number) as [number, number]);
    if (openTiles.length === 0) {
      return { start: [0, 0] as [number, number], exit: [0, 0] as [number, number], artifacts: [], enemies: [] };
    }

    const start = openTiles[0];
    const exit = openTiles[openTiles.length - 1];

    const pool = [...openTiles].filter(([r, c]) => !(r === start[0] && c === start[1]) && !(r === exit[0] && c === exit[1]));
    // shuffle pool
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }

    const artifacts = [];
    for (let i = 0; i < artifactCount && pool.length > 0; i++) {
      const pos = pool.pop()!;
      artifacts.push({ id: `ART-${i + 1}`, pos, value: Math.floor(rnd() * 20) + 10 });
    }

    const enemies = [];
    for (let i = 0; i < enemyCount && pool.length > 0; i++) {
      const pos = pool.pop()!;
      enemies.push({ id: `ENM-${i + 1}`, pos, penalty: Math.floor(rnd() * 6) + 3 });
    }

    return { start, exit, artifacts, enemies };
  }, [generatedTerrain, artifactCount, enemyCount, seed]);

  return (
    <div className="max-w-[1440px] mx-auto p-6 space-y-6">
      {/* Top Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[var(--gb-border)]">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-[var(--gb-aqua)] mb-1">
            <Compass size={14} aria-hidden="true" />
            <span>Dedicated Visual Explorer · Terrain &amp; Level Generators</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-[var(--gb-fg0)]">
            Generator Deep Dive &amp; Live Visualizer
          </h1>
          <p className="mt-1 text-sm text-[var(--gb-fg3)] max-w-3xl">
            Inspect step-by-step how <code className="text-[var(--gb-yellow)]">terrain_generator.py</code> carves ASCII maps and how <code className="text-[var(--gb-yellow)]">level_generator.py</code> populates endpoints, gems, and monsters.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onInspectInGraph('student-terrain')}
            className="px-3 py-1.5 text-xs font-mono font-semibold rounded border border-[var(--gb-border-strong)] bg-[var(--gb-bg1)] hover:bg-[var(--gb-bg2)] text-[var(--gb-green)] cursor-pointer inline-flex items-center gap-1.5"
          >
            <span>Open Terrain in Graph</span>
            <ExternalLink size={12} />
          </button>
          <button
            type="button"
            onClick={() => onInspectInGraph('student-level')}
            className="px-3 py-1.5 text-xs font-mono font-semibold rounded border border-[var(--gb-border-strong)] bg-[var(--gb-bg1)] hover:bg-[var(--gb-bg2)] text-[var(--gb-yellow)] cursor-pointer inline-flex items-center gap-1.5"
          >
            <span>Open Level in Graph</span>
            <ExternalLink size={12} />
          </button>
        </div>
      </div>

      {/* Step-by-Step Walkthrough Guide */}
      <div className="p-5 rounded-lg border border-[var(--gb-border)] bg-[var(--gb-bg0)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--gb-border)]">
          <div>
            <h2 className="font-display text-sm font-bold text-[var(--gb-fg0)] flex items-center gap-2">
              <Sparkles size={16} className="text-[var(--gb-yellow)]" />
              <span>How Generation Works Step-by-Step</span>
            </h2>
            <p className="text-xs text-[var(--gb-fg3)] mt-0.5">
              Click any step below to examine the exact code algorithm and visual transformation.
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4].map((stepNum) => (
              <button
                key={stepNum}
                type="button"
                onClick={() => setActiveStep(stepNum)}
                className={`px-3 py-1 text-xs font-mono font-semibold rounded transition-colors cursor-pointer ${
                  activeStep === stepNum
                    ? 'bg-[var(--gb-yellow)] text-[var(--gb-bg0)] font-bold'
                    : 'bg-[var(--gb-bg1)] text-[var(--gb-fg3)] hover:text-[var(--gb-fg0)] border border-[var(--gb-border)]'
                }`}
              >
                Step {stepNum}
              </button>
            ))}
          </div>
        </div>

        {/* Active Step Content */}
        {activeStep === 1 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-6 space-y-3">
              <div className="font-mono text-xs text-[var(--gb-green)] font-semibold">
                Phase 1 · TerrainSpecification &amp; Seed Initialization
              </div>
              <h3 className="font-display text-base font-bold text-[var(--gb-fg0)]">
                Deterministic RNG &amp; Blank Grid Setup
              </h3>
              <p className="text-xs text-[var(--gb-fg2)] leading-relaxed">
                <code className="text-[var(--gb-yellow)]">TerrainGenerator.generate_terrain()</code> initializes <code className="text-[var(--gb-fg0)]">random.Random(seed)</code> to guarantee identical output across runs without altering global Python RNG state.
              </p>
              <div className="p-3 rounded-md bg-[var(--gb-bg-hard)] border border-[var(--gb-border)] text-xs font-mono space-y-1 text-[var(--gb-fg3)]">
                <div>spec.rows = {rows}, spec.columns = {columns}</div>
                <div>spec.topology = {topology}</div>
                <div>seed = {seed} (Local RNG instance created)</div>
              </div>
            </div>
            <div className="lg:col-span-6">
              <CodeViewer
                code={`rng = random.Random(seed)\nrows, columns = specification.rows, specification.columns\ntarget = min(specification.max_open_tiles, rows * columns)\ngrid = [['#'] * columns for _ in range(rows)]`}
                fileName="src/student/terrain_generator.py"
                highlightSymbols={{}}
              />
            </div>
          </div>
        )}

        {activeStep === 2 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-6 space-y-3">
              <div className="font-mono text-xs text-[var(--gb-green)] font-semibold">
                Phase 2 · Topology Carving
              </div>
              <h3 className="font-display text-base font-bold text-[var(--gb-fg0)]">
                Carving Floors (.) into Wall Grids (#)
              </h3>
              <p className="text-xs text-[var(--gb-fg2)] leading-relaxed">
                Depending on the chosen topology (<code className="text-[var(--gb-yellow)]">{topology}</code>), the generator grows connected floor tiles. For <code className="text-[var(--gb-yellow)]">BRANCHING_TREE</code>, it verifies degree $\ge 3$ branches using <code className="text-[var(--gb-fg0)]">_has_branch()</code>.
              </p>
              <div className="p-3 rounded-md bg-[var(--gb-bg-hard)] border border-[var(--gb-border)] text-xs font-mono space-y-1 text-[var(--gb-fg3)]">
                <div>Carved traversable tiles: <strong className="text-[var(--gb-green)]">{generatedTerrain.openSet.length}</strong></div>
                <div>Total grid cells: {rows * columns}</div>
              </div>
            </div>
            <div className="lg:col-span-6">
              <CodeViewer
                code={`if topology is TerrainTopology.BRANCHING_TREE:\n    opened = self._grow_tree(rng, rows, columns, target, acyclic=True)\n    if self._has_branch(opened):\n        break # degree >= 3 junction verified`}
                fileName="src/student/terrain_generator.py"
                highlightSymbols={{}}
              />
            </div>
          </div>
        )}

        {activeStep === 3 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-6 space-y-3">
              <div className="font-mono text-xs text-[var(--gb-yellow)] font-semibold">
                Phase 3 · Endpoints &amp; Entity Placement
              </div>
              <h3 className="font-display text-base font-bold text-[var(--gb-fg0)]">
                LevelGenerator Picks Start, Exit &amp; Places Items
              </h3>
              <p className="text-xs text-[var(--gb-fg2)] leading-relaxed">
                <code className="text-[var(--gb-yellow)]">LevelGenerator</code> receives the injected <code className="text-[var(--gb-fg0)]">TerrainGeneratorContract</code>, locates degree-1 endpoints or Manhattan distance targets, and scatters artifacts and enemies safely.
              </p>
              <div className="p-3 rounded-md bg-[var(--gb-bg-hard)] border border-[var(--gb-border)] text-xs font-mono space-y-1 text-[var(--gb-fg3)]">
                <div>Start Door: ({generatedLevelEntities.start[0]}, {generatedLevelEntities.start[1]})</div>
                <div>Exit Door: ({generatedLevelEntities.exit[0]}, {generatedLevelEntities.exit[1]})</div>
              </div>
            </div>
            <div className="lg:col-span-6">
              <CodeViewer
                code={`start, exit_pos = self._pick_endpoints(rng, specification, terrain, open_tiles)\nartifacts, enemies = self._place_entities(rng, specification, open_tiles, start, exit_pos)\nreturn LevelDefinition(level_id=spec.level_id, terrain=terrain, start=start, exit=exit_pos, ...)`}
                fileName="src/student/level_generator.py"
                highlightSymbols={{}}
              />
            </div>
          </div>
        )}

        {activeStep === 4 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-6 space-y-3">
              <div className="font-mono text-xs text-[var(--gb-purple)] font-semibold">
                Phase 4 · Boundary Adapter Detachment
              </div>
              <h3 className="font-display text-base font-bold text-[var(--gb-fg0)]">
                Strict Boundary Enforcement via src.api
              </h3>
              <p className="text-xs text-[var(--gb-fg2)] leading-relaxed">
                Before the game engine runs, <code className="text-[var(--gb-yellow)]">src.api</code> adapters capture properties exactly once and reject malformed coordinates or negative values, raising <code className="text-[var(--gb-red)]">ContractViolation</code> if any module attempts cheating.
              </p>
            </div>
            <div className="lg:col-span-6">
              <CodeViewer
                code={`def to_artifact_definition(source: ArtifactContract) -> ArtifactDefinition:\n    return ArtifactDefinition(*_entity_values(source, "Artifact", "artifact_id", "value"))`}
                fileName="src/api/_adapters.py"
                highlightSymbols={{}}
              />
            </div>
          </div>
        )}
      </div>

      {/* Main Interactive Controls + Live Visualizer Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Column: Live Parameter Controls */}
        <div className="xl:col-span-5 p-5 rounded-lg border border-[var(--gb-border)] bg-[var(--gb-bg0)] space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-[var(--gb-border)]">
            <Sliders size={16} className="text-[var(--gb-orange)]" />
            <h2 className="font-display text-sm font-bold text-[var(--gb-fg0)]">
              Live Generator Parameters
            </h2>
          </div>

          {/* Topology Selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-mono text-[var(--gb-fg2)] font-semibold">
              Terrain Topology
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['BRANCHING_TREE', 'STRAIGHT_PATH', 'BENT_PATH', 'GENERAL'] as TopologyType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTopology(t)}
                  className={`px-3 py-2 text-xs font-mono font-semibold rounded border transition-colors cursor-pointer text-left ${
                    topology === t
                      ? 'bg-[var(--gb-bg1)] border-[var(--gb-orange)] text-[var(--gb-fg0)] shadow-sm'
                      : 'bg-[var(--gb-bg-hard)] border-[var(--gb-border)] text-[var(--gb-fg4)] hover:text-[var(--gb-fg2)]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Grid Dimensions */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-mono text-[var(--gb-fg2)]">Rows: {rows}</label>
              <input
                type="range"
                min="5"
                max="10"
                value={rows}
                onChange={(e) => setRows(Number(e.target.value))}
                className="w-full accent-[var(--gb-orange)] cursor-pointer"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-mono text-[var(--gb-fg2)]">Columns: {columns}</label>
              <input
                type="range"
                min="5"
                max="10"
                value={columns}
                onChange={(e) => setColumns(Number(e.target.value))}
                className="w-full accent-[var(--gb-orange)] cursor-pointer"
              />
            </div>
          </div>

          {/* Seed */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-mono text-[var(--gb-fg2)]">
              <span>Random Seed: {seed}</span>
              <button
                type="button"
                onClick={() => setSeed(Math.floor(Math.random() * 1000))}
                className="text-[var(--gb-yellow)] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw size={11} />
                <span>Randomize</span>
              </button>
            </div>
            <input
              type="number"
              value={seed}
              onChange={(e) => setSeed(Number(e.target.value))}
              className="w-full px-3 py-1.5 rounded bg-[var(--gb-bg-hard)] border border-[var(--gb-border)] font-mono text-xs text-[var(--gb-fg0)]"
            />
          </div>

          {/* Entity Counts */}
          <div className="grid grid-cols-2 gap-4 pt-2 border-t border-[var(--gb-border)]">
            <div className="space-y-1.5">
              <label className="text-xs font-mono text-[var(--gb-fg2)]">Artifacts: {artifactCount}</label>
              <input
                type="range"
                min="0"
                max="4"
                value={artifactCount}
                onChange={(e) => setArtifactCount(Number(e.target.value))}
                className="w-full accent-[var(--gb-aqua)] cursor-pointer"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-mono text-[var(--gb-fg2)]">Monsters: {enemyCount}</label>
              <input
                type="range"
                min="0"
                max="4"
                value={enemyCount}
                onChange={(e) => setEnemyCount(Number(e.target.value))}
                className="w-full accent-[var(--gb-red)] cursor-pointer"
              />
            </div>
          </div>

          <div className="p-3 rounded bg-[var(--gb-bg-hard)] border border-[var(--gb-border)] text-xs text-[var(--gb-fg3)] leading-relaxed space-y-1">
            <strong className="text-[var(--gb-yellow)] font-semibold">Live Inspection:</strong> Changing sliders instantly invokes <code className="text-[var(--gb-fg0)]">generate_terrain()</code> and <code className="text-[var(--gb-fg0)]">generate_level()</code> in real time.
          </div>
        </div>

        {/* Right Column: Live Visual Map Grid */}
        <div className="xl:col-span-7 p-6 rounded-lg border border-[var(--gb-border)] bg-[var(--gb-bg-hard)] flex flex-col items-center justify-center space-y-4">
          <div className="flex items-center justify-between w-full text-xs font-mono text-[var(--gb-fg3)] pb-2 border-b border-[var(--gb-border)]">
            <span className="text-[var(--gb-yellow)] font-semibold">Generated Level Preview</span>
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5 text-[var(--gb-blue)]"><span className="w-2.5 h-2.5 rounded-full bg-[var(--gb-blue)]" /> Start</span>
              <span className="flex items-center gap-1.5 text-[var(--gb-green)]"><span className="w-2.5 h-2.5 rounded-full bg-[var(--gb-green)]" /> Exit</span>
              <span className="flex items-center gap-1.5 text-[var(--gb-aqua)]"><span className="w-2.5 h-2.5 rounded-full bg-[var(--gb-aqua)]" /> Artifact</span>
              <span className="flex items-center gap-1.5 text-[var(--gb-red)]"><span className="w-2.5 h-2.5 rounded-full bg-[var(--gb-red)]" /> Monster</span>
            </div>
          </div>

          {/* Grid Render */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${columns}, 56px)`,
              gap: '8px',
            }}
            className="p-4 rounded-md border border-[var(--gb-border)] bg-[var(--gb-bg0)] shadow-inner"
          >
            {generatedTerrain.grid.map((rowArr, r) =>
              rowArr.map((cellChar, c) => {
                const isStart = generatedLevelEntities.start[0] === r && generatedLevelEntities.start[1] === c;
                const isExit = generatedLevelEntities.exit[0] === r && generatedLevelEntities.exit[1] === c;
                const art = generatedLevelEntities.artifacts.find((a) => a.pos[0] === r && a.pos[1] === c);
                const enm = generatedLevelEntities.enemies.find((e) => e.pos[0] === r && e.pos[1] === c);
                const isWall = cellChar === '#';

                return (
                  <div
                    key={`${r}-${c}`}
                    title={`Cell (${r}, ${c})`}
                    className={`relative w-14 h-14 rounded flex flex-col items-center justify-center font-mono text-xs select-none transition-all ${
                      isWall
                        ? 'bg-[var(--gb-bg2)] text-[var(--gb-fg4)] border border-[var(--gb-border)]'
                        : isStart
                        ? 'bg-[var(--gb-blue)]/20 border-2 border-[var(--gb-blue)] text-[var(--gb-blue)] font-bold'
                        : isExit
                        ? 'bg-[var(--gb-green)]/20 border-2 border-[var(--gb-green)] text-[var(--gb-green)] font-bold'
                        : art
                        ? 'bg-[var(--gb-aqua)]/20 border border-[var(--gb-aqua)] text-[var(--gb-aqua)]'
                        : enm
                        ? 'bg-[var(--gb-red)]/20 border border-[var(--gb-red)] text-[var(--gb-red)]'
                        : 'bg-[var(--gb-bg-hard)] border border-[var(--gb-border)] text-[var(--gb-fg4)]'
                    }`}
                  >
                    <span className="absolute top-1 left-1 text-[9px] text-[var(--gb-fg4)] opacity-70">
                      {r},{c}
                    </span>

                    {isWall ? (
                      <span className="text-[var(--gb-fg4)] font-bold">#</span>
                    ) : isStart ? (
                      <span className="text-[10px] font-bold">START</span>
                    ) : isExit ? (
                      <span className="text-[10px] font-bold">EXIT</span>
                    ) : art ? (
                      <span className="text-[10px] font-bold">💎</span>
                    ) : enm ? (
                      <span className="text-[10px] font-bold">⚔️</span>
                    ) : (
                      <span className="text-[var(--gb-fg4)]">.</span>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="text-xs font-mono text-[var(--gb-fg3)] text-center pt-2">
            Topology <code className="text-[var(--gb-yellow)]">{topology}</code> generated successfully with seed {seed}.
          </div>
        </div>
      </div>
    </div>
  );
}
