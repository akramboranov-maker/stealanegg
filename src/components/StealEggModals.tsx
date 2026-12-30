import React from 'react';
import {
  ArrowUpCircle,
  Egg,
  FlaskConical,
  MapPin,
  PawPrint,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Wind,
  X,
} from 'lucide-react';
import {
  EGG_CATALOG,
  EGG_MAP,
  PET_CATALOG,
  PET_TIER_COLORS,
  RARITY_COLORS,
  TRAIL_CATALOG,
  UPGRADE_DEFS,
  ZONES,
  formatMoney,
  getUpgradeCost,
  type PetTier,
  type Rarity,
} from '../game/eggCatalog';
import type { HudSnapshot } from '../game/stealEggEngine';
import type { ActiveModal } from './StealEggHUD';

interface Props {
  activeModal: ActiveModal;
  hud: HudSnapshot;
  onClose: () => void;
  onBuyUpgrade: (id: 'speed' | 'bat' | 'shield' | 'luck' | 'income') => void;
  onBuyTrail: (trailId: string) => void;
  onTeleportZone: (zoneId: string) => void;
  onUpgradePen: () => void;
  onUpgradeTreadmill: () => void;
  onHatch: (slotIdx: number) => void;
  onSell: (slotIdx: number) => void;
  onFuseAdd: (slotIdx: number) => void;
  onFuseClear: () => void;
  onFuseCraft: () => void;
  onRebirth: () => void;
}

const TIER_ORDER: PetTier[] = ['SS', 'S', 'A', 'B', 'C', 'D'];

