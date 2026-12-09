export type NodeLayer = 'student' | 'api' | 'runtime';

export type EdgeKind = 'imports' | 'implements' | 'instantiates' | 'adapts' | 'delegates' | 'guards';

export type NodeIconName =
  | 'map'
  | 'layers'
  | 'user-check'
  | 'gem'
  | 'shield-alert'
  | 'cpu'
  | 'package'
  | 'file-code'
  | 'box'
  | 'arrow-left-right'
  | 'lock'
  | 'workflow';

export interface ContractItem {
  name: string;
  kind: 'class' | 'protocol' | 'dataclass' | 'enum' | 'function' | 'exception';
  signature: string;
  summary: string;
  fields?: string[];
}

export interface ProjectNode {
  id: string;
  filePath: string;
  shortName: string;
  primarySymbol: string;
  layer: NodeLayer;
  owner: string;
  role: string;
  summary: string;
  icon: NodeIconName;
  accent: 'green' | 'yellow' | 'orange' | 'blue' | 'purple' | 'aqua' | 'red';
  x: number;
  y: number;
  apiImports: string[];
  contracts: ContractItem[];
  sourceCode: string;
  highlightSymbols: Record<string, string>; // symbol name -> target node id
}

export interface CodeSnippet {
  file: string;
  symbol: string;
  code: string;
  lineRange?: string;
  explanation?: string;
}

export interface ProjectEdge {
  id: string;
  source: string;
  target: string;
  kind: EdgeKind;
  label: string;
  symbols: string[];
  explanation: string;
  callerSnippet?: CodeSnippet;
  calleeSnippet?: CodeSnippet;
  dataHandshake?: string;
  branchNote?: string;
}

export interface FlowStep {
  id: string;
  stepNumber: number;
  title: string;
  subtitle: string;
  activeNodes: string[];
  activeEdges: string[];
  description: string;
  codeExcerpt: string;
  apiBoundaryNote: string;
}

export const LAYER_META: Record<NodeLayer, { label: string; subtitle: string }> = {
  student: {
    label: 'src/student',
    subtitle: 'Six student-authored components implementing game generation, entities, and solver AI',
  },
  api: {
    label: 'src/api (v1)',
    subtitle: 'Instructor-owned canonical values, structural Protocols, and capture-once adapters',
  },
  runtime: {
    label: 'Host Runtime',
    subtitle: 'Import-boundary loader and workbench runner that connect student classes to the engine',
  },
};

export const EDGE_KIND_META: Record<EdgeKind, { label: string; description: string }> = {
  imports: {
    label: 'Imports',
    description: 'Direct Python module import or package re-export',
  },
  implements: {
    label: 'Implements Protocol',
    description: 'Satisfies a structural typing Protocol in src/api/_contracts.py',
  },
  instantiates: {
    label: 'Constructs / Reads Value',
    description: 'Creates, validates, or inspects canonical frozen dataclasses',
  },
  adapts: {
    label: 'Detaches & Adapts',
    description: 'Captures student properties once and detaches into canonical definitions',
  },
  delegates: {
    label: 'Delegates / Injects',
    description: 'Dependency-injected runtime call across student components',
  },
  guards: {
    label: 'Enforces Boundary',
    description: 'Sandbox import hook and verification against src.api',
  },
};

