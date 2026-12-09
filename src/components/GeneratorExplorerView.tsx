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

    // Branch check for degree >= 3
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

  return (
    <div className="max-w-[1440px] mx-auto p-6 space-y-6">
      {/* Top Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[var(--gb-border)]">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-[var(--gb-aqua)] mb-1">
            <Code2 size={14} aria-hidden="true" />
            <span>Dedicated Code Deep Dive · Terrain &amp; Level Generators</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-[var(--gb-fg0)]">
            Complete Code &amp; Visual Inspector
          </h1>
          <p className="mt-1 text-sm text-[var(--gb-fg3)] max-w-3xl">
            Explore every line of Python code for <code className="text-[var(--gb-yellow)]">terrain_generator.py</code> and <code className="text-[var(--gb-yellow)]">level_generator.py</code> paired with live visual state simulation.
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

      {/* Tab 1: Terrain Generator Deep Dive */}
      {activeTab === 'terrain' && (
        <div className="space-y-6">
          {/* Explanation Banner */}
          <div className="p-5 rounded-lg border border-[var(--gb-border)] bg-[var(--gb-bg0)] space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[var(--gb-green)]" />
                <h2 className="font-display text-base font-bold text-[var(--gb-fg0)]">
                  src/student/terrain_generator.py · Complete Code &amp; Function Breakdown
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onInspectInGraph('student-terrain')}
                className="text-xs font-mono text-[var(--gb-yellow)] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Inspect in Graph</span>
                <ExternalLink size={11} />
              </button>
            </div>
            <p className="text-xs text-[var(--gb-fg2)] leading-relaxed">
              This module defines <code className="text-[var(--gb-yellow)]">TerrainGenerator</code>. It accepts a <code className="text-[var(--gb-fg0)]">TerrainGenerationSpec</code> and a <code className="text-[var(--gb-fg0)]">seed</code>, initializing a local <code className="text-[var(--gb-fg0)]">random.Random(seed)</code> instance so generation remains 100% deterministic without mutating global state.
            </p>
          </div>

          {/* Side-by-Side: Code on Left, Live Visual Simulator on Right */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Left: Complete Code */}
            <div className="xl:col-span-7 space-y-4">
              <div className="p-4 rounded-lg border border-[var(--gb-border)] bg-[var(--gb-bg0)] space-y-3">
                <h3 className="font-display text-sm font-bold text-[var(--gb-fg0)]">
                  Full Source Code (terrain_generator.py)
                </h3>
                <CodeViewer
                  code={`import random
from src.api import Terrain, TerrainGenerationSpec, TerrainTopology

class TerrainGenerator:
    """Keep state local; identical inputs must also agree across fresh instances."""

    def __init__(self) -> None:
        self._last_seed = None
        self._last_spec = None
        self._generated = 0

    @staticmethod
    def _neighbors(row, column):
        return ((row - 1, column), (row + 1, column),
                (row, column - 1), (row, column + 1))

    def _straight_path(self, rng, rows, columns, target):
        if columns >= target:
            row = rng.randrange(rows)
            start_column = rng.randrange(0, columns - target + 1)
            return {(row, column) for column in range(start_column, start_column + target)}
        column = rng.randrange(columns)
        start_row = rng.randrange(0, rows - target + 1)
        return {(row, column) for row in range(start_row, start_row + target)}

    def _bent_path(self, rng, rows, columns, target):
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
        return self._straight_path(rng, rows, columns, target)

    def _grow_tree(self, rng, rows, columns, target, acyclic=False):
        start = (rng.randrange(rows), rng.randrange(columns))
        opened = {start}
        frontier = [neighbor for neighbor in self._neighbors(*start)
                    if 0 <= neighbor[0] < rows and 0 <= neighbor[1] < columns]
        while len(opened) < target and frontier:
            index = rng.randrange(len(frontier))
            cell = frontier.pop(index)
            connections = [neighbor for neighbor in self._neighbors(*cell)
                           if neighbor in opened]
            if acyclic and len(connections) != 1:
                continue
            if not connections:
                continue
            opened.add(cell)
            for neighbor in self._neighbors(*cell):
                if (0 <= neighbor[0] < rows and 0 <= neighbor[1] < columns
                        and neighbor not in opened and neighbor not in frontier):
                    frontier.append(neighbor)
        return opened

    @staticmethod
    def _has_branch(opened):
        for row, column in opened:
            degree = sum((neighbor in opened) for neighbor in (
                (row - 1, column), (row + 1, column), (row, column - 1), (row, column + 1)
            ))
            if degree >= 3:
                return True
        return False

    def generate_terrain(self, specification: TerrainGenerationSpec, seed: int) -> Terrain:
        rng = random.Random(seed)
        rows, columns = specification.rows, specification.columns
        low, high = specification.min_open_tiles, specification.max_open_tiles
        max_cells = rows * columns
        target = min(high, max_cells) if low <= high else min(low, max_cells)
        if low != high:
            target = rng.randint(low, min(high, max_cells))
        topology = specification.topology
        if topology is TerrainTopology.STRAIGHT_PATH:
            opened = self._straight_path(rng, rows, columns, target)
        elif topology is TerrainTopology.BENT_PATH:
            opened = self._bent_path(rng, rows, columns, target)
        elif topology is TerrainTopology.BRANCHING_TREE:
            attempts = max(specification.max_attempts * 4, 8)
            opened = self._grow_tree(rng, rows, columns, target, acyclic=True)
            for _ in range(attempts):
                if len(opened) == target and self._has_branch(opened):
                    break
                opened = self._grow_tree(rng, rows, columns, target, acyclic=True)
        else:
            opened = self._grow_tree(rng, rows, columns, target)
        grid = [['#'] * columns for _ in range(rows)]
        for row, column in opened:
            grid[row][column] = '.'
        return Terrain(terrain_rows=tuple(''.join(entry) for entry in grid))`}
                  fileName="src/student/terrain_generator.py"
                  highlightSymbols={{}}
                />
              </div>
            </div>

            {/* Right: Live Visual Simulator for Terrain */}
            <div className="xl:col-span-5 space-y-5 sticky top-20">
              <div className="p-5 rounded-lg border border-[var(--gb-border)] bg-[var(--gb-bg0)] space-y-4">
                <h3 className="font-display text-sm font-bold text-[var(--gb-fg0)] flex items-center gap-2">
                  <Sliders size={15} className="text-[var(--gb-green)]" />
                  <span>Live Terrain Code Execution Playground</span>
                </h3>

                <div className="space-y-3 text-xs font-mono">
                  <div>
                    <label className="text-[var(--gb-fg3)] block mb-1">Topology</label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(['BRANCHING_TREE', 'STRAIGHT_PATH', 'BENT_PATH', 'GENERAL'] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setTopology(t)}
                          className={`px-2.5 py-1.5 text-[11px] font-semibold rounded border text-left cursor-pointer ${
                            topology === t
                              ? 'bg-[var(--gb-bg1)] border-[var(--gb-green)] text-[var(--gb-fg0)]'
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
        </div>
      )}

      {/* Tab 2: Level Generator Deep Dive */}
      {activeTab === 'level' && (
        <div className="space-y-6">
          {/* Explanation Banner */}
          <div className="p-5 rounded-lg border border-[var(--gb-border)] bg-[var(--gb-bg0)] space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[var(--gb-yellow)]" />
                <h2 className="font-display text-base font-bold text-[var(--gb-fg0)]">
                  src/student/level_generator.py · Complete Code &amp; Function Breakdown
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onInspectInGraph('student-level')}
                className="text-xs font-mono text-[var(--gb-yellow)] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Inspect in Graph</span>
                <ExternalLink size={11} />
              </button>
            </div>
            <p className="text-xs text-[var(--gb-fg2)] leading-relaxed">
              This module defines <code className="text-[var(--gb-yellow)]">LevelGenerator</code>. It takes an injected <code className="text-[var(--gb-fg0)]">TerrainGeneratorContract</code> in its constructor, calls <code className="text-[var(--gb-fg0)]">generate_terrain()</code>, picks degree-1 endpoints, and scatters non-overlapping artifacts and enemies.
            </p>
          </div>

          {/* Side-by-Side: Code on Left, Live Level Visualizer on Right */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Left: Complete Code */}
            <div className="xl:col-span-7 space-y-4">
              <div className="p-4 rounded-lg border border-[var(--gb-border)] bg-[var(--gb-bg0)] space-y-3">
                <h3 className="font-display text-sm font-bold text-[var(--gb-fg0)]">
                  Full Source Code (level_generator.py)
                </h3>
                <CodeViewer
                  code={`import random
from src.api import (
    ArtifactDefinition, CharacterDefinition, EnemyDefinition, LevelDefinition,
    LevelSpecification, Position, TerrainGeneratorContract, TerrainTopology,
)

class LevelGenerator:
    """Use the supplied TerrainGeneratorContract; do not instantiate a replacement."""

    def __init__(self, terrain_generator: TerrainGeneratorContract) -> None:
        self._generator = terrain_generator

    def _open_tiles(self, terrain):
        return [
            (row, column)
            for row in range(terrain.rows)
            for column in range(terrain.columns)
            if terrain.is_traversable(Position(row, column))
        ]

    def _degree_one(self, terrain, open_tiles):
        result = []
        for row, column in open_tiles:
            degree = sum(
                (row + dr, column + dc) in open_tiles
                for dr, dc in ((0, 1), (0, -1), (1, 0), (-1, 0))
            )
            if degree == 1:
                result.append((row, column))
        return result

    def _pick_endpoints(self, rng, specification, terrain, open_tiles):
        topology = specification.terrain_spec.topology
        if topology in (TerrainTopology.STRAIGHT_PATH, TerrainTopology.BENT_PATH):
            ends = self._degree_one(terrain, open_tiles)
            if len(ends) >= 2:
                return Position(*ends[0]), Position(*ends[1])
        start = Position(*open_tiles[0])
        low, high = specification.min_route_moves, specification.max_route_moves
        for row, column in open_tiles[1:]:
            candidate = Position(row, column)
            if low <= candidate.manhattan_distance(start) <= high:
                return start, candidate
        return start, Position(*open_tiles[-1])

    def _place_entities(self, rng, specification, open_tiles, start, exit_pos):
        start_pair = (start.row, start.column)
        exit_pair = (exit_pos.row, exit_pos.column)
        artifact_blocked = set()
        enemy_blocked = {start_pair}
        if not specification.allow_entities_on_endpoints:
            artifact_blocked |= {start_pair, exit_pair}
            enemy_blocked.add(exit_pair)
        artifact_pool = [tile for tile in open_tiles if tile not in artifact_blocked]
        enemy_pool = [tile for tile in open_tiles if tile not in enemy_blocked]
        rng.shuffle(artifact_pool)
        rng.shuffle(enemy_pool)
        used = set()
        artifacts = []
        for index in range(specification.artifact_count):
            if not artifact_pool:
                break
            tile = artifact_pool.pop()
            if not specification.allow_entity_overlap:
                while tile in used and artifact_pool:
                    tile = artifact_pool.pop()
                if tile in used:
                    break
            used.add(tile)
            value = rng.randint(specification.artifact_value_min, specification.artifact_value_max)
            artifacts.append(ArtifactDefinition(f"ART-{index + 1}", Position(*tile), value))
        enemies = []
        for index in range(specification.enemy_count):
            if not enemy_pool:
                break
            tile = enemy_pool.pop()
            if not specification.allow_entity_overlap:
                while tile in used and enemy_pool:
                    tile = enemy_pool.pop()
                if tile in used:
                    break
            used.add(tile)
            penalty = rng.randint(specification.enemy_penalty_min, specification.enemy_penalty_max)
            enemies.append(EnemyDefinition(f"ENM-{index + 1}", Position(*tile), penalty))
        return tuple(artifacts), tuple(enemies)

    def generate_level(self, specification: LevelSpecification, seed: int) -> LevelDefinition:
        rng = random.Random(seed)
        terrain = self._generator.generate_terrain(specification.terrain_spec, seed)
        open_tiles = self._open_tiles(terrain)
        start, exit_pos = self._pick_endpoints(rng, specification, terrain, open_tiles)
        artifacts, enemies = self._place_entities(rng, specification, open_tiles, start, exit_pos)
        return LevelDefinition(
            level_id=specification.level_id,
            profile_id=specification.profile_id,
            seed=seed,
            terrain=terrain,
            start=start,
            exit=exit_pos,
            character=CharacterDefinition(specification.agent_id),
            artifacts=artifacts,
            enemies=enemies,
        )`}
                  fileName="src/student/level_generator.py"
                  highlightSymbols={{}}
                />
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
        </div>
      )}
    </div>
  );
}
