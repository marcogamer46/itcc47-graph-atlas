import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  CheckCircle2,
  Clock,
  Code2,
  Cpu,
  ExternalLink,
  Flame,
  Layers,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Swords,
  User,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CodeViewer } from './CodeViewer';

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
  | 'EXIT';

interface StepLog {
  turn: number;
  action: ActionType;
  pos: [number, number];
  component: string;
  symbol: string;
  rule: string;
  codeSnippet: string;
  pointsDelta: number;
  message: string;
  ok: boolean;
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
  const [autoPlaying, setAutoPlaying] = useState(false);
  const autoPlayTimer = useRef<number | null>(null);

  const resetLevel = useCallback((lvl: LevelData) => {
    setPlayerPos(lvl.start);
    setCollectedArtifacts({});
    setDefeatedEnemies({});
    setTurn(0);
    setIsFinished(false);
    setAutoPlaying(false);
    if (autoPlayTimer.current) window.clearInterval(autoPlayTimer.current);
    setLogs([]);
    setFeedback({
      msg: `Level ready: ${lvl.name}. ${lvl.tip}`,
      ok: true,
    });
  }, []);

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

  // Execute one action according to exact runtime rules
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
      let component = 'src/student/controller.py';
      let symbol = 'choose_action()';
      let rule = '';
      let codeSnippet = '';
      let pointsDelta = -1; // 1 action cost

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
        const hitsStaticEnemy = enemyAt(nr, nc) && (!level.patrols || level.patrols[0]?.id !== enemyAt(nr, nc)?.id);

