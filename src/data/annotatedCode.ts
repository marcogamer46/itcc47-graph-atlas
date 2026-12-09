export interface FunctionGuide {
  name: string;
  kind: 'class' | 'constructor' | 'property' | 'method' | 'staticmethod' | 'classmethod' | 'protocol' | 'dataclass' | 'function' | 'enum' | 'exception';
  signature: string;
  whatItDoes: string;
  oopConcept: string;
}

export interface OopConceptNote {
  concept: string;
  explanation: string;
}

export interface AnnotatedPyFile {
  id: string;
  filePath: string;
  shortName: string;
  layer: 'student' | 'api' | 'runtime';
  moduleTag: string;
  graphNodeId: string;
  accent: 'green' | 'yellow' | 'orange' | 'blue' | 'purple' | 'aqua' | 'red';
  summary: string;
  oopTakeaway: string;
  oopConcepts: OopConceptNote[];
  functions: FunctionGuide[];
  cleanCode: string;
  commentedCode: string;
}

export const ANNOTATED_PY_FILES: AnnotatedPyFile[] = [
  {
    id: 'py-character',
    filePath: 'src/student/character.py',
    shortName: 'character.py',
    layer: 'student',
    moduleTag: 'Module Gamma · Player Identity',
    graphNodeId: 'student-character',
    accent: 'aqua',
    summary:
      'Defines the Character class — a lightweight, immutable wrapper around the player’s ID that validates itself immediately when constructed.',
    oopTakeaway:
      'Teaches Encapsulation, Read-Only Properties (@property), and Delegation/Composition (borrowing validation from CharacterDefinition instead of duplicating checks).',
    oopConcepts: [
      {
        concept: 'Encapsulation (Private Attributes)',
        explanation:
          'Attributes starting with an underscore like self._agent_id signal "internal data — do not modify directly from outside the class."',
      },
      {
        concept: 'Read-Only @property',
        explanation:
          'The @property decorator turns a method agent_id(self) into a read-only attribute. Writing player.agent_id returns the string, while player.agent_id = "hacker" raises an AttributeError because there is no setter.',
      },
      {
        concept: 'Composition & Fail-Fast Validation',
        explanation:
          'Instead of inheriting from CharacterDefinition or rewriting string validation, Character creates a CharacterDefinition inside __init__. Bad inputs (empty string, spaces) fail immediately on creation.',
      },
    ],
    functions: [
      {
        name: 'Character',
        kind: 'class',
        signature: 'class Character',
        whatItDoes: 'Blueprint for a player character identity object.',
        oopConcept: 'Class definition satisfying CharacterContract via duck typing.',
      },
      {
        name: '__init__',
        kind: 'constructor',
        signature: '__init__(self, agent_id: str) -> None',
        whatItDoes: 'Runs automatically when Character("hero") is created; validates and stores agent_id.',
        oopConcept: 'Constructor method initializing object state (`self`).',
      },
      {
        name: 'agent_id',
        kind: 'property',
        signature: '@property def agent_id(self) -> str',
        whatItDoes: 'Safely returns the validated agent ID string without allowing reassignment.',
        oopConcept: 'Getter property enforcing immutability from the outside.',
      },
    ],
    cleanCode: `"""TODO: implement your character's immutable, canonical public identity."""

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
    commentedCode: `"""Immutable player identity wrapper implementing CharacterContract."""

# [IMPORT] Pull in the instructor API's frozen dataclass for ID validation.
from src.api import CharacterDefinition


# [OOP: CLASS] A class is a blueprint for creating objects.
# Notice it does NOT inherit from CharacterContract — Python uses structural
# typing (duck typing): having the right @property makes it match automatically.
class Character:
    """Character(agent_id); expose a read-only str agent_id property."""

    # [OOP: CONSTRUCTOR] __init__ runs automatically when you call Character("P1").
    # \`self\` refers to the specific object instance currently being constructed.
    # Type hints (\`agent_id: str -> None\`) document expected types.
    def __init__(self, agent_id: str) -> None:
        # [OOP: COMPOSITION + FAIL-FAST] We delegate validation to CharacterDefinition.
        # If agent_id is "", None, or has leading/trailing spaces, CharacterDefinition
        # immediately raises a TypeError/ValueError right here instead of failing later.
        self._definition = CharacterDefinition(agent_id)

        # [OOP: ENCAPSULATION] Leading underscore (\`self._agent_id\`) marks this
        # attribute as private internal state that external code shouldn't overwrite.
        self._agent_id = self._definition.agent_id

    # [OOP: @property GETTER] Makes \`char.agent_id\` behave like reading a variable,
    # while hiding \`self._agent_id\`. Because there is NO \`@agent_id.setter\`,
    # attempting \`char.agent_id = "new"\` is blocked (read-only immutability).
    @property
    def agent_id(self) -> str:
        return self._agent_id`,
  },
  {
    id: 'py-artifact',
    filePath: 'src/student/artifact.py',
    shortName: 'artifact.py',
    layer: 'student',
    moduleTag: 'Module Delta · Collectible Gem',
    graphNodeId: 'student-artifact',
    accent: 'blue',
    summary:
      'Defines the Artifact class representing collectible items on the map with a unique ID, grid Position, and point value.',
    oopTakeaway:
      'Reinforces Encapsulation with multiple read-only properties and shows how an object holds another object (Position) via Composition.',
    oopConcepts: [
      {
        concept: 'Object Composition ("Has-A" Relationship)',
        explanation:
          'An Artifact "has a" Position object stored in self._position. Composition lets objects collaborate cleanly without messy inheritance.',
      },
      {
        concept: 'Multiple Read-Only @property Getters',
        explanation:
          'Exposes artifact_id, position, and value safely so neither the level generator nor game loop can accidentally mutate an artifact’s score.',
      },
      {
        concept: 'Constructor Guarding',
        explanation:
          'Passing arguments into ArtifactDefinition(...) ensures negative point values (e.g. -5) or non-Position coordinates crash loudly at initialization.',
      },
    ],
    functions: [
      {
        name: 'Artifact',
        kind: 'class',
        signature: 'class Artifact',
        whatItDoes: 'Models a collectible treasure item placed on a dungeon floor tile.',
        oopConcept: 'Immutable domain entity matching ArtifactContract.',
      },
      {
        name: '__init__',
        kind: 'constructor',
        signature: '__init__(self, artifact_id: str, position: Position, value: int) -> None',
        whatItDoes: 'Validates ID, exact Position type, and value >= 0, then stores private fields.',
        oopConcept: 'Validates invariants up front using ArtifactDefinition.',
      },
      {
        name: 'artifact_id / position / value',
        kind: 'property',
        signature: '@property getters -> str / Position / int',
        whatItDoes: 'Provides read-only access to the artifact’s identity, coordinates, and points.',
        oopConcept: 'Read-only accessors protecting object integrity.',
      },
    ],
    cleanCode: `"""TODO: implement initial artifact data; introductory gameplay has no artifacts."""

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
    commentedCode: `"""Collectible treasure entity implementing ArtifactContract."""

from src.api import ArtifactDefinition, Position


# [OOP: CLASS] Represents a collectible gem/item on the game grid.
class Artifact:
    """Expose read-only canonical identity, position, and nonnegative value."""

    # [OOP: CONSTRUCTOR] Accepts 3 parameters:
    # - artifact_id: unique string name (like "ART-1")
    # - position: a Position(row, col) object (Composition: Artifact HAS-A Position)
    # - value: integer points gained when collected (must be >= 0)
    def __init__(self, artifact_id: str, position: Position, value: int) -> None:
        # [FUNC: LOCAL VALIDATION OBJECT] ArtifactDefinition runs strict checks in
        # its __post_init__: nonempty string ID, exact Position type, integer value >= 0.
        # Note \`definition\` is a local variable — once copied out, it isn't even kept!
        definition = ArtifactDefinition(artifact_id, position, value)

        # [OOP: ENCAPSULATION] Store validated copies inside private attributes.
        self._artifact_id = definition.artifact_id
        self._position = definition.position
        self._value = definition.value

    # [OOP: @property] Read-only getter for the artifact's ID.
    @property
    def artifact_id(self) -> str:
        return self._artifact_id

    # [OOP: @property] Returns the immutable Position(row, column) object.
    @property
    def position(self) -> Position:
        return self._position

    # [OOP: @property] Returns the integer point reward.
    @property
    def value(self) -> int:
        return self._value`,
  },
  {
    id: 'py-enemy',
    filePath: 'src/student/enemy.py',
    shortName: 'enemy.py',
    layer: 'student',
    moduleTag: 'Module Delta · Hazard Entity',
    graphNodeId: 'student-enemy',
    accent: 'red',
    summary:
      'Defines the Enemy class representing a hazard on the map with an enemy_id, Position, and encounter_penalty point cost.',
    oopTakeaway:
      'Demonstrates Design Symmetry & Contract Polymorphism: Artifact and Enemy follow the exact same OOP encapsulation pattern while modeling opposite game mechanics.',
    oopConcepts: [
      {
        concept: 'Consistent Interface Design',
        explanation:
          'Just like Character and Artifact, Enemy uses eager constructor validation and read-only @property accessors so the API adapter can read it reliably.',
      },
      {
        concept: 'Polymorphic Entity Handling',
        explanation:
          'Both Enemy and Artifact share similar structure (id + position + int amount), allowing src/api/_adapters.py to process them through the shared _entity_values() helper!',
      },
    ],
    functions: [
      {
        name: 'Enemy',
        kind: 'class',
        signature: 'class Enemy',
        whatItDoes: 'Represents an enemy blocker whose tile costs extra penalty points to clear.',
        oopConcept: 'Immutable entity class matching EnemyContract.',
      },
      {
        name: '__init__',
        kind: 'constructor',
        signature: '__init__(self, enemy_id: str, position: Position, encounter_penalty: int) -> None',
        whatItDoes: 'Validates ID, position, and encounter_penalty >= 0 via EnemyDefinition.',
        oopConcept: 'Fail-fast constructor protecting class invariants.',
      },
      {
        name: 'enemy_id / position / encounter_penalty',
        kind: 'property',
        signature: '@property getters -> str / Position / int',
        whatItDoes: 'Returns read-only enemy metadata needed by LevelGenerator and AgentController.',
        oopConcept: 'Encapsulation via getter methods.',
      },
    ],
    cleanCode: `"""TODO: implement initial enemy data; introductory gameplay has no enemies."""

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
    commentedCode: `"""Hazard/monster entity implementing EnemyContract."""

from src.api import EnemyDefinition, Position


# [OOP: CLASS] Models an enemy placed on the board.
# Mirrors Artifact's OOP structure: private fields + read-only @property getters.
class Enemy:
    """Expose read-only identity, position, and nonnegative encounter penalty."""

    # [OOP: CONSTRUCTOR] Runs when instantiating e.g. Enemy("ENM-1", Position(0, 2), 6).
    def __init__(self, enemy_id: str, position: Position, encounter_penalty: int) -> None:
        # [FUNC: EAGER VALIDATION] Construct EnemyDefinition immediately so invalid
        # IDs, non-canonical Positions, or negative penalties raise an error right away.
        definition = EnemyDefinition(enemy_id, position, encounter_penalty)

        # [OOP: ENCAPSULATION] Store clean internal fields prefixed with \`_\`.
        self._enemy_id = definition.enemy_id
        self._position = definition.position
        self._encounter_penalty = definition.encounter_penalty

    # [OOP: @property] Read-only ID (e.g. "ENM-1") used when calling ENGAGE action.
    @property
    def enemy_id(self) -> str:
        return self._enemy_id

    # [OOP: @property] Grid coordinates where this enemy stands.
    @property
    def position(self) -> Position:
        return self._position

    # [OOP: @property] Extra score cost paid when the player ENGAGEs this enemy.
    @property
    def encounter_penalty(self) -> int:
        return self._encounter_penalty`,
  },
  {
    id: 'py-terrain',
    filePath: 'src/student/terrain_generator.py',
    shortName: 'terrain_generator.py',
    layer: 'student',
    moduleTag: 'Module Alpha · Map Maker',
    graphNodeId: 'student-terrain',
    accent: 'green',
    summary:
      'Procedural dungeon floor generator that carves connected floor tiles (".") into solid walls ("#") deterministically using a local PRNG.',
    oopTakeaway:
      'Demonstrates Single Responsibility Principle, @staticmethod helpers (no `self` needed), Local State Isolation (reproducible randomness), and Procedural Abstraction.',
    oopConcepts: [
      {
        concept: '@staticmethod Utility Methods',
        explanation:
          '_neighbors() and _has_branch() do not access self._anything. Marking them @staticmethod communicates cleanly that they are pure mathematical helpers.',
      },
      {
        concept: 'Private Helper Methods (_prefix)',
        explanation:
          '_straight_path, _bent_path, and _grow_tree break one huge problem into clean sub-algorithms hidden behind the single public generate_terrain() method.',
      },
      {
        concept: 'Local Determinism (Avoid Global State)',
        explanation:
          'Creating rng = random.Random(seed) locally inside generate_terrain() ensures two TerrainGenerator instances produce the exact same grid for the same seed.',
      },
    ],
    functions: [
      {
        name: '__init__',
        kind: 'constructor',
        signature: '__init__(self) -> None',
        whatItDoes: 'Initializes diagnostic tracking attributes (_last_seed, _last_spec, _generated).',
        oopConcept: 'Instance state initialization.',
      },
      {
        name: '_neighbors',
        kind: 'staticmethod',
        signature: '@staticmethod def _neighbors(row, column)',
        whatItDoes: 'Returns the 4 orthogonal neighbor coordinates (up, down, left, right).',
        oopConcept: '@staticmethod — pure helper belonging to the class namespace without `self`.',
      },
      {
        name: '_straight_path / _bent_path',
        kind: 'method',
        signature: '_straight_path(...) / _bent_path(...) -> set[(r, c)]',
        whatItDoes: 'Carves either a 1-axis corridor or a 2-arm L-shaped corridor of exact length target.',
        oopConcept: 'Private helper methods encapsulating specialized shapes.',
      },
      {
        name: '_grow_tree',
        kind: 'method',
        signature: '_grow_tree(self, rng, rows, columns, target, acyclic=False)',
        whatItDoes: 'Randomized Prim-like frontier expansion; if acyclic=True, prevents loops (cycles).',
        oopConcept: 'Parameterized algorithm reused for both BRANCHING_TREE and GENERAL.',
      },
      {
        name: '_has_branch',
        kind: 'staticmethod',
        signature: '@staticmethod def _has_branch(opened) -> bool',
        whatItDoes: 'Checks graph vertex degrees; returns True if any floor cell touches >= 3 neighbors.',
        oopConcept: 'Graph theory degree check encapsulated cleanly.',
      },
      {
        name: 'generate_terrain',
        kind: 'method',
        signature: 'generate_terrain(self, specification: TerrainGenerationSpec, seed: int) -> Terrain',
        whatItDoes: 'Public API entry point: picks the right algorithm for specification.topology and builds Terrain.',
        oopConcept: 'Public contract method (satisfies TerrainGeneratorContract).',
      },
    ],
    cleanCode: `"""TODO: generate canonical terrain deterministically from specification and seed."""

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
    commentedCode: `"""Deterministic grid generator implementing TerrainGeneratorContract."""

import random

from src.api import Terrain, TerrainGenerationSpec, TerrainTopology


# [OOP: CLASS] Encapsulates all procedural map-carving algorithms behind one
# clean public method: generate_terrain(specification, seed).
class TerrainGenerator:
    """Keep state local; identical inputs must also agree across fresh instances."""

    # [OOP: CONSTRUCTOR] Tracks metadata for debugging; does NOT store global rng.
    def __init__(self) -> None:
        self._last_seed = None
        self._last_spec = None
        self._generated = 0

    # [OOP: @staticmethod] Pure helper function — doesn't read \`self\`, so we use
    # @staticmethod instead of a regular method. Returns 4 N/S/E/W grid neighbors.
    @staticmethod
    def _neighbors(row, column):
        return ((row - 1, column), (row + 1, column),
                (row, column - 1), (row, column + 1))

    # [FUNC: PRIVATE HELPER] Carves a straight horizontal or vertical line of length \`target\`.
    def _straight_path(self, rng, rows, columns, target):
        if columns >= target:
            row = rng.randrange(rows)
            start_column = rng.randrange(0, columns - target + 1)
            # Set comprehension returns {(row, c), ...} of open floor cells
            return {(row, column) for column in range(start_column, start_column + target)}
        column = rng.randrange(columns)
        start_row = rng.randrange(0, rows - target + 1)
        return {(row, column) for row in range(start_row, start_row + target)}

    # [FUNC: PRIVATE HELPER] Carves an L-shaped corridor (horizontal arm + vertical arm
    # sharing one corner tile) so total tiles = h + v - 1 == target.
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
        # Fallback if board dimensions can't fit a bend cleanly
        return self._straight_path(rng, rows, columns, target)

    # [FUNC: GRAPH EXPANSION] Uses a frontier list to carve connected floor cells.
    # If acyclic=True, a candidate cell may only touch 1 existing open cell -> guarantees a Tree!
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
            # [GRAPH RULE] Trees have zero cycles; touching >1 opened neighbor would make a loop!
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

    # [OOP: @staticmethod] Checks if the floor graph has at least one T-junction or 4-way
    # intersection (vertex degree >= 3) so BRANCHING_TREE isn't just a plain line.
    @staticmethod
    def _has_branch(opened):
        for row, column in opened:
            degree = sum((neighbor in opened) for neighbor in (
                (row - 1, column), (row + 1, column), (row, column - 1), (row, column + 1)
            ))
            if degree >= 3:
                return True
        return False

    # [OOP: PUBLIC INTERFACE METHOD] Implements TerrainGeneratorContract.
    # Dispatches to the matching algorithm based on specification.topology.
    def generate_terrain(self, specification: TerrainGenerationSpec, seed: int) -> Terrain:
        self._last_seed = seed
        self._last_spec = specification
        self._generated += 1

        # [DETERMINISM] Local RNG instance isolated to this call only!
        rng = random.Random(seed)
        rows, columns = specification.rows, specification.columns
        low, high = specification.min_open_tiles, specification.max_open_tiles
        max_cells = rows * columns
        target = min(high, max_cells) if low <= high else min(low, max_cells)
        if low != high:
            target = rng.randint(low, min(high, max_cells))

        # Branch to the algorithm selected by the Enum value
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

        # Convert coordinate set into a 2D list of '#' walls and '.' floors
        grid = [['#'] * columns for _ in range(rows)]
        for row, column in opened:
            grid[row][column] = '.'
        # Return immutable frozen Terrain dataclass (tuples of strings)
        return Terrain(terrain_rows=tuple(''.join(entry) for entry in grid))`,
  },
  {
    id: 'py-level',
    filePath: 'src/student/level_generator.py',
    shortName: 'level_generator.py',
    layer: 'student',
    moduleTag: 'Module Beta · Level Assembler',
    graphNodeId: 'student-level',
    accent: 'yellow',
    summary:
      'Assembles a complete playable LevelDefinition by calling an injected terrain generator, selecting Start/Exit endpoints, and placing non-overlapping artifacts and enemies.',
    oopTakeaway:
      'Teaches Dependency Injection & Loose Coupling! LevelGenerator depends on the TerrainGeneratorContract abstract Protocol rather than importing TerrainGenerator directly.',
    oopConcepts: [
      {
        concept: 'Dependency Injection (DI)',
        explanation:
          'Instead of writing `self._generator = TerrainGenerator()`, __init__ receives `terrain_generator` as a parameter. This lets the test suite swap in a mock or custom generator!',
      },
      {
        concept: 'Programming to an Interface (Protocol)',
        explanation:
          'The type hint `terrain_generator: TerrainGeneratorContract` means LevelGenerator only cares that the object has `.generate_terrain()`, not what class created it.',
      },
      {
        concept: 'Builder / Assembler Responsibility',
        explanation:
          'Separates terrain carving (Module Alpha) from gameplay placement (Module Beta), packing everything into one immutable LevelDefinition object.',
      },
    ],
    functions: [
      {
        name: '__init__',
        kind: 'constructor',
        signature: '__init__(self, terrain_generator: TerrainGeneratorContract) -> None',
        whatItDoes: 'Receives and stores any object satisfying TerrainGeneratorContract in self._generator.',
        oopConcept: 'Dependency Injection — decouples LevelGenerator from TerrainGenerator.',
      },
      {
        name: '_open_tiles',
        kind: 'method',
        signature: '_open_tiles(self, terrain) -> list[(row, col)]',
        whatItDoes: 'Scans the grid using terrain.is_traversable(Position(r, c)) to list all walkable "." cells.',
        oopConcept: 'Uses Terrain’s public methods rather than poking into raw strings directly.',
      },
      {
        name: '_degree_one',
        kind: 'method',
        signature: '_degree_one(self, terrain, open_tiles) -> list[(row, col)]',
        whatItDoes: 'Finds dead-end / leaf vertices with exactly 1 walkable neighbor — ideal for Start & Exit.',
        oopConcept: 'Graph leaf-node detection encapsulated as a helper method.',
      },
      {
        name: '_pick_endpoints',
        kind: 'method',
        signature: '_pick_endpoints(...) -> (Position, Position)',
        whatItDoes: 'Chooses Start and Exit using leaf endpoints for paths, or Manhattan distance bounds otherwise.',
        oopConcept: 'Cohesive private helper isolating endpoint placement strategy.',
      },
      {
        name: '_place_entities',
        kind: 'method',
        signature: '_place_entities(...) -> (tuple[ArtifactDefinition], tuple[EnemyDefinition])',
        whatItDoes: 'Shuffles valid pools, respects endpoint/overlap rules, and constructs entity definitions.',
        oopConcept: 'Constructs canonical API dataclasses and converts lists to immutable tuples.',
      },
      {
        name: 'generate_level',
        kind: 'method',
        signature: 'generate_level(self, specification: LevelSpecification, seed: int) -> LevelDefinition',
        whatItDoes: 'Orchestrates the entire pipeline: generate terrain -> find open tiles -> place doors/items -> return LevelDefinition.',
        oopConcept: 'Public contract method satisfying LevelGeneratorContract.',
      },
    ],
    cleanCode: `"""TODO: build a canonical level using the injected terrain generator."""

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
    commentedCode: `"""Level assembler implementing LevelGeneratorContract via Dependency Injection."""

import random

from src.api import (
    ArtifactDefinition, CharacterDefinition, EnemyDefinition, LevelDefinition,
    LevelSpecification, Position, TerrainGeneratorContract, TerrainTopology,
)


# [OOP: CLASS] Assembles a complete playable LevelDefinition using an injected
# TerrainGeneratorContract (does NOT hardcode or import TerrainGenerator).
class LevelGenerator:
    """Use the supplied TerrainGeneratorContract; do not instantiate a replacement."""

    # [OOP: DEPENDENCY INJECTION] Receives \`terrain_generator\` from the caller.
    # Because it relies only on the Protocol contract, any valid generator works!
    def __init__(self, terrain_generator: TerrainGeneratorContract) -> None:
        self._generator = terrain_generator

    # [FUNC: QUERYING OBJECT METHODS] Uses Terrain's public \`is_traversable\` method
    # rather than inspecting raw '#' / '.' strings directly (good encapsulation!).
    def _open_tiles(self, terrain):
        return [
            (row, column)
            for row in range(terrain.rows)
            for column in range(terrain.columns)
            if terrain.is_traversable(Position(row, column))
        ]

    # [FUNC: GRAPH DEGREE CHECK] Returns coordinates with degree == 1 (path dead ends).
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

    # [FUNC: ENDPOINT SELECTION] Picks start & exit Positions.
    # For straight/bent paths, uses degree-1 ends; otherwise searches for a tile
    # whose Manhattan distance satisfies [min_route_moves, max_route_moves].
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
            # Calls Position.manhattan_distance() method on the Position object
            if low <= candidate.manhattan_distance(start) <= high:
                return start, candidate
        return start, Position(*open_tiles[-1])

    # [FUNC: ENTITY PLACEMENT] Places Artifacts and Enemies onto valid floor tiles.
    def _place_entities(self, rng, specification, open_tiles, start, exit_pos):
        start_pair = (start.row, start.column)
        exit_pair = (exit_pos.row, exit_pos.column)
        artifact_blocked = set()
        enemy_blocked = {start_pair}  # Enemies must never spawn on top of the player!
        if not specification.allow_entities_on_endpoints:
            artifact_blocked |= {start_pair, exit_pair}
            enemy_blocked.add(exit_pair)
        artifact_pool = [tile for tile in open_tiles if tile not in artifact_blocked]
        enemy_pool = [tile for tile in open_tiles if tile not in enemy_blocked]
        rng.shuffle(artifact_pool)
        rng.shuffle(enemy_pool)
        used = set()

        # Build canonical ArtifactDefinition objects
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

        # Build canonical EnemyDefinition objects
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

        # Return immutable tuples (LevelDefinition requires tuples, not mutable lists)
        return tuple(artifacts), tuple(enemies)

    # [OOP: PUBLIC CONTRACT METHOD] Implements LevelGeneratorContract.
    def generate_level(self, specification: LevelSpecification, seed: int) -> LevelDefinition:
        rng = random.Random(seed)
        # [OOP: DELEGATION] Calls the injected TerrainGeneratorContract!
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
    id: 'py-controller',
    filePath: 'src/student/controller.py',
    shortName: 'controller.py',
    layer: 'student',
    moduleTag: 'Module Epsilon · AI Brain',
    graphNodeId: 'student-controller',
    accent: 'orange',
    summary:
      'Autonomous AI agent solver that reads an immutable WorldSnapshot each turn and uses time-expanded Dijkstra shortest-path search to pick the lowest-cost WorldAction.',
    oopTakeaway:
      'Shows Stateful Instance Tracking (self.turn_count), Pure Query Helpers, Immutable State Tuples as dictionary keys, and Strategy Separation (planning vs acting).',
    oopConcepts: [
      {
        concept: 'Stateful Object vs Pure Read-Only Input',
        explanation:
          'WorldSnapshot passed into choose_action() is frozen (immutable), while AgentController maintains its own internal self.turn_count across calls.',
      },
      {
        concept: 'Hashable Value Objects in Graphs',
        explanation:
          'Because Position is a frozen dataclass and defeated enemies are stored in a frozenset, `(position, turn, defeated)` is hashable and can serve directly as a dictionary key in `dist` and `previous`!',
      },
      {
        concept: 'Factory Classmethod (`WorldAction.wait()`)',
        explanation:
          'Uses WorldAction.wait() as a readable shorthand constructor fallback when no path reaches the exit.',
      },
    ],
    functions: [
      {
        name: '__init__',
        kind: 'constructor',
        signature: '__init__(self) -> None',
        whatItDoes: 'Initializes turn_count = 0 for a single game run.',
        oopConcept: 'Per-run object state initialization.',
      },
      {
        name: '_patrol_position & _patrol_cells',
        kind: 'staticmethod',
        signature: '_patrol_position(patrol, turn) -> Position',
        whatItDoes: 'Calculates where a moving guard will stand at any future `turn` using modulo arithmetic.',
        oopConcept: 'Pure stateless calculation (@staticmethod) separated from pathfinding.',
      },
      {
        name: '_static_enemies',
        kind: 'method',
        signature: '_static_enemies(self, state) -> list[EnemyDefinition]',
        whatItDoes: 'Filters out defeated enemies and moving patrols to list only stationary enemies we can ENGAGE.',
        oopConcept: 'Data-filtering helper keeping _plan() clean.',
      },
      {
        name: '_plan',
        kind: 'method',
        signature: '_plan(self, state) -> list[(WorldActionType, str | None)] | None',
        whatItDoes: 'Runs Dijkstra (heapq min-heap) over (Position, turn, frozenset) to find the cheapest move sequence to exit.',
        oopConcept: 'Encapsulates the entire graph search algorithm in one private method.',
      },
      {
        name: 'choose_action',
        kind: 'method',
        signature: 'choose_action(self, state: WorldSnapshot, agent_id: str) -> WorldAction',
        whatItDoes: 'Public entry called each turn: exits if on goal, collects standing gems safely, or follows step[0] of _plan().',
        oopConcept: 'Implements AgentControllerContract cleanly.',
      },
    ],
    cleanCode: `"""TODO: select one public action from each immutable world observation."""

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
    commentedCode: `"""AI Agent Solver implementing AgentControllerContract with Dijkstra search."""

import heapq  # Min-heap priority queue used by Dijkstra's shortest-path algorithm

from src.api import Position, WorldAction, WorldActionType, WorldSnapshot


# [OOP: CLASS] Controls the hero by analyzing WorldSnapshot each turn and
# returning a single immutable WorldAction command.
class AgentController:
    """A new controller is constructed for each run; arrival still needs EXIT."""

    # [OOP: CONSTRUCTOR] Tracks how many decisions this controller has made.
    def __init__(self) -> None:
        self.turn_count = 0

    # [OOP: @staticmethod] Predicts where a patrol will be at \`turn\` without
    # modifying any state — cyclic wrap-around via modulo \`%\`.
    @staticmethod
    def _patrol_position(patrol, turn):
        phase = (patrol.initial_phase + turn) % len(patrol.positions)
        return patrol.positions[phase]

    # [FUNC: HELPER] Lists all tiles occupied by moving patrols on \`turn\`.
    def _patrol_cells(self, state, turn):
        return [self._patrol_position(patrol, turn) for patrol in state.level.patrols]

    # [FUNC: HELPER] Filters enemies down to undefeated static blockers (movable patrols
    # cannot be engaged with ENGAGE, only dodged by timing!).
    def _static_enemies(self, state):
        patrol_ids = {patrol.enemy_id for patrol in state.level.patrols}
        return [
            enemy for enemy in state.level.enemies
            if enemy.enemy_id not in state.defeated_enemy_ids
            and enemy.enemy_id not in patrol_ids
        ]

    # [FUNC: TIME-EXPANDED DIJKSTRA GRAPH SEARCH]
    # Nodes are immutable, hashable tuples: (Position, turn_number, frozenset_of_defeated_enemies).
    # Why immutable? Dictionaries \`dist\` and \`previous\` require hashable keys!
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

            # Found shortest path to Exit! Stop searching.
            if position == state.level.exit:
                goal = current
                break
            if turn + 1 >= limit:
                continue

            patrol_now = self._patrol_cells(state, turn)
            patrol_next = self._patrol_cells(state, turn + 1)

            # BRANCH 1: Try walking in each of the 4 cardinal directions
            for step_row, step_column, action_type in moves:
                step = Position(position.row + step_row, position.column + step_column)
                # Calls Terrain.is_traversable() method on frozen Terrain object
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

            # If standing here won't get hit by a patrol, also evaluate staying put:
            if position not in patrol_now and position not in patrol_next:
                # BRANCH 2: ENGAGE adjacent static enemy (costs 1 turn + penalty)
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

                # BRANCH 3: WAIT 1 turn to let a moving patrol pass
                if WorldActionType.WAIT in state.allowed_actions:
                    node = (position, turn + 1, defeated)
                    if cost + 1 < dist.get(node, float("inf")):
                        dist[node] = cost + 1
                        previous[node] = (current, WorldActionType.WAIT, None)
                        heapq.heappush(pending, (cost + 1, node))

        if goal is None:
            return None
        # Reconstruct path backward from goal -> start, then reverse
        steps = []
        current = goal
        while current != start:
            current, action_type, target = previous[current]
            steps.append((action_type, target))
        steps.reverse()
        return steps

    # [OOP: PUBLIC CONTRACT METHOD] Called by the host engine on every turn.
    def choose_action(self, state, agent_id) -> WorldAction:
        self.turn_count += 1
        position = state.agent_position

        # Rule 1: Standing on Exit -> submit EXIT command
        if position == state.level.exit:
            return WorldAction(action_type=WorldActionType.EXIT)

        # Rule 2: Standing on an uncollected gem (and safe next turn) -> COLLECT
        for artifact in state.level.artifacts:
            if (artifact.artifact_id not in state.collected_artifact_ids
                    and artifact.position == position
                    and position not in self._patrol_cells(state, state.turn + 1)):
                return WorldAction(action_type=WorldActionType.COLLECT, target_id=artifact.artifact_id)

        # Rule 3: Follow the optimal Dijkstra plan's first step
        plan = self._plan(state)
        if plan:
            action_type, target_id = plan[0]
            return WorldAction(action_type=action_type, target_id=target_id)

        # [OOP: @classmethod FACTORY] Fallback wait action
        return WorldAction.wait()`,
  },
  {
    id: 'py-student-init',
    filePath: 'src/student/__init__.py',
    shortName: 'student/__init__.py',
    layer: 'student',
    moduleTag: 'Package Marker',
    graphNodeId: 'student-terrain',
    accent: 'green',
    summary:
      'Marks the src/student directory as a regular Python package so StudentLoader and imports resolve cleanly.',
    oopTakeaway:
      'Explains Python Packages: how __init__.py turns a folder of separate .py files into an importable module namespace (`src.student.*`).',
    oopConcepts: [
      {
        concept: 'Python Package Namespace',
        explanation:
          'Having __init__.py inside src/student/ lets Python and StudentLoader treat `src.student.character` as a module path.',
      },
    ],
    functions: [],
    cleanCode: `"""Edit these six components and keep the public src.api contracts."""`,
    commentedCode: `# [PYTHON PACKAGE MARKER]
# In Python, placing an \`__init__.py\` file inside a directory tells Python:
# "Treat this folder as an importable package!"
# That is how the host can run \`import src.student.terrain_generator\`.

"""Edit these six components and keep the public src.api contracts."""`,
  },
  {
    id: 'py-api-contracts',
    filePath: 'src/api/_contracts.py',
    shortName: '_contracts.py',
    layer: 'api',
    moduleTag: 'Instructor API · Interfaces',
    graphNodeId: 'api-contracts',
    accent: 'purple',
    summary:
      'Defines the 6 typing.Protocol interfaces that specify exactly what methods and @properties each student class must provide.',
    oopTakeaway:
      'Teaches Polymorphism via Structural Subtyping (`typing.Protocol`). Unlike Java interfaces (`implements Foo`), Python Protocols match any class that has the right shape!',
    oopConcepts: [
      {
        concept: 'Structural Typing (typing.Protocol)',
        explanation:
          'Student classes do NOT write `class Character(CharacterContract):`. Instead, because Character has `@property def agent_id -> str`, it automatically satisfies CharacterContract.',
      },
      {
        concept: 'Ellipsis (`...`) Method Stubs',
        explanation:
          'Protocol methods use `...` instead of real code because contracts define *what* must exist, leaving the *how* to the student modules.',
      },
      {
        concept: 'Interface Segregation Principle',
        explanation:
          'Instead of one giant interface, there are 6 small focused contracts — one for each student role.',
      },
    ],
    functions: [
      {
        name: 'CharacterContract / ArtifactContract / EnemyContract',
        kind: 'protocol',
        signature: 'Entity Property Protocols',
        whatItDoes: 'Requires read-only @property attributes for identity, position, and points.',
        oopConcept: 'Structural interface for immutable data wrappers.',
      },
      {
        name: 'TerrainGeneratorContract / LevelGeneratorContract',
        kind: 'protocol',
        signature: 'generate_terrain(...) / generate_level(...)',
        whatItDoes: 'Defines the method signatures expected by LevelGenerator and the host harness.',
        oopConcept: 'Enables Dependency Injection between student modules.',
      },
      {
        name: 'AgentControllerContract',
        kind: 'protocol',
        signature: 'choose_action(self, state: WorldSnapshot, agent_id: str) -> WorldAction',
        whatItDoes: 'Requires every AI solver to take a WorldSnapshot and return a WorldAction.',
        oopConcept: 'Behavioral interface decoupling AI logic from the game loop.',
      },
    ],
    cleanCode: `"""Structural instance contracts; concrete constructors are checked separately."""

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
    commentedCode: `"""Structural instance contracts; concrete constructors are checked separately."""

from __future__ import annotations  # Allows postponed type hint evaluation

# [OOP: INTERFACE / PROTOCOL] \`Protocol\` defines an interface in Python's type system.
# Any class that provides the matching @properties or methods automatically matches
# the Protocol — without needing inheritance!
from typing import Protocol

from ._values import (
    LevelDefinition, LevelSpecification, Position, Terrain, TerrainGenerationSpec,
    WorldAction, WorldSnapshot,
)


# [CONTRACT 1] Matches src/student/character.py (Character)
class CharacterContract(Protocol):
    # \`...\` means "no body here — the implementing class provides the code"
    @property
    def agent_id(self) -> str: ...


# [CONTRACT 2] Matches src/student/artifact.py (Artifact)
class ArtifactContract(Protocol):
    @property
    def artifact_id(self) -> str: ...
    @property
    def position(self) -> Position: ...
    @property
    def value(self) -> int: ...


# [CONTRACT 3] Matches src/student/enemy.py (Enemy)
class EnemyContract(Protocol):
    @property
    def enemy_id(self) -> str: ...
    @property
    def position(self) -> Position: ...
    @property
    def encounter_penalty(self) -> int: ...


# [CONTRACT 4] Matches src/student/controller.py (AgentController)
class AgentControllerContract(Protocol):
    def choose_action(
        self, state: WorldSnapshot, agent_id: str,
    ) -> WorldAction: ...


# [CONTRACT 5] Matches src/student/terrain_generator.py (TerrainGenerator).
# Passed via Dependency Injection into LevelGenerator.__init__(terrain_generator).
class TerrainGeneratorContract(Protocol):
    def generate_terrain(
        self, specification: TerrainGenerationSpec, seed: int,
    ) -> Terrain: ...


# [CONTRACT 6] Matches src/student/level_generator.py (LevelGenerator)
class LevelGeneratorContract(Protocol):
    def generate_level(
        self, specification: LevelSpecification, seed: int,
    ) -> LevelDefinition: ...`,
  },
  {
    id: 'py-api-adapters',
    filePath: 'src/api/_adapters.py',
    shortName: '_adapters.py',
    layer: 'api',
    moduleTag: 'Instructor API · Boundary Security',
    graphNodeId: 'api-adapters',
    accent: 'aqua',
    summary:
      'Safely converts student Character, Artifact, and Enemy objects into immutable API definitions by reading their properties once and detaching Position objects.',
    oopTakeaway:
      'Teaches the Adapter Pattern + Defensive Copying! Prevents malicious subclasses or lazy getters from mutating data after the referee inspects it.',
    oopConcepts: [
      {
        concept: 'The Adapter Design Pattern',
        explanation:
          'Translates student-owned classes (CharacterContract) into referee-owned classes (CharacterDefinition) at the system boundary.',
      },
      {
        concept: 'Defensive Copying & Exact Type Checking',
        explanation:
          '`_exact(position, Position)` rejects tricky subclasses of Position, and `Position(position.row, position.column)` creates a brand-new detached copy.',
      },
      {
        concept: 'Custom Exception Translation',
        explanation:
          'Catches missing properties or crashing getters and converts them into clear ContractViolation(component, field, reason) exceptions.',
      },
    ],
    functions: [
      {
        name: 'to_character_definition',
        kind: 'function',
        signature: 'to_character_definition(source: CharacterContract) -> CharacterDefinition',
        whatItDoes: 'Reads source.agent_id once and wraps it in a frozen CharacterDefinition.',
        oopConcept: 'Adapter function enforcing boundary safety.',
      },
      {
        name: '_capture & _entity_values',
        kind: 'function',
        signature: '_entity_values(source, component, id_field, amount_field)',
        whatItDoes: 'DRY helper shared by Artifact and Enemy adapters to read, type-check, and detach fields.',
        oopConcept: 'Reusable private helper avoiding duplicate adapter logic.',
      },
      {
        name: 'to_artifact_definition / to_enemy_definition',
        kind: 'function',
        signature: 'to_*_definition(source) -> ArtifactDefinition / EnemyDefinition',
        whatItDoes: 'Unpacks _entity_values() into canonical frozen dataclasses.',
        oopConcept: 'Clean boundary adapters using Python tuple unpacking (`*args`).',
      },
    ],
    cleanCode: `"""Capture once, validate locally, and detach student entity data."""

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
    commentedCode: `"""Capture once, validate locally, and detach student entity data."""

from __future__ import annotations

from ._contracts import ArtifactContract, CharacterContract, EnemyContract
from ._values import (
    ArtifactDefinition, CharacterDefinition, ContractViolation, EnemyDefinition,
    Position, _exact, _identity, _integer,
)


# [OOP: ADAPTER PATTERN] Converts a student-created Character object into an
# instructor-controlled CharacterDefinition, reading \`agent_id\` ONCE.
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


# [FUNC: DYNAMIC ATTRIBUTE READ] Safely calls \`getattr(source, name)\` once and
# translates any crash into a friendly ContractViolation diagnostic.
def _capture(source: object, component: str, name: str) -> object:
    try:
        return getattr(source, name)
    except AttributeError:
        raise ContractViolation(component, name, "missing member") from None
    except Exception:
        raise ContractViolation(component, name, "getter failed") from None


# [FUNC: SHARED DEFENSIVE VALIDATION (DRY)]
# Both Artifact and Enemy have (string_id, Position, nonnegative_int), so one
# shared helper validates and detaches both without duplicating code.
def _entity_values(source: object, component: str, id_field: str, amount_field: str) -> tuple[str, Position, int]:
    identity = _capture(source, component, id_field)
    position = _capture(source, component, "position")
    amount = _capture(source, component, amount_field)
    try:
        _identity(identity, id_field)
    except (TypeError, ValueError):
        raise ContractViolation(component, id_field, "must be a nonempty trimmed string") from None
    try:
        # [SECURITY] Rejects sneaky Position subclasses & makes a fresh detached copy!
        _exact(position, Position, "position")
        detached_position = Position(position.row, position.column)
    except (AttributeError, TypeError, ValueError):
        raise ContractViolation(component, "position", "must be a canonical Position with integer coordinates") from None
    try:
        _integer(amount, amount_field, 0)
    except (TypeError, ValueError):
        raise ContractViolation(component, amount_field, "must be a nonnegative integer") from None
    return identity, detached_position, amount


# [ADAPTER] \`*tuple\` unpacks (id, pos, value) into ArtifactDefinition(id, pos, value)
def to_artifact_definition(source: ArtifactContract) -> ArtifactDefinition:
    return ArtifactDefinition(*_entity_values(source, "Artifact", "artifact_id", "value"))


# [ADAPTER] \`*tuple\` unpacks (id, pos, penalty) into EnemyDefinition(id, pos, penalty)
def to_enemy_definition(source: EnemyContract) -> EnemyDefinition:
    return EnemyDefinition(*_entity_values(source, "Enemy", "enemy_id", "encounter_penalty"))`,
  },
  {
    id: 'py-api-values',
    filePath: 'src/api/_values.py',
    shortName: '_values.py',
    layer: 'api',
    moduleTag: 'Instructor API · Data Models',
    graphNodeId: 'api-values',
    accent: 'blue',
    summary:
      'Defines all immutable domain value objects (Position, Terrain, WorldSnapshot, WorldAction, LevelDefinition), Enums, validation guards, and custom exceptions.',
    oopTakeaway:
      'A masterclass in modern Python OOP: `@dataclass(frozen=True, slots=True)`, `__post_init__` validation hooks, `Enum` types, and custom `Exception` inheritance!',
    oopConcepts: [
      {
        concept: '@dataclass(frozen=True, slots=True)',
        explanation:
          '`@dataclass` auto-generates `__init__`, `__repr__`, and `__eq__`. `frozen=True` makes objects immutable (read-only + hashable), and `slots=True` reduces RAM usage and blocks adding random attributes.',
      },
      {
        concept: '__post_init__ Hook',
        explanation:
          'Runs right after dataclass `__init__` finishes. Since `frozen=True` blocks normal `self.x = y`, modifying normalized fields uses `object.__setattr__(self, ...)`.',
      },
      {
        concept: 'str + Enum Inheritance',
        explanation:
          '`class WorldActionType(str, Enum)` inherits from both `str` and `Enum` — preventing typos like `"MVOE_NORTH"` while still serializing cleanly.',
      },
      {
        concept: 'Inheritance (`class ContractViolation(Exception)`)',
        explanation:
          'Subclasses Python’s built-in `Exception` class and calls `super().__init__(...)` to add structured diagnostic fields (`component`, `field`, `reason`).',
      },
    ],
    functions: [
      {
        name: '_integer / _identity / _exact',
        kind: 'function',
        signature: 'Type & Bounds Guard Functions',
        whatItDoes: 'Note `type(value) is not int` rejects `bool` (since in Python `isinstance(True, int)` is True!).',
        oopConcept: 'Strict invariant guard helpers.',
      },
      {
        name: 'Position & Terrain',
        kind: 'dataclass',
        signature: '@dataclass(frozen=True, slots=True)',
        whatItDoes: 'Coordinate pair with `manhattan_distance()` and ASCII grid with `is_traversable()`.',
        oopConcept: 'Rich value objects bundling data + domain methods.',
      },
      {
        name: 'WorldAction & WorldSnapshot',
        kind: 'dataclass',
        signature: 'Engine Turn Input & Output Types',
        whatItDoes: 'WorldSnapshot freezes the whole turn state; AgentController returns a WorldAction.',
        oopConcept: 'Immutable message-passing objects between referee and AI.',
      },
      {
        name: 'ContractViolation & GenerationFailure',
        kind: 'exception',
        signature: 'class *(Exception)',
        whatItDoes: 'Structured custom exceptions carrying component name and failure details.',
        oopConcept: 'Inheritance + `super().__init__()` chaining.',
      },
    ],
    cleanCode: `"""Canonical immutable v1 values; no runtime or student dependencies."""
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


class ContractViolation(Exception):
    def __init__(self, component: str, field: str, reason: str) -> None:
        self._component = component
        self._field = field
        self._reason = reason
        super().__init__(f"{component}.{field}: {reason}")`,
    commentedCode: `"""Canonical immutable v1 values; no runtime or student dependencies."""
from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum


# [GUARD] Note \`type(value) is not int\` instead of \`isinstance\`: in Python, \`bool\`
# inherits from \`int\` (True == 1), so \`isinstance(True, int)\` is True! This blocks bools.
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


# [GUARD] Rejects subclasses — requires the EXACT class type.
def _exact(value: object, expected: type, name: str) -> None:
    if type(value) is not expected:
        raise TypeError(f"{name} must be a canonical {expected.__name__}.")


# [OOP: @dataclass(frozen=True, slots=True, order=True)]
# - frozen=True -> immutable + hashable (can be dict keys & set members!)
# - slots=True  -> faster & lighter memory footprint
# - order=True  -> enables <, >, <= comparisons on (row, column)
@dataclass(frozen=True, slots=True, order=True)
class Position:
    row: int
    column: int

    # [OOP: __post_init__] Runs right after dataclass auto-generated __init__.
    def __post_init__(self) -> None:
        _integer(self.row, "row")
        _integer(self.column, "column")

    # [OOP: METHOD ON VALUE OBJECT] Computes |r1 - r2| + |c1 - c2| cleanly.
    def manhattan_distance(self, other: Position) -> int:
        _exact(other, Position, "other")
        return abs(self.row - other.row) + abs(self.column - other.column)


# [OOP: IMMUTABLE GRID MODEL] Encapsulates the '#' and '.' map strings.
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

    # Combines bounds-checking with wall-checking in one clear public method.
    def is_traversable(self, position: Position) -> bool:
        return self.is_in_bounds(position) and self.terrain_rows[position.row][position.column] == "."


# [OOP: ENUM] Restricts topologies to 4 valid constants instead of arbitrary strings.
class TerrainTopology(str, Enum):
    GENERAL = "GENERAL"
    STRAIGHT_PATH = "STRAIGHT_PATH"
    BENT_PATH = "BENT_PATH"
    BRANCHING_TREE = "BRANCHING_TREE"


# [OOP: ENUM] All legal actions the AI controller can emit.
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

    # [OOP: @classmethod FACTORY] Receives \`cls\` (the WorldAction class itself) instead
    # of \`self\`. \`WorldAction.wait()\` is a readable shortcut for \`WorldAction(WorldActionType.WAIT)\`.
    @classmethod
    def wait(cls) -> WorldAction:
        return cls(WorldActionType.WAIT)


# [OOP: INHERITANCE] Subclasses Python's built-in Exception class to carry
# structured error details (component, field, reason).
class ContractViolation(Exception):
    def __init__(self, component: str, field: str, reason: str) -> None:
        self._component = component
        self._field = field
        self._reason = reason
        # Calls parent Exception.__init__() with a formatted human-readable message
        super().__init__(f"{component}.{field}: {reason}")`,
  },
  {
    id: 'py-api-init',
    filePath: 'src/api/__init__.py',
    shortName: 'api/__init__.py',
    layer: 'api',
    moduleTag: 'Instructor API · Public Facade',
    graphNodeId: 'api-init',
    accent: 'yellow',
    summary:
      'Barrel export file re-exporting all 26 public API classes, protocols, and adapters so student files can simply write `from src.api import ...`.',
    oopTakeaway:
      'Demonstrates the Facade / Public Surface Pattern: hides internal files (_values.py, _contracts.py, _adapters.py) behind one clean public entry point.',
    oopConcepts: [
      {
        concept: 'Facade Pattern & Encapsulated Package Internals',
        explanation:
          'Files starting with `_` (`_values.py`) signal private internal organization. `__init__.py` curates the public `__all__` export list.',
      },
    ],
    functions: [
      {
        name: '__all__',
        kind: 'function',
        signature: '__all__: list[str] (26 exports)',
        whatItDoes: 'Explicitly controls which symbols are exported by `from src.api import *`.',
        oopConcept: 'Public module boundary definition.',
      },
    ],
    cleanCode: `"""Instructor-owned cumulative public v1 data and contracts; no runtime imports."""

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
    commentedCode: `"""Instructor-owned cumulative public v1 data and contracts; no runtime imports."""

# [OOP: FACADE / BARREL MODULE]
# Notice the internal files start with an underscore (_values, _contracts, _adapters).
# By re-exporting them here, student files only need \`from src.api import Position\`
# without coupling to the internal folder layout.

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

# [EXPLICIT PUBLIC API] Defines the 26 official symbols exposed by \`src.api\`.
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
    id: 'py-loader',
    filePath: 'src/framework/submission/loader.py',
    shortName: 'loader.py',
    layer: 'runtime',
    moduleTag: 'Host Runtime · Sandbox',
    graphNodeId: 'runtime-loader',
    accent: 'purple',
    summary:
      'Custom Python import hook (`MetaPathFinder` + `Loader`) that isolates student code, verifies file integrity, and restricts imports strictly to `src.api`, `src.student`, and Python stdlib.',
    oopTakeaway:
      'Shows Multiple Inheritance in Python (`MetaPathFinder, Loader`) and how Python’s import machinery itself is built with OOP interfaces!',
    oopConcepts: [
      {
        concept: 'Abstract Base Class Inheritance',
        explanation:
          'StudentLoader inherits from `importlib.abc.MetaPathFinder` and `importlib.abc.Loader` so Python treats it as an official module importer.',
      },
    ],
    functions: [
      {
        name: '_allowed',
        kind: 'method',
        signature: '_allowed(self, name: str) -> None',
        whatItDoes: 'Raises ImportBoundaryError if student code tries to import disallowed libraries.',
        oopConcept: 'Security policy guard inside custom loader.',
      },
      {
        name: 'component',
        kind: 'method',
        signature: 'component(self, component: str) -> type',
        whatItDoes: 'Imports the verified student module and returns the class constructor (e.g. Character class).',
        oopConcept: 'Dynamic factory lookup returning a class object (`type`).',
      },
    ],
    cleanCode: `"""Dynamic import boundary for cooperative development submissions."""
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
    commentedCode: `"""Dynamic import boundary for cooperative development submissions."""
import builtins, importlib, importlib.abc, sys, types
from .identity import ENTRIES, SubmissionError, source_bytes, verify_sources


# [OOP: CUSTOM EXCEPTION] Inherits from ImportError so import failures behave naturally.
class ImportBoundaryError(ImportError):
    pass


# [OOP: MULTIPLE INHERITANCE] Inherits from Python's built-in importlib abstract
# base classes so it can plug directly into \`sys.meta_path\` as an import hook.
class StudentLoader(importlib.abc.MetaPathFinder, importlib.abc.Loader):
    def __init__(self, root, manifest):
        self.root, self.manifest = Path(root).resolve(), manifest
        self.files = {p["path"] for p in manifest["sources"]}
        # Pins the instructor's official \`src.api\` module so student code cannot fake it
        self.public_root = types.ModuleType("src")
        self.public_root.api = sys.modules["src.api"]
        self.public_root.__path__ = []

    # [SECURITY GUARD] Checks every \`import ...\` executed inside student code.
    def _allowed(self, name):
        if (name in ("src", "src.api", "src.student")
                or name.startswith(("src.api.", "src.student."))
                or name.split(".")[0] in sys.stdlib_module_names
                or name.split(".")[0] in sys.builtin_module_names):
            return
        raise ImportBoundaryError("FORBIDDEN_IMPORT")

    # [OOP: CLASS AS FIRST-CLASS OBJECT] Loads e.g. \`Character\` or \`TerrainGenerator\`
    # and verifies \`isinstance(factory, type)\` — meaning it really is a Python class!
    def component(self, component):
        if component not in ENTRIES:
            raise SubmissionError("UNKNOWN_COMPONENT")
        module = self.original_import_module(ENTRIES[component][:-3].replace("/", "."))
        factory = getattr(module, component, None)
        if not isinstance(factory, type):
            raise SubmissionError("CLASS_MISSING_OR_NOT_CLASS")
        return factory`,
  },
];