export const PROJECT_NODES: ProjectNode[] = [
  {
    id: 'student-terrain',
    filePath: 'src/student/terrain_generator.py',
    shortName: 'terrain_generator.py',
    primarySymbol: 'TerrainGenerator',
    layer: 'student',
    owner: 'Module Alpha',
    role: 'Deterministic Terrain Layout',
    summary:
      'Generates rectangular ASCII grids (# walls, . floor) deterministically from a seed and TerrainGenerationSpec across STRAIGHT_PATH, BENT_PATH, BRANCHING_TREE, and GENERAL topologies.',
    icon: 'map',
    accent: 'green',
    x: 70,
    y: 70,
    apiImports: ['Terrain', 'TerrainGenerationSpec', 'TerrainTopology'],
    contracts: [
      {
        name: 'TerrainGenerator',
        kind: 'class',
        signature: 'generate_terrain(self, specification: TerrainGenerationSpec, seed: int) -> Terrain',
        summary: 'Implements TerrainGeneratorContract using local random.Random(seed) with zero global state mutation.',
        fields: [
          '_straight_path(rng, rows, columns, target) -> set[(r, c)]',
          '_bent_path(rng, rows, columns, target) -> set[(r, c)]',
          '_grow_tree(rng, rows, columns, target, acyclic=False) -> set[(r, c)]',
          '_has_branch(opened) -> bool  # checks degree >= 3 vertex',
        ],
      },
    ],
    highlightSymbols: {
      Terrain: 'api-values',
      TerrainGenerationSpec: 'api-values',
      TerrainTopology: 'api-values',
    },
    sourceCode: `"""TODO: generate canonical terrain deterministically from specification and seed."""

import random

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
        self._last_seed = seed
        self._last_spec = specification
        self._generated += 1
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
        return Terrain(terrain_rows=tuple(''.join(entry) for entry in grid))`,
  },
  {
    id: 'student-level',
    filePath: 'src/student/level_generator.py',
    shortName: 'level_generator.py',
    primarySymbol: 'LevelGenerator',
    layer: 'student',
    owner: 'Module Beta',
    role: 'Level Assembly & Entity Placement',
    summary:
      'Receives an injected TerrainGeneratorContract, picks start/exit endpoints using degree-1 vertices or Manhattan distance bounds, places artifacts and enemies, and outputs a frozen LevelDefinition.',
    icon: 'layers',
    accent: 'yellow',
    x: 70,
    y: 205,
    apiImports: [
      'ArtifactDefinition',
      'CharacterDefinition',
      'EnemyDefinition',
      'LevelDefinition',
      'LevelSpecification',
      'Position',
      'TerrainGeneratorContract',
      'TerrainTopology',
    ],
    contracts: [
      {
        name: 'LevelGenerator',
        kind: 'class',
        signature: '__init__(self, terrain_generator: TerrainGeneratorContract) -> None',
        summary: 'Stores the injected TerrainGeneratorContract; never instantiates TerrainGenerator directly.',
        fields: [
          'generate_level(specification: LevelSpecification, seed: int) -> LevelDefinition',
          '_degree_one(terrain, open_tiles) -> list[(row, col)]',
          '_pick_endpoints(rng, spec, terrain, open_tiles) -> (Position, Position)',
          '_place_entities(rng, spec, open_tiles, start, exit_pos) -> (tuple[ArtifactDefinition], tuple[EnemyDefinition])',
        ],
      },
    ],
    highlightSymbols: {
      ArtifactDefinition: 'api-values',
      CharacterDefinition: 'api-values',
      EnemyDefinition: 'api-values',
      LevelDefinition: 'api-values',
      LevelSpecification: 'api-values',
      Position: 'api-values',
      TerrainGeneratorContract: 'api-contracts',
      TerrainTopology: 'api-values',
    },
    sourceCode: `"""TODO: build a canonical level using the injected terrain generator."""

import random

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
        )`,
  },
  {
    id: 'student-character',
    filePath: 'src/student/character.py',
    shortName: 'character.py',
    primarySymbol: 'Character',
    layer: 'student',
    owner: 'Module Gamma',
    role: 'Player Identity Wrapper',
    summary:
      'Immutable student wrapper that validates agent_id immediately via CharacterDefinition and exposes a read-only agent_id property matching CharacterContract.',
    icon: 'user-check',
    accent: 'aqua',
    x: 70,
    y: 340,
    apiImports: ['CharacterDefinition'],
    contracts: [
      {
        name: 'Character',
        kind: 'class',
        signature: 'Character(agent_id: str) -> @property agent_id: str',
        summary: 'Validates trimmed nonempty agent_id up front via CharacterDefinition; detached by to_character_definition.',
      },
    ],
    highlightSymbols: {
      CharacterDefinition: 'api-values',
    },
    sourceCode: `"""TODO: implement your character's immutable, canonical public identity."""

from src.api import CharacterDefinition


class Character:
    """Character(agent_id); expose a read-only str agent_id property."""

    def __init__(self, agent_id: str) -> None:
        # Build the canonical definition up front so bad ids fail immediately.
        self._definition = CharacterDefinition(agent_id)
        self._agent_id = self._definition.agent_id

    @property
    def agent_id(self) -> str:
        return self._agent_id`,
  },
  {
    id: 'student-artifact',
    filePath: 'src/student/artifact.py',
    shortName: 'artifact.py',
    primarySymbol: 'Artifact',
    layer: 'student',
    owner: 'Module Delta',
    role: 'Collectible Item Entity',
    summary:
      'Read-only collectible wrapper storing artifact_id, Position, and nonnegative value; validated on construction through ArtifactDefinition.',
    icon: 'gem',
    accent: 'blue',
    x: 70,
    y: 475,
    apiImports: ['ArtifactDefinition', 'Position'],
    contracts: [
      {
        name: 'Artifact',
        kind: 'class',
        signature: 'Artifact(artifact_id: str, position: Position, value: int)',
        summary: 'Satisfies ArtifactContract; detached once at the host boundary by to_artifact_definition.',
        fields: ['@property artifact_id -> str', '@property position -> Position', '@property value -> int'],
      },
    ],
    highlightSymbols: {
      ArtifactDefinition: 'api-values',
      Position: 'api-values',
    },
    sourceCode: `"""TODO: implement initial artifact data; introductory gameplay has no artifacts."""

from src.api import ArtifactDefinition, Position


class Artifact:
    """Expose read-only canonical identity, position, and nonnegative value."""

    def __init__(self, artifact_id: str, position: Position, value: int) -> None:
        # Build the canonical definition up front so bad ids/positions and
        # negative values fail immediately instead of being silently clamped.
        definition = ArtifactDefinition(artifact_id, position, value)
        self._artifact_id = definition.artifact_id
        self._position = definition.position
        self._value = definition.value

    @property
    def artifact_id(self) -> str:
        return self._artifact_id

    @property
    def position(self) -> Position:
        return self._position

    @property
    def value(self) -> int:
        return self._value`,
  },
  {
    id: 'student-enemy',
    filePath: 'src/student/enemy.py',
    shortName: 'enemy.py',
    primarySymbol: 'Enemy',
    layer: 'student',
    owner: 'Module Delta',
    role: 'Hazard Entity Wrapper',
    summary:
      'Read-only hazard wrapper storing enemy_id, Position, and nonnegative encounter_penalty; enforces strict types immediately via EnemyDefinition.',
    icon: 'shield-alert',
    accent: 'red',
    x: 70,
    y: 610,
    apiImports: ['EnemyDefinition', 'Position'],
    contracts: [
      {
        name: 'Enemy',
        kind: 'class',
        signature: 'Enemy(enemy_id: str, position: Position, encounter_penalty: int)',
        summary: 'Satisfies EnemyContract; detached once at the host boundary by to_enemy_definition.',
        fields: [
          '@property enemy_id -> str',
          '@property position -> Position',
          '@property encounter_penalty -> int',
        ],
      },
    ],
    highlightSymbols: {
      EnemyDefinition: 'api-values',
      Position: 'api-values',
    },
    sourceCode: `"""TODO: implement initial enemy data; introductory gameplay has no enemies."""

from src.api import EnemyDefinition, Position


class Enemy:
    """Expose read-only identity, position, and nonnegative encounter penalty."""

    def __init__(self, enemy_id: str, position: Position, encounter_penalty: int) -> None:
        # Mirror Character/Artifact: validate through the canonical definition so
        # bad ids/positions and negative penalties fail immediately.
        definition = EnemyDefinition(enemy_id, position, encounter_penalty)
        self._enemy_id = definition.enemy_id
        self._position = definition.position
        self._encounter_penalty = definition.encounter_penalty

    @property
    def enemy_id(self) -> str:
        return self._enemy_id

    @property
    def position(self) -> Position:
        return self._position

    @property
    def encounter_penalty(self) -> int:
        return self._encounter_penalty`,
  },
  {
    id: 'student-controller',
    filePath: 'src/student/controller.py',
    shortName: 'controller.py',
    primarySymbol: 'AgentController',
    layer: 'student',
    owner: 'Module Epsilon',
    role: 'Time-Expanded Dijkstra Solver',
    summary:
      'Runs Dijkstra shortest-path search over state tuples (Position, turn, frozenset[defeated_enemy_ids]), timing moves around moving patrols and choosing ENGAGE vs WAIT to reach exit at minimum cost.',
    icon: 'cpu',
    accent: 'orange',
    x: 70,
    y: 745,
    apiImports: ['Position', 'WorldAction', 'WorldActionType', 'WorldSnapshot'],
    contracts: [
      {
        name: 'AgentController',
        kind: 'class',
        signature: 'choose_action(self, state: WorldSnapshot, agent_id: str) -> WorldAction',
        summary: 'Implements AgentControllerContract; plans over time-expanded state space using heapq.',
        fields: [
          '_patrol_position(patrol, turn) -> Position',
          '_static_enemies(state) -> list[EnemyDefinition]',
          '_plan(state) -> list[(WorldActionType, str | None)] | None',
        ],
      },
    ],
    highlightSymbols: {
      Position: 'api-values',
      WorldAction: 'api-values',
      WorldActionType: 'api-values',
      WorldSnapshot: 'api-values',
    },
    sourceCode: `"""TODO: select one public action from each immutable world observation."""

import heapq

from src.api import Position, WorldAction, WorldActionType, WorldSnapshot


class AgentController:
    """A new controller is constructed for each run; arrival still needs EXIT."""

    def __init__(self) -> None:
        self.turn_count = 0

    @staticmethod
    def _patrol_position(patrol, turn):
        phase = (patrol.initial_phase + turn) % len(patrol.positions)
        return patrol.positions[phase]

    def _patrol_cells(self, state, turn):
        return [self._patrol_position(patrol, turn) for patrol in state.level.patrols]

    def _static_enemies(self, state):
        patrol_ids = {patrol.enemy_id for patrol in state.level.patrols}
        return [
            enemy for enemy in state.level.enemies
            if enemy.enemy_id not in state.defeated_enemy_ids
            and enemy.enemy_id not in patrol_ids
        ]

    def _plan(self, state):
        limit = state.deadline_turn if state.deadline_turn is not None else state.max_turns
        start_defeated = frozenset(state.defeated_enemy_ids)
        static_enemies = self._static_enemies(state)
        start = (state.agent_position, state.turn, start_defeated)
        dist = {start: 0}
        previous = {start: None}
        pending = [(0, start)]
        goal = None
        moves = (
            (0, 1, WorldActionType.MOVE_EAST),
            (0, -1, WorldActionType.MOVE_WEST),
            (1, 0, WorldActionType.MOVE_SOUTH),
            (-1, 0, WorldActionType.MOVE_NORTH),
        )
        while pending:
            cost, current = heapq.heappop(pending)
            if current not in dist or cost > dist[current]:
                continue
            position, turn, defeated = current
            if position == state.level.exit:
                goal = current
                break
            if turn + 1 >= limit:
                continue
            patrol_now = self._patrol_cells(state, turn)
            patrol_next = self._patrol_cells(state, turn + 1)
            for step_row, step_column, action_type in moves:
                step = Position(position.row + step_row, position.column + step_column)
                if not state.level.terrain.is_traversable(step):
                    continue
                if step in patrol_now or step in patrol_next:
                    continue
                if any(enemy.enemy_id not in defeated and enemy.position == step
                       for enemy in static_enemies):
                    continue
                node = (step, turn + 1, defeated)
                if cost + 1 < dist.get(node, float("inf")):
                    dist[node] = cost + 1
                    previous[node] = (current, action_type, None)
                    heapq.heappush(pending, (cost + 1, node))
            if position not in patrol_now and position not in patrol_next:
                for enemy in static_enemies:
                    if (enemy.enemy_id not in defeated
                            and abs(enemy.position.row - position.row)
                            + abs(enemy.position.column - position.column) == 1):
                        node = (position, turn + 1, defeated | {enemy.enemy_id})
                        step_cost = cost + 1 + enemy.encounter_penalty
                        if step_cost < dist.get(node, float("inf")):
                            dist[node] = step_cost
                            previous[node] = (current, WorldActionType.ENGAGE, enemy.enemy_id)
                            heapq.heappush(pending, (step_cost, node))
                if WorldActionType.WAIT in state.allowed_actions:
                    node = (position, turn + 1, defeated)
                    if cost + 1 < dist.get(node, float("inf")):
                        dist[node] = cost + 1
                        previous[node] = (current, WorldActionType.WAIT, None)
                        heapq.heappush(pending, (cost + 1, node))
        if goal is None:
            return None
        steps = []
        current = goal
        while current != start:
            current, action_type, target = previous[current]
            steps.append((action_type, target))
        steps.reverse()
        return steps

    def choose_action(self, state, agent_id) -> WorldAction:
        self.turn_count += 1
        position = state.agent_position
        if position == state.level.exit:
            return WorldAction(action_type=WorldActionType.EXIT)
        for artifact in state.level.artifacts:
            if (artifact.artifact_id not in state.collected_artifact_ids
                    and artifact.position == position
                    and position not in self._patrol_cells(state, state.turn + 1)):
                return WorldAction(action_type=WorldActionType.COLLECT, target_id=artifact.artifact_id)
        plan = self._plan(state)
        if plan:
            action_type, target_id = plan[0]
            return WorldAction(action_type=action_type, target_id=target_id)
        return WorldAction.wait()`,
  },
  {
    id: 'api-init',
    filePath: 'src/api/__init__.py',
    shortName: 'api/__init__.py',
    primarySymbol: 'API_VERSION = "v1"',
    layer: 'api',
    owner: 'Instructor API',
    role: 'Public v1 Barrel Export',
    summary:
      'Single public import surface for all src/student modules. Exposes 26 symbols across _values.py, _contracts.py, and _adapters.py with zero runtime or student dependencies.',
    icon: 'package',
    accent: 'yellow',
    x: 495,
    y: 120,
    apiImports: [],
    contracts: [
      {
        name: '__all__ (26 Public Exports)',
        kind: 'function',
        signature: 'API_VERSION: str = "v1"',
        summary: 'Re-exports values, structural Protocols, boundary adapters, and diagnostic exceptions.',
        fields: [
          'Values: Position, Terrain, WorldActionType, WorldAction, WorldSnapshot, TerrainTopology, TerrainGenerationSpec, LevelSpecification, LevelDefinition, CharacterDefinition, ArtifactDefinition, EnemyDefinition, PatrolDefinition, EnemyObservation',
          'Contracts: CharacterContract, ArtifactContract, EnemyContract, AgentControllerContract, TerrainGeneratorContract, LevelGeneratorContract',
          'Adapters & Errors: to_character_definition, to_artifact_definition, to_enemy_definition, ContractViolation, GenerationFailure',
        ],
      },
    ],
    highlightSymbols: {
      Position: 'api-values',
      Terrain: 'api-values',
      WorldActionType: 'api-values',
      WorldAction: 'api-values',
      WorldSnapshot: 'api-values',
      CharacterContract: 'api-contracts',
      ArtifactContract: 'api-contracts',
      EnemyContract: 'api-contracts',
      AgentControllerContract: 'api-contracts',
      TerrainGeneratorContract: 'api-contracts',
      LevelGeneratorContract: 'api-contracts',
      to_character_definition: 'api-adapters',
      to_artifact_definition: 'api-adapters',
      to_enemy_definition: 'api-adapters',
    },
    sourceCode: `"""Instructor-owned cumulative public v1 data and contracts; no runtime imports."""

from ._values import (
    Position, Terrain, WorldActionType, WorldAction, WorldSnapshot,
    TerrainTopology, TerrainGenerationSpec, LevelSpecification, LevelDefinition,
    CharacterDefinition, ArtifactDefinition, EnemyDefinition,
    PatrolDefinition, EnemyObservation, ContractViolation, GenerationFailure,
)
from ._contracts import (
    CharacterContract, ArtifactContract, EnemyContract, AgentControllerContract,
    TerrainGeneratorContract, LevelGeneratorContract,
)
from ._adapters import to_character_definition, to_artifact_definition, to_enemy_definition

API_VERSION: str = "v1"

__all__ = [
    "API_VERSION", "Position", "Terrain", "WorldActionType", "WorldAction",
    "WorldSnapshot", "CharacterContract", "ArtifactContract", "EnemyContract",
    "AgentControllerContract", "TerrainGeneratorContract", "LevelGeneratorContract",
    "TerrainTopology", "TerrainGenerationSpec", "LevelSpecification", "LevelDefinition",
    "CharacterDefinition", "ArtifactDefinition", "EnemyDefinition",
    "PatrolDefinition", "EnemyObservation", "to_character_definition",
    "to_artifact_definition", "to_enemy_definition", "ContractViolation", "GenerationFailure",
]`,
  },
  {
    id: 'api-contracts',
    filePath: 'src/api/_contracts.py',
    shortName: '_contracts.py',
    primarySymbol: '6 Protocol Contracts',
    layer: 'api',
    owner: 'Instructor API',
    role: 'Structural Typing Protocols',
    summary:
      'Defines the 6 typing.Protocol interfaces that student classes must satisfy structurally without inheriting from instructor base classes.',
    icon: 'file-code',
    accent: 'purple',
    x: 495,
    y: 330,
    apiImports: [
      'LevelDefinition',
      'LevelSpecification',
      'Position',
      'Terrain',
      'TerrainGenerationSpec',
      'WorldAction',
      'WorldSnapshot',
    ],
    contracts: [
      {
        name: 'CharacterContract',
        kind: 'protocol',
        signature: '@property def agent_id(self) -> str',
        summary: 'Implemented by src/student/character.py (Character)',
      },
      {
        name: 'ArtifactContract',
        kind: 'protocol',
        signature: 'artifact_id: str · position: Position · value: int',
        summary: 'Implemented by src/student/artifact.py (Artifact)',
      },
      {
        name: 'EnemyContract',
        kind: 'protocol',
        signature: 'enemy_id: str · position: Position · encounter_penalty: int',
        summary: 'Implemented by src/student/enemy.py (Enemy)',
      },
      {
        name: 'TerrainGeneratorContract',
        kind: 'protocol',
        signature: 'generate_terrain(self, specification: TerrainGenerationSpec, seed: int) -> Terrain',
        summary: 'Implemented by TerrainGenerator; injected into LevelGenerator.__init__',
      },
      {
        name: 'LevelGeneratorContract',
        kind: 'protocol',
        signature: 'generate_level(self, specification: LevelSpecification, seed: int) -> LevelDefinition',
        summary: 'Implemented by src/student/level_generator.py (LevelGenerator)',
      },
      {
        name: 'AgentControllerContract',
        kind: 'protocol',
        signature: 'choose_action(self, state: WorldSnapshot, agent_id: str) -> WorldAction',
        summary: 'Implemented by src/student/controller.py (AgentController)',
      },
    ],
    highlightSymbols: {
      LevelDefinition: 'api-values',
      LevelSpecification: 'api-values',
      Position: 'api-values',
      Terrain: 'api-values',
      TerrainGenerationSpec: 'api-values',
      WorldAction: 'api-values',
      WorldSnapshot: 'api-values',
    },
    sourceCode: `"""Structural instance contracts; concrete constructors are checked separately."""

from __future__ import annotations

from typing import Protocol

from ._values import (
    LevelDefinition, LevelSpecification, Position, Terrain, TerrainGenerationSpec,
    WorldAction, WorldSnapshot,
)


class CharacterContract(Protocol):
    @property
    def agent_id(self) -> str: ...


class ArtifactContract(Protocol):
    @property
    def artifact_id(self) -> str: ...
    @property
    def position(self) -> Position: ...
    @property
    def value(self) -> int: ...


class EnemyContract(Protocol):
    @property
    def enemy_id(self) -> str: ...
    @property
    def position(self) -> Position: ...
    @property
    def encounter_penalty(self) -> int: ...


class AgentControllerContract(Protocol):
    def choose_action(
        self, state: WorldSnapshot, agent_id: str,
    ) -> WorldAction: ...


class TerrainGeneratorContract(Protocol):
    def generate_terrain(
        self, specification: TerrainGenerationSpec, seed: int,
    ) -> Terrain: ...


class LevelGeneratorContract(Protocol):
    def generate_level(
        self, specification: LevelSpecification, seed: int,
    ) -> LevelDefinition: ...`,
  },
  {
    id: 'api-values',
    filePath: 'src/api/_values.py',
    shortName: '_values.py',
    primarySymbol: 'Canonical Frozen Values',
    layer: 'api',
    owner: 'Instructor API',
    role: 'Immutable Domain Models & Guards',
    summary:
      'Defines frozen slotted dataclasses (Position, Terrain, LevelDefinition, WorldSnapshot, WorldAction, PatrolDefinition), enums (TerrainTopology, WorldActionType), strict type/range guards (_integer, _identity, _exact), and exceptions.',
    icon: 'box',
    accent: 'blue',
    x: 495,
    y: 540,
    apiImports: [],
    contracts: [
      {
        name: 'Position & Terrain',
        kind: 'dataclass',
        signature: 'Position(row: int, column: int) · Terrain(terrain_rows: tuple[str, ...])',
        summary: 'Grid coordinates with manhattan_distance() and rectangular # / . traversability checks.',
      },
      {
        name: 'TerrainGenerationSpec & LevelSpecification',
        kind: 'dataclass',
        signature: '@dataclass(frozen=True, slots=True, kw_only=True)',
        summary: 'Validated configuration inputs passed to TerrainGenerator and LevelGenerator.',
      },
      {
        name: 'CharacterDefinition / ArtifactDefinition / EnemyDefinition',
        kind: 'dataclass',
        signature: 'Canonical entity definitions',
        summary: 'Used directly by student wrappers for eager __init__ validation and returned by _adapters.py.',
      },
      {
        name: 'WorldSnapshot & WorldAction',
        kind: 'dataclass',
        signature: 'WorldSnapshot(level, agent_position, turn, ..., enemy_observations)',
        summary: 'Turn-by-turn immutable observation fed to AgentController; returns WorldAction(WorldActionType, target_id).',
      },
      {
        name: 'ContractViolation & GenerationFailure',
        kind: 'exception',
        signature: 'ContractViolation(component, field, reason) · GenerationFailure(component, reason)',
        summary: 'Structured boundary diagnostic exceptions raised on adapter or generator failure.',
      },
    ],
    highlightSymbols: {},
    sourceCode: `"""Canonical immutable v1 values; no runtime or student dependencies."""
from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum


def _integer(value: object, name: str, minimum: int | None = None) -> None:
    if type(value) is not int:
        raise TypeError(f"{name} must be an integer, not bool or a coerced value.")
    if minimum is not None and value < minimum:
        raise ValueError(f"{name} is below its minimum.")


def _identity(value: object, name: str) -> None:
    if type(value) is not str:
        raise TypeError(f"{name} must be a string.")
    if not value or value != value.strip():
        raise ValueError(f"{name} must be nonempty and already trimmed.")


def _exact(value: object, expected: type, name: str) -> None:
    if type(value) is not expected:
        raise TypeError(f"{name} must be a canonical {expected.__name__}.")


@dataclass(frozen=True, slots=True, order=True)
class Position:
    row: int
    column: int

    def __post_init__(self) -> None:
        _integer(self.row, "row")
        _integer(self.column, "column")

    def manhattan_distance(self, other: Position) -> int:
        _exact(other, Position, "other")
        return abs(self.row - other.row) + abs(self.column - other.column)


@dataclass(frozen=True, slots=True)
class Terrain:
    terrain_rows: tuple[str, ...]

    def __post_init__(self) -> None:
        _exact(self.terrain_rows, tuple, "terrain_rows")
        if not self.terrain_rows:
            raise ValueError("Terrain must contain rows.")
        width = len(self.terrain_rows[0])
        if any(len(row) != width or set(row) - {"#", "."} for row in self.terrain_rows):
            raise ValueError("Terrain must be rectangular and contain only # and .")

    @property
    def rows(self) -> int:
        return len(self.terrain_rows)

    @property
    def columns(self) -> int:
        return len(self.terrain_rows[0])

    def is_in_bounds(self, position: Position) -> bool:
        _exact(position, Position, "position")
        return 0 <= position.row < self.rows and 0 <= position.column < self.columns

    def is_traversable(self, position: Position) -> bool:
        return self.is_in_bounds(position) and self.terrain_rows[position.row][position.column] == "."


class TerrainTopology(str, Enum):
    GENERAL = "GENERAL"
    STRAIGHT_PATH = "STRAIGHT_PATH"
    BENT_PATH = "BENT_PATH"
    BRANCHING_TREE = "BRANCHING_TREE"


class WorldActionType(str, Enum):
    MOVE_NORTH = "MOVE_NORTH"
    MOVE_SOUTH = "MOVE_SOUTH"
    MOVE_WEST = "MOVE_WEST"
    MOVE_EAST = "MOVE_EAST"
    COLLECT = "COLLECT"
    INTERACT = "INTERACT"
    ENGAGE = "ENGAGE"
    WAIT = "WAIT"
    EXIT = "EXIT"


@dataclass(frozen=True, slots=True)
class WorldAction:
    action_type: WorldActionType
    target_id: str | None = field(default=None, kw_only=True)

    @classmethod
    def wait(cls) -> WorldAction:
        return cls(WorldActionType.WAIT)


# Also defines: CharacterDefinition, ArtifactDefinition, EnemyDefinition,
# TerrainGenerationSpec, LevelSpecification, PatrolDefinition,
# EnemyObservation, LevelDefinition, WorldSnapshot,
# ContractViolation, GenerationFailure`,
  },
  {
    id: 'api-adapters',
    filePath: 'src/api/_adapters.py',
    shortName: '_adapters.py',
    primarySymbol: 'Boundary Adapters',
    layer: 'api',
    owner: 'Instructor API',
    role: 'Capture-Once Detachment',
    summary:
      'Reads student Character, Artifact, and Enemy properties exactly once, rejects subclassed Position hooks with _exact, and detaches into immutable canonical definitions or raises ContractViolation.',
    icon: 'arrow-left-right',
    accent: 'aqua',
    x: 495,
    y: 745,
    apiImports: [
      'ArtifactContract',
      'CharacterContract',
      'EnemyContract',
      'ArtifactDefinition',
      'CharacterDefinition',
      'ContractViolation',
      'EnemyDefinition',
      'Position',
    ],
    contracts: [
      {
        name: 'to_character_definition',
        kind: 'function',
        signature: 'to_character_definition(source: CharacterContract) -> CharacterDefinition',
        summary: 'Captures source.agent_id once; raises ContractViolation on missing/failing getter or invalid string.',
      },
      {
        name: 'to_artifact_definition',
        kind: 'function',
        signature: 'to_artifact_definition(source: ArtifactContract) -> ArtifactDefinition',
        summary: 'Captures artifact_id, position, value once and reconstructs a detached Position.',
      },
      {
        name: 'to_enemy_definition',
        kind: 'function',
        signature: 'to_enemy_definition(source: EnemyContract) -> EnemyDefinition',
        summary: 'Captures enemy_id, position, encounter_penalty once and reconstructs a detached Position.',
      },
    ],
    highlightSymbols: {
      CharacterContract: 'api-contracts',
      ArtifactContract: 'api-contracts',
      EnemyContract: 'api-contracts',
      CharacterDefinition: 'api-values',
      ArtifactDefinition: 'api-values',
      EnemyDefinition: 'api-values',
      ContractViolation: 'api-values',
      Position: 'api-values',
    },
    sourceCode: `"""Capture once, validate locally, and detach student entity data."""

from __future__ import annotations

from ._contracts import ArtifactContract, CharacterContract, EnemyContract
from ._values import (
    ArtifactDefinition, CharacterDefinition, ContractViolation, EnemyDefinition,
    Position, _exact, _identity, _integer,
)


def to_character_definition(source: CharacterContract) -> CharacterDefinition:
    try:
        captured = source.agent_id
    except AttributeError:
        raise ContractViolation("Character", "agent_id", "missing member") from None
    except Exception:
        raise ContractViolation("Character", "agent_id", "getter failed") from None
    try:
        return CharacterDefinition(captured)
    except (TypeError, ValueError):
        raise ContractViolation(
            "Character", "agent_id", "must be a nonempty trimmed string",
        ) from None


def _capture(source: object, component: str, name: str) -> object:
    try:
        return getattr(source, name)
    except AttributeError:
        raise ContractViolation(component, name, "missing member") from None
    except Exception:
        raise ContractViolation(component, name, "getter failed") from None


def _entity_values(source: object, component: str, id_field: str, amount_field: str) -> tuple[str, Position, int]:
    identity = _capture(source, component, id_field)
    position = _capture(source, component, "position")
    amount = _capture(source, component, amount_field)
    try:
        _identity(identity, id_field)
    except (TypeError, ValueError):
        raise ContractViolation(component, id_field, "must be a nonempty trimmed string") from None
    try:
        _exact(position, Position, "position")
        detached_position = Position(position.row, position.column)
    except (AttributeError, TypeError, ValueError):
        raise ContractViolation(component, "position", "must be a canonical Position with integer coordinates") from None
    try:
        _integer(amount, amount_field, 0)
    except (TypeError, ValueError):
        raise ContractViolation(component, amount_field, "must be a nonnegative integer") from None
    return identity, detached_position, amount


def to_artifact_definition(source: ArtifactContract) -> ArtifactDefinition:
    return ArtifactDefinition(*_entity_values(source, "Artifact", "artifact_id", "value"))


def to_enemy_definition(source: EnemyContract) -> EnemyDefinition:
    return EnemyDefinition(*_entity_values(source, "Enemy", "enemy_id", "encounter_penalty"))`,
  },
  {
    id: 'runtime-loader',
    filePath: 'src/framework/submission/loader.py',
    shortName: 'loader.py',
    primarySymbol: 'StudentLoader',
    layer: 'runtime',
    owner: 'Framework',
    role: 'Import Boundary Sandbox',
    summary:
      'MetaPathFinder/Loader that intercepts student imports, ensures src/student modules can only import src.api, stdlib, or pinned src.student helpers, and pins host src.api identity.',
    icon: 'lock',
    accent: 'purple',
    x: 910,
    y: 230,
    apiImports: ['sys.modules["src.api"]'],
    contracts: [
      {
        name: 'StudentLoader',
        kind: 'class',
        signature: 'load_component(descriptor, root) -> type',
        summary: 'Verifies SHA-256 manifest, installs import & audit hooks, and loads one of the 6 ENTRIES.',
        fields: [
          '_allowed(name) -> permits src.api, src.student, stdlib',
          'audit(event, args) -> blocks subprocess / os.system child processes',
          'component(name) -> returns verified student class factory',
        ],
      },
    ],
    highlightSymbols: {
      'src.api': 'api-init',
    },
    sourceCode: `"""Dynamic import boundary for cooperative development submissions."""
import builtins, importlib, importlib.abc, sys, types
from .identity import ENTRIES, SubmissionError, source_bytes, verify_sources

class ImportBoundaryError(ImportError):
    pass

class StudentLoader(importlib.abc.MetaPathFinder, importlib.abc.Loader):
    def __init__(self, root, manifest):
        self.root, self.manifest = Path(root).resolve(), manifest
        self.files = {p["path"] for p in manifest["sources"]}
        self.public_root = types.ModuleType("src")
        self.public_root.api = sys.modules["src.api"]
        self.public_root.__path__ = []

    def _allowed(self, name):
        if (name in ("src", "src.api", "src.student")
                or name.startswith(("src.api.", "src.student."))
                or name.split(".")[0] in sys.stdlib_module_names
                or name.split(".")[0] in sys.builtin_module_names):
            return
        raise ImportBoundaryError("FORBIDDEN_IMPORT")

    def component(self, component):
        if component not in ENTRIES:
            raise SubmissionError("UNKNOWN_COMPONENT")
        module = self.original_import_module(ENTRIES[component][:-3].replace("/", "."))
        factory = getattr(module, component, None)
        if not isinstance(factory, type):
            raise SubmissionError("CLASS_MISSING_OR_NOT_CLASS")
        return factory`,
  },
  {
    id: 'runtime-worker',
    filePath: 'src/workbench/worker.py',
    shortName: 'worker.py',
    primarySymbol: 'Host Worker & Referee',
    layer: 'runtime',
    owner: 'Workbench',
    role: 'Execution & Validation Harness',
    summary:
      'Loads student components via StudentLoader, detaches Character/Artifact/Enemy instances through src.api adapters, runs LevelGenerator/TerrainGenerator, and steps AgentController.',
    icon: 'workflow',
    accent: 'orange',
    x: 910,
    y: 540,
    apiImports: [
      'Position',
      'to_character_definition',
      'to_artifact_definition',
      'to_enemy_definition',
      'GenerationFailure',
      'ContractViolation',
    ],
    contracts: [
      {
        name: 'student_diagnostic',
        kind: 'function',
        signature: 'student_diagnostic(exc, component=None, member=None) -> dict | None',
        summary: 'Maps traceback frames inside verified src/student/*.py files to structured error kinds.',
      },
    ],
    highlightSymbols: {
      Position: 'api-values',
      to_character_definition: 'api-adapters',
      to_artifact_definition: 'api-adapters',
      to_enemy_definition: 'api-adapters',
      GenerationFailure: 'api-values',
      ContractViolation: 'api-values',
      StudentLoader: 'runtime-loader',
    },
    sourceCode: `"""Fixed private worker entry for public development callbacks; never a grader."""

from src.api import (
    Position, to_character_definition, to_artifact_definition,
    to_enemy_definition, GenerationFailure, ContractViolation,
)
from src.framework.submission.identity import ENTRIES, SubmissionError, source_bytes, verify_sources
from src.framework.submission.loader import StudentLoader, ImportBoundaryError

members = {
    "Character": {"__init__", "agent_id"},
    "Artifact": {"__init__", "artifact_id", "position", "value"},
    "Enemy": {"__init__", "enemy_id", "position", "encounter_penalty"},
    "AgentController": {"__init__", "choose_action"},
    "TerrainGenerator": {"__init__", "generate_terrain"},
    "LevelGenerator": {"__init__", "generate_level"},
}`,
  },
];

