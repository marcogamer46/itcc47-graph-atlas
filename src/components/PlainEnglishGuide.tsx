import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Gem,
  Layers,
  Map as MapIcon,
  Scale,
  ShieldAlert,
  Sparkles,
  Swords,
  User,
  Workflow,
} from 'lucide-react';
import { useState } from 'react';

interface TeammateRole {
  name: string;
  file: string;
  nickname: string;
  emoji: string;
  accent: string;
  whatTheyDo: string;
  analogy: string;
  whoTheyTalkTo: string;
}

const TEAMMATES: TeammateRole[] = [
  {
    name: 'Module Alpha',
    file: 'terrain_generator.py',
    nickname: 'The Map Maker',
    emoji: '🗺️',
    accent: 'border-[#79740e] bg-[#79740e]/10 text-[#b8bb26]',
    whatTheyDo:
      'Creates the maze floor (.) and solid walls (#). Makes sure the maze has corridors, corners, and branching forks with degree >= 3 without accidental dead loops.',
    analogy: 'Builds the empty stone dungeon rooms and hallways.',
    whoTheyTalkTo: 'Hands the finished floor over to Module Beta to decorate.',
  },
  {
    name: 'Module Beta',
    file: 'level_generator.py',
    nickname: 'The Room Decorator',
    emoji: '🚪',
    accent: 'border-[#b57614] bg-[#b57614]/10 text-[#fabd2f]',
    whatTheyDo:
      'Takes Module Alpha’s empty map and places the green Start door, the red Exit door, shiny gems, and dangerous monsters so none of them overlap or block the spawn.',
    analogy: 'Decorates the dungeon with doors, treasure chests, and monsters.',
    whoTheyTalkTo: 'Calls Module Alpha to get the floor, then packs everything into a LevelDefinition.',
  },
  {
    name: 'Module Gamma',
    file: 'character.py',
    nickname: 'The Player Profile',
    emoji: '👤',
    accent: 'border-[#427b58] bg-[#427b58]/10 text-[#8ec07c]',
    whatTheyDo:
      'Wraps your character identity (agent_id). Ensures your player name is clean, non-empty, and verified before the game starts.',
    analogy: 'The passport / nametag of your adventurer.',
    whoTheyTalkTo: 'Registered into the level so the referee knows who is playing.',
  },
  {
    name: 'Module Delta',
    file: 'artifact.py & enemy.py',
    nickname: 'The Items & Monsters',
    emoji: '💎',
    accent: 'border-[#076678] bg-[#076678]/10 text-[#83a598]',
    whatTheyDo:
      'Creates the collectible Gems (+points) and the Monsters (-penalty). Holds their coordinates and values as clean, read-only data.',
    analogy: 'The game pieces: gold coins and guard traps.',
    whoTheyTalkTo: 'Placed on tiles by Module Beta; collected or fought by Module Epsilon’s AI.',
  },
  {
    name: 'Module Epsilon',
    file: 'controller.py',
    nickname: 'The AI Brain',
    emoji: '🧠',
    accent: 'border-[#af3a03] bg-[#af3a03]/10 text-[#fe8019]',
    whatTheyDo:
      'The solver that plays the game! Looks at where the player is, where the guards are walking, and uses Dijkstra pathfinding to choose MOVE, COLLECT, ENGAGE, WAIT, or EXIT.',
    analogy: 'The chess master or GPS robot steering your explorer.',
    whoTheyTalkTo: 'Reads the referee snapshot each turn and outputs 1 action command.',
  },
  {
    name: 'Instructor API',
    file: 'src/api (v1)',
    nickname: 'The Strict Referee',
    emoji: '⚖️',
    accent: 'border-[#8f3f71] bg-[#8f3f71]/10 text-[#d3869b]',
    whatTheyDo:
      'Enforces the official game rules: checks that you don’t walk through walls, verifies that you fight monsters only from adjacent tiles, and counts the final score.',
    analogy: 'The official referee with a whistle and rulebook.',
    whoTheyTalkTo: 'Connects to everyone: verifies inputs, detaches data, and advances turns.',
  },
];

