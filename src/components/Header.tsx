import { Moon, Sun } from 'lucide-react';

export type AppView = 'graph' | 'game' | 'generator' | 'annotated' | 'branches' | 'matrix' | 'flow';

interface HeaderProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'graph', label: 'Architecture Graph' },
  { id: 'game', label: 'Game Sim' },
  { id: 'generator', label: 'Terrain & Level' },
  { id: 'annotated', label: 'OOP & .py Code' },
  { id: 'branches', label: 'Branches' },
  { id: 'matrix', label: 'Matrix' },
  { id: 'flow', label: 'Data Flow' },
];

export function Header({ activeView, onSelectView, theme, onToggleTheme }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-6 px-6 py-3.5 border-b border-[var(--gb-border)] bg-[var(--gb-bg0)] transition-colors duration-200">
      <button
        type="button"
        onClick={() => onSelectView('graph')}
        className="font-display text-lg font-bold tracking-tight text-[var(--gb-fg0)] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--gb-yellow)]"
      >
        itcc47 Graph Atlas
      </button>

      <nav aria-label="Primary views" className="flex items-center gap-5 overflow-x-auto">
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--gb-yellow)] ${
                isActive
                  ? 'text-[var(--gb-fg0)]'
                  : 'text-[var(--gb-fg4)] hover:text-[var(--gb-fg1)]'
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 -bottom-[15px] h-[2px] bg-[var(--gb-orange)]"
                />
              )}
            </button>
          );
        })}
      </nav>

      <div className="shrink-0">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to Gruvbox Light theme' : 'Switch to Gruvbox Dark theme'}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md border border-[var(--gb-border-strong)] bg-[var(--gb-bg1)] text-[var(--gb-fg0)] hover:bg-[var(--gb-bg2)] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gb-yellow)]"
        >
          {theme === 'dark' ? (
            <>
              <Sun size={14} className="text-[var(--gb-yellow)]" aria-hidden="true" />
              <span>Gruvbox Light</span>
            </>
          ) : (
            <>
              <Moon size={14} className="text-[var(--gb-purple)]" aria-hidden="true" />
              <span>Gruvbox Dark</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
