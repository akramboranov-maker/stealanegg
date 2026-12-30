import React, { useState, useEffect } from 'react';
import {
  Activity,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Coins,
  Egg,
  FlaskConical,
  Footprints,
  Hand,
  Home,
  Lock,
  LockOpen,
  MapPin,
  Moon,
  PawPrint,
  RotateCcw,
  Shield,
  ShoppingBag,
  Sparkles,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import { RARITY_COLORS, ZONES, formatMoney, type Rarity } from '../game/eggCatalog';
import type { HudSnapshot } from '../game/stealEggEngine';

export type ActiveModal = 'none' | 'shop' | 'trails' | 'eggs' | 'pets' | 'fuse' | 'rebirth' | 'zones' | 'help';

interface Props {
  hud: HudSnapshot;
  activeModal: ActiveModal;
  setActiveModal: (m: ActiveModal) => void;
  onInteract: () => void;
  onSlap: () => void;
  onLock: () => void;
  onCollect: () => void;
  onHome: () => void;
  onTreadmill: () => void;
  onUpgradeTreadmill: () => void;
  onToggleSlow: () => void;
  onToggleLuck: () => void;
  onToggleMute: () => void;
  onReset: () => void;
}

function fmtTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${s.toString().padStart(2, '0')}s`;
}

export const StealEggHUD: React.FC<Props> = ({
  hud,
  activeModal,
  setActiveModal,
  onInteract,
  onSlap,
  onLock,
  onCollect,
  onHome,
  onTreadmill,
  onUpgradeTreadmill,
  onToggleSlow,
  onToggleLuck,
  onToggleMute,
  onReset,
}) => {
  const [dockOpen, setDockOpen] = useState(true);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyH') setDockOpen((p) => !p);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const canRebirth = hud.cash >= hud.rebirthCost;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between">
      {/* Top Row */}
      <div className="flex items-start justify-between gap-2 p-3 sm:p-4">
        {/* Top-Left Buttons + Cash & Speed Stat */}
        <div className="pointer-events-auto flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setActiveModal(activeModal === 'shop' ? 'none' : 'shop')}
              className="flex items-center gap-1 rounded-xl border-2 border-emerald-200 bg-emerald-500 px-2.5 py-1.5 text-xs font-black text-white shadow-[0_3px_0_#15803d] transition hover:bg-emerald-400 active:translate-y-0.5"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              Shop
            </button>
            <button
              onClick={() => setActiveModal(activeModal === 'trails' ? 'none' : 'trails')}
              className="flex items-center gap-1 rounded-xl border-2 border-fuchsia-200 bg-fuchsia-600 px-2.5 py-1.5 text-xs font-black text-white shadow-[0_3px_0_#86198f] transition hover:bg-fuchsia-500 active:translate-y-0.5"
            >
              <Wind className="h-3.5 w-3.5" />
              Trails
            </button>
            <button
              onClick={() => setActiveModal(activeModal === 'eggs' ? 'none' : 'eggs')}
              className="flex items-center gap-1 rounded-xl border-2 border-sky-200 bg-sky-500 px-2.5 py-1.5 text-xs font-black text-white shadow-[0_3px_0_#0369a1] transition hover:bg-sky-400 active:translate-y-0.5"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Eggs {hud.discoveredEggs.length}/13
            </button>
            <button
              onClick={() => setActiveModal(activeModal === 'pets' ? 'none' : 'pets')}
              className="flex items-center gap-1 rounded-xl border-2 border-amber-200 bg-orange-500 px-2.5 py-1.5 text-xs font-black text-white shadow-[0_3px_0_#9a3412] transition hover:bg-orange-400 active:translate-y-0.5"
            >
              <PawPrint className="h-3.5 w-3.5" />
              Pets ({hud.totalHatched})
            </button>
            <button
              onClick={() => setActiveModal(activeModal === 'fuse' ? 'none' : 'fuse')}
              className="flex items-center gap-1 rounded-xl border-2 border-indigo-200 bg-blue-600 px-2.5 py-1.5 text-xs font-black text-white shadow-[0_3px_0_#1e3a8a] transition hover:bg-blue-500 active:translate-y-0.5"
            >
              <FlaskConical className="h-3.5 w-3.5" />
              Fuse {hud.fuseSlots.length}/3
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setActiveModal(activeModal === 'zones' ? 'none' : 'zones')}
              className="flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-black shadow"
              style={{ borderColor: hud.zoneColor, backgroundColor: 'rgba(15,23,42,0.9)', color: hud.zoneColor }}
            >
              <MapPin className="h-3 w-3" />
              {hud.zoneName} ({ZONES.length} Zones)
            </button>
            <button
              onClick={onToggleSlow}
              className={`rounded-lg border px-2 py-1 text-[11px] font-extrabold shadow ${
                hud.slowMode ? 'border-cyan-300 bg-cyan-600 text-white' : 'border-slate-600 bg-[#0f172a]/85 text-slate-200'
              }`}
            >
              Slow: {hud.slowMode ? 'ON' : 'OFF'}
            </button>
            <button
              onClick={onToggleLuck}
              className={`rounded-lg border px-2 py-1 text-[11px] font-extrabold shadow ${
                hud.luckBoostActive ? 'border-yellow-200 bg-amber-500 text-slate-950' : 'border-slate-600 bg-[#0f172a]/85 text-amber-300'
              }`}
            >
              100x Luck: {hud.luckBoostActive ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Cash & Treadmill Speed Readout (matching image_9ea2def1.png!) */}
          <div className="flex w-fit flex-col rounded-2xl border-2 border-lime-400/90 bg-[#0f172a]/90 px-3.5 py-1.5 shadow-xl">
            <div className="font-mono-num text-xl font-black leading-none text-lime-300 sm:text-2xl">
              {formatMoney(hud.cash)}
            </div>
            <div className="mt-1 flex items-center gap-2 font-mono-num text-[11px] font-bold">
              <span className="text-emerald-300">+{formatMoney(hud.incomePerSec)}/s</span>
              <span className="text-slate-500">•</span>
              <span className="flex items-center gap-0.5 text-sky-300">
                <Footprints className="h-3.5 w-3.5" /> {hud.speedPoints.toLocaleString()} SPD
              </span>
              <span className="text-slate-500">•</span>
              <span className="text-amber-300">x{hud.multiplier}</span>
            </div>
          </div>

          {hud.pendingBaseCash >= 1 && (
            <button
              onClick={onCollect}
              className="flex w-fit items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-500 px-3 py-1 text-xs font-black text-slate-950 shadow-lg hover:bg-amber-400"
            >
              <Coins className="h-3.5 w-3.5" />
              Claim {formatMoney(hud.pendingBaseCash)} [C]
            </button>
          )}
        </div>

        {/* Center Alerts */}
        <div className="flex flex-1 flex-col items-center gap-2 pt-1">
          {hud.alert && (
            <div className="rounded-xl border-2 border-rose-400 bg-rose-950/95 px-5 py-2 text-center font-display text-lg font-extrabold tracking-wide text-rose-100 shadow-2xl">
              {hud.alert}
            </div>
          )}
          {hud.petReveal && (
            <div
              key={hud.petReveal.id}
              className="flex items-center gap-3 rounded-2xl border-4 bg-[#0f172a]/96 px-5 py-2.5 shadow-2xl"
              style={{ borderColor: hud.petReveal.tierColor }}
            >
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-display text-xl font-black text-slate-950 shadow-lg"
                style={{ backgroundColor: hud.petReveal.tierColor }}
              >
                {hud.petReveal.tier}
              </div>
              <div className="text-left">
                <div className="text-[10px] font-black tracking-widest text-amber-300 uppercase">NEW PET HATCHED!</div>
                <div className="flex items-center gap-2 font-display text-xl font-extrabold leading-tight text-white">
                  <span>{hud.petReveal.name}</span>
                  <span className="h-3.5 w-3.5 rounded-full border border-white/60" style={{ backgroundColor: hud.petReveal.color }} />
                </div>
                <div className="font-mono-num text-xs font-extrabold text-lime-300">+{hud.petReveal.bonusPct}% Cash Bonus!</div>
              </div>
            </div>
          )}
          {hud.onTreadmill && (
            <div className="pointer-events-auto flex flex-col items-center gap-1.5 rounded-2xl border-2 bg-[#0f172a]/92 px-4 py-2 text-xs font-black text-cyan-200 shadow-lg" style={{ borderColor: hud.treadmillScreenColor }}>
              <span>
                TREADMILL Lv.{hud.treadmillLevel} {hud.treadmillName} • +{hud.treadmillGain} SPD (Move WASD to exit)
              </span>
              {hud.treadmillNextCost !== null ? (
                <button
                  onClick={onUpgradeTreadmill}
                  disabled={hud.cash < hud.treadmillNextCost}
                  className={`rounded-xl px-4 py-1 font-mono-num text-xs font-black transition ${
                    hud.cash >= hud.treadmillNextCost
                      ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                      : 'bg-slate-800 text-rose-300'
                  }`}
                >
                  UPGRADE → Lv.{hud.treadmillLevel + 1} ({formatMoney(hud.treadmillNextCost)}) [E]
                </button>
              ) : (
                <span className="rounded-lg bg-amber-500/25 px-2.5 py-0.5 text-[10px] font-black text-amber-300">
                  MAX LEVEL!
                </span>
              )}
            </div>
          )}
          {hud.carriedEgg && (
            <div
              className="flex items-center gap-2 rounded-xl border-2 bg-[#0f172a]/92 px-4 py-1.5 text-sm font-bold shadow-lg"
              style={{ borderColor: RARITY_COLORS[hud.carriedEgg.rarity as Rarity] ?? '#facc15' }}
            >
              <Egg className="h-4 w-4" style={{ color: RARITY_COLORS[hud.carriedEgg.rarity as Rarity] ?? '#facc15' }} />
              <span className="text-white">Carrying: {hud.carriedEgg.name}</span>
              <span className="rounded bg-emerald-500/25 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                RUN TO PEN
              </span>
            </div>
          )}
          {hud.toast && (
            <div
              key={hud.toast.id}
              className="rounded-xl border bg-[#0f172a]/92 px-4 py-1.5 text-xs font-bold shadow-lg sm:text-sm"
              style={{ borderColor: hud.toast.color, color: hud.toast.color }}
            >
              {hud.toast.text}
            </div>
          )}
        </div>

        {/* Top-Right Rival Pen Locks */}
        <div className="pointer-events-auto hidden flex-col items-end gap-1.5 sm:flex">
          <div className="flex flex-wrap justify-end gap-1.5 rounded-xl border border-slate-700/90 bg-[#0f172a]/88 px-2.5 py-1.5 shadow-lg">
            {hud.rivalsSummary.map((r) => (
              <div
                key={r.name}
                className="flex items-center gap-1 rounded-lg bg-slate-900/90 px-2 py-1 text-[11px] font-bold"
                style={{ borderLeft: `3px solid ${r.color}` }}
              >
                <span className="text-slate-100">{r.name}</span>
                <span className="font-mono-num text-amber-300">{r.eggs}</span>
                {r.locked ? <Lock className="h-3 w-3 text-cyan-400" /> : <LockOpen className="h-3 w-3 text-emerald-400" />}
              </div>
            ))}
          </div>
          <div className="rounded-lg bg-[#0f172a]/82 px-2.5 py-1 font-mono-num text-[11px] font-bold text-slate-200">
            Pen Lv.{hud.penLevel} ({hud.pedestals.filter((p) => p.unlocked && p.eggId).length}/{hud.penSlots}) •{' '}
            {hud.shieldActive ? <span className="text-cyan-300">Locked {hud.shieldTimer}s</span> : hud.shieldCooldown > 0 ? <span className="text-amber-300">CD {hud.shieldCooldown}s</span> : <span className="text-emerald-300">Open [L]</span>}
          </div>
        </div>
      </div>

      {/* Bottom Area */}
      <div className="relative flex flex-col items-center gap-2 pb-3 sm:pb-4">
        <div className="pointer-events-auto fixed right-3 bottom-3 hidden items-center gap-1.5 rounded-xl border border-slate-600/80 bg-[#0f172a]/90 px-3 py-1.5 font-mono-num text-xs font-extrabold text-white shadow-lg sm:flex">
          <Moon className={`h-4 w-4 ${hud.luckBoostActive ? 'text-yellow-300' : 'text-sky-300'}`} />
          <span>{hud.luckBoostActive ? '100x Luck' : 'Event'} in {fmtTimer(hud.eventTimerSec)}</span>
        </div>

        {hud.prompt && (
          <button
            onClick={onInteract}
            className="pointer-events-auto flex items-center gap-2.5 rounded-2xl border-2 bg-[#0f172a]/94 px-5 py-2 text-sm font-extrabold text-white shadow-2xl transition hover:scale-[1.03] active:scale-[0.98]"
            style={{ borderColor: hud.prompt.color }}
          >
            <span className="rounded-md px-2 py-0.5 font-mono-num text-xs font-black text-slate-950" style={{ backgroundColor: hud.prompt.color }}>
              {hud.prompt.key}
            </span>
            <span>{hud.prompt.text}</span>
          </button>
        )}

        <button
          onClick={() => setDockOpen((v) => !v)}
          className="pointer-events-auto flex items-center gap-1 rounded-t-xl border border-b-0 border-slate-600/80 bg-[#0f172a]/92 px-3 py-0.5 text-[11px] font-bold text-slate-200 transition hover:text-amber-300"
        >
          {dockOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          <span>{dockOpen ? 'Hide Bar [H]' : 'Show Bar [H]'}</span>
        </button>

        {dockOpen && (
          <div className="pointer-events-auto flex max-w-[96vw] flex-wrap items-center justify-center gap-1.5 rounded-2xl border-2 border-slate-600/90 bg-[#0f172a]/94 px-2.5 py-2 shadow-2xl sm:gap-2 sm:px-3">
            <DockButton icon={<Hand className="h-4 w-4" />} label="Grab" hotkey="E" accent="emerald" onClick={onInteract} />
            <DockButton icon={<Zap className="h-4 w-4" />} label="Slap" hotkey="F" accent="rose" onClick={onSlap} dim={hud.slapCooldown > 0.05} />
            <DockButton icon={<Activity className="h-4 w-4" />} label="Treadmill" hotkey="T" accent="cyan" onClick={onTreadmill} active={hud.onTreadmill} />
            <DockButton icon={<Shield className="h-4 w-4" />} label={hud.shieldActive ? `${hud.shieldTimer}s` : hud.shieldCooldown > 0 ? `${hud.shieldCooldown}s` : 'Lock'} hotkey="L" accent="cyan" onClick={onLock} active={hud.shieldActive} />
            <DockButton icon={<Coins className="h-4 w-4" />} label="Claim" hotkey="C" accent="amber" onClick={onCollect} />
            <DockButton icon={<Home className="h-4 w-4" />} label="Pen" accent="slate" onClick={onHome} />
            <DockButton icon={<RotateCcw className="h-4 w-4" />} label={canRebirth ? 'Rebirth!' : 'Rebirth'} accent={canRebirth ? 'yellow' : 'slate'} active={activeModal === 'rebirth'} onClick={() => setActiveModal(activeModal === 'rebirth' ? 'none' : 'rebirth')} />
            <DockButton icon={<RotateCcw className="h-4 w-4" />} label="Reset" hotkey="R" accent="rose" onClick={onReset} />
            <DockButton icon={<Sparkles className="h-4 w-4" />} label="Keys" accent="slate" active={activeModal === 'help'} onClick={() => setActiveModal(activeModal === 'help' ? 'none' : 'help')} />
            <button onClick={onToggleMute} aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'} className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-200 hover:text-white">
              {hud.muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-emerald-400" />}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

const ACCENT_MAP: Record<string, string> = {
  emerald: 'border-emerald-500/70 bg-emerald-950/90 text-emerald-200 hover:bg-emerald-900',
  rose: 'border-rose-500/70 bg-rose-950/90 text-rose-200 hover:bg-rose-900',
  cyan: 'border-cyan-500/70 bg-cyan-950/90 text-cyan-200 hover:bg-cyan-900',
  amber: 'border-amber-500/70 bg-amber-950/90 text-amber-200 hover:bg-amber-900',
  yellow: 'border-yellow-400 bg-yellow-900/90 text-yellow-100 hover:bg-yellow-800',
  slate: 'border-slate-600 bg-slate-900/95 text-slate-200 hover:bg-slate-800',
};

const DockButton: React.FC<{ icon: React.ReactNode; label: string; hotkey?: string; accent: keyof typeof ACCENT_MAP; onClick: () => void; active?: boolean; dim?: boolean }> = ({ icon, label, hotkey, accent, onClick, active, dim }) => (
  <button onClick={onClick} className={`flex h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-extrabold transition active:scale-95 ${ACCENT_MAP[accent]} ${active ? 'ring-2 ring-white/75' : ''} ${dim ? 'opacity-55' : ''}`}>
    {icon}
    <span>{label}</span>
    {hotkey && <span className="hidden rounded bg-black/40 px-1 py-0.5 font-mono-num text-[10px] text-white/80 sm:inline">{hotkey}</span>}
  </button>
);