        if (isWall(nr, nc)) {
          msg = `Illegal move: ${action} targets wall or out-of-bounds at (${nr},${nc}).`;
          rule = 'Terrain.is_traversable(step) == False';
          codeSnippet = `if not state.level.terrain.is_traversable(step):\n    continue # Rejected: Wall coordinate`;
        } else if (hitsPatrol) {
          msg = `Collision: Moving patrol arrives at (${nr},${nc}) on turn ${nextTurn}.`;
          rule = 'patrol_next collision guard in AgentController._plan';
          codeSnippet = `if step in patrol_now or step in patrol_next:\n    continue # Avoids moving patrol`;
        } else if (hitsStaticEnemy) {
          msg = `Illegal move: Undefeated enemy blocks (${nr},${nc}). ENGAGE from beside it first.`;
          rule = 'Enemy cell cannot be walked onto without prior ENGAGE';
          codeSnippet = `if any(enemy.enemy_id not in defeated and enemy.position == step for enemy in static_enemies):\n    continue # Must ENGAGE first`;
        } else {
          ok = true;
          nextPos = [nr, nc];
          msg = `${action} ➔ (${nr}, ${nc}) accepted.`;
          rule = 'WorldSnapshot.agent_position updated; patrol clock advances.';
          codeSnippet = `node = (step, turn + 1, defeated)\nprevious[node] = (current, action_type, None)\nreturn WorldAction(action_type=WorldActionType.${action})`;
        }
      } else if (action === 'COLLECT') {
        const art = artifactAt(r, c);
        if (!art) {
          msg = `COLLECT rejected: No uncollected artifact at (${r},${c}). Move onto ◆ first.`;
          rule = 'ArtifactContract: artifact_id must match Position on current tile';
          codeSnippet = `for artifact in state.level.artifacts:\n    if artifact.position == position:\n        return WorldAction(action_type=WorldActionType.COLLECT, target_id=artifact.artifact_id)`;
        } else {
          ok = true;
          setCollectedArtifacts((prev) => ({ ...prev, [art.id]: art.value }));
          pointsDelta += art.value;
          msg = `COLLECT accepted: Artifact ${art.id} collected! +${art.value} pts.`;
          rule = 'collected_artifact_ids tuple updated in WorldSnapshot';
          codeSnippet = `return WorldAction(action_type=WorldActionType.COLLECT, target_id="${art.id}")`;
        }
      } else if (action === 'ENGAGE') {
        const adjacentEnemy = level.enemies.find(
          (e) => !defeatedEnemies[e.id] && isAdjacent(r, c, e.pos[0], e.pos[1])
        );
        if (!adjacentEnemy) {
          msg = 'ENGAGE rejected: No undefeated enemy is orthogonal adjacent. Move adjacent first.';
          rule = 'EnemyContract: Manhattan distance == 1 required for combat';
          codeSnippet = `if abs(enemy.position.row - position.row) + abs(enemy.position.column - position.column) == 1:\n    node = (position, turn + 1, defeated | {enemy.enemy_id})`;
        } else {
          ok = true;
          setDefeatedEnemies((prev) => ({ ...prev, [adjacentEnemy.id]: adjacentEnemy.penalty }));
          pointsDelta -= adjacentEnemy.penalty;
          msg = `ENGAGE accepted: Cleared ${adjacentEnemy.id} (Penalty -${adjacentEnemy.penalty}).`;
          rule = 'defeated_enemy_ids tuple updated; enemy cell now traversable';
          codeSnippet = `return WorldAction(action_type=WorldActionType.ENGAGE, target_id="${adjacentEnemy.id}")`;
        }
      } else if (action === 'WAIT') {
        ok = true;
        msg = 'WAIT accepted: Agent held position while patrol advanced.';
        rule = 'WorldActionType.WAIT: Valid action when patrol obstructs path';
        codeSnippet = `if WorldActionType.WAIT in state.allowed_actions:\n    return WorldAction.wait()`;
      } else if (action === 'EXIT') {
        if (r !== level.exit[0] || c !== level.exit[1]) {
          msg = `EXIT rejected: Standing at (${r},${c}), not at exit (${level.exit[0]},${level.exit[1]}).`;
          rule = 'state.agent_position == state.level.exit check';
          codeSnippet = `if position == state.level.exit:\n    return WorldAction(action_type=WorldActionType.EXIT)`;
        } else {
          ok = true;
          setIsFinished(true);
          setAutoPlaying(false);
          msg = 'EXIT accepted! Level completed successfully!';
          rule = 'Simulation terminated with SUCCESS result.';
          codeSnippet = `if position == state.level.exit:\n    return WorldAction(action_type=WorldActionType.EXIT) # Run finished!`;
        }
      }

      setFeedback({ msg, ok });

      if (ok) {
        setPlayerPos(nextPos);
        setTurn(nextTurn);
      }

      setLogs((prev) => [
        {
          turn: nextTurn,
          action,
          pos: nextPos,
          component,
          symbol,
          rule,
          codeSnippet,
          pointsDelta,
          message: msg,
          ok,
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

  // Step auto solver forward once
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

  const totalArtifactScore = Object.values(collectedArtifacts).reduce((a, b) => a + b, 0);
  const totalEnemyPenalty = Object.values(defeatedEnemies).reduce((a, b) => a + b, 0);
  const netScore = totalArtifactScore - totalEnemyPenalty - turn;
  const currentPatrolPos = getPatrolPosAtTurn(turn);
  const latestLog = logs[0];

  return (
    <div className="max-w-[1440px] mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[var(--gb-border)]">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-[var(--gb-aqua)] mb-1">
            <Cpu size={14} aria-hidden="true" />
            <span>Interactive Runtime Simulation &amp; Live Code Tracer</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-[var(--gb-fg0)]">
            Adventure Engine Simulator
          </h1>
          <p className="mt-1 text-sm text-[var(--gb-fg3)] max-w-2xl">
            Play manual actions or run the automated Dijkstra AI solver. Watch exactly what
            Python code in <span className="font-mono text-[var(--gb-fg1)]">src/student</span> and
            contract in <span className="font-mono text-[var(--gb-fg1)]">src/api</span> executes on
            each turn.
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

      {/* Main Grid: Game Board on Left, Live Code & Contract Tracer on Right */}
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
                <span>Agent</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--gb-green)] inline-block" />
                <span>Exit (E)</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--gb-aqua)] inline-block" />
                <span>Artifact (◆)</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--gb-red)] inline-block" />
                <span>Enemy / Patrol</span>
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

        {/* Right Column: Live Code & Contract Tracer */}
        <div className="xl:col-span-6 space-y-5">
          {/* Active Module & Code Box */}
          <div className="p-5 rounded-lg border border-[var(--gb-border)] bg-[var(--gb-bg0)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--gb-border)]">
              <div className="flex items-center gap-2">
                <Code2 size={16} className="text-[var(--gb-orange)]" aria-hidden="true" />
                <h2 className="font-display text-sm font-bold text-[var(--gb-fg0)]">
                  Live Code Execution Hook
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onInspectInGraph('student-controller')}
                className="inline-flex items-center gap-1 text-xs font-mono text-[var(--gb-yellow)] hover:underline cursor-pointer"
              >
                <span>Inspect in Graph</span>
                <ExternalLink size={11} aria-hidden="true" />
              </button>
            </div>

            {latestLog ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between text-xs font-mono">
                  <span className="text-[var(--gb-yellow)] font-semibold">
                    {latestLog.component}
                  </span>
                  <span className="text-[var(--gb-aqua)]">{latestLog.symbol}</span>
                </div>

                <div className="p-2.5 rounded bg-[var(--gb-bg1)] border border-[var(--gb-border)] text-xs text-[var(--gb-fg2)] leading-relaxed">
                  <strong className="text-[var(--gb-fg0)]">Active Rule / Invariant:</strong>{' '}
                  {latestLog.rule}
                </div>

                <CodeViewer
                  code={latestLog.codeSnippet}
                  fileName={`turn_${latestLog.turn}_${latestLog.action}.py`}
                  highlightSymbols={{}}
                />
              </div>
            ) : (
              <div className="p-6 text-center text-xs text-[var(--gb-fg4)]">
                Perform an action or click "Auto Solve AI" to watch code execution line-by-line.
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
              <div className="divide-y divide-[var(--gb-border)] max-h-[320px] overflow-y-auto pr-1">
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
                              : 'text-[var(--gb-yellow)]'
                          }`}
                        >
                          {log.action}
                        </span>
                        <span className="text-[var(--gb-fg3)]">
                          ➔ ({log.pos[0]},{log.pos[1]})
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