export const PROJECT_EDGES: ProjectEdge[] = [
  // Student -> api/__init__.py (Imports)
  {
    id: 'e-terrain-api',
    source: 'student-terrain',
    target: 'api-init',
    kind: 'imports',
    label: 'imports Terrain, Spec, Topology',
    symbols: ['Terrain', 'TerrainGenerationSpec', 'TerrainTopology'],
    explanation: 'terrain_generator.py imports Terrain, TerrainGenerationSpec, and TerrainTopology from src.api.',
  },
  {
    id: 'e-level-api',
    source: 'student-level',
    target: 'api-init',
    kind: 'imports',
    label: 'imports 8 API symbols',
    symbols: [
      'ArtifactDefinition',
      'CharacterDefinition',
      'EnemyDefinition',
      'LevelDefinition',
      'LevelSpecification',
      'Position',
      'TerrainGeneratorContract',
      'TerrainTopology',
    ],
    explanation: 'level_generator.py imports entity definitions, LevelSpecification, LevelDefinition, Position, and TerrainGeneratorContract from src.api.',
  },
  {
    id: 'e-char-api',
    source: 'student-character',
    target: 'api-init',
    kind: 'imports',
    label: 'imports CharacterDefinition',
    symbols: ['CharacterDefinition'],
    explanation: 'character.py imports CharacterDefinition from src.api for eager ID validation.',
  },
  {
    id: 'e-art-api',
    source: 'student-artifact',
    target: 'api-init',
    kind: 'imports',
    label: 'imports ArtifactDefinition, Position',
    symbols: ['ArtifactDefinition', 'Position'],
    explanation: 'artifact.py imports ArtifactDefinition and Position from src.api.',
  },
  {
    id: 'e-enemy-api',
    source: 'student-enemy',
    target: 'api-init',
    kind: 'imports',
    label: 'imports EnemyDefinition, Position',
    symbols: ['EnemyDefinition', 'Position'],
    explanation: 'enemy.py imports EnemyDefinition and Position from src.api.',
  },
  {
    id: 'e-ctrl-api',
    source: 'student-controller',
    target: 'api-init',
    kind: 'imports',
    label: 'imports WorldSnapshot, WorldAction',
    symbols: ['Position', 'WorldAction', 'WorldActionType', 'WorldSnapshot'],
    explanation: 'controller.py imports Position, WorldAction, WorldActionType, and WorldSnapshot from src.api.',
  },

  // Student -> _contracts.py (Implements Protocol)
  {
    id: 'e-terrain-contract',
    source: 'student-terrain',
    target: 'api-contracts',
    kind: 'implements',
    label: 'implements TerrainGeneratorContract',
    symbols: ['TerrainGeneratorContract'],
    explanation: 'TerrainGenerator.generate_terrain(specification, seed) fulfills TerrainGeneratorContract.',
  },
  {
    id: 'e-level-contract',
    source: 'student-level',
    target: 'api-contracts',
    kind: 'implements',
    label: 'injects & implements Contracts',
    symbols: ['TerrainGeneratorContract', 'LevelGeneratorContract'],
    explanation: 'LevelGenerator takes a TerrainGeneratorContract in __init__ and implements LevelGeneratorContract.',
  },
  {
    id: 'e-char-contract',
    source: 'student-character',
    target: 'api-contracts',
    kind: 'implements',
    label: 'implements CharacterContract',
    symbols: ['CharacterContract'],
    explanation: 'Character exposes @property agent_id -> str required by CharacterContract.',
  },
  {
    id: 'e-art-contract',
    source: 'student-artifact',
    target: 'api-contracts',
    kind: 'implements',
    label: 'implements ArtifactContract',
    symbols: ['ArtifactContract'],
    explanation: 'Artifact exposes artifact_id, position, and value properties required by ArtifactContract.',
  },
  {
    id: 'e-enemy-contract',
    source: 'student-enemy',
    target: 'api-contracts',
    kind: 'implements',
    label: 'implements EnemyContract',
    symbols: ['EnemyContract'],
    explanation: 'Enemy exposes enemy_id, position, and encounter_penalty properties required by EnemyContract.',
  },
  {
    id: 'e-ctrl-contract',
    source: 'student-controller',
    target: 'api-contracts',
    kind: 'implements',
    label: 'implements AgentControllerContract',
    symbols: ['AgentControllerContract'],
    explanation: 'AgentController.choose_action(state, agent_id) fulfills AgentControllerContract.',
  },

  // Student -> Student (Delegation)
  {
    id: 'e-level-terrain',
    source: 'student-level',
    target: 'student-terrain',
    kind: 'delegates',
    label: 'calls generate_terrain(spec, seed)',
    symbols: ['self._generator.generate_terrain'],
    explanation: 'LevelGenerator calls self._generator.generate_terrain(specification.terrain_spec, seed) through the injected contract.',
    callerSnippet: {
      file: 'src/student/level_generator.py',
      symbol: 'LevelGenerator.generate_level',
      lineRange: 'lines 81-83',
      code: `def generate_level(self, specification: LevelSpecification, seed: int) -> LevelDefinition:
    rng = random.Random(seed)
    # Delegates terrain carving to the injected TerrainGeneratorContract
    terrain = self._generator.generate_terrain(specification.terrain_spec, seed)
    open_tiles = self._open_tiles(terrain)`,
      explanation: 'LevelGenerator delegates grid construction without knowing concrete terrain algorithms.',
    },
    calleeSnippet: {
      file: 'src/student/terrain_generator.py',
      symbol: 'TerrainGenerator.generate_terrain',
      lineRange: 'lines 77-83',
      code: `def generate_terrain(self, specification: TerrainGenerationSpec, seed: int) -> Terrain:
    self._last_seed = seed
    self._last_spec = specification
    self._generated += 1
    rng = random.Random(seed)
    rows, columns = specification.rows, specification.columns
    ...
    return Terrain(terrain_rows=tuple(''.join(entry) for entry in grid))`,
      explanation: 'TerrainGenerator fulfills TerrainGeneratorContract using seeded PRNG and returns immutable Terrain.',
    },
    dataHandshake: 'Passes: TerrainGenerationSpec (dimensions, open tile bounds, topology) + seed: int. Returns: Terrain(terrain_rows).',
    branchNote: 'Direct student-to-student dependency injection branch.',
  },

  // Student -> _values.py (Constructs / Reads)
  {
    id: 'e-terrain-values',
    source: 'student-terrain',
    target: 'api-values',
    kind: 'instantiates',
    label: 'constructs Terrain',
    symbols: ['Terrain', 'TerrainTopology', 'TerrainGenerationSpec'],
    explanation: 'Builds a 2D # / . grid and returns an immutable Terrain(terrain_rows=...) instance.',
  },
  {
    id: 'e-level-values',
    source: 'student-level',
    target: 'api-values',
    kind: 'instantiates',
    label: 'constructs LevelDefinition',
    symbols: ['LevelDefinition', 'Position', 'CharacterDefinition', 'ArtifactDefinition', 'EnemyDefinition'],
    explanation: 'Assembles start/exit Positions, CharacterDefinition, ArtifactDefinitions, and EnemyDefinitions into LevelDefinition.',
  },
  {
    id: 'e-char-values',
    source: 'student-character',
    target: 'api-values',
    kind: 'instantiates',
    label: 'validates via CharacterDefinition',
    symbols: ['CharacterDefinition'],
    explanation: 'Constructs CharacterDefinition(agent_id) in __init__ so invalid strings fail immediately.',
  },
  {
    id: 'e-art-values',
    source: 'student-artifact',
    target: 'api-values',
    kind: 'instantiates',
    label: 'validates via ArtifactDefinition',
    symbols: ['ArtifactDefinition', 'Position'],
    explanation: 'Constructs ArtifactDefinition(artifact_id, position, value) in __init__.',
  },
  {
    id: 'e-enemy-values',
    source: 'student-enemy',
    target: 'api-values',
    kind: 'instantiates',
    label: 'validates via EnemyDefinition',
    symbols: ['EnemyDefinition', 'Position'],
    explanation: 'Constructs EnemyDefinition(enemy_id, position, encounter_penalty) in __init__.',
  },
  {
    id: 'e-ctrl-values',
    source: 'student-controller',
    target: 'api-values',
    kind: 'instantiates',
    label: 'reads Snapshot / returns WorldAction',
    symbols: ['WorldSnapshot', 'WorldAction', 'WorldActionType', 'Position'],
    explanation: 'Reads immutable terrain/patrols/enemies from WorldSnapshot and emits WorldAction.',
  },

  // Internal src/api connections
  {
    id: 'e-init-values',
    source: 'api-init',
    target: 'api-values',
    kind: 'imports',
    label: 're-exports 17 values & errors',
    symbols: ['Position', 'Terrain', 'WorldSnapshot', 'LevelDefinition', 'ContractViolation'],
    explanation: 'src/api/__init__.py re-exports all immutable value types, enums, and boundary exceptions from _values.py.',
  },
  {
    id: 'e-init-contracts',
    source: 'api-init',
    target: 'api-contracts',
    kind: 'imports',
    label: 're-exports 6 Protocols',
    symbols: ['TerrainGeneratorContract', 'LevelGeneratorContract', 'AgentControllerContract'],
    explanation: 'src/api/__init__.py re-exports all 6 structural Protocols from _contracts.py.',
  },
  {
    id: 'e-init-adapters',
    source: 'api-init',
    target: 'api-adapters',
    kind: 'imports',
    label: 're-exports 3 adapters',
    symbols: ['to_character_definition', 'to_artifact_definition', 'to_enemy_definition'],
    explanation: 'src/api/__init__.py re-exports the 3 capture-once adapter helpers from _adapters.py.',
  },
  {
    id: 'e-contracts-values',
    source: 'api-contracts',
    target: 'api-values',
    kind: 'instantiates',
    label: 'type-annotates signatures',
    symbols: ['Terrain', 'LevelDefinition', 'WorldSnapshot', 'WorldAction'],
    explanation: '_contracts.py imports canonical types from _values.py to define Protocol parameter & return types.',
  },
  {
    id: 'e-adapters-contracts',
    source: 'api-adapters',
    target: 'api-contracts',
    kind: 'adapts',
    label: 'accepts entity Protocols',
    symbols: ['CharacterContract', 'ArtifactContract', 'EnemyContract'],
    explanation: 'Adapters type-accept CharacterContract, ArtifactContract, and EnemyContract.',
  },
  {
    id: 'e-adapters-values',
    source: 'api-adapters',
    target: 'api-values',
    kind: 'adapts',
    label: 'detaches into Definitions',
    symbols: ['CharacterDefinition', 'ArtifactDefinition', 'EnemyDefinition', 'ContractViolation'],
    explanation: 'Reads getters once, checks _exact(Position), returns canonical definitions or raises ContractViolation.',
  },

  // Runtime -> API & Student
  {
    id: 'e-loader-api',
    source: 'runtime-loader',
    target: 'api-init',
    kind: 'guards',
    label: 'pins host src.api module',
    symbols: ['sys.modules["src.api"]'],
    explanation: 'StudentLoader binds public_root.api to the instructor-owned src.api module and blocks forbidden imports.',
  },
  {
    id: 'e-loader-student',
    source: 'runtime-loader',
    target: 'student-terrain',
    kind: 'guards',
    label: 'loads verified src/student/*',
    symbols: ['ENTRIES', 'load_component'],
    explanation: 'StudentLoader verifies SHA-256 digests and loads all 6 entry classes from src/student/*.py.',
  },
  {
    id: 'e-worker-loader',
    source: 'runtime-worker',
    target: 'runtime-loader',
    kind: 'delegates',
    label: 'resolves student classes',
    symbols: ['StudentLoader', 'ImportBoundaryError'],
    explanation: 'worker.py invokes StudentLoader to safely import TerrainGenerator, LevelGenerator, entities, and AgentController.',
  },
  {
    id: 'e-worker-adapters',
    source: 'runtime-worker',
    target: 'api-adapters',
    kind: 'adapts',
    label: 'detaches student entities',
    symbols: ['to_character_definition', 'to_artifact_definition', 'to_enemy_definition'],
    explanation: 'worker.py passes student Character/Artifact/Enemy instances through _adapters.py before simulation.',
  },
  {
    id: 'e-worker-ctrl',
    source: 'runtime-worker',
    target: 'student-controller',
    kind: 'delegates',
    label: 'steps choose_action(snapshot)',
    symbols: ['WorldSnapshot', 'WorldAction'],
    explanation: 'Host simulation feeds immutable WorldSnapshot turns into AgentController.choose_action and applies WorldAction.',
  },
];

