import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Code2,
  Cpu,
  ExternalLink,
  Flame,
  Gem,
  Layers,
  Map as MapIcon,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Swords,
  User,
  Workflow,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CodeViewer } from './CodeViewer';
import { PlainEnglishGuide } from './PlainEnglishGuide';

interface LevelData {
  id: string;
  name: string;
  topology: string;
  par: number;
  rows: string[];
  start: [number, number];
  exit: [number, number];
  artifacts: { id: string; pos: [number, number]; value: number }[];
  enemies: { id: string; pos: [number, number]; penalty: number }[];
  patrols?: { id: string; positions: [number, number][]; phase: number }[];
  tip: string;
}

const GAME_LEVELS: LevelData[] = [
  {
    id: 'lvl-1',
    name: '1. Straight Corridor',
    topology: 'STRAIGHT_PATH',
    par: -5,
    rows: ['.....'],
    start: [0, 0],
    exit: [0, 4],
    artifacts: [],
    enemies: [],
    tip: 'Step to the exit tile (0,4) and submit EXIT. Arriving alone does not finish the run.',
  },
  {
    id: 'lvl-2',
    name: '2. Artifact Collection',
    topology: 'STRAIGHT_PATH',
    par: 14,
    rows: ['.....'],
    start: [0, 0],
    exit: [0, 4],
    artifacts: [{ id: 'ART-1', pos: [0, 2], value: 20 }],
    enemies: [],
    tip: 'Step directly onto the ◆ tile and call COLLECT. Once collected, proceed to the exit.',
  },
  {
    id: 'lvl-3',
    name: '3. Static Enemy Blocker',
    topology: 'STRAIGHT_PATH',
    par: -12,
    rows: ['.....'],
    start: [0, 0],
    exit: [0, 4],
    artifacts: [],
    enemies: [{ id: 'ENM-1', pos: [0, 2], penalty: 6 }],
    tip: 'Stand adjacent to the ⚔ hazard and call ENGAGE to clear it before walking through.',
  },
  {
    id: 'lvl-4',
    name: '4. Bent Path L-Turn',
    topology: 'BENT_PATH',
    par: 4,
    rows: ['....', '###.'],
    start: [0, 0],
    exit: [1, 3],
    artifacts: [{ id: 'ART-1', pos: [0, 1], value: 15 }],
    enemies: [{ id: 'ENM-1', pos: [0, 2], penalty: 4 }],
    tip: 'Collect at (0,1), ENGAGE from (0,1), step through (0,2) to (0,3), and turn south to (1,3).',
  },
  {
    id: 'lvl-5',
    name: '5. Branching Tree Fork',
    topology: 'BRANCHING_TREE',
    par: 6,
    rows: ['.###.', '.....', '..#.#'],
    start: [0, 0],
    exit: [2, 1],
    artifacts: [{ id: 'ART-1', pos: [0, 4], value: 25 }],
    enemies: [{ id: 'ENM-1', pos: [1, 3], penalty: 5 }],
    tip: 'Degree >= 3 junction at (1,0) and (1,2) forks between artifact spur and exit corridor.',
  },
  {
    id: 'lvl-6',
    name: '6. Moving Patrol Timing',
    topology: 'GENERAL',
    par: 5,
    rows: ['......', '..##..', '......'],
    start: [0, 0],
    exit: [2, 5],
    artifacts: [{ id: 'ART-1', pos: [2, 0], value: 22 }],
    enemies: [{ id: 'ENM-PATROL', pos: [0, 3], penalty: 8 }],
    patrols: [
      {
        id: 'ENM-PATROL',
        positions: [
          [0, 3],
          [1, 3],
          [2, 3],
          [1, 3],
        ],
        phase: 0,
      },
    ],
    tip: 'Moving patrols cannot be engaged. Time your steps using WAIT or alternate detours.',
  },
];

type ActionType =
  | 'MOVE_NORTH'
  | 'MOVE_SOUTH'
  | 'MOVE_WEST'
  | 'MOVE_EAST'
  | 'COLLECT'
  | 'ENGAGE'
  | 'WAIT'
  | 'EXIT'
  | 'INIT_LEVEL';

export interface ComponentTrace {
  id: string;
  name: string;
  file: string;
  owner: string;
  role: string;
  activeSnippet: string;
  symbol: string;
  invariant: string;
  graphNodeId: string;
  accent: 'green' | 'yellow' | 'aqua' | 'blue' | 'red' | 'orange' | 'purple';
}

interface StepLog {
  turn: number;
  action: ActionType;
  pos: [number, number];
  pointsDelta: number;
  message: string;
  ok: boolean;
  activeComponents: ComponentTrace[];
}

interface GameSimulationViewProps {
  onInspectInGraph: (nodeId: string) => void;
}

