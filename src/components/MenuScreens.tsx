import {
  Play,
  BookOpen,
  Compass,
  Users,
  Car,
  Settings,
  Map as MapIcon,
  Flag,
  Backpack,
  Save,
  FolderOpen,
  Trophy,
  BarChart3,
} from 'lucide-react';
import { GameScreen, OverlayType } from '../game/types';

interface MenuProps {
  onStart: (mode: 'story' | 'freeroam') => void;
  onOpenOverlay: (ov: OverlayType) => void;
}

export function MainMenu({ onStart, onOpenOverlay }: MenuProps) {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-8 md:p-12 bg-gradient-to-r from-[#070b12]/92 via-[#070b12]/55 to-transparent">
      {/* Top title mark */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold tracking-[0.22em] text-amber-400 uppercase mb-1">
            Los Pixelos County · Open World
          </p>
          <h1 className="font-display font-extrabold text-6xl md:text-7xl tracking-tight text-white leading-[0.9] pixel-shadow">
            GTA 5: <span className="text-amber-400">PIXEL WORLD</span>
          </h1>
          <p className="text-slate-300 text-sm md:text-base mt-3 max-w-md leading-relaxed">
            Explore 9 districts, 18 drivable vehicles, enterable interiors, dynamic weather, traffic AI, and 55 original missions.
          </p>
        </div>
      </div>

      {/* Center-left vertical menu navigation */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 my-auto py-6">
        <div className="flex flex-col gap-2 w-full max-w-xs">
          <button
            onClick={() => onStart('story')}
            className="flex items-center justify-between px-5 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-xl tracking-wide rounded transition-transform hover:translate-x-1 cursor-pointer shadow-lg"
          >
            <span className="flex items-center gap-3">
              <Play className="w-5 h-5 fill-slate-950" /> PLAY GAME
            </span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <MenuBtn icon={BookOpen} label="STORY MODE" onClick={() => onStart('story')} />
            <MenuBtn icon={Compass} label="FREE ROAM" onClick={() => onStart('freeroam')} />
          </div>

          <div className="h-px bg-white/15 my-1" />

          <div className="grid grid-cols-2 gap-2">
            <MenuBtn icon={Users} label="CHARACTER" onClick={() => onOpenOverlay('CHARACTER')} />
            <MenuBtn icon={Car} label="VEHICLES" onClick={() => onOpenOverlay('VEHICLES')} />
            <MenuBtn icon={MapIcon} label="MAP" onClick={() => onOpenOverlay('MAP')} />
            <MenuBtn icon={Flag} label="MISSIONS" onClick={() => onOpenOverlay('MISSIONS')} />
            <MenuBtn icon={Backpack} label="INVENTORY" onClick={() => onOpenOverlay('INVENTORY')} />
            <MenuBtn icon={Settings} label="SETTINGS" onClick={() => onOpenOverlay('SETTINGS')} />
            <MenuBtn icon={Save} label="SAVE GAME" onClick={() => onOpenOverlay('SAVE_LOAD')} />
            <MenuBtn icon={FolderOpen} label="LOAD GAME" onClick={() => onOpenOverlay('SAVE_LOAD')} />
          </div>
        </div>

        {/* Bottom-right quiet key hints */}
        <div className="hidden md:flex flex-col items-end gap-2 text-xs text-slate-300 bg-slate-950/65 backdrop-blur-sm border border-white/10 rounded px-4 py-3">
          <div className="font-display font-bold text-sm text-amber-400 tracking-wide">CONTROLS</div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-1 font-mono-num text-[11px]">
            <span><kbd className="text-white">WASD</kbd> Move / Drive</span>
            <span><kbd className="text-white">SHIFT</kbd> Sprint</span>
            <span><kbd className="text-white">E / F</kbd> Enter / Exit</span>
            <span><kbd className="text-white">SPACE</kbd> Jump</span>
            <span><kbd className="text-white">M / I</kbd> Map / Items</span>
            <span><kbd className="text-white">1-5</kbd> Equipment</span>
          </div>
        </div>
      </div>

      {/* Bottom footer links */}
      <div className="flex items-center gap-6 text-xs text-slate-400">
        <button onClick={() => onOpenOverlay('ACHIEVEMENTS')} className="hover:text-amber-400 flex items-center gap-1.5 cursor-pointer">
          <Trophy className="w-3.5 h-3.5" /> Achievements
        </button>
        <button onClick={() => onOpenOverlay('STATS')} className="hover:text-amber-400 flex items-center gap-1.5 cursor-pointer">
          <BarChart3 className="w-3.5 h-3.5" /> Stats & Leaderboard
        </button>
        <span className="ml-auto hidden sm:inline">55 Missions · 18 Vehicle Models · 12 Interior Types</span>
      </div>
    </div>
  );
}

function MenuBtn({
  icon: Icon,
  label,
  onClick,
}: {
  icon: typeof Play;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-2 px-3 py-2 bg-slate-950/75 hover:bg-slate-800/90 border border-white/15 hover:border-amber-400/50 text-slate-100 text-xs font-semibold tracking-wide rounded transition-colors cursor-pointer whitespace-nowrap"
    >
      <Icon className="w-3.5 h-3.5 text-amber-400 shrink-0" />
      <span className="truncate">{label}</span>
    </button>
  );
}

interface PauseProps {
  onResume: () => void;
  onOpenOverlay: (ov: OverlayType) => void;
  onMenu: () => void;
}

export function PauseMenu({ onResume, onOpenOverlay, onMenu }: PauseProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-sm bg-slate-900 border border-white/15 rounded-md p-6 shadow-2xl">
        <h2 className="font-display font-bold text-3xl text-white tracking-wide">PAUSED</h2>
        <p className="text-xs text-slate-400 mt-0.5 mb-5">Los Pixelos County</p>

        <div className="flex flex-col gap-2">
          <button
            onClick={onResume}
            className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm rounded cursor-pointer"
          >
            Resume Game
          </button>
          <div className="grid grid-cols-2 gap-2 mt-1">
            <MenuBtn icon={MapIcon} label="Map" onClick={() => onOpenOverlay('MAP')} />
            <MenuBtn icon={Flag} label="Missions" onClick={() => onOpenOverlay('MISSIONS')} />
            <MenuBtn icon={Backpack} label="Inventory" onClick={() => onOpenOverlay('INVENTORY')} />
            <MenuBtn icon={Users} label="Character" onClick={() => onOpenOverlay('CHARACTER')} />
            <MenuBtn icon={Car} label="Vehicles" onClick={() => onOpenOverlay('VEHICLES')} />
            <MenuBtn icon={Save} label="Save / Load" onClick={() => onOpenOverlay('SAVE_LOAD')} />
            <MenuBtn icon={Trophy} label="Achievements" onClick={() => onOpenOverlay('ACHIEVEMENTS')} />
            <MenuBtn icon={Settings} label="Settings" onClick={() => onOpenOverlay('SETTINGS')} />
          </div>
          <button
            onClick={onMenu}
            className="w-full mt-2 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded border border-white/10 cursor-pointer"
          >
            Return to Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}

export function FailScreen({
  screen,
  onRespawn,
  onMenu,
}: {
  screen: GameScreen;
  onRespawn: () => void;
  onMenu: () => void;
}) {
  const isBusted = screen === 'BUSTED';
  return (
    <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-slate-950/85 backdrop-blur-sm p-6 text-center">
      <h2
        className={`font-display font-extrabold text-7xl tracking-tight ${
          isBusted ? 'text-sky-400' : 'text-rose-500'
        }`}
      >
        {isBusted ? 'BUSTED' : 'WASTED'}
      </h2>
      <p className="text-slate-300 text-sm mt-2 max-w-md">
        {isBusted
          ? 'LPPD intercepted you. You will be released outside headquarters with a minor fine.'
          : 'Pillbox Medical patched you right back up. Ready to jump back into the streets?'}
      </p>
      <div className="flex items-center gap-3 mt-6">
        <button
          onClick={onRespawn}
          className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm rounded cursor-pointer"
        >
          Respawn
        </button>
        <button
          onClick={onMenu}
          className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm rounded border border-white/10 cursor-pointer"
        >
          Main Menu
        </button>
      </div>
    </div>
  );
}