export const FLOW_STEPS: FlowStep[] = [
  {
    id: 'step-sandbox',
    stepNumber: 1,
    title: 'Sandbox & Load Student Modules',
    subtitle: 'loader.py pins src.api and restricts imports',
    activeNodes: ['runtime-loader', 'api-init', 'runtime-worker'],
    activeEdges: ['e-loader-api', 'e-loader-student', 'e-worker-loader'],
    description:
      'StudentLoader hashes every file in src/student/ against the manifest, installs a MetaPathFinder import hook, and injects the instructor-owned src.api module while blocking forbidden external imports or child processes.',
    codeExcerpt: `def _allowed(self, name):
    if (name in ("src", "src.api", "src.student")
            or name.startswith(("src.api.", "src.student."))
            or name.split(".")[0] in sys.stdlib_module_names):
        return
    raise ImportBoundaryError("FORBIDDEN_IMPORT")`,
    apiBoundaryNote: 'src/student/* may only import src.api, Python stdlib, or sibling src.student modules.',
  },
  {
    id: 'step-terrain',
    stepNumber: 2,
    title: 'Generate Deterministic Terrain',
    subtitle: 'TerrainGenerator.generate_terrain(spec, seed) → Terrain',
    activeNodes: ['student-terrain', 'api-contracts', 'api-values', 'api-init'],
    activeEdges: ['e-terrain-api', 'e-terrain-contract', 'e-terrain-values'],
    description:
      'TerrainGenerator receives a frozen TerrainGenerationSpec and integer seed. Using a local random.Random(seed), it carves STRAIGHT_PATH, BENT_PATH, BRANCHING_TREE (acyclic degree-3 check), or GENERAL corridors and returns an immutable Terrain.',
    codeExcerpt: `topology = specification.topology
if topology is TerrainTopology.BRANCHING_TREE:
    opened = self._grow_tree(rng, rows, columns, target, acyclic=True)
    for _ in range(attempts):
        if len(opened) == target and self._has_branch(opened):
            break
        opened = self._grow_tree(rng, rows, columns, target, acyclic=True)
return Terrain(terrain_rows=tuple(''.join(entry) for entry in grid))`,
    apiBoundaryNote: 'Terrain.__post_init__ guarantees rectangular rows containing only "#" and ".".',
  },
  {
    id: 'step-level',
    stepNumber: 3,
    title: 'Assemble Level via Injected Generator',
    subtitle: 'LevelGenerator.generate_level(spec, seed) → LevelDefinition',
    activeNodes: ['student-level', 'student-terrain', 'api-contracts', 'api-values'],
    activeEdges: ['e-level-terrain', 'e-level-contract', 'e-level-values'],
    description:
      'LevelGenerator never constructs TerrainGenerator itself; it calls the injected TerrainGeneratorContract. It locates degree-1 endpoints or Manhattan-bounded tiles, places non-overlapping artifacts and enemies, and builds LevelDefinition.',
    codeExcerpt: `terrain = self._generator.generate_terrain(specification.terrain_spec, seed)
open_tiles = self._open_tiles(terrain)
start, exit_pos = self._pick_endpoints(rng, specification, terrain, open_tiles)
artifacts, enemies = self._place_entities(rng, specification, open_tiles, start, exit_pos)
return LevelDefinition(level_id=..., terrain=terrain, start=start, exit=exit_pos, ...)`,
    apiBoundaryNote: 'LevelDefinition sorts artifacts, enemies, and patrols deterministically by ID.',
  },
  {
    id: 'step-entities',
    stepNumber: 4,
    title: 'Validate & Detach Student Entities',
    subtitle: '_adapters.py converts Character, Artifact, Enemy once',
    activeNodes: ['student-character', 'student-artifact', 'student-enemy', 'api-adapters', 'runtime-worker', 'api-values'],
    activeEdges: ['e-char-values', 'e-art-values', 'e-enemy-values', 'e-worker-adapters', 'e-adapters-values'],
    description:
      'Student entities validate inputs up front using CharacterDefinition, ArtifactDefinition, and EnemyDefinition. At the host boundary, worker.py calls to_character_definition, to_artifact_definition, and to_enemy_definition to read properties once and detach Positions.',
    codeExcerpt: `_exact(position, Position, "position")
detached_position = Position(position.row, position.column)
# Rejects Position subclasses or mutating getters before simulation starts`,
    apiBoundaryNote: 'Any invalid type, missing property, or getter exception raises ContractViolation.',
  },
  {
    id: 'step-solve',
    stepNumber: 5,
    title: 'Solve WorldSnapshot with Dijkstra',
    subtitle: 'AgentController.choose_action(state, agent_id) → WorldAction',
    activeNodes: ['runtime-worker', 'student-controller', 'api-values', 'api-contracts'],
    activeEdges: ['e-worker-ctrl', 'e-ctrl-values', 'e-ctrl-contract', 'e-ctrl-api'],
    description:
      'Each turn, the host constructs a frozen WorldSnapshot with patrol schedules and agent position. AgentController._plan runs Dijkstra over (Position, turn, frozenset[defeated]) to dodge moving patrols, ENGAGE blocking static enemies, COLLECT artifacts, and EXIT.',
    codeExcerpt: `start = (state.agent_position, state.turn, frozenset(state.defeated_enemy_ids))
patrol_now = self._patrol_cells(state, turn)
patrol_next = self._patrol_cells(state, turn + 1)
if step in patrol_now or step in patrol_next:
    continue`,
    apiBoundaryNote: 'WorldSnapshot and LevelDefinition are frozen; the controller returns one WorldAction per turn.',
  },
];