export function PlainEnglishGuide() {
  const [expanded, setExpanded] = useState(true);

  return (
    <div className="rounded-lg border border-[var(--gb-border)] bg-[var(--gb-bg0)] overflow-hidden transition-all">
      {/* Header Banner */}
      <button
        type="button"
        onClick={() => setExpanded((p) => !p)}
        className="w-full p-4 flex items-center justify-between text-left bg-[var(--gb-bg1)]/60 hover:bg-[var(--gb-bg1)] transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3">
          <span className="p-2 rounded-md bg-[var(--gb-yellow)]/20 text-[var(--gb-yellow)]">
            <BookOpen size={18} aria-hidden="true" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-sm text-[var(--gb-fg0)]">
                Plain English Guide · How This Project Connects in 30 Seconds
              </span>
              <span className="text-[11px] font-mono text-[var(--gb-orange)] font-semibold px-2 py-0.5 rounded bg-[var(--gb-bg0)] border border-[var(--gb-border)]">
                For Humans &amp; Students
              </span>
            </div>
            <p className="text-xs text-[var(--gb-fg3)] mt-0.5">
              No jargon. Understand which teammate built what and how data flows when the game runs.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono text-[var(--gb-fg4)] shrink-0">
          <span>{expanded ? 'Hide Guide' : 'Show Guide'}</span>
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </div>
      </button>

      {expanded && (
        <div className="p-5 space-y-6 border-t border-[var(--gb-border)]">
          {/* Quick 4-Step Storyline */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-md border border-[var(--gb-border)] bg-[var(--gb-bg-hard)]">
              <div className="font-mono text-[11px] text-[var(--gb-yellow)] font-bold">
                Step 1 · Build Map
              </div>
              <div className="mt-1 font-semibold text-xs text-[var(--gb-fg0)]">
                Module Alpha carves floor
              </div>
              <p className="mt-1 text-[11px] text-[var(--gb-fg3)] leading-relaxed">
                Creates the maze grid so walls (#) and corridors (.) are clean and connected.
              </p>
            </div>

            <div className="p-3.5 rounded-md border border-[var(--gb-border)] bg-[var(--gb-bg-hard)]">
              <div className="font-mono text-[11px] text-[var(--gb-yellow)] font-bold">
                Step 2 · Add Content
              </div>
              <div className="mt-1 font-semibold text-xs text-[var(--gb-fg0)]">
                Module Beta &amp; Module Delta populate
              </div>
              <p className="mt-1 text-[11px] text-[var(--gb-fg3)] leading-relaxed">
                Places Start, Exit, Gems (+points), and Monsters (-penalty) without blocking paths.
              </p>
            </div>

            <div className="p-3.5 rounded-md border border-[var(--gb-border)] bg-[var(--gb-bg-hard)]">
              <div className="font-mono text-[11px] text-[var(--gb-yellow)] font-bold">
                Step 3 · Think &amp; Solve
              </div>
              <div className="mt-1 font-semibold text-xs text-[var(--gb-fg0)]">
                Module Epsilon's AI pathfinds
              </div>
              <p className="mt-1 text-[11px] text-[var(--gb-fg3)] leading-relaxed">
                Runs Dijkstra search to time around moving guards, gather gems, and find the exit.
              </p>
            </div>

            <div className="p-3.5 rounded-md border border-[var(--gb-border)] bg-[var(--gb-bg-hard)]">
              <div className="font-mono text-[11px] text-[var(--gb-yellow)] font-bold">
                Step 4 · Referee Checks
              </div>
              <div className="mt-1 font-semibold text-xs text-[var(--gb-fg0)]">
                API verifies rules
              </div>
              <p className="mt-1 text-[11px] text-[var(--gb-fg3)] leading-relaxed">
                Checks you don't cheat through walls or fight too early, then scores the run.
              </p>
            </div>
          </div>

          {/* Teammate Cards */}
          <div>
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[var(--gb-fg3)] mb-3">
              Who Wrote What? (The 5 Teammates + Instructor API)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {TEAMMATES.map((t) => (
                <div
                  key={t.name}
                  className="p-3.5 rounded-md border border-[var(--gb-border)] bg-[var(--gb-bg1)]/40 hover:bg-[var(--gb-bg1)] transition-colors space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{t.emoji}</span>
                      <div>
                        <div className="font-bold text-xs text-[var(--gb-fg0)]">
                          {t.name} · <span className="font-normal text-[var(--gb-fg3)]">{t.nickname}</span>
                        </div>
                        <div className="font-mono text-[11px] text-[var(--gb-yellow)]">
                          {t.file}
                        </div>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-[var(--gb-fg2)] leading-relaxed">
                    {t.whatTheyDo}
                  </p>

                  <div className="pt-2 border-t border-[var(--gb-border)]/60 text-[11px] text-[var(--gb-fg3)]">
                    <strong className="text-[var(--gb-fg1)] font-medium">Connects to:</strong>{' '}
                    {t.whoTheyTalkTo}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