export const StealEggModals: React.FC<Props> = ({
  activeModal,
  hud,
  onClose,
  onBuyUpgrade,
  onBuyTrail,
  onTeleportZone,
  onUpgradePen,
  onUpgradeTreadmill,
  onHatch,
  onSell,
  onFuseAdd,
  onFuseClear,
  onFuseCraft,
  onRebirth,
}) => {
  if (activeModal === 'none') return null;

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-slate-950/62 p-4">
      <div className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border-2 border-slate-500 bg-[#0f172a] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-700/80 bg-slate-900 px-5 py-3.5">
          <div className="flex items-center gap-2.5 font-display text-2xl font-extrabold tracking-wide text-white">
            {activeModal === 'shop' && (<><ShoppingBag className="h-6 w-6 text-emerald-400" /><span>SHOP & UPGRADES</span></>)}
            {activeModal === 'trails' && (<><Wind className="h-6 w-6 text-fuchsia-400" /><span>TRAIL SHOP</span></>)}
            {activeModal === 'eggs' && (<><Egg className="h-6 w-6 text-sky-400" /><span>EGG INDEX ({hud.discoveredEggs.length}/13) & PEN</span></>)}
            {activeModal === 'pets' && (<><PawPrint className="h-6 w-6 text-amber-400" /><span>PETS TIER LIST ({Object.keys(hud.hatchedPets).length}/{PET_CATALOG.length})</span></>)}
            {activeModal === 'fuse' && (<><FlaskConical className="h-6 w-6 text-blue-400" /><span>FUSE MACHINE ({hud.fuseSlots.length}/3)</span></>)}
            {activeModal === 'zones' && (<><MapPin className="h-6 w-6 text-cyan-400" /><span>BIOME ZONES (FOREST → ALIEN PLANET)</span></>)}
            {activeModal === 'rebirth' && (<><RotateCcw className="h-6 w-6 text-yellow-400" /><span>REBIRTH SHRINE</span></>)}
            {activeModal === 'help' && (<><Sparkles className="h-6 w-6 text-sky-400" /><span>CONTROLS & GUIDE</span></>)}
          </div>
          <button onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-5">
          {activeModal === 'shop' && (
            <div className="grid gap-3">
              <div className="flex items-center justify-between gap-4 rounded-2xl border-2 border-sky-400/80 bg-sky-950/60 p-4">
                <div>
                  <div className="flex items-center gap-2">
                    <ArrowUpCircle className="h-5 w-5 text-sky-300" />
                    <span className="font-display text-xl font-extrabold text-white">Upgrade Pen (Lv {hud.penLevel} • {hud.penSlots} Slots)</span>
                  </div>
                  <p className="mt-0.5 text-xs text-sky-200/80">Unlocks up to 12 pedestals + boosts ALL egg income!</p>
                </div>
                <button
                  onClick={onUpgradePen}
                  disabled={hud.penNextCost === null || hud.cash < (hud.penNextCost ?? 0)}
                  className={`shrink-0 rounded-xl px-4 py-2 font-mono-num text-sm font-extrabold ${hud.penNextCost === null ? 'bg-slate-800 text-slate-400' : hud.cash >= hud.penNextCost ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400' : 'bg-slate-800 text-rose-400'}`}
                >
                  {hud.penNextCost === null ? 'MAXED' : formatMoney(hud.penNextCost)}
                </button>
              </div>
              <div className="flex items-center justify-between gap-4 rounded-2xl border-2 bg-slate-900/95 p-4" style={{ borderColor: hud.treadmillScreenColor }}>
                <div>
                  <div className="flex items-center gap-2">
                    <ArrowUpCircle className="h-5 w-5" style={{ color: hud.treadmillScreenColor }} />
                    <span className="font-display text-xl font-extrabold text-white">
                      Upgrade Treadmill (Lv {hud.treadmillLevel}/8 • {hud.treadmillName})
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-cyan-200/85">
                    Currently <span className="font-bold text-lime-300">+{hud.treadmillGain} SPD/tick</span> — upgrades belt speed & +SPEED gain!
                  </p>
                </div>
                <button
                  onClick={onUpgradeTreadmill}
                  disabled={hud.treadmillNextCost === null || hud.cash < (hud.treadmillNextCost ?? 0)}
                  className={`shrink-0 rounded-xl px-4 py-2 font-mono-num text-sm font-extrabold ${hud.treadmillNextCost === null ? 'bg-slate-800 text-slate-400' : hud.cash >= hud.treadmillNextCost ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400' : 'bg-slate-800 text-rose-400'}`}
                >
                  {hud.treadmillNextCost === null ? 'MAXED' : formatMoney(hud.treadmillNextCost)}
                </button>
              </div>
              {UPGRADE_DEFS.map((def) => {
                const lvl = hud.upgrades[def.id] ?? 0;
                const maxed = lvl >= def.maxLevel;
                const cost = getUpgradeCost(def, lvl);
                const canBuy = !maxed && hud.cash >= cost;
                return (
                  <div key={def.id} className="flex items-center justify-between gap-4 rounded-2xl border border-slate-700/80 bg-slate-900/90 p-4" style={{ borderLeft: `5px solid ${def.accent}` }}>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display text-xl font-extrabold text-white">{def.name}</span>
                        <span className="rounded-lg bg-slate-800 px-2 py-0.5 font-mono-num text-xs font-bold text-slate-300">Lv {lvl}/{def.maxLevel}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-400">{def.desc}</p>
                    </div>
                    <button onClick={() => onBuyUpgrade(def.id)} disabled={maxed || !canBuy} className={`shrink-0 rounded-xl px-4 py-2 font-mono-num text-sm font-extrabold ${maxed ? 'bg-slate-800 text-slate-500' : canBuy ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400' : 'bg-slate-800 text-rose-400'}`}>
                      {maxed ? 'MAXED' : formatMoney(cost)}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {activeModal === 'trails' && (
            <div className="grid gap-3">
              <p className="text-xs text-slate-300">
                Buy glowing 3D <span className="font-bold text-fuchsia-300">Speed Trails</span> that stream behind your Roblox character as you sprint across all 6 zones!
              </p>
              {TRAIL_CATALOG.map((t) => {
                const owned = hud.ownedTrails.includes(t.id);
                const equipped = hud.equippedTrail === t.id;
                const canBuy = !owned && hud.cash >= t.cost;
                return (
                  <div key={t.id} className="flex items-center justify-between gap-4 rounded-2xl border border-slate-700/80 bg-slate-900/95 p-3.5" style={{ borderLeft: `6px solid ${t.color}` }}>
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-xl border border-white/30" style={{ background: `linear-gradient(135deg, ${t.color}, ${t.secondaryColor})` }} />
                      <div>
                        <div className="font-display text-xl font-extrabold text-white">{t.name}</div>
                        <div className="font-mono-num text-[11px] font-bold text-sky-300">
                          +{t.speedBonus} Speed • +{Math.round(t.cashBonus * 100)}% Cash
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => onBuyTrail(t.id)}
                      disabled={!owned && !canBuy}
                      className={`shrink-0 rounded-xl px-4 py-2 font-mono-num text-xs font-extrabold transition ${
                        equipped ? 'bg-fuchsia-500 text-white' : owned ? 'bg-sky-600 text-white hover:bg-sky-500' : canBuy ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400' : 'bg-slate-800 text-rose-400'
                      }`}
                    >
                      {equipped ? 'EQUIPPED' : owned ? 'EQUIP' : formatMoney(t.cost)}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {activeModal === 'zones' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {ZONES.map((z, idx) => (
                <button
                  key={z.id}
                  onClick={() => { onTeleportZone(z.id); onClose(); }}
                  className="flex flex-col items-start gap-1 rounded-2xl border-2 bg-slate-900/95 p-4 text-left transition hover:bg-slate-800"
                  style={{ borderColor: z.accentColor }}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="font-display text-2xl font-extrabold text-white">{idx + 1}. {z.name}</span>
                    <span className="h-4 w-4 rounded-full" style={{ backgroundColor: z.groundHex }} />
                  </div>
                  <div className="text-xs font-semibold text-slate-300">
                    Wild Eggs: {z.eggPool.map((eid) => EGG_MAP[eid]?.name).join(', ')}
                  </div>
                  <span className="mt-1 rounded-lg bg-white/10 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                    Click to Teleport →
                  </span>
                </button>
              ))}
            </div>
          )}

          {activeModal === 'pets' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-300">
                Hatch eggs from your <span className="font-bold text-sky-300">Eggs</span> tab to unlock pets from <span className="font-bold text-slate-300">D</span> all the way to <span className="font-bold text-fuchsia-300">SS Tier!</span> Your 6 strongest pets follow you in 3D.
              </p>
              {TIER_ORDER.map((tier) => {
                const list = PET_CATALOG.filter((p) => p.tier === tier);
                const tc = PET_TIER_COLORS[tier];
                return (
                  <div key={tier} className="flex overflow-hidden rounded-2xl border border-slate-700 bg-slate-900">
                    <div className="flex w-14 shrink-0 items-center justify-center font-display text-2xl font-black text-slate-950" style={{ backgroundColor: tc }}>
                      {tier}
                    </div>
                    <div className="grid flex-1 grid-cols-2 gap-1.5 p-2 sm:grid-cols-3">
                      {list.map((p) => {
                        const cnt = hud.hatchedPets[p.id] ?? 0;
                        return (
                          <div key={p.id} className={`rounded-xl border px-2.5 py-1.5 ${cnt > 0 ? 'border-white/40 bg-slate-800' : 'border-slate-800 bg-slate-950/60 opacity-65'}`}>
                            <div className="flex items-center justify-between gap-1">
                              <span className="truncate text-[11px] font-extrabold text-white">{p.name}</span>
                              <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: p.color }} />
                            </div>
                            <div className="font-mono-num text-[10px] font-bold" style={{ color: cnt > 0 ? '#4ade80' : '#64748b' }}>
                              +{Math.round(p.multBonus * 100)}% {cnt > 0 ? `• x${cnt}` : ''}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeModal === 'fuse' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-300">
                Load any <span className="font-bold text-sky-300">3 eggs from your Pen</span> to fuse into a higher-tier rare egg!
              </p>
              <div className="grid grid-cols-3 gap-3">
                {[0, 1, 2].map((i) => {
                  const id = hud.fuseSlots[i];
                  const def = id ? EGG_MAP[id] : null;
                  return (
                    <div key={i} className="flex h-24 flex-col items-center justify-center rounded-2xl border-2 border-dashed bg-slate-900 p-2 text-center" style={{ borderColor: def ? RARITY_COLORS[def.rarity] : '#334155' }}>
                      {def ? (<><Egg className="mb-1 h-6 w-6" style={{ color: RARITY_COLORS[def.rarity] }} /><div className="text-xs font-extrabold text-white">{def.name}</div><div className="text-[10px] font-bold" style={{ color: RARITY_COLORS[def.rarity] }}>{def.rarity}</div></>) : <span className="text-xs font-bold text-slate-500">Slot {i + 1}/3</span>}
                    </div>
                  );
                })}
              </div>
              <div className="flex gap-2">
                <button onClick={onFuseCraft} disabled={hud.fuseSlots.length < 3} className={`flex-1 rounded-xl py-2.5 font-display text-xl font-extrabold ${hud.fuseSlots.length === 3 ? 'bg-blue-500 text-white hover:bg-blue-400' : 'bg-slate-800 text-slate-500'}`}>
                  FUSE EGGS ({hud.fuseSlots.length}/3)
                </button>
                {hud.fuseSlots.length > 0 && <button onClick={onFuseClear} className="rounded-xl border border-slate-600 bg-slate-800 px-4 text-xs font-bold text-slate-200 hover:bg-slate-700">Return All</button>}
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {hud.pedestals.filter((p) => p.unlocked && p.eggId).map((p) => (
                  <button key={p.index} onClick={() => onFuseAdd(p.index)} disabled={hud.fuseSlots.length >= 3} className="rounded-xl border bg-slate-900 p-2.5 text-left hover:bg-slate-800 disabled:opacity-45" style={{ borderColor: RARITY_COLORS[p.rarity as Rarity] ?? '#64748b' }}>
                    <div className="text-xs font-extrabold text-white">{p.eggName}</div>
                    <div className="font-mono-num text-[10px] text-emerald-400">{p.rarity} • +{formatMoney(p.incomePerSec)}/s</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeModal === 'eggs' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between rounded-2xl border border-sky-500/70 bg-sky-950/50 px-4 py-2.5">
                <div className="text-xs font-bold text-sky-200">Pen Lv.{hud.penLevel} • {hud.penSlots}/12 Slots Unlocked</div>
                <button onClick={onUpgradePen} disabled={hud.penNextCost === null || hud.cash < (hud.penNextCost ?? 0)} className="rounded-lg bg-emerald-500 px-3 py-1 font-mono-num text-xs font-black text-slate-950 disabled:bg-slate-800 disabled:text-slate-500">
                  {hud.penNextCost === null ? 'MAXED' : `Upgrade (${formatMoney(hud.penNextCost)})`}
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {hud.pedestals.filter((p) => p.unlocked).map((p) => {
                  if (!p.eggId) return <div key={p.index} className="flex h-20 items-center justify-center rounded-2xl border border-dashed border-slate-700 bg-slate-900/50 text-xs font-bold text-slate-500">Slot #{p.index + 1} — Empty</div>;
                  const rc = RARITY_COLORS[p.rarity as Rarity] ?? '#94a3b8';
                  return (
                    <div key={p.index} className="flex flex-col justify-between gap-2 rounded-2xl border bg-slate-900/95 p-3" style={{ borderColor: rc }}>
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-display text-lg font-extrabold text-white">{p.eggName}</div>
                          <div className="font-mono-num text-[11px] font-bold" style={{ color: rc }}>{p.rarity} • +{formatMoney(p.incomePerSec)}/s</div>
                        </div>
                        <div className="rounded-lg bg-slate-800 px-2 py-1 font-mono-num text-xs font-bold text-emerald-400">{formatMoney(p.storedCash)}</div>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => onHatch(p.index)} className="flex-1 rounded-lg bg-purple-600 py-1.5 text-xs font-extrabold text-white hover:bg-purple-500">Hatch Tiered Pet!</button>
                        <button onClick={() => onSell(p.index)} className="rounded-lg border border-emerald-500/60 bg-emerald-950 px-3 py-1.5 font-mono-num text-xs font-bold text-emerald-300 hover:bg-emerald-900">Sell {formatMoney(Math.round(p.price * 0.65))}</button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {EGG_CATALOG.map((e) => {
                  const seen = hud.discoveredEggs.includes(e.id);
                  const rc = RARITY_COLORS[e.rarity];
                  return (
                    <div key={e.id} className="rounded-xl border border-slate-700/80 bg-slate-900/90 p-2.5" style={{ borderTop: `4px solid ${rc}` }}>
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-xs font-extrabold text-white">{e.name}</span>
                        <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: e.primaryColor }} />
                      </div>
                      <div className="mt-0.5 font-mono-num text-[10px] font-bold" style={{ color: rc }}>{e.rarity} • {e.zoneId.toUpperCase()}</div>
                      <div className="mt-0.5 text-[10px] text-slate-400">{seen ? 'Collected!' : `Buy: ${formatMoney(e.price)}`}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeModal === 'rebirth' && (
            <div className="flex flex-col items-center gap-4 py-4 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-yellow-400 text-slate-950 shadow-lg"><RotateCcw className="h-9 w-9" /></div>
              <div className="font-display text-3xl font-extrabold text-white">REBIRTH #{hud.rebirths + 1}</div>
              <p className="mx-auto max-w-md text-sm text-slate-300">Keeps all <span className="font-bold text-purple-300">Trails, Upgrades & Tiered Pets</span> and grants a permanent <span className="font-bold text-yellow-300">2x Cash Multiplier</span>!</p>
              <button onClick={onRebirth} disabled={hud.cash < hud.rebirthCost} className={`rounded-2xl px-8 py-3 font-display text-xl font-extrabold ${hud.cash >= hud.rebirthCost ? 'bg-yellow-400 text-slate-950 hover:bg-yellow-300' : 'bg-slate-800 text-slate-500'}`}>
                {hud.cash >= hud.rebirthCost ? `REBIRTH (${formatMoney(hud.rebirthCost)})` : `NEED ${formatMoney(hud.rebirthCost)}`}
              </button>
            </div>
          )}

          {activeModal === 'help' && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {[
                ['WASD / Arrows', 'Run through Forest → Alien Planet'],
                ['T', 'Jump on Treadmill & farm +SPEED!'],
                ['E', 'Grab egg, steal, Upgrade Pen, open Shops'],
                ['F / Left Click', 'Bat Slap aggressive rivals!'],
                ['L', 'Lock your pen shield'],
                ['C', 'Claim cash from all pedestals'],
                ['R', 'Respawn & restart game from Level 1'],
                ['Trails Shop', 'Glowing speed ribbons + cash bonus'],
                ['Pets Tier List', '36 Pets from D → C → B → A → S → SS'],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center gap-3 rounded-xl border border-slate-700 bg-slate-900 p-3">
                  <span className="shrink-0 rounded-lg bg-slate-800 px-2.5 py-1 font-mono-num text-xs font-extrabold text-amber-300">{k}</span>
                  <span className="text-xs font-medium text-slate-200">{v}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