export function GameSimulationView({ onInspectInGraph }: GameSimulationViewProps) {
  const [levelIndex, setLevelIndex] = useState(0);
  const level = GAME_LEVELS[levelIndex];

  const [playerPos, setPlayerPos] = useState<[number, number]>(level.start);
  const [collectedArtifacts, setCollectedArtifacts] = useState<Record<string, number>>({});
  const [defeatedEnemies, setDefeatedEnemies] = useState<Record<string, number>>({});
  const [turn, setTurn] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [feedback, setFeedback] = useState<{ msg: string; ok: boolean }>({
    msg: `Level ready: ${level.name}. Use manual action buttons or run Auto AI Solver.`,
    ok: true,
  });

  const [logs, setLogs] = useState<StepLog[]>([]);
  const [selectedComponentId, setSelectedComponentId] = useState<string>('student-controller');
  const [viewMode, setViewMode] = useState<'story' | 'code'>('story');
  const [autoPlaying, setAutoPlaying] = useState(false);
  const autoPlayTimer = useRef<number | null>(null);

  // Compute generation trace for all 6 components
  const getLevelInitTrace = useCallback((lvl: LevelData): ComponentTrace[] => {
    return [
      {
        id: 'student-terrain',
        name: 'terrain_generator.py',
        file: 'src/student/terrain_generator.py',
        owner: 'Module Alpha',
        role: 'Carves ASCII Floor Grid',
        symbol: 'TerrainGenerator.generate_terrain',
        graphNodeId: 'student-terrain',
        accent: 'green',
        invariant: 'Generates deterministic rectangular rows (# walls, . floor) matching TerrainGenerationSpec.',
        activeSnippet: `def generate_terrain(self, specification: TerrainGenerationSpec, seed: int) -> Terrain:
    rng = random.Random(seed)
    # Generates topology: ${lvl.topology}
    ${
      lvl.topology === 'BRANCHING_TREE'
        ? `opened = self._grow_tree(rng, rows, columns, target, acyclic=True)\nif self._has_branch(opened):\n    break # degree >= 3 junction`
        : lvl.topology === 'BENT_PATH'
        ? `opened = self._bent_path(rng, rows, columns, target)`
        : `opened = self._straight_path(rng, rows, columns, target)`
    }
    return Terrain(terrain_rows=tuple(''.join(row) for row in grid))`,
      },
      {
        id: 'student-level',
        name: 'level_generator.py',
        file: 'src/student/level_generator.py',
        owner: 'Module Beta',
        role: 'Picks Endpoints & Places Entities',
        symbol: 'LevelGenerator.generate_level',
        graphNodeId: 'student-level',
        accent: 'yellow',
        invariant: 'Uses injected TerrainGeneratorContract; locates degree-1 start/exit and non-overlapping entities.',
        activeSnippet: `def generate_level(self, specification: LevelSpecification, seed: int) -> LevelDefinition:
    terrain = self._generator.generate_terrain(specification.terrain_spec, seed)
    open_tiles = self._open_tiles(terrain)
    start, exit_pos = self._pick_endpoints(rng, specification, terrain, open_tiles)
    artifacts, enemies = self._place_entities(rng, specification, open_tiles, start, exit_pos)
    return LevelDefinition(level_id="${lvl.id}", terrain=terrain, start=start, exit=exit_pos, ...)`,
      },
      {
        id: 'student-character',
        name: 'character.py',
        file: 'src/student/character.py',
        owner: 'Module Gamma',
        role: 'Player Identity Wrapper',
        symbol: 'Character(agent_id)',
        graphNodeId: 'student-character',
        accent: 'aqua',
        invariant: 'Validates non-empty trimmed agent_id up-front using CharacterDefinition.',
        activeSnippet: `class Character:
    def __init__(self, agent_id: str) -> None:
        self._definition = CharacterDefinition(agent_id)
        self._agent_id = self._definition.agent_id
    @property
    def agent_id(self) -> str:
        return self._agent_id`,
      },
      {
        id: 'student-artifact',
        name: 'artifact.py',
        file: 'src/student/artifact.py',
        owner: 'Module Delta',
        role: 'Artifact Entity Instances',
        symbol: 'Artifact(artifact_id, pos, value)',
        graphNodeId: 'student-artifact',
        accent: 'blue',
        invariant: 'Constructs read-only collectible gems; validated via ArtifactDefinition.',
        activeSnippet: `class Artifact:
    def __init__(self, artifact_id: str, position: Position, value: int) -> None:
        definition = ArtifactDefinition(artifact_id, position, value)
        self._artifact_id = definition.artifact_id
        self._position = definition.position
        self._value = definition.value`,
      },
      {
        id: 'student-enemy',
        name: 'enemy.py',
        file: 'src/student/enemy.py',
        owner: 'Module Delta',
        role: 'Hazard Entity Instances',
        symbol: 'Enemy(enemy_id, pos, penalty)',
        graphNodeId: 'student-enemy',
        accent: 'red',
        invariant: 'Constructs read-only hazard entities; validated via EnemyDefinition.',
        activeSnippet: `class Enemy:
    def __init__(self, enemy_id: str, position: Position, encounter_penalty: int) -> None:
        definition = EnemyDefinition(enemy_id, position, encounter_penalty)
        self._enemy_id = definition.enemy_id
        self._position = definition.position
        self._encounter_penalty = definition.encounter_penalty`,
      },
      {
        id: 'student-controller',
        name: 'controller.py',
        file: 'src/student/controller.py',
        owner: 'Module Epsilon',
        role: 'Dijkstra Solver Initialization',
        symbol: 'AgentController.__init__',
        graphNodeId: 'student-controller',
        accent: 'orange',
        invariant: 'Constructed fresh for each run with reset turn_count = 0.',
        activeSnippet: `class AgentController:
    def __init__(self) -> None:
        self.turn_count = 0
        # Solver plans against future patrol positions and static enemy locations`,
      },
      {
        id: 'api-adapters',
        name: '_adapters.py',
        file: 'src/api/_adapters.py',
        owner: 'Instructor API',
        role: 'Capture-Once Detachment',
        symbol: 'to_character_definition & to_artifact_definition',
        graphNodeId: 'api-adapters',
        accent: 'aqua',
        invariant: 'Reads getters exactly once, verifies _exact(Position), and detaches canonical objects.',
        activeSnippet: `def to_character_definition(source: CharacterContract) -> CharacterDefinition:
    captured = source.agent_id
    return CharacterDefinition(captured)`,
      },
      {
        id: 'api-values',
        name: '_values.py',
        file: 'src/api/_values.py',
        owner: 'Instructor API',
        role: 'Canonical LevelDefinition',
        symbol: 'LevelDefinition.__post_init__',
        graphNodeId: 'api-values',
        accent: 'blue',
        invariant: 'Frozen dataclass validates rectangular terrain, non-negative coordinates, and sorts entities.',
        activeSnippet: `@dataclass(frozen=True, slots=True, kw_only=True)
class LevelDefinition:
    level_id: str
    terrain: Terrain
    start: Position
    exit: Position
    character: CharacterDefinition
    artifacts: tuple[ArtifactDefinition, ...]
    enemies: tuple[EnemyDefinition, ...]`,
      },
    ];
  }, []);

  const resetLevel = useCallback(
    (lvl: LevelData) => {
      setPlayerPos(lvl.start);
      setCollectedArtifacts({});
      setDefeatedEnemies({});
      setTurn(0);
      setIsFinished(false);
      setAutoPlaying(false);
      if (autoPlayTimer.current) window.clearInterval(autoPlayTimer.current);

      const initTrace = getLevelInitTrace(lvl);
      setLogs([
        {
          turn: 0,
          action: 'INIT_LEVEL',
          pos: lvl.start,
          pointsDelta: 0,
          message: `Level initialized: ${lvl.name}. All 6 student modules assembled!`,
          ok: true,
          activeComponents: initTrace,
        },
      ]);
      setSelectedComponentId('student-terrain');
      setFeedback({
        msg: `Level ready: ${lvl.name}. ${lvl.tip}`,
        ok: true,
      });
    },
    [getLevelInitTrace]
  );

  const handleSelectLevel = (idx: number) => {
    setLevelIndex(idx);
    resetLevel(GAME_LEVELS[idx]);
  };

  const getPatrolPosAtTurn = useCallback(
    (t: number): [number, number] | null => {
      if (!level.patrols || level.patrols.length === 0) return null;
      const p = level.patrols[0];
      const idx = (p.phase + t) % p.positions.length;
      return p.positions[idx];
    },
    [level]
  );

  const isWall = useCallback(
    (r: number, c: number) => {
      if (r < 0 || r >= level.rows.length || c < 0 || c >= level.rows[0].length) return true;
      return level.rows[r][c] === '#';
    },
    [level]
  );

  const artifactAt = useCallback(
    (r: number, c: number) => {
      const art = level.artifacts.find((a) => a.pos[0] === r && a.pos[1] === c);
      if (!art || collectedArtifacts[art.id] !== undefined) return null;
      return art;
    },
    [level, collectedArtifacts]
  );

  const enemyAt = useCallback(
    (r: number, c: number) => {
      const enm = level.enemies.find((e) => e.pos[0] === r && e.pos[1] === c);
      if (!enm || defeatedEnemies[enm.id] !== undefined) return null;
      return enm;
    },
    [level, defeatedEnemies]
  );

  const isAdjacent = (r1: number, c1: number, r2: number, c2: number) => {
    return Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1;
  };

  // Execute one action according to exact runtime rules, capturing multi-component trace
  const executeAction = useCallback(
    (action: ActionType): boolean => {
      if (isFinished) return false;

      const [r, c] = playerPos;
      const nextTurn = turn + 1;
      const patrolNow = getPatrolPosAtTurn(turn);
      const patrolNext = getPatrolPosAtTurn(nextTurn);

      let nextPos: [number, number] = [r, c];
      let ok = false;
      let msg = '';
      let pointsDelta = -1; // 1 action cost
      const activeComponents: ComponentTrace[] = [];

      const DIRS: Record<string, [number, number]> = {
        MOVE_NORTH: [-1, 0],
        MOVE_SOUTH: [1, 0],
        MOVE_WEST: [0, -1],
        MOVE_EAST: [0, 1],
      };

      if (DIRS[action]) {
        const [dr, dc] = DIRS[action];
        const nr = r + dr;
        const nc = c + dc;
        const hitsPatrol = patrolNext && patrolNext[0] === nr && patrolNext[1] === nc;
        const hitsStaticEnemy =
          enemyAt(nr, nc) && (!level.patrols || level.patrols[0]?.id !== enemyAt(nr, nc)?.id);

        if (isWall(nr, nc)) {
          msg = `Illegal move: ${action} targets wall or out-of-bounds at (${nr},${nc}).`;
          activeComponents.push(
            {
              id: 'student-terrain',
              name: 'terrain_generator.py',
              file: 'src/student/terrain_generator.py',
              owner: 'Module Alpha',
              role: 'Boundary Wall Check',
              symbol: 'Terrain.is_traversable',
              graphNodeId: 'student-terrain',
              accent: 'green',
              invariant: 'Grid bounds violation or wall ("#") cell.',
              activeSnippet: `# Evaluated: (${nr}, ${nc}) is '#' or outside grid bounds\nreturn self.is_in_bounds(position) and self.terrain_rows[position.row][position.column] == "."`,
            },
            {
              id: 'student-controller',
              name: 'controller.py',
              file: 'src/student/controller.py',
              owner: 'Module Epsilon',
              role: 'Action Rejection',
              symbol: 'AgentController.choose_action',
              graphNodeId: 'student-controller',
              accent: 'orange',
              invariant: 'Controller must not emit moves targeting walls.',
              activeSnippet: `if not state.level.terrain.is_traversable(step):\n    continue # Pruned branch`,
            }
          );
        } else if (hitsPatrol) {
          msg = `Collision: Moving patrol arrives at (${nr},${nc}) on turn ${nextTurn}.`;
          activeComponents.push(
            {
              id: 'student-controller',
              name: 'controller.py',
              file: 'src/student/controller.py',
              owner: 'Module Epsilon',
              role: 'Patrol Clock Check',
              symbol: 'AgentController._patrol_cells',
              graphNodeId: 'student-controller',
              accent: 'orange',
              invariant: 'Target coordinate intersects patrol position at turn + 1.',
              activeSnippet: `patrol_next = self._patrol_cells(state, turn + 1)\nif step in patrol_now or step in patrol_next:\n    continue # Blocked: patrol approaching`,
            },
            {
              id: 'student-enemy',
              name: 'enemy.py',
              file: 'src/student/enemy.py',
              owner: 'Module Delta',
              role: 'Moving Patrol Schedule',
              symbol: 'PatrolDefinition',
              graphNodeId: 'student-enemy',
              accent: 'red',
              invariant: 'Moving patrols cannot be engaged; agent must wait or reroute.',
              activeSnippet: `# Patrol schedule phase advances: (phase + 1) % len(positions)\nphase = (patrol.initial_phase + turn) % len(patrol.positions)`,
            }
          );
        } else if (hitsStaticEnemy) {
          msg = `Illegal move: Undefeated enemy blocks (${nr},${nc}). ENGAGE from beside it first.`;
          activeComponents.push(
            {
              id: 'student-enemy',
              name: 'enemy.py',
              file: 'src/student/enemy.py',
              owner: 'Module Delta',
              role: 'Static Enemy Hazard',
              symbol: 'EnemyDefinition',
              graphNodeId: 'student-enemy',
              accent: 'red',
              invariant: 'Enemy tile cannot be traversed until defeated via ENGAGE.',
              activeSnippet: `# Undefeated enemy stands at (${nr}, ${nc})\n# Must call ENGAGE from adjacent tile first!`,
            },
            {
              id: 'student-controller',
              name: 'controller.py',
              file: 'src/student/controller.py',
              owner: 'Module Epsilon',
              role: 'Movement Guard',
              symbol: 'AgentController._static_enemies',
              graphNodeId: 'student-controller',
              accent: 'orange',
              invariant: 'Filters undefeated static enemies from traversable move targets.',
              activeSnippet: `if any(enemy.enemy_id not in defeated and enemy.position == step for enemy in static_enemies):\n    continue # Must ENGAGE before traversing`,
            }
          );
        } else {
          ok = true;
          nextPos = [nr, nc];
          msg = `${action} ➔ (${nr}, ${nc}) accepted.`;
          activeComponents.push(
            {
              id: 'student-controller',
              name: 'controller.py',
              file: 'src/student/controller.py',
              owner: 'Module Epsilon',
              role: 'Emits Movement Action',
              symbol: 'AgentController.choose_action',
              graphNodeId: 'student-controller',
              accent: 'orange',
              invariant: 'Selects optimal next step from Dijkstra shortest path.',
              activeSnippet: `node = (step, turn + 1, defeated)\nprevious[node] = (current, action_type, None)\nreturn WorldAction(action_type=WorldActionType.${action})`,
            },
            {
              id: 'student-terrain',
              name: 'terrain_generator.py',
              file: 'src/student/terrain_generator.py',
              owner: 'Module Alpha',
              role: 'Validates Floor Cell',
              symbol: 'Terrain.is_traversable',
              graphNodeId: 'student-terrain',
              accent: 'green',
              invariant: 'Target coordinate (${nr}, ${nc}) verified as floor (".")',
              activeSnippet: `def is_traversable(self, position: Position) -> bool:\n    return self.is_in_bounds(position) and self.terrain_rows[position.row][position.column] == "."`,
            },
            {
              id: 'api-values',
              name: '_values.py',
              file: 'src/api/_values.py',
              owner: 'Instructor API',
              role: 'Updates WorldSnapshot',
              symbol: 'WorldSnapshot',
              graphNodeId: 'api-values',
              accent: 'blue',
              invariant: 'Frozen snapshot advances turn count to ${nextTurn} and updates agent_position.',
              activeSnippet: `WorldSnapshot(\n    agent_position=Position(row=${nr}, column=${nc}),\n    turn=${nextTurn},\n    ...\n)`,
            }
          );
        }
      } else if (action === 'COLLECT') {
        const art = artifactAt(r, c);
        if (!art) {
          msg = `COLLECT rejected: No uncollected artifact at (${r},${c}). Move onto ◆ first.`;
          activeComponents.push({
            id: 'student-artifact',
            name: 'artifact.py',
            file: 'src/student/artifact.py',
            owner: 'Module Delta',
            role: 'Artifact Contract Check',
            symbol: 'ArtifactContract',
            graphNodeId: 'student-artifact',
            accent: 'blue',
            invariant: 'No uncollected artifact exists at agent coordinate.',
            activeSnippet: `# Rejection: Tile (${r}, ${c}) has no uncollected artifact`,
          });
        } else {
          ok = true;
          setCollectedArtifacts((prev) => ({ ...prev, [art.id]: art.value }));
          pointsDelta += art.value;
          msg = `COLLECT accepted: Artifact ${art.id} collected! +${art.value} pts.`;
          activeComponents.push(
            {
              id: 'student-controller',
              name: 'controller.py',
              file: 'src/student/controller.py',
              owner: 'Module Epsilon',
              role: 'Emits Collect Action',
              symbol: 'AgentController.choose_action (COLLECT)',
              graphNodeId: 'student-controller',
              accent: 'orange',
              invariant: 'Verifies uncollected artifact on tile and confirms no patrol arrives at turn + 1.',
              activeSnippet: `for artifact in state.level.artifacts:\n    if (artifact.artifact_id not in state.collected_artifact_ids\n            and artifact.position == position\n            and position not in self._patrol_cells(state, state.turn + 1)):\n        return WorldAction(action_type=WorldActionType.COLLECT, target_id=artifact.artifact_id)`,
            },
            {
              id: 'student-artifact',
              name: 'artifact.py',
              file: 'src/student/artifact.py',
              owner: 'Module Delta',
              role: 'Provides Artifact Properties',
              symbol: 'Artifact (artifact_id & value)',
              graphNodeId: 'student-artifact',
              accent: 'blue',
              invariant: 'Artifact exposes @property artifact_id and @property value.',
              activeSnippet: `@property\ndef value(self) -> int:\n    return self._value # Value: ${art.value} pts`,
            },
            {
              id: 'api-adapters',
              name: '_adapters.py',
              file: 'src/api/_adapters.py',
              owner: 'Instructor API',
              role: 'Detaches ArtifactDefinition',
              symbol: 'to_artifact_definition',
              graphNodeId: 'api-adapters',
              accent: 'aqua',
              invariant: 'Reads artifact properties once and detaches Position to prevent mutations.',
              activeSnippet: `def to_artifact_definition(source: ArtifactContract) -> ArtifactDefinition:\n    return ArtifactDefinition(*_entity_values(source, "Artifact", "artifact_id", "value"))`,
            },
            {
              id: 'api-values',
              name: '_values.py',
              file: 'src/api/_values.py',
              owner: 'Instructor API',
              role: 'Appends Collected Tuple',
              symbol: 'WorldSnapshot.collected_artifact_ids',
              graphNodeId: 'api-values',
              accent: 'blue',
              invariant: 'Appends "${art.id}" to frozen tuple and adds +${art.value} points to score.',
              activeSnippet: `object.__setattr__(self, "collected_artifact_ids", tuple(sorted(values)))`,
            }
          );
        }
      } else if (action === 'ENGAGE') {
        const adjacentEnemy = level.enemies.find(
          (e) => !defeatedEnemies[e.id] && isAdjacent(r, c, e.pos[0], e.pos[1])
        );
        if (!adjacentEnemy) {
          msg = 'ENGAGE rejected: No undefeated enemy is orthogonal adjacent. Move adjacent first.';
          activeComponents.push({
            id: 'student-enemy',
            name: 'enemy.py',
            file: 'src/student/enemy.py',
            owner: 'Module Delta',
            role: 'Adjacency Failure',
            symbol: 'EnemyContract',
            graphNodeId: 'student-enemy',
            accent: 'red',
            invariant: 'Manhattan distance abs(dr) + abs(dc) must equal 1.',
            activeSnippet: `# Rejection: No enemy adjacent to (${r}, ${c})`,
          });
        } else {
          ok = true;
          setDefeatedEnemies((prev) => ({ ...prev, [adjacentEnemy.id]: adjacentEnemy.penalty }));
          pointsDelta -= adjacentEnemy.penalty;
          msg = `ENGAGE accepted: Cleared ${adjacentEnemy.id} (Penalty -${adjacentEnemy.penalty}).`;
          activeComponents.push(
            {
              id: 'student-controller',
              name: 'controller.py',
              file: 'src/student/controller.py',
              owner: 'Module Epsilon',
              role: 'Emits Engage Action',
              symbol: 'AgentController._plan (ENGAGE branch)',
              graphNodeId: 'student-controller',
              accent: 'orange',
              invariant: 'Dijkstra chooses to engage static blocker because total cost < detour.',
              activeSnippet: `node = (position, turn + 1, defeated | {enemy.enemy_id})\nstep_cost = cost + 1 + enemy.encounter_penalty\nprevious[node] = (current, WorldActionType.ENGAGE, enemy.enemy_id)\nreturn WorldAction(action_type=WorldActionType.ENGAGE, target_id="${adjacentEnemy.id}")`,
            },
            {
              id: 'student-enemy',
              name: 'enemy.py',
              file: 'src/student/enemy.py',
              owner: 'Module Delta',
              role: 'Encounter Penalty Provider',
              symbol: 'Enemy (encounter_penalty)',
              graphNodeId: 'student-enemy',
              accent: 'red',
              invariant: 'Enemy exposes @property encounter_penalty: int.',
              activeSnippet: `@property\ndef encounter_penalty(self) -> int:\n    return self._encounter_penalty # Penalty: ${adjacentEnemy.penalty}`,
            },
            {
              id: 'api-adapters',
              name: '_adapters.py',
              file: 'src/api/_adapters.py',
              owner: 'Instructor API',
              role: 'Detaches EnemyDefinition',
              symbol: 'to_enemy_definition',
              graphNodeId: 'api-adapters',
              accent: 'aqua',
              invariant: 'Captures enemy properties once at the referee boundary.',
              activeSnippet: `def to_enemy_definition(source: EnemyContract) -> EnemyDefinition:\n    return EnemyDefinition(*_entity_values(source, "Enemy", "enemy_id", "encounter_penalty"))`,
            },
            {
              id: 'api-values',
              name: '_values.py',
              file: 'src/api/_values.py',
              owner: 'Instructor API',
              role: 'Records Defeated Hazard',
              symbol: 'WorldSnapshot.defeated_enemy_ids',
              graphNodeId: 'api-values',
              accent: 'blue',
              invariant: 'Enemy tile now cleared and traversable in subsequent turns.',
              activeSnippet: `object.__setattr__(self, "defeated_enemy_ids", tuple(sorted(values)))`,
            }
          );
        }
      } else if (action === 'WAIT') {
        ok = true;
        msg = 'WAIT accepted: Agent held position while patrol advanced.';
        activeComponents.push(
          {
            id: 'student-controller',
            name: 'controller.py',
            file: 'src/student/controller.py',
            owner: 'Module Epsilon',
            role: 'Emits Wait Action',
            symbol: 'AgentController._plan (WAIT branch)',
            graphNodeId: 'student-controller',
            accent: 'orange',
            invariant: 'Holds position for 1 turn so moving patrol clears collision tile.',
            activeSnippet: `if WorldActionType.WAIT in state.allowed_actions:\n    node = (position, turn + 1, defeated)\n    return WorldAction.wait()`,
          },
          {
            id: 'api-values',
            name: '_values.py',
            file: 'src/api/_values.py',
            owner: 'Instructor API',
            role: 'Patrol Clock Step',
            symbol: 'PatrolDefinition.positions',
            graphNodeId: 'api-values',
            accent: 'blue',
            invariant: 'Patrol schedule phase increments; agent position remains constant.',
            activeSnippet: `phase = (patrol.initial_phase + turn) % len(patrol.positions)`,
          }
        );
      } else if (action === 'EXIT') {
        if (r !== level.exit[0] || c !== level.exit[1]) {
          msg = `EXIT rejected: Standing at (${r},${c}), not at exit (${level.exit[0]},${level.exit[1]}).`;
          activeComponents.push({
            id: 'student-controller',
            name: 'controller.py',
            file: 'src/student/controller.py',
            owner: 'Module Epsilon',
            role: 'Exit Position Guard',
            symbol: 'choose_action',
            graphNodeId: 'student-controller',
            accent: 'orange',
            invariant: 'Agent must be on exit tile before emitting EXIT.',
            activeSnippet: `# Rejection: (${r}, ${c}) != (${level.exit[0]}, ${level.exit[1]})`,
          });
        } else {
          ok = true;
          setIsFinished(true);
          setAutoPlaying(false);
          msg = 'EXIT accepted! Level completed successfully!';
          activeComponents.push(
            {
              id: 'student-controller',
              name: 'controller.py',
              file: 'src/student/controller.py',
              owner: 'Module Epsilon',
              role: 'Emits Exit Action',
              symbol: 'AgentController.choose_action (EXIT)',
              graphNodeId: 'student-controller',
              accent: 'orange',
              invariant: 'Terminal action finishes the exploration run.',
              activeSnippet: `if position == state.level.exit:\n    return WorldAction(action_type=WorldActionType.EXIT)`,
            },
            {
              id: 'student-character',
              name: 'character.py',
              file: 'src/student/character.py',
              owner: 'Module Gamma',
              role: 'Player Identity Survival',
              symbol: 'Character.agent_id',
              graphNodeId: 'student-character',
              accent: 'aqua',
              invariant: 'Player agent_id successfully survived to exit.',
              activeSnippet: `@property\ndef agent_id(self) -> str:\n    return self._agent_id # Winner: "agent-explorer"`,
            },
            {
              id: 'student-level',
              name: 'level_generator.py',
              file: 'src/student/level_generator.py',
              owner: 'Module Beta',
              role: 'Level Exit Verification',
              symbol: 'LevelDefinition.exit',
              graphNodeId: 'student-level',
              accent: 'yellow',
              invariant: 'Matched level endpoint chosen during level generation.',
              activeSnippet: `# Player reached designated exit Position(${level.exit[0]}, ${level.exit[1]})`,
            }
          );
        }
      }

      setFeedback({ msg, ok });

      if (ok) {
        setPlayerPos(nextPos);
        setTurn(nextTurn);
      }

      if (activeComponents.length > 0) {
        setSelectedComponentId(activeComponents[0].id);
      }

      setLogs((prev) => [
        {
          turn: nextTurn,
          action,
          pos: nextPos,
          pointsDelta,
          message: msg,
          ok,
          activeComponents,
        },
        ...prev.slice(0, 19),
      ]);

      return ok;
    },
    [
      isFinished,
      playerPos,
      turn,
      getPatrolPosAtTurn,
      isWall,
      artifactAt,
      enemyAt,
      level,
      defeatedEnemies,
    ]
  );

  // Dijkstra Auto AI Solver step calculation
  const solveNextStep = useCallback((): ActionType | null => {
    if (isFinished) return null;
    const [r, c] = playerPos;

    // 1. If at exit, return EXIT
    if (r === level.exit[0] && c === level.exit[1]) {
      return 'EXIT';
    }

    // 2. If standing on artifact, COLLECT
    const artHere = artifactAt(r, c);
    if (artHere) {
      return 'COLLECT';
    }

    // 3. If an enemy blocks the only route forward and is adjacent, ENGAGE
    const adjacentEnemy = level.enemies.find(
      (e) => !defeatedEnemies[e.id] && isAdjacent(r, c, e.pos[0], e.pos[1])
    );
    if (adjacentEnemy && level.topology !== 'GENERAL') {
      return 'ENGAGE';
    }

    // 4. Dijkstra BFS to target exit (and artifacts)
    const queue: { pos: [number, number]; firstMove: ActionType }[] = [];
    const visited = new Set<string>([`${r},${c}`]);

    const moves: [number, number, ActionType][] = [
      [0, 1, 'MOVE_EAST'],
      [1, 0, 'MOVE_SOUTH'],
      [0, -1, 'MOVE_WEST'],
      [-1, 0, 'MOVE_NORTH'],
    ];

    for (const [dr, dc, act] of moves) {
      const nr = r + dr;
      const nc = c + dc;
      const key = `${nr},${nc}`;
      const hitsPatrol =
        getPatrolPosAtTurn(turn + 1)?.[0] === nr && getPatrolPosAtTurn(turn + 1)?.[1] === nc;
      if (!isWall(nr, nc) && !hitsPatrol) {
        visited.add(key);
        queue.push({ pos: [nr, nc], firstMove: act });
      }
    }

    // Check if target is an uncollected artifact first
    const uncollected = level.artifacts.filter((a) => !collectedArtifacts[a.id]);
    const target = uncollected.length > 0 ? uncollected[0].pos : level.exit;

    while (queue.length > 0) {
      const cur = queue.shift()!;
      if (cur.pos[0] === target[0] && cur.pos[1] === target[1]) {
        return cur.firstMove;
      }

      for (const [dr, dc] of [
        [0, 1],
        [1, 0],
        [0, -1],
        [-1, 0],
      ]) {
        const nr = cur.pos[0] + dr;
        const nc = cur.pos[1] + dc;
        const key = `${nr},${nc}`;
        if (!isWall(nr, nc) && !visited.has(key)) {
          visited.add(key);
          queue.push({ pos: [nr, nc], firstMove: cur.firstMove });
        }
      }
    }

    // If patrol blocks all moves, WAIT
    return 'WAIT';
  }, [
    isFinished,
    playerPos,
    level,
    artifactAt,
    defeatedEnemies,
    collectedArtifacts,
    turn,
    getPatrolPosAtTurn,
    isWall,
  ]);

  const stepAutoSolver = useCallback(() => {
    const act = solveNextStep();
    if (act) {
      executeAction(act);
    } else {
      setAutoPlaying(false);
    }
  }, [solveNextStep, executeAction]);

  useEffect(() => {
    if (!autoPlaying) return;
    autoPlayTimer.current = window.setInterval(() => {
      const act = solveNextStep();
      if (act) {
        executeAction(act);
      } else {
        setAutoPlaying(false);
      }
    }, 700);

    return () => {
      if (autoPlayTimer.current) window.clearInterval(autoPlayTimer.current);
    };
  }, [autoPlaying, solveNextStep, executeAction]);

  // Initialize on first mount
  useEffect(() => {
    resetLevel(GAME_LEVELS[0]);
  }, [resetLevel]);

  const totalArtifactScore = Object.values(collectedArtifacts).reduce((a, b) => a + b, 0);
  const totalEnemyPenalty = Object.values(defeatedEnemies).reduce((a, b) => a + b, 0);
  const netScore = totalArtifactScore - totalEnemyPenalty - turn;
  const currentPatrolPos = getPatrolPosAtTurn(turn);
  const latestLog = logs[0];
  const activeComponentsList = latestLog?.activeComponents ?? getLevelInitTrace(level);
  const activeSelectedComponent =
    activeComponentsList.find((c) => c.id === selectedComponentId) ?? activeComponentsList[0];

  return (
    <div className="max-w-[1440px] mx-auto p-6 space-y-6">
      {/* Top Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[var(--gb-border)]">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-[var(--gb-aqua)] mb-1">
            <Cpu size={14} aria-hidden="true" />
            <span>Multi-Component Adventure Engine &amp; Full Code Execution Tracer</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-[var(--gb-fg0)]">
            Adventure Engine Simulator
          </h1>
          <p className="mt-1 text-sm text-[var(--gb-fg3)] max-w-2xl">
            Simulate the running game while watching all 6 student components (
            <span className="font-mono text-[var(--gb-yellow)]">terrain</span>,{' '}
            <span className="font-mono text-[var(--gb-yellow)]">level</span>,{' '}
            <span className="font-mono text-[var(--gb-yellow)]">character</span>,{' '}
            <span className="font-mono text-[var(--gb-yellow)]">artifact</span>,{' '}
            <span className="font-mono text-[var(--gb-yellow)]">enemy</span>,{' '}
            <span className="font-mono text-[var(--gb-yellow)]">controller</span>) and API adapters
            collaborate in real time.
          </p>
        </div>

        {/* Level Selector Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-md bg-[var(--gb-bg1)] border border-[var(--gb-border)]">
          {GAME_LEVELS.map((lvl, idx) => (
            <button
              key={lvl.id}
              type="button"
              onClick={() => handleSelectLevel(idx)}
              className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                levelIndex === idx
                  ? 'bg-[var(--gb-bg0)] text-[var(--gb-fg0)] border border-[var(--gb-border-strong)]'
                  : 'text-[var(--gb-fg4)] hover:text-[var(--gb-fg1)]'
              }`}
            >
              {lvl.name}
            </button>
          ))}
        </div>
      </div>

      {/* Friendly Plain English Guide */}
      <PlainEnglishGuide />

      {/* Main Grid: Game Board on Left, Multi-Component Tracer on Right */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Column: Board & Controls */}
        <div className="xl:col-span-6 space-y-5">
          {/* Status & Feedback Card */}
          <div className="p-4 rounded-lg border border-[var(--gb-border)] bg-[var(--gb-bg0)]">
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs mb-3">
              <span className="font-mono text-[var(--gb-yellow)] font-semibold">
                Topology: {level.topology}
              </span>
              <div className="flex items-center gap-3 font-mono text-[var(--gb-fg2)]">
                <span>
                  Turns: <strong className="text-[var(--gb-fg0)]">{turn}</strong>
                </span>
                <span>
                  Par: <strong className="text-[var(--gb-fg0)]">{level.par}</strong>
                </span>
                <span>
                  Net: <strong className="text-[var(--gb-orange)] font-bold">{netScore}</strong>
                </span>
              </div>
            </div>

            <div
              className={`p-3 rounded-md text-xs font-mono leading-relaxed border ${
                feedback.ok
                  ? 'bg-[var(--gb-bg1)] border-[var(--gb-green)]/40 text-[var(--gb-fg0)]'
                  : 'bg-[var(--gb-red)]/10 border-[var(--gb-red)]/50 text-[var(--gb-red)]'
              }`}
            >
              {feedback.msg}
            </div>
          </div>

          {/* Interactive Grid Canvas */}
          <div className="p-5 rounded-lg border border-[var(--gb-border)] bg-[var(--gb-bg-hard)] flex flex-col items-center justify-center">
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${level.rows[0].length}, 56px)`,
                gap: '8px',
              }}
              className="p-4 rounded-md border border-[var(--gb-border)] bg-[var(--gb-bg0)] shadow-inner"
            >
              {level.rows.map((rowStr, r) =>
                rowStr.split('').map((cellChar, c) => {
                  const isPlayer = playerPos[0] === r && playerPos[1] === c;
                  const isExit = level.exit[0] === r && level.exit[1] === c;
                  const isStart = level.start[0] === r && level.start[1] === c;
                  const art = artifactAt(r, c);
                  const enm = enemyAt(r, c);
                  const isPatrol = currentPatrolPos && currentPatrolPos[0] === r && currentPatrolPos[1] === c;
                  const isWallCell = cellChar === '#';

                  return (
                    <div
                      key={`${r}-${c}`}
                      title={`Cell (${r}, ${c})`}
                      className={`relative w-14 h-14 rounded flex flex-col items-center justify-center font-mono text-xs select-none transition-all ${
                        isWallCell
                          ? 'bg-[var(--gb-bg2)] text-[var(--gb-fg4)] border border-[var(--gb-border)]'
                          : isPlayer
                          ? 'bg-[var(--gb-yellow)]/30 border-2 border-[var(--gb-yellow)] text-[var(--gb-fg0)] shadow-md'
                          : isExit
                          ? 'bg-[var(--gb-green)]/20 border-2 border-[var(--gb-green)] text-[var(--gb-green)]'
                          : isStart
                          ? 'bg-[var(--gb-blue)]/20 border border-[var(--gb-blue)] text-[var(--gb-blue)]'
                          : 'bg-[var(--gb-bg-hard)] border border-[var(--gb-border)] text-[var(--gb-fg4)]'
                      }`}
                    >
                      {/* Cell coordinates */}
                      <span className="absolute top-1 left-1 text-[9px] text-[var(--gb-fg4)] opacity-70">
                        {r},{c}
                      </span>

                      {/* Content Glyph */}
                      {isWallCell ? (
                        <span className="text-[var(--gb-fg4)] font-bold">#</span>
                      ) : isPlayer ? (
                        <span className="flex flex-col items-center">
                          <User size={18} className="text-[var(--gb-yellow)]" aria-hidden="true" />
                          <span className="text-[9px] font-bold text-[var(--gb-fg0)]">AGENT</span>
                        </span>
                      ) : enm ? (
                        <span className="flex flex-col items-center text-[var(--gb-red)] animate-pulse">
                          <Swords size={16} aria-hidden="true" />
                          <span className="text-[9px] font-bold">⚔ -{enm.penalty}</span>
                        </span>
                      ) : isPatrol ? (
                        <span className="flex flex-col items-center text-[var(--gb-red)] animate-pulse">
                          <ShieldAlert size={16} aria-hidden="true" />
                          <span className="text-[9px] font-bold">PATROL</span>
                        </span>
                      ) : art ? (
                        <span className="flex flex-col items-center text-[var(--gb-aqua)]">
                          <Sparkles size={16} aria-hidden="true" />
                          <span className="text-[9px] font-bold">◆ +{art.value}</span>
                        </span>
                      ) : isExit ? (
                        <span className="font-bold text-sm text-[var(--gb-green)]">EXIT</span>
                      ) : isStart ? (
                        <span className="font-bold text-xs text-[var(--gb-blue)]">START</span>
                      ) : (
                        <span className="text-[var(--gb-fg4)] text-xs">·</span>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-mono text-[var(--gb-fg3)]">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--gb-yellow)] inline-block" />
                <span>Agent (character.py)</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--gb-green)] inline-block" />
                <span>Exit (level_generator.py)</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--gb-aqua)] inline-block" />
                <span>Artifact (artifact.py)</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--gb-red)] inline-block" />
                <span>Enemy (enemy.py)</span>
              </span>
            </div>
          </div>

          {/* Action Controller Deck */}
          <div className="p-4 rounded-lg border border-[var(--gb-border)] bg-[var(--gb-bg0)] space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-[var(--gb-fg0)]">
                Choose Action (AgentController)
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAutoPlaying((p) => !p)}
                  disabled={isFinished}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-[var(--gb-orange)] text-[var(--gb-bg-hard)] hover:opacity-90 cursor-pointer disabled:opacity-40"
                >
                  {autoPlaying ? (
                    <>
                      <Pause size={13} aria-hidden="true" />
                      <span>Pause AI</span>
                    </>
                  ) : (
                    <>
                      <Zap size={13} aria-hidden="true" />
                      <span>Auto Solve AI</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={stepAutoSolver}
                  disabled={isFinished || autoPlaying}
                  className="px-2.5 py-1.5 text-xs font-semibold rounded-md border border-[var(--gb-border-strong)] bg-[var(--gb-bg1)] text-[var(--gb-fg0)] hover:bg-[var(--gb-bg2)] cursor-pointer disabled:opacity-40"
                >
                  Step AI
                </button>
                <button
                  type="button"
                  onClick={() => resetLevel(level)}
                  aria-label="Reset Level"
                  className="p-1.5 rounded-md border border-[var(--gb-border-strong)] bg-[var(--gb-bg1)] text-[var(--gb-fg2)] hover:text-[var(--gb-fg0)] cursor-pointer"
                >
                  <RotateCcw size={14} aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* D-Pad Movement + Action Buttons */}
            <div className="grid grid-cols-2 gap-4 items-center">
              {/* Directional Pad */}
              <div className="flex flex-col items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => executeAction('MOVE_NORTH')}
                  disabled={isFinished || autoPlaying}
                  className="p-2 rounded border border-[var(--gb-border-strong)] bg-[var(--gb-bg1)] hover:bg-[var(--gb-bg2)] text-[var(--gb-fg0)] cursor-pointer disabled:opacity-40"
                  aria-label="Move North"
                >
                  <ArrowUp size={16} />
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => executeAction('MOVE_WEST')}
                    disabled={isFinished || autoPlaying}
                    className="p-2 rounded border border-[var(--gb-border-strong)] bg-[var(--gb-bg1)] hover:bg-[var(--gb-bg2)] text-[var(--gb-fg0)] cursor-pointer disabled:opacity-40"
                    aria-label="Move West"
                  >
                    <ArrowLeft size={16} />
                  </button>
                  <span className="w-8 h-8 rounded bg-[var(--gb-bg-hard)] border border-[var(--gb-border)] flex items-center justify-center font-mono text-xs text-[var(--gb-fg4)]">
                    NAV
                  </span>
                  <button
                    type="button"
                    onClick={() => executeAction('MOVE_EAST')}
                    disabled={isFinished || autoPlaying}
                    className="p-2 rounded border border-[var(--gb-border-strong)] bg-[var(--gb-bg1)] hover:bg-[var(--gb-bg2)] text-[var(--gb-fg0)] cursor-pointer disabled:opacity-40"
                    aria-label="Move East"
                  >
                    <ArrowRight size={16} />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => executeAction('MOVE_SOUTH')}
                  disabled={isFinished || autoPlaying}
                  className="p-2 rounded border border-[var(--gb-border-strong)] bg-[var(--gb-bg1)] hover:bg-[var(--gb-bg2)] text-[var(--gb-fg0)] cursor-pointer disabled:opacity-40"
                  aria-label="Move South"
                >
                  <ArrowDown size={16} />
                </button>
              </div>

              {/* Special Action Buttons */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => executeAction('COLLECT')}
                  disabled={isFinished || autoPlaying}
                  className="p-2.5 text-xs font-semibold rounded border border-[var(--gb-border-strong)] bg-[var(--gb-bg1)] hover:bg-[var(--gb-bg2)] text-[var(--gb-aqua)] cursor-pointer disabled:opacity-40 flex flex-col items-center gap-1"
                >
                  <Sparkles size={14} />
                  <span>COLLECT</span>
                </button>
                <button
                  type="button"
                  onClick={() => executeAction('ENGAGE')}
                  disabled={isFinished || autoPlaying}
                  className="p-2.5 text-xs font-semibold rounded border border-[var(--gb-border-strong)] bg-[var(--gb-bg1)] hover:bg-[var(--gb-bg2)] text-[var(--gb-red)] cursor-pointer disabled:opacity-40 flex flex-col items-center gap-1"
                >
                  <Swords size={14} />
                  <span>ENGAGE</span>
                </button>
                <button
                  type="button"
                  onClick={() => executeAction('WAIT')}
                  disabled={isFinished || autoPlaying}
                  className="p-2.5 text-xs font-semibold rounded border border-[var(--gb-border-strong)] bg-[var(--gb-bg1)] hover:bg-[var(--gb-bg2)] text-[var(--gb-purple)] cursor-pointer disabled:opacity-40 flex flex-col items-center gap-1"
                >
                  <Clock size={14} />
                  <span>WAIT</span>
                </button>
                <button
                  type="button"
                  onClick={() => executeAction('EXIT')}
                  disabled={isFinished || autoPlaying}
                  className="p-2.5 text-xs font-semibold rounded border border-[var(--gb-border-strong)] bg-[var(--gb-bg1)] hover:bg-[var(--gb-bg2)] text-[var(--gb-green)] cursor-pointer disabled:opacity-40 flex flex-col items-center gap-1"
                >
                  <Award size={14} />
                  <span>EXIT</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Multi-Component Call Stack & Execution Tracer */}
        <div className="xl:col-span-6 space-y-5">
          {/* Active Call Pipeline for the Current Turn */}
          <div className="p-5 rounded-lg border border-[var(--gb-border)] bg-[var(--gb-bg0)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--gb-border)]">
              <div>
                <div className="flex items-center gap-2">
                  <Workflow size={16} className="text-[var(--gb-orange)]" aria-hidden="true" />
                  <h2 className="font-display text-sm font-bold text-[var(--gb-fg0)]">
                    Step {turn}: {latestLog ? latestLog.action : 'Initialization'}
                  </h2>
                </div>
                <p className="mt-1 text-xs text-[var(--gb-fg3)]">
                  {viewMode === 'story'
                    ? 'Simple, human breakdown of which teammate did what in this step.'
                    : `Technical code stack and invariant checks (${activeComponentsList.length} modules active).`}
                </p>
              </div>

              {/* View Mode Toggle: Story vs Technical Code */}
              <div className="flex items-center gap-1 p-1 rounded-md bg-[var(--gb-bg1)] border border-[var(--gb-border)]">
                <button
                  type="button"
                  onClick={() => setViewMode('story')}
                  className={`px-3 py-1 text-xs font-semibold rounded transition-colors cursor-pointer flex items-center gap-1.5 ${
                    viewMode === 'story'
                      ? 'bg-[var(--gb-bg0)] text-[var(--gb-fg0)] border border-[var(--gb-border-strong)] shadow-sm'
                      : 'text-[var(--gb-fg4)] hover:text-[var(--gb-fg1)]'
                  }`}
                >
                  <BookOpen size={13} className="text-[var(--gb-yellow)]" />
                  <span>Plain Story</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('code')}
                  className={`px-3 py-1 text-xs font-semibold rounded transition-colors cursor-pointer flex items-center gap-1.5 ${
                    viewMode === 'code'
                      ? 'bg-[var(--gb-bg0)] text-[var(--gb-fg0)] border border-[var(--gb-border-strong)] shadow-sm'
                      : 'text-[var(--gb-fg4)] hover:text-[var(--gb-fg1)]'
                  }`}
                >
                  <Code2 size={13} className="text-[var(--gb-aqua)]" />
                  <span>Technical Code</span>
                </button>
              </div>
            </div>

            {/* When in Story Mode: Easy-to-understand student action cards */}
            {viewMode === 'story' ? (
              <div className="space-y-4">
                {/* Friendly Summary Banner */}
                <div className="p-3.5 rounded-md border border-[var(--gb-border)] bg-[var(--gb-bg1)]/60 text-xs space-y-1.5">
                  <div className="flex items-center justify-between font-mono">
                    <span className="font-bold text-[var(--gb-yellow)] flex items-center gap-1.5">
                      <Sparkles size={14} className="text-[var(--gb-yellow)]" />
                      <span>{feedback.ok ? 'Action Accepted' : 'Action Rejected'}</span>
                    </span>
                    <span className="text-[var(--gb-fg3)]">Turn #{turn}</span>
                  </div>
                  <p className="text-[var(--gb-fg1)] leading-relaxed">{feedback.msg}</p>
                </div>

                {/* Team Role Activity Cards */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-display text-xs font-bold uppercase tracking-wider text-[var(--gb-fg3)]">
                      Teammates Involved In This Step ({activeComponentsList.length})
                    </span>
                    <span className="text-[11px] text-[var(--gb-fg4)]">
                      Cooperating via clean contracts
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {activeComponentsList.map((comp) => {
                      const getTeammateMeta = (owner: string, id: string) => {
                        if (owner === 'Module Epsilon' || id.includes('controller')) {
                          return {
                            emoji: '🧠',
                            role: 'AI Brain',
                            summary: 'Calculated the next optimal move using Dijkstra algorithm.',
                          };
                        }
                        if (owner === 'Module Alpha' || id.includes('terrain')) {
                          return {
                            emoji: '🗺️',
                            role: 'Map Maker',
                            summary: 'Checked that the target cell is a walkable floor tile, not a wall.',
                          };
                        }
                        if (owner === 'Module Beta' || id.includes('level')) {
                          return {
                            emoji: '🚪',
                            role: 'Decorator',
                            summary: 'Maintained the level dimensions, Start & Exit doors, and room layout.',
                          };
                        }
                        if (owner === 'Module Gamma' || id.includes('character')) {
                          return {
                            emoji: '👤',
                            role: 'Player ID',
                            summary: 'Kept player identity verified and valid.',
                          };
                        }
                        if (owner === 'Module Delta' || id.includes('artifact') || id.includes('enemy')) {
                          return {
                            emoji: id.includes('artifact') ? '💎' : '⚔️',
                            role: id.includes('artifact') ? 'Treasure' : 'Monster',
                            summary: id.includes('artifact')
                              ? 'Provided collectible value and updated inventory score.'
                              : 'Provided hazard penalty and combat resolution.',
                          };
                        }
                        return {
                          emoji: '⚖️',
                          role: 'Strict Referee',
                          summary: 'Checked bounds and invariants, preventing illegal moves or cheating.',
                        };
                      };

                      const meta = getTeammateMeta(comp.owner, comp.id);

                      return (
                        <div
                          key={comp.id}
                          className="p-3 rounded-md border border-[var(--gb-border)] bg-[var(--gb-bg-hard)] space-y-1.5"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5">
                              <span>{meta.emoji}</span>
                              <span className="font-bold text-xs text-[var(--gb-fg0)]">
                                {comp.owner}
                              </span>
                              <span className="text-[10px] text-[var(--gb-fg4)] font-mono">
                                ({meta.role})
                              </span>
                            </div>
                            <span className="text-[10px] font-mono text-[var(--gb-yellow)]">
                              {comp.name}
                            </span>
                          </div>
                          <p className="text-xs text-[var(--gb-fg2)] leading-relaxed">
                            {comp.role}
                          </p>
                          <p className="text-[11px] text-[var(--gb-fg3)] leading-normal italic">
                            "{meta.summary}"
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="p-3 rounded-md border border-[var(--gb-border)] bg-[var(--gb-bg1)]/40 flex items-center justify-between text-xs">
                  <span className="text-[var(--gb-fg3)]">
                    Want to see the underlying Python code and dataclasses?
                  </span>
                  <button
                    type="button"
                    onClick={() => setViewMode('code')}
                    className="font-semibold text-[var(--gb-aqua)] hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <span>View Python Code</span>
                    <ArrowRight size={12} />
                  </button>
                </div>
              </div>
            ) : (
              /* When in Code Mode: Technical Module Pills and CodeViewer */
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-[var(--gb-fg3)]">
                    Click any module pill to inspect its exact code, role, and invariant:
                  </span>
                  {activeSelectedComponent && (
                    <button
                      type="button"
                      onClick={() => onInspectInGraph(activeSelectedComponent.graphNodeId)}
                      className="inline-flex items-center gap-1 text-xs font-mono text-[var(--gb-yellow)] hover:underline cursor-pointer shrink-0"
                    >
                      <span>Open in Graph</span>
                      <ExternalLink size={11} aria-hidden="true" />
                    </button>
                  )}
                </div>

                {/* Clickable Module Pills in Pipeline Order */}
                <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-md bg-[var(--gb-bg1)] border border-[var(--gb-border)]">
                  {activeComponentsList.map((comp) => {
                    const isSelected = comp.id === activeSelectedComponent?.id;
                    return (
                      <button
                        key={comp.id}
                        type="button"
                        onClick={() => setSelectedComponentId(comp.id)}
                        className={`px-2.5 py-1 text-xs font-mono font-semibold rounded transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                          isSelected
                            ? 'bg-[var(--gb-bg0)] text-[var(--gb-fg0)] border border-[var(--gb-orange)] shadow-sm'
                            : 'text-[var(--gb-fg3)] hover:text-[var(--gb-fg0)]'
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            comp.accent === 'green'
                              ? 'bg-[var(--gb-green)]'
                              : comp.accent === 'yellow'
                              ? 'bg-[var(--gb-yellow)]'
                              : comp.accent === 'aqua'
                              ? 'bg-[var(--gb-aqua)]'
                              : comp.accent === 'blue'
                              ? 'bg-[var(--gb-blue)]'
                              : comp.accent === 'red'
                              ? 'bg-[var(--gb-red)]'
                              : 'bg-[var(--gb-orange)]'
                          }`}
                        />
                        <span>{comp.name}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Component Code & Invariant Box */}
                {activeSelectedComponent && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between text-xs font-mono">
                      <span className="text-[var(--gb-yellow)] font-semibold">
                        {activeSelectedComponent.file} ({activeSelectedComponent.owner})
                      </span>
                      <span className="text-[var(--gb-aqua)] font-semibold">
                        {activeSelectedComponent.symbol}
                      </span>
                    </div>

                    <div className="p-2.5 rounded bg-[var(--gb-bg1)] border border-[var(--gb-border)] text-xs text-[var(--gb-fg2)] leading-relaxed">
                      <div className="font-semibold text-[var(--gb-fg0)] mb-0.5">
                        Role in this turn: {activeSelectedComponent.role}
                      </div>
                      <strong className="text-[var(--gb-orange)]">Invariant Verified:</strong>{' '}
                      {activeSelectedComponent.invariant}
                    </div>

                    <CodeViewer
                      code={activeSelectedComponent.activeSnippet}
                      fileName={activeSelectedComponent.file}
                      highlightSymbols={{}}
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Turn-by-Turn Execution History */}
          <div className="p-5 rounded-lg border border-[var(--gb-border)] bg-[var(--gb-bg0)]">
            <h3 className="font-display text-sm font-bold text-[var(--gb-fg0)] mb-3">
              Turn Action History ({logs.length})
            </h3>
            {logs.length === 0 ? (
              <p className="text-xs text-[var(--gb-fg4)]">No turns recorded yet.</p>
            ) : (
              <div className="divide-y divide-[var(--gb-border)] max-h-[280px] overflow-y-auto pr-1">
                {logs.map((log, idx) => (
                  <div key={idx} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 font-mono">
                        <span className="text-[var(--gb-fg4)] tabular-nums">#{log.turn}</span>
                        <span
                          className={`font-semibold ${
                            log.action === 'COLLECT'
                              ? 'text-[var(--gb-aqua)]'
                              : log.action === 'ENGAGE'
                              ? 'text-[var(--gb-red)]'
                              : log.action === 'EXIT'
                              ? 'text-[var(--gb-green)]'
                              : log.action === 'INIT_LEVEL'
                              ? 'text-[var(--gb-purple)]'
                              : 'text-[var(--gb-yellow)]'
                          }`}
                        >
                          {log.action}
                        </span>
                        <span className="text-[var(--gb-fg3)]">
                          ➔ ({log.pos[0]},{log.pos[1]})
                        </span>
                        <span className="text-[10px] text-[var(--gb-fg4)]">
                          ({log.activeComponents.length} modules active)
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[var(--gb-fg3)] truncate">
                        {log.message}
                      </p>
                    </div>

                    <div className="font-mono text-xs tabular-nums text-right shrink-0">
                      <span
                        className={
                          log.pointsDelta > 0
                            ? 'text-[var(--gb-green)]'
                            : log.pointsDelta < 0
                            ? 'text-[var(--gb-red)]'
                            : 'text-[var(--gb-fg4)]'
                        }
                      >
                        {log.pointsDelta > 0 ? `+${log.pointsDelta}` : log.pointsDelta} pts
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
