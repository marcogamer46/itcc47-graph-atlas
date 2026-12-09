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

type ActiveGeneratorTab = 'terrain' | 'level';

export function GeneratorExplorerView({ onInspectInGraph }: GeneratorExplorerViewProps) {
  const [activeTab, setActiveTab] = useState<ActiveGeneratorTab>('terrain');

  // Interactive Playground state
  const [rows, setRows] = useState<number>(6);
  const [columns, setColumns] = useState<number>(6);
  const [topology, setTopology] = useState<'STRAIGHT_PATH' | 'BENT_PATH' | 'BRANCHING_TREE' | 'GENERAL'>('BRANCHING_TREE');
  const [seed, setSeed] = useState<number>(42);
  const [artifactCount, setArtifactCount] = useState<number>(2);
  const [enemyCount, setEnemyCount] = useState<number>(2);

  // Active code snippet being executed / highlighted based on topology & state
  const activeTerrainSnippetIndex = useMemo(() => {
    if (topology === 'STRAIGHT_PATH') return 1; // _straight_path
    if (topology === 'BENT_PATH') return 2; // _bent_path
    if (topology === 'BRANCHING_TREE') return 3; // _grow_tree & _has_branch
    return 4; // general
  }, [topology]);

  // Live simulated terrain grid
  const terrainResult = useMemo(() => {
    let s = seed;
    const rnd = () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
    const randInt = (min: number, max: number) => Math.floor(rnd() * (max - min + 1)) + min;

    const maxCells = rows * columns;
    const target = Math.min(Math.max(14, 4), maxCells);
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

    if (openSet.size === 0) openSet.add('0,0');
    for (const key of openSet) {
      const [r, c] = key.split(',').map(Number);
      if (r >= 0 && r < rows && c >= 0 && c < columns) {
        grid[r][c] = '.';
      }
    }

    let hasBranchFound = false;
    for (const key of openSet) {
      const [r, c] = key.split(',').map(Number);
      const degree = neighbors(r, c).filter(([nr, nc]) => openSet.has(`${nr},${nc}`)).length;
      if (degree >= 3) {
        hasBranchFound = true;
        break;
      }
    }

    return { grid, openSet: Array.from(openSet), hasBranchFound };
  }, [rows, columns, topology, seed]);

  // Live simulated level entities matching level_generator.py
  const levelResult = useMemo(() => {
    let s = seed + 99;
    const rnd = () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };

    const openTiles = terrainResult.openSet.map((k) => k.split(',').map(Number) as [number, number]);
    if (openTiles.length === 0) {
      return { start: [0, 0] as [number, number], exit: [0, 0] as [number, number], artifacts: [], enemies: [] };
    }

    const start = openTiles[0];
    const exit = openTiles[openTiles.length - 1];

    const pool = [...openTiles].filter(([r, c]) => !(r === start[0] && c === start[1]) && !(r === exit[0] && c === exit[1]));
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
  }, [terrainResult, artifactCount, enemyCount, seed]);

  // Terrain code snippets segmented for active highlighting
  const terrainCodeBlocks = [
    {
      title: '1. Initialization & Spec Parsing',
      activeWhen: true,
      code: `    def generate_terrain(self, specification: TerrainGenerationSpec, seed: int) -> Terrain:
        rng = random.Random(seed)
        rows, columns = specification.rows, specification.columns
        low, high = specification.min_open_tiles, specification.max_open_tiles
        max_cells = rows * columns
        target = min(high, max_cells) if low <= high else min(low, max_cells)
        topology = specification.topology`,
    },
    {
      title: '2. STRAIGHT_PATH Algorithm (_straight_path)',
      activeWhen: topology === 'STRAIGHT_PATH',
      code: `    def _straight_path(self, rng, rows, columns, target):
        if columns >= target:
            row = rng.randrange(rows)
            start_column = rng.randrange(0, columns - target + 1)
            return {(row, column) for column in range(start_column, start_column + target)}
        column = rng.randrange(columns)
        start_row = rng.randrange(0, rows - target + 1)
        return {(row, column) for row in range(start_row, start_row + target)}`,
    },
    {
      title: '3. BENT_PATH Algorithm (_bent_path)',
      activeWhen: topology === 'BENT_PATH',
      code: `    def _bent_path(self, rng, rows, columns, target):
        for _ in range(200):
            row = rng.randrange(rows)
            column = rng.randrange(columns)
            v_min, v_max = 2, rows - row
            h_min, h_max = 2, columns - column
            low = max(h_min, target + 1 - v_max)
            high = min(h_max, target + 1 - v_min)
            if low <= high:
                h = rng.randint(low, high)
                v = target + 1 - h
                cells = {(row, c) for c in range(column, column + h)}
                cells |= {(r, column) for r in range(row + 1, row + v)}
                return cells
        return self._straight_path(rng, rows, columns, target)`,
    },
    {
      title: '4. BRANCHING_TREE Algorithm (_grow_tree & _has_branch)',
      activeWhen: topology === 'BRANCHING_TREE',
      code: `    def _grow_tree(self, rng, rows, columns, target, acyclic=False):
        start = (rng.randrange(rows), rng.randrange(columns))
        opened = {start}
        frontier = [n for n in self._neighbors(*start) if 0 <= n[0] < rows and 0 <= n[1] < columns]
        while len(opened) < target and frontier:
            cell = frontier.pop(rng.randrange(len(frontier)))
            connections = [n for n in self._neighbors(*cell) if n in opened]
            if acyclic and len(connections) != 1: continue
            if not connections: continue
            opened.add(cell)
            for n in self._neighbors(*cell):
                if 0 <= n[0] < rows and 0 <= n[1] < columns and n not in opened:
                    frontier.append(n)
        return opened

    @staticmethod
    def _has_branch(opened):
        for r, c in opened:
            degree = sum((n in opened) for n in ((r-1,c),(r+1,c),(r,c-1),(r,c+1)))
            if degree >= 3: return True
        return False`,
    },
    {
      title: '5. Grid Assembly & Return',
      activeWhen: true,
      code: `        grid = [['#'] * columns for _ in range(rows)]
        for row, column in opened:
            grid[row][column] = '.'
        return Terrain(terrain_rows=tuple(''.join(entry) for entry in grid))`,
    },
  ];

  // Level code snippets segmented for active highlighting
  const levelCodeBlocks = [
    {
      title: '1. Injected Constructor & Open Tiles',
      activeWhen: true,
      code: `class LevelGenerator:
    def __init__(self, terrain_generator: TerrainGeneratorContract) -> None:
        self._generator = terrain_generator

    def _open_tiles(self, terrain):
        return [(r, c) for r in range(terrain.rows) for c in range(terrain.columns)
                if terrain.is_traversable(Position(r, c))]`,
    },
    {
      title: '2. Endpoint Selection (_pick_endpoints & _degree_one)',
      activeWhen: true,
      code: `    def _degree_one(self, terrain, open_tiles):
        return [(r, c) for r, c in open_tiles if sum((r+dr, c+dc) in open_tiles for dr,dc in ((0,1),(0,-1),(1,0),(-1,0))) == 1]

    def _pick_endpoints(self, rng, specification, terrain, open_tiles):
        topology = specification.terrain_spec.topology
        if topology in (TerrainTopology.STRAIGHT_PATH, TerrainTopology.BENT_PATH):
            ends = self._degree_one(terrain, open_tiles)
            if len(ends) >= 2: return Position(*ends[0]), Position(*ends[1])
        start = Position(*open_tiles[0])
        return start, Position(*open_tiles[-1])`,
    },
    {
      title: '3. Entity Placement (_place_entities)',
      activeWhen: true,
      code: `    def _place_entities(self, rng, specification, open_tiles, start, exit_pos):
        artifact_pool = [t for t in open_tiles if t != (start.row, start.column)]
        enemy_pool = [t for t in open_tiles if t != (start.row, start.column)]
        rng.shuffle(artifact_pool); rng.shuffle(enemy_pool)
        
        artifacts = [ArtifactDefinition(f"ART-{i+1}", Position(*artifact_pool.pop()), rng.randint(10, 30))
                     for i in range(specification.artifact_count)]
        enemies = [EnemyDefinition(f"ENM-{i+1}", Position(*enemy_pool.pop()), rng.randint(3, 8))
                   for i in range(specification.enemy_count)]
        return tuple(artifacts), tuple(enemies)`,
    },
    {
      title: '4. LevelDefinition Assembly',
      activeWhen: true,
      code: `    def generate_level(self, specification: LevelSpecification, seed: int) -> LevelDefinition:
        rng = random.Random(seed)
        terrain = self._generator.generate_terrain(specification.terrain_spec, seed)
        open_tiles = self._open_tiles(terrain)
        start, exit_pos = self._pick_endpoints(rng, specification, terrain, open_tiles)
        artifacts, enemies = self._place_entities(rng, specification, open_tiles, start, exit_pos)
        return LevelDefinition(level_id=specification.level_id, terrain=terrain, start=start, exit=exit_pos,
                              character=CharacterDefinition(specification.agent_id), artifacts=artifacts, enemies=enemies)`,
    },
  ];

  return (
    <div className="max-w-[1440px] mx-auto p-6 space-y-6">
      {/* Top Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[var(--gb-border)]">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-[var(--gb-aqua)] mb-1">
            <Code2 size={14} aria-hidden="true" />
            <span>Interactive Code Highlighter · Live Execution Trace</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-[var(--gb-fg0)]">
            Active Code Segment Highlighter
          </h1>
          <p className="mt-1 text-sm text-[var(--gb-fg3)] max-w-3xl">
            As you change topologies and parameters on the right, the exact Python code blocks currently executing on the left are <strong className="text-[var(--gb-yellow)]">automatically highlighted in real time</strong>.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1.5 p-1 rounded-md bg-[var(--gb-bg1)] border border-[var(--gb-border)]">
          <button
            type="button"
            onClick={() => setActiveTab('terrain')}
            className={`px-4 py-2 text-xs font-semibold rounded transition-colors cursor-pointer flex items-center gap-2 ${
              activeTab === 'terrain'
                ? 'bg-[var(--gb-bg0)] text-[var(--gb-fg0)] border border-[var(--gb-border-strong)] shadow-sm'
                : 'text-[var(--gb-fg4)] hover:text-[var(--gb-fg1)]'
            }`}
          >
            <MapIcon size={14} className="text-[var(--gb-green)]" />
            <span>1. terrain_generator.py</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('level')}
            className={`px-4 py-2 text-xs font-semibold rounded transition-colors cursor-pointer flex items-center gap-2 ${
              activeTab === 'level'
                ? 'bg-[var(--gb-bg0)] text-[var(--gb-fg0)] border border-[var(--gb-border-strong)] shadow-sm'
                : 'text-[var(--gb-fg4)] hover:text-[var(--gb-fg1)]'
            }`}
          >
            <Layers size={14} className="text-[var(--gb-yellow)]" />
            <span>2. level_generator.py</span>
          </button>
        </div>
      </div>

      {/* Tab 1: Terrain Generator with Live Code Highlighting */}
      {activeTab === 'terrain' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left: Segmented Code Blocks with Active Highlighting */}
          <div className="xl:col-span-7 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--gb-border)]">
              <h2 className="font-display text-sm font-bold text-[var(--gb-fg0)]">
                terrain_generator.py · Active Execution Trace
              </h2>
              <span className="text-xs font-mono text-[var(--gb-green)]">
                Topology: {topology}
              </span>
            </div>

            <div className="space-y-3">
              {terrainCodeBlocks.map((block, idx) => {
                const isActive = block.activeWhen;
                return (
                  <div
                    key={idx}
                    className={`rounded-lg border transition-all overflow-hidden ${
                      isActive
                        ? 'border-[var(--gb-green)] bg-[var(--gb-bg0)] shadow-md ring-1 ring-[var(--gb-green)]/30'
                        : 'border-[var(--gb-border)] bg-[var(--gb-bg-hard)] opacity-60'
                    }`}
                  >
                    <div
                      className={`px-4 py-2.5 flex items-center justify-between text-xs font-mono font-bold ${
                        isActive
                          ? 'bg-[var(--gb-green)]/15 text-[var(--gb-green)] border-b border-[var(--gb-green)]/30'
                          : 'bg-[var(--gb-bg1)] text-[var(--gb-fg4)] border-b border-[var(--gb-border)]'
                      }`}
                    >
                      <span>{block.title}</span>
                      {isActive && (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-[var(--gb-green)] text-[var(--gb-bg0)] font-bold animate-pulse">
                          EXECUTING / ACTIVE
                        </span>
                      )}
                    </div>
                    <div className="p-3">
                      <CodeViewer code={block.code} fileName="src/student/terrain_generator.py" highlightSymbols={{}} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Live Interactive Simulator */}
          <div className="xl:col-span-5 space-y-5 sticky top-20">
            <div className="p-5 rounded-lg border border-[var(--gb-border)] bg-[var(--gb-bg0)] space-y-4">
              <h3 className="font-display text-sm font-bold text-[var(--gb-fg0)] flex items-center gap-2">
                <Sliders size={15} className="text-[var(--gb-green)]" />
                <span>Live Parameters &amp; Map Preview</span>
              </h3>

              <div className="space-y-3 text-xs font-mono">
                <div>
                  <label className="text-[var(--gb-fg3)] block mb-1">Select Topology (Triggers Code Block)</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['BRANCHING_TREE', 'STRAIGHT_PATH', 'BENT_PATH', 'GENERAL'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTopology(t)}
                        className={`px-2.5 py-1.5 text-[11px] font-semibold rounded border text-left cursor-pointer ${
                          topology === t
                            ? 'bg-[var(--gb-bg1)] border-[var(--gb-green)] text-[var(--gb-fg0)] shadow-sm'
                            : 'bg-[var(--gb-bg-hard)] border-[var(--gb-border)] text-[var(--gb-fg4)]'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-[var(--gb-fg3)]">Rows: {rows}</span>
                    <input
                      type="range"
                      min="5"
                      max="8"
                      value={rows}
                      onChange={(e) => setRows(Number(e.target.value))}
                      className="w-full accent-[var(--gb-green)] cursor-pointer mt-1"
                    />
                  </div>
                  <div>
                    <span className="text-[var(--gb-fg3)]">Cols: {columns}</span>
                    <input
                      type="range"
                      min="5"
                      max="8"
                      value={columns}
                      onChange={(e) => setColumns(Number(e.target.value))}
                      className="w-full accent-[var(--gb-green)] cursor-pointer mt-1"
                    />
                  </div>
                </div>

                <div>
                  <span className="text-[var(--gb-fg3)]">Seed: {seed}</span>
                  <div className="flex items-center gap-2 mt-1">
                    <input
                      type="number"
                      value={seed}
                      onChange={(e) => setSeed(Number(e.target.value))}
                      className="w-full px-2.5 py-1 rounded bg-[var(--gb-bg-hard)] border border-[var(--gb-border)] text-[var(--gb-fg0)]"
                    />
                    <button
                      type="button"
                      onClick={() => setSeed(Math.floor(Math.random() * 1000))}
                      className="px-3 py-1 rounded bg-[var(--gb-bg1)] border border-[var(--gb-border)] text-[var(--gb-yellow)] cursor-pointer whitespace-nowrap"
                    >
                      New Seed
                    </button>
                  </div>
                </div>
              </div>

              {/* Grid Render */}
              <div className="p-4 rounded-md border border-[var(--gb-border)] bg-[var(--gb-bg-hard)] flex flex-col items-center justify-center space-y-3">
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: `repeat(${columns}, 44px)`,
                    gap: '6px',
                  }}
                >
                  {terrainResult.grid.map((rowArr, r) =>
                    rowArr.map((cellChar, c) => (
                      <div
                        key={`${r}-${c}`}
                        className={`w-11 h-11 rounded flex items-center justify-center font-mono text-xs font-bold ${
                          cellChar === '#'
                            ? 'bg-[var(--gb-bg2)] text-[var(--gb-fg4)] border border-[var(--gb-border)]'
                            : 'bg-[var(--gb-green)]/20 border border-[var(--gb-green)] text-[var(--gb-green)]'
                        }`}
                      >
                        {cellChar}
                      </div>
                    ))
                  )}
                </div>

                <div className="text-[11px] font-mono text-[var(--gb-fg3)] space-y-0.5 text-center">
                  <div>Open Floor Tiles: <strong className="text-[var(--gb-green)]">{terrainResult.openSet.length}</strong></div>
                  <div>Degree &gt;= 3 Branch Check: <strong className={terrainResult.hasBranchFound ? 'text-[var(--gb-green)]' : 'text-[var(--gb-yellow)]'}>{terrainResult.hasBranchFound ? 'PASSED (Found Junction)' : 'PENDING'}</strong></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Level Generator with Live Code Highlighting */}
      {activeTab === 'level' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left: Segmented Code Blocks */}
          <div className="xl:col-span-7 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--gb-border)]">
              <h2 className="font-display text-sm font-bold text-[var(--gb-fg0)]">
                level_generator.py · Active Execution Trace
              </h2>
              <span className="text-xs font-mono text-[var(--gb-yellow)]">
                Artifacts: {artifactCount} · Monsters: {enemyCount}
              </span>
            </div>

            <div className="space-y-3">
              {levelCodeBlocks.map((block, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-[var(--gb-yellow)] bg-[var(--gb-bg0)] shadow-md ring-1 ring-[var(--gb-yellow)]/30 overflow-hidden"
                >
                  <div className="px-4 py-2.5 flex items-center justify-between text-xs font-mono font-bold bg-[var(--gb-yellow)]/15 text-[var(--gb-yellow)] border-b border-[var(--gb-yellow)]/30">
                    <span>{block.title}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-[var(--gb-yellow)] text-[var(--gb-bg0)] font-bold animate-pulse">
                      ACTIVE
                    </span>
                  </div>
                  <div className="p-3">
                    <CodeViewer code={block.code} fileName="src/student/level_generator.py" highlightSymbols={{}} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Live Level Visualizer */}
          <div className="xl:col-span-5 space-y-5 sticky top-20">
            <div className="p-5 rounded-lg border border-[var(--gb-border)] bg-[var(--gb-bg0)] space-y-4">
              <h3 className="font-display text-sm font-bold text-[var(--gb-fg0)] flex items-center gap-2">
                <Sliders size={15} className="text-[var(--gb-yellow)]" />
                <span>Live Level Entity Placement Simulator</span>
              </h3>

              <div className="space-y-3 text-xs font-mono">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-[var(--gb-fg3)]">Artifacts: {artifactCount}</span>
                    <input
                      type="range"
                      min="0"
                      max="3"
                      value={artifactCount}
                      onChange={(e) => setArtifactCount(Number(e.target.value))}
                      className="w-full accent-[var(--gb-aqua)] cursor-pointer mt-1"
                    />
                  </div>
                  <div>
                    <span className="text-[var(--gb-fg3)]">Monsters: {enemyCount}</span>
                    <input
                      type="range"
                      min="0"
                      max="3"
                      value={enemyCount}
                      onChange={(e) => setEnemyCount(Number(e.target.value))}
                      className="w-full accent-[var(--gb-red)] cursor-pointer mt-1"
                    />
                  </div>
                </div>

                <div>
                  <span className="text-[var(--gb-fg3)]">Seed: {seed}</span>
                  <div className="flex items-center gap-2 mt-1">
                    <input
                      type="number"
                      value={seed}
                      onChange={(e) => setSeed(Number(e.target.value))}
                      className="w-full px-2.5 py-1 rounded bg-[var(--gb-bg-hard)] border border-[var(--gb-border)] text-[var(--gb-fg0)]"
                    />
                    <button
                      type="button"
                      onClick={() => setSeed(Math.floor(Math.random() * 1000))}
                      className="px-3 py-1 rounded bg-[var(--gb-bg1)] border border-[var(--gb-border)] text-[var(--gb-yellow)] cursor-pointer whitespace-nowrap"
                    >
                      New Seed
                    </button>
                  </div>
                </div>
              </div>

              {/* Visual Grid Render with Start, Exit, Gems, Monsters */}
              <div className="p-4 rounded-md border border-[var(--gb-border)] bg-[var(--gb-bg-hard)] flex flex-col items-center justify-center space-y-3">
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: `repeat(${columns}, 44px)`,
                    gap: '6px',
                  }}
                >
                  {terrainResult.grid.map((rowArr, r) =>
                    rowArr.map((cellChar, c) => {
                      const isStart = levelResult.start[0] === r && levelResult.start[1] === c;
                      const isExit = levelResult.exit[0] === r && levelResult.exit[1] === c;
                      const art = levelResult.artifacts.find((a) => a.pos[0] === r && a.pos[1] === c);
                      const enm = levelResult.enemies.find((e) => e.pos[0] === r && e.pos[1] === c);
                      const isWall = cellChar === '#';

                      return (
                        <div
                          key={`${r}-${c}`}
                          className={`w-11 h-11 rounded flex items-center justify-center font-mono text-[10px] font-bold ${
                            isWall
                              ? 'bg-[var(--gb-bg2)] text-[var(--gb-fg4)] border border-[var(--gb-border)]'
                              : isStart
                              ? 'bg-[var(--gb-blue)]/20 border border-[var(--gb-blue)] text-[var(--gb-blue)]'
                              : isExit
                              ? 'bg-[var(--gb-green)]/20 border border-[var(--gb-green)] text-[var(--gb-green)]'
                              : art
                              ? 'bg-[var(--gb-aqua)]/20 border border-[var(--gb-aqua)] text-[var(--gb-aqua)]'
                              : enm
                              ? 'bg-[var(--gb-red)]/20 border border-[var(--gb-red)] text-[var(--gb-red)]'
                              : 'bg-[var(--gb-bg-hard)] border border-[var(--gb-border)] text-[var(--gb-fg4)]'
                          }`}
                        >
                          {isWall ? '#' : isStart ? 'START' : isExit ? 'EXIT' : art ? '💎' : enm ? '⚔️' : '.'}
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="text-[11px] font-mono text-[var(--gb-fg3)] space-y-0.5 text-center">
                  <div>Start Position: <strong className="text-[var(--gb-blue)]">({levelResult.start[0]}, {levelResult.start[1]})</strong></div>
                  <div>Exit Position: <strong className="text-[var(--gb-green)]">({levelResult.exit[0]}, {levelResult.exit[1]})</strong></div>
                  <div>Placed Artifacts: <strong className="text-[var(--gb-aqua)]">{levelResult.artifacts.length}</strong></div>
                  <div>Placed Monsters: <strong className="text-[var(--gb-red)]">{levelResult.enemies.length}</strong></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