export interface BranchScenario {
  id: string;
  title: string;
  category: 'Module Delegation' | 'Graph Algorithm Branch' | 'Contract Boundary' | 'Sandbox Security' | 'Git Branch';
  summary: string;
  sourceModule: string;
  targetModule: string;
  sourceNodeId?: string;
  targetNodeId?: string;
  callerSnippet: CodeSnippet;
  calleeSnippet: CodeSnippet;
  dataContract: {
    inputs: string[];
    outputs: string[];
    invariants: string[];
  };
  graphPrinciple: string;
}

export const BRANCH_SCENARIOS: BranchScenario[] = [
  {
    id: 'branch-level-terrain',
    title: 'Level Generator ➔ Injected Terrain Generator',
    category: 'Module Delegation',
    summary:
      'How Module Beta\'s level_generator.py branches into Module Alpha\'s terrain_generator.py using the TerrainGeneratorContract Protocol without importing concrete classes.',
    sourceModule: 'src/student/level_generator.py',
    targetModule: 'src/student/terrain_generator.py',
    sourceNodeId: 'student-level',
    targetNodeId: 'student-terrain',
    callerSnippet: {
      file: 'src/student/level_generator.py',
      symbol: 'LevelGenerator.generate_level',
      lineRange: 'lines 81-86',
      code: `def generate_level(self, specification: LevelSpecification, seed: int) -> LevelDefinition:
    rng = random.Random(seed)
    # BRANCH: delegates to injected generator
    terrain = self._generator.generate_terrain(specification.terrain_spec, seed)
    open_tiles = self._open_tiles(terrain)
    start, exit_pos = self._pick_endpoints(rng, specification, terrain, open_tiles)`,
      explanation: 'LevelGenerator does not construct TerrainGenerator directly. It calls the member saved in __init__.',
    },
    calleeSnippet: {
      file: 'src/student/terrain_generator.py',
      symbol: 'TerrainGenerator.generate_terrain',
      lineRange: 'lines 77-84',
      code: `def generate_terrain(self, specification: TerrainGenerationSpec, seed: int) -> Terrain:
    self._last_seed = seed
    self._last_spec = specification
    self._generated += 1
    rng = random.Random(seed)
    ...
    return Terrain(terrain_rows=tuple(''.join(entry) for entry in grid))`,
      explanation: 'TerrainGenerator computes the grid using local random.Random(seed) and returns canonical immutable Terrain.',
    },
    dataContract: {
      inputs: ['specification.terrain_spec: TerrainGenerationSpec', 'seed: int (deterministic)'],
      outputs: ['terrain: Terrain (tuple of row strings containing only "#" and ".")'],
      invariants: [
        'Deterministic across fresh instances with identical seed and spec',
        'Output rows must be rectangular and contain only wall ("#") and floor (".")',
        'Does not mutate any global random state',
      ],
    },
    graphPrinciple:
      'Module 7 §1: Structural decoupling. The caller depends on the Protocol contract edge rather than a concrete implementation class, forming an acyclic dependency graph.',
  },
  {
    id: 'branch-tree-topology',
    title: 'BRANCHING_TREE Branch Detection in TerrainGenerator',
    category: 'Graph Algorithm Branch',
    summary:
      'How terrain_generator.py creates and validates genuine tree branching: preventing cycles (acyclic=True) while searching for degree >= 3 junction vertices.',
    sourceModule: 'src/student/terrain_generator.py',
    targetModule: 'src/api/_values.py (TerrainTopology.BRANCHING_TREE)',
    sourceNodeId: 'student-terrain',
    targetNodeId: 'api-values',
    callerSnippet: {
      file: 'src/student/terrain_generator.py',
      symbol: 'TerrainGenerator._grow_tree & _has_branch',
      lineRange: 'lines 63-75',
      code: `@staticmethod
def _has_branch(opened):
    # Tests whether any floor cell touches >= 3 floor neighbors (branch junction)
    for row, column in opened:
        degree = sum((neighbor in opened) for neighbor in (
            (row - 1, column), (row + 1, column), (row, column - 1), (row, column + 1)
        ))
        if degree >= 3:
            return True
    return False`,
      explanation: 'Calculates the vertex degree in the floor graph. A node with degree >= 3 guarantees a branch bifurcation.',
    },
    calleeSnippet: {
      file: 'src/student/terrain_generator.py',
      symbol: 'TerrainGenerator.generate_terrain (BRANCHING_TREE branch)',
      lineRange: 'lines 93-100',
      code: `elif topology is TerrainTopology.BRANCHING_TREE:
    # Grow candidate trees until one hits the target open count and
    # contains a degree-3 branch.
    attempts = max(specification.max_attempts * 4, 8)
    opened = self._grow_tree(rng, rows, columns, target, acyclic=True)
    for _ in range(attempts):
        if len(opened) == target and self._has_branch(opened):
            break
        opened = self._grow_tree(rng, rows, columns, target, acyclic=True)`,
      explanation: 'Repeatedly explores candidate trees with the seeded rng until target count and degree-3 branch exist.',
    },
    dataContract: {
      inputs: ['opened: set[tuple[int, int]] (active floor coordinates)'],
      outputs: ['bool (True if any coordinate has degree >= 3)'],
      invariants: [
        'acyclic=True enforces connections == 1 on expansion, preventing cycles',
        'degree >= 3 creates at least one fork so the path is not a single degenerate corridor',
      ],
    },
    graphPrinciple:
      'Module 7 §1 & §2: A tree has no cycles and a unique simple path between any pair of vertices. When degree >= 3, multiple branches radiate from the junction.',
  },
  {
    id: 'branch-dijkstra-search',
    title: 'AgentController Dijkstra Search State-Space Branches',
    category: 'Graph Algorithm Branch',
    summary:
      'How Module Epsilon\'s controller branches across 3 action categories (orthogonal moves, static enemy engagements, and wait pauses) over time-expanded state tuples.',
    sourceModule: 'src/student/controller.py',
    targetModule: 'src/api/_values.py (WorldSnapshot & WorldAction)',
    sourceNodeId: 'student-controller',
    targetNodeId: 'api-values',
    callerSnippet: {
      file: 'src/student/controller.py',
      symbol: 'AgentController._plan (Branching loop)',
      lineRange: 'lines 63-87',
      code: `# BRANCH 1: Orthogonal moves (East, West, South, North)
for step_row, step_column, action_type in moves:
    step = Position(position.row + step_row, position.column + step_column)
    if not state.level.terrain.is_traversable(step):
        continue
    if step in patrol_now or step in patrol_next:
        continue
    node = (step, turn + 1, defeated)
    if cost + 1 < dist.get(node, float("inf")):
        dist[node] = cost + 1
        previous[node] = (current, action_type, None)
        heapq.heappush(pending, (cost + 1, node))

# BRANCH 2: Combat ENGAGE on adjacent undefeated static enemies
if position not in patrol_now and position not in patrol_next:
    for enemy in static_enemies:
        if enemy.enemy_id not in defeated and abs(enemy.position.row - position.row) + abs(enemy.position.column - position.column) == 1:
            node = (position, turn + 1, defeated | {enemy.enemy_id})
            step_cost = cost + 1 + enemy.encounter_penalty
            heapq.heappush(pending, (step_cost, node))

# BRANCH 3: WAIT in place for moving patrol to clear
if WorldActionType.WAIT in state.allowed_actions:
    node = (position, turn + 1, defeated)
    heapq.heappush(pending, (cost + 1, node))`,
      explanation: 'Expands the state-space graph across (position, turn, defeated). Each branch represents an alternative decision.',
    },
    calleeSnippet: {
      file: 'src/student/controller.py',
      symbol: 'AgentController.choose_action',
      lineRange: 'lines 100-111',
      code: `def choose_action(self, state, agent_id) -> WorldAction:
    if position == state.level.exit:
        return WorldAction(action_type=WorldActionType.EXIT)
    ...
    plan = self._plan(state)
    if plan:
        action_type, target_id = plan[0]
        return WorldAction(action_type=action_type, target_id=target_id)
    return WorldAction.wait()`,
      explanation: 'Takes the first step of the recovered minimum-cost path from the previous dictionary backtrack.',
    },
    dataContract: {
      inputs: ['state: WorldSnapshot (frozen observation of grid, agent position, and patrol schedules)'],
      outputs: ['WorldAction(action_type=WorldActionType, target_id=str | None)'],
      invariants: [
        'Agent position must never collide with a moving patrol at turn or turn + 1',
        'State space incorporates (position, turn, defeated_ids) to prevent discarding valid revisits',
      ],
    },
    graphPrinciple:
      'Module 7 §10 & §15: Game AI State-Space modeling. Moving patrols and defeatable obstacles mean the graph state must be (position, turn, inventory), not just (position).',
  },
  {
    id: 'branch-adapter-detachment',
    title: 'Host Worker ➔ Boundary Adapters Detachment',
    category: 'Contract Boundary',
    summary:
      'How the host worker bridges student entity instances into canonical definitions: reading getters exactly once and verifying _exact(Position) to prevent sneaky runtime hooks.',
    sourceModule: 'src/workbench/worker.py',
    targetModule: 'src/api/_adapters.py',
    sourceNodeId: 'runtime-worker',
    targetNodeId: 'api-adapters',
    callerSnippet: {
      file: 'src/workbench/worker.py',
      symbol: 'worker.py Entity Ingestion',
      lineRange: 'lines 6-12',
      code: `from src.api import (
    Position, to_character_definition, to_artifact_definition,
    to_enemy_definition, GenerationFailure, ContractViolation
)

# Ingest student entities through capture-once adapters
char_def = to_character_definition(student_character)
art_def = to_artifact_definition(student_artifact)
enm_def = to_enemy_definition(student_enemy)`,
      explanation: 'Worker detaches student objects immediately so student getters cannot execute during referee turns.',
    },
    calleeSnippet: {
      file: 'src/api/_adapters.py',
      symbol: '_adapters._entity_values & to_artifact_definition',
      lineRange: 'lines 34-48',
      code: `def _entity_values(source: object, component: str, id_field: str, amount_field: str):
    identity = _capture(source, component, id_field)
    position = _capture(source, component, "position")
    amount = _capture(source, component, amount_field)
    _identity(identity, id_field)
    # Reject foreign/subclass hooks before touching coordinates:
    _exact(position, Position, "position")
    detached_position = Position(position.row, position.column)
    _integer(amount, amount_field, 0)
    return identity, detached_position, amount`,
      explanation: 'Guarantees the position is an exact canonical Position, detaching it into a brand-new instance.',
    },
    dataContract: {
      inputs: ['source: CharacterContract | ArtifactContract | EnemyContract'],
      outputs: ['CharacterDefinition | ArtifactDefinition | EnemyDefinition'],
      invariants: [
        'Throws ContractViolation(component, field, reason) on missing/failing getter or bad type',
        'Detaches nested Position coordinates so student references cannot mutate during simulation',
      ],
    },
    graphPrinciple:
      'Module 7 §1: Boundary contracts. Formalizes the interface between student code and instructor engine as a directional, validated boundary edge.',
  },
  {
    id: 'branch-import-sandbox',
    title: 'Sandbox Import Hook (StudentLoader ➔ src.api / stdlib)',
    category: 'Sandbox Security',
    summary:
      'How the custom MetaPathFinder in loader.py intercepts Python imports from student files and blocks unauthorized libraries.',
    sourceModule: 'src/framework/submission/loader.py',
    targetModule: 'src/api/__init__.py',
    sourceNodeId: 'runtime-loader',
    targetNodeId: 'api-init',
    callerSnippet: {
      file: 'src/framework/submission/loader.py',
      symbol: 'StudentLoader.guarded_import & _allowed',
      lineRange: 'lines 45-55',
      code: `def _allowed(self, name):
    if (name in ("src", "src.api", "src.student")
            or name.startswith(("src.api.", "src.student."))
            or name.split(".")[0] in sys.stdlib_module_names
            or name.split(".")[0] in sys.builtin_module_names):
        return
    raise ImportBoundaryError("FORBIDDEN_IMPORT")`,
      explanation: 'Checks every import requested by student code against the whitelist.',
    },
    calleeSnippet: {
      file: 'src/framework/submission/loader.py',
      symbol: 'StudentLoader.exec_module',
      lineRange: 'lines 135-143',
      code: `def exec_module(self, module):
    source = source_bytes(self.root, self.manifest, relative)
    module.__file__ = str(self.root / relative)
    self.loaded_sources.append(relative)
    exec(compile(source, module.__file__, "exec"), module.__dict__)`,
      explanation: 'Compiles and executes the verified student module byte-for-byte matching the SHA-256 manifest.',
    },
    dataContract: {
      inputs: ['name: str (requested import string, e.g. "src.api")'],
      outputs: ['module object or ImportBoundaryError'],
      invariants: [
        'Rejects foreign packages (e.g. requests, networkx, subprocess)',
        'Audits os.system/subprocess calls to prevent shell escape',
      ],
    },
    graphPrinciple:
      'Module 7 §1: Closed dependency graph. Every reachable node must lie within the permitted set of vertices V.',
  },
  {
    id: 'branch-git-pages',
    title: 'Git Deployment Branch Bridge (main ➔ gh-pages)',
    category: 'Git Branch',
    summary:
      'How the source code branch (main) connects to the production deployment branch (gh-pages) to serve the live site on GitHub Pages.',
    sourceModule: 'Git Branch: main (Source Code)',
    targetModule: 'Git Branch: gh-pages (Static Artifacts)',
    callerSnippet: {
      file: 'Terminal Deployment',
      symbol: 'Build & Export Pipeline',
      lineRange: 'npm run build',
      code: `# 1. Compile React + TypeScript + Tailwind into static assets
npm run build
# Outputs minified HTML, CSS, JS into dist/

# 2. Commit working source tree to main
git checkout -b main
git add .
git commit -m "Initial release of itcc47 Graph Atlas"
git push -u origin main`,
      explanation: 'Compiles the app and preserves all readable source code on the main branch.',
    },
    calleeSnippet: {
      file: 'Git Remote',
      symbol: 'GitHub Pages Release Bridge',
      lineRange: 'gh-pages',
      code: `# 3. Extract dist/ into dedicated gh-pages branch
git checkout -b gh-pages
cp -r dist/* .
touch .nojekyll
git add .
git commit -m "Deploy to GitHub Pages"
git push -u origin gh-pages --force

# 4. GitHub Pages serves at:
# https://marcogamer46.github.io/itcc47-graph-atlas/`,
      explanation: 'Serves the built application directly from the root of the gh-pages branch.',
    },
    dataContract: {
      inputs: ['Source repository files on main', 'Personal Access Token with repo scope'],
      outputs: ['Live HTTPS static endpoint: https://marcogamer46.github.io/itcc47-graph-atlas/'],
      invariants: [
        'base: "./" in vite.config.ts enables relative path asset resolution on GitHub Pages',
        '.nojekyll prevents GitHub Pages from filtering out files with leading underscores',
      ],
    },
    graphPrinciple:
      'A software deployment pipeline is a directed acyclic workflow graph: Source (main) ➔ Compile ➔ Artifacts (gh-pages) ➔ CDN.',
  },
];
