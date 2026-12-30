import { useEffect, useRef, useState } from 'react';
import { Activity, Egg, PawPrint, Play, Wind, Zap } from 'lucide-react';
import { StealEggHUD, type ActiveModal } from './components/StealEggHUD';
import { StealEggModals } from './components/StealEggModals';
import { StealEggEngine, type HudSnapshot } from './game/stealEggEngine';

const INITIAL_HUD: HudSnapshot = {
  started: false,
  cash: 250,
  incomePerSec: 6,
  pendingBaseCash: 0,
  rebirths: 0,
  rebirthCost: 15000,
  multiplier: 1,
  speedPoints: 50,
  onTreadmill: false,
  treadmillLevel: 1,
  treadmillName: 'Starter',
  treadmillGain: 5,
  treadmillNextCost: 200,
  treadmillScreenColor: '#22d3ee',
  zoneName: 'FOREST',
  zoneColor: '#4ade80',
  penLevel: 1,
  penSlots: 4,
  penNextCost: 250,
  shieldActive: false,
  shieldTimer: 0,
  shieldCooldown: 0,
  slapCooldown: 0,
  carriedEgg: null,
  pedestals: [],
  fuseSlots: [],
  slowMode: false,
  luckBoostActive: false,
  eventTimerSec: 180,
  ownedTrails: [],
  equippedTrail: null,
  upgrades: { speed: 0, bat: 0, shield: 0, luck: 0, income: 0 },
  hatchedPets: {},
  totalSteals: 0,
  totalHatched: 0,
  discoveredEggs: ['jade_bamboo'],
  prompt: null,
  alert: null,
  toast: null,
  petReveal: null,
  muted: false,
  rivalsSummary: [],
};

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<StealEggEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const engine = new StealEggEngine(el, (snap) => setHud(snap), (modal) => setActiveModal(modal));
    engineRef.current = engine;
    return () => { engine.dispose(); engineRef.current = null; };
  }, []);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#38bdf8] select-none">
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {!hud.started && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex flex-col items-center justify-between bg-slate-950/28 p-6 text-center">
          <div className="mt-6 flex flex-col items-center gap-3">
            <div className="inline-flex items-center gap-2 rounded-full border-2 border-amber-300 bg-[#0f172a]/90 px-4 py-1 text-xs font-extrabold tracking-widest text-amber-300 uppercase shadow-lg">
              <Egg className="h-4 w-4" />
              <span>FOREST → DESERT → ICE → VOLCANO → SKY → ALIEN PLANET</span>
            </div>
            <h1 className="pixel-shadow font-display text-6xl font-extrabold leading-none tracking-wide text-white sm:text-8xl">
              STEAL AN <span className="text-amber-300">EGG</span> 3D
            </h1>
            <p className="max-w-xl rounded-2xl border border-slate-700/80 bg-[#0f172a]/85 px-5 py-2.5 text-sm font-semibold text-slate-100 shadow-xl sm:text-base">
              Run on the Treadmill for speed, buy glowing Trails, dodge the Giant Desert Snake & aggressive rivals, hatch 36 Tiered Pets (D → SS) & raid Alien Planet!
            </p>
          </div>

          <div className="mb-10 flex flex-col items-center gap-4">
            <button
              onClick={() => engineRef.current?.startGame()}
              className="flex items-center gap-3 rounded-3xl border-4 border-amber-200 bg-emerald-500 px-12 py-4 font-display text-3xl font-extrabold tracking-wider text-slate-950 shadow-[0_8px_0_#065f46] transition hover:bg-emerald-400 active:translate-y-1"
            >
              <Play className="h-8 w-8 fill-slate-950" />
              PLAY NOW
            </button>
            <div className="flex flex-wrap justify-center gap-2 text-xs font-bold text-white">
              <span className="flex items-center gap-1.5 rounded-xl bg-[#0f172a]/86 px-3 py-1.5"><Activity className="h-3.5 w-3.5 text-cyan-400" /> Treadmill +Speed</span>
              <span className="flex items-center gap-1.5 rounded-xl bg-[#0f172a]/86 px-3 py-1.5"><Wind className="h-3.5 w-3.5 text-fuchsia-400" /> Trail Shop</span>
              <span className="flex items-center gap-1.5 rounded-xl bg-[#0f172a]/86 px-3 py-1.5"><PawPrint className="h-3.5 w-3.5 text-amber-300" /> 36 Pets (D→SS)</span>
              <span className="flex items-center gap-1.5 rounded-xl bg-[#0f172a]/86 px-3 py-1.5"><Zap className="h-3.5 w-3.5 text-rose-400" /> Aggressive Rivals</span>
            </div>
          </div>
        </div>
      )}

      {hud.started && (
        <>
          <StealEggHUD
            hud={hud}
            activeModal={activeModal}
            setActiveModal={setActiveModal}
            onInteract={() => engineRef.current?.triggerInteract()}
            onSlap={() => engineRef.current?.triggerSlap()}
            onLock={() => engineRef.current?.lockPlayerBase()}
            onCollect={() => engineRef.current?.collectPlayerCash()}
            onHome={() => engineRef.current?.teleportHome()}
            onTreadmill={() => engineRef.current?.jumpOnTreadmill()}
            onUpgradeTreadmill={() => engineRef.current?.upgradeTreadmill()}
            onToggleSlow={() => engineRef.current?.toggleSlowMode()}
            onToggleLuck={() => engineRef.current?.toggleLuckSurge()}
            onToggleMute={() => engineRef.current?.toggleMute()}
            onReset={() => engineRef.current?.resetGame()}
          />
          <StealEggModals
            activeModal={activeModal}
            hud={hud}
            onClose={() => setActiveModal('none')}
            onBuyUpgrade={(id) => engineRef.current?.buyUpgrade(id)}
            onBuyTrail={(id) => engineRef.current?.buyOrEquipTrail(id)}
            onTeleportZone={(zid) => engineRef.current?.teleportZone(zid)}
            onUpgradePen={() => engineRef.current?.upgradePen()}
            onUpgradeTreadmill={() => engineRef.current?.upgradeTreadmill()}
            onHatch={(slotIdx) => engineRef.current?.hatchEgg(slotIdx)}
            onSell={(slotIdx) => engineRef.current?.sellEgg(slotIdx)}
            onFuseAdd={(slotIdx) => engineRef.current?.fuseAddEgg(slotIdx)}
            onFuseClear={() => engineRef.current?.fuseClear()}
            onFuseCraft={() => engineRef.current?.fuseCraft()}
            onRebirth={() => engineRef.current?.doRebirth()}
          />
        </>
      )}
    </div>
  );
}
