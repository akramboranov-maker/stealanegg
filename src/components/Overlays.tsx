import { useEffect, useRef, useState } from 'react';
import {
  X,
  ZoomIn,
  ZoomOut,
  MapPin,
  Check,
  Lock,
  Fish as FishIcon,
  Wrench,
  Paintbrush,
  Zap,
  Save,
  FolderOpen,
  Trophy,
  Home,
} from 'lucide-react';
import {
  ACCESSORIES,
  ACHIEVEMENTS,
  CHARACTER_PRESETS,
  DISTRICT_NAMES,
  HAIR_COLORS,
  HAIR_STYLES,
  OUTFIT_COLORS,
  PAINT_PALETTE,
  SKIN_TONES,
  WORLD_SIZE,
} from '../game/constants';
import { GameEngine } from '../game/engine';
import {
  CLOTHING_ITEMS,
  RESTAURANT_ITEMS,
  SUPERMARKET_ITEMS,
  VENDING_ITEMS,
  ShopCatalogItem,
} from '../game/items';
import { MISSION_CATEGORY_LABELS } from '../game/missions';
import {
  CharacterAppearance,
  HudSnapshot,
  MissionCategory,
  OverlayType,
  SeasonType,
  WeatherType,
} from '../game/types';
import { VEHICLE_SPECS } from '../game/vehicles';
import { PixelPortrait } from './PixelPortrait';

interface Props {
  overlay: OverlayType;
  hud: HudSnapshot;
  engine: GameEngine;
  onClose: () => void;
  onOpenOverlay: (ov: OverlayType) => void;
}

export function Overlays({ overlay, hud, engine, onClose, onOpenOverlay }: Props) {
  if (!overlay) return null;

  const titles: Record<Exclude<OverlayType, null>, string> = {
    MAP: 'Los Pixelos City Map',
    INVENTORY: 'Inventory & Equipment',
    MISSIONS: `Missions (${hud.completedMissionIds.length}/${engine.getMissionList().length})`,
    CHARACTER: 'Character Select & Customization',
    VEHICLES: 'Vehicle Collection & Dealership',
    SHOP: hud.activeShopContext?.name || 'City Shop',
    GARAGE: 'Auto Garage & Customization',
    ATM: 'Pacific Standard ATM',
    VENDING: 'Vending Machine',
    REAL_ESTATE: 'Real Estate Listings',
    FISHING: 'Coastal Fishing Mini-Game',
    SETTINGS: 'Settings & World Controls',
    SAVE_LOAD: 'Save & Load Slots',
    ACHIEVEMENTS: `Achievements (${hud.unlockedAchievements.length}/${ACHIEVEMENTS.length})`,
    STATS: 'Career Stats & Leaderboard',
    PHONE: 'GTA Phone · Sandbox & Free Actions',
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-3 md:p-6">
      <div className="w-full max-w-4xl max-h-[88vh] flex flex-col bg-slate-900 border border-white/15 rounded-md shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/10 bg-slate-950/60 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <h2 className="font-display font-bold text-2xl text-white tracking-wide truncate">
              {titles[overlay]}
            </h2>
            <span className="font-mono-num text-xs text-emerald-400 whitespace-nowrap">
              ${hud.player.money.toLocaleString()}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {overlay === 'MAP' && <MapPanel hud={hud} engine={engine} />}
          {overlay === 'INVENTORY' && <InventoryPanel hud={hud} engine={engine} />}
          {overlay === 'MISSIONS' && <MissionsPanel hud={hud} engine={engine} onClose={onClose} />}
          {overlay === 'CHARACTER' && <CharacterPanel hud={hud} engine={engine} />}
          {overlay === 'VEHICLES' && <VehiclesPanel hud={hud} engine={engine} />}
          {overlay === 'SHOP' && <ShopPanel hud={hud} engine={engine} />}
          {overlay === 'GARAGE' && <GaragePanel hud={hud} engine={engine} onOpenVehicles={() => onOpenOverlay('VEHICLES')} />}
          {overlay === 'ATM' && <AtmPanel hud={hud} engine={engine} />}
          {overlay === 'VENDING' && <VendingPanel hud={hud} engine={engine} />}
          {overlay === 'REAL_ESTATE' && <RealEstatePanel hud={hud} engine={engine} />}
          {overlay === 'FISHING' && <FishingPanel engine={engine} onClose={onClose} />}
          {overlay === 'SETTINGS' && <SettingsPanel hud={hud} engine={engine} />}
          {overlay === 'SAVE_LOAD' && <SaveLoadPanel engine={engine} />}
          {overlay === 'ACHIEVEMENTS' && <AchievementsPanel hud={hud} />}
          {overlay === 'STATS' && <StatsPanel hud={hud} engine={engine} />}
          {overlay === 'PHONE' && <PhonePanel engine={engine} onClose={onClose} onOpenOverlay={onOpenOverlay} />}
        </div>
      </div>
    </div>
  );
}

// ==================== INTERACTIVE MAP ====================
function MapPanel({ hud, engine }: { hud: HudSnapshot; engine: GameEngine }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ down: boolean; lx: number; ly: number }>({ down: false, lx: 0, ly: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const world = engine.getWorldData();
    const w = canvas.width;
    const h = canvas.height;
    const baseScale = w / WORLD_SIZE;
    const s = baseScale * zoom;

    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(w / 2 + pan.x, h / 2 + pan.y);
    ctx.translate((-WORLD_SIZE / 2) * s, (-WORLD_SIZE / 2) * s);

    // Sample terrain grid cleanly
    for (let ty = 0; ty < world.tiles.length; ty += 2) {
      for (let tx = 0; tx < world.tiles[ty].length; tx += 2) {
        const t = world.tiles[ty][tx];
        ctx.fillStyle =
          t === 'deep_water' ? '#0c4a6e'
          : t === 'water' ? '#0e7490'
          : t === 'sand' ? '#e7cfa0'
          : t === 'road' ? '#1f2937'
          : t === 'highway' ? '#111827'
          : t === 'runway' ? '#334155'
          : t === 'rail' ? '#78350f'
          : t === 'plaza' ? '#64748b'
          : t === 'concrete' ? '#475569'
          : t === 'snow' ? '#e2e8f0'
          : t === 'mountain' ? '#57534e'
          : t === 'wood_pier' ? '#92400e'
          : '#3a7d34';
        ctx.fillRect(tx * 32 * s, ty * 32 * s, 64 * s + 1, 64 * s + 1);
      }
    }

    // Buildings
    for (const b of world.buildings) {
      ctx.fillStyle = b.enterable ? '#f59e0b' : '#94a3b8';
      ctx.fillRect(b.x * s, b.y * s, Math.max(2, b.w * s), Math.max(2, b.h * s));
    }

    // District labels
    ctx.font = '700 11px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    const labels: [string, number, number][] = [
      ['DOWNTOWN', 2350, 2300],
      ['SUBURBS', 1450, 1050],
      ['COUNTRYSIDE', 2750, 820],
      ['MT. CHILIAD', 4280, 760],
      ['BEACH & PIER', 760, 2400],
      ['INDUSTRIAL', 4150, 2500],
      ['HARBOR', 1750, 4150],
      ['AIRPORT', 3600, 4150],
    ];
    for (const [text, lx, ly] of labels) {
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillText(text, lx * s + 1, ly * s + 1);
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(text, lx * s, ly * s);
    }

    // Waypoint
    if (hud.waypoint) {
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(hud.waypoint.x * s, hud.waypoint.y * s, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Active Mission target
    if (hud.activeMission?.targetX && hud.activeMission?.targetY) {
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(hud.activeMission.targetX * s, hud.activeMission.targetY * s, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Player marker
    ctx.fillStyle = '#ef4444';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hud.player.x * s, hud.player.y * s, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }, [engine, hud, zoom, pan]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const my = ((e.clientY - rect.top) / rect.height) * canvas.height;
    const s = (canvas.width / WORLD_SIZE) * zoom;
    const wx = (mx - canvas.width / 2 - pan.x) / s + WORLD_SIZE / 2;
    const wy = (my - canvas.height / 2 - pan.y) / s + WORLD_SIZE / 2;
    if (wx >= 0 && wx <= WORLD_SIZE && wy >= 0 && wy <= WORLD_SIZE) {
      engine.setWaypoint(wx, wy, 'GPS Pin');
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
        <span>Click anywhere on the map to set a GPS waypoint. Drag to pan.</span>
        <div className="flex items-center gap-1.5">
          <button onClick={() => setZoom((z) => Math.max(1, z - 0.3))} className="p-1.5 bg-slate-800 rounded hover:bg-slate-700 cursor-pointer"><ZoomOut className="w-4 h-4" /></button>
          <span className="font-mono-num w-10 text-center">{zoom.toFixed(1)}x</span>
          <button onClick={() => setZoom((z) => Math.min(3.5, z + 0.3))} className="p-1.5 bg-slate-800 rounded hover:bg-slate-700 cursor-pointer"><ZoomIn className="w-4 h-4" /></button>
          {hud.waypoint && (
            <button onClick={() => engine.clearWaypoint()} className="px-2 py-1 bg-slate-800 rounded hover:bg-slate-700 text-sky-300 cursor-pointer">
              Clear Pin
            </button>
          )}
        </div>
      </div>

      <div className="relative rounded border border-white/15 overflow-hidden bg-slate-950">
        <canvas
          ref={canvasRef}
          width={800}
          height={480}
          onClick={handleClick}
          onMouseDown={(e) => { dragRef.current = { down: true, lx: e.clientX, ly: e.clientY }; }}
          onMouseMove={(e) => {
            if (!dragRef.current.down) return;
            const dx = e.clientX - dragRef.current.lx;
            const dy = e.clientY - dragRef.current.ly;
            dragRef.current.lx = e.clientX;
            dragRef.current.ly = e.clientY;
            setPan((p) => ({ x: p.x + dx, y: p.y + dy }));
          }}
          onMouseUp={() => { dragRef.current.down = false; }}
          onMouseLeave={() => { dragRef.current.down = false; }}
          className="w-full h-auto block cursor-crosshair pixel-crisp"
        />
      </div>

      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block" /> You</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" /> Mission Target</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-sky-400 inline-block" /> GPS Waypoint</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-amber-500 inline-block" /> Enterable Building</span>
      </div>
    </div>
  );
}

// ==================== INVENTORY ====================
function InventoryPanel({ hud, engine }: { hud: HudSnapshot; engine: GameEngine }) {
  const [filter, setFilter] = useState<string>('all');
  const cats = ['all', 'food', 'clothing', 'equipment', 'vehicle_key', 'collectible', 'mission'];
  const items = hud.inventory.filter((i) => filter === 'all' || i.category === filter);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-1.5">
        {cats.map((c) => (
          <button
            key={c}
            onClick={() => setFilter(c)}
            className={`px-3 py-1 text-xs rounded capitalize cursor-pointer ${
              filter === c ? 'bg-amber-500 text-slate-950 font-semibold' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            {c.replace('_', ' ')}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {items.map((item) => (
          <div key={item.id} className="bg-slate-800/70 border border-white/10 rounded p-3 flex flex-col justify-between gap-2">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-sm text-white truncate">{item.name}</span>
                <span className="font-mono-num text-xs text-amber-300">×{item.quantity}</span>
              </div>
              <p className="text-xs text-slate-400 mt-1">{item.description}</p>
            </div>
            {(item.healAmount || item.staminaAmount || item.armorAmount || item.id === 'ammo_pack' || item.category === 'clothing') && (
              <button
                onClick={() => engine.useInventoryItem(item.id)}
                className="mt-1 py-1.5 text-xs font-semibold rounded bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 border border-amber-400/40 cursor-pointer"
              >
                {item.category === 'clothing' ? (item.equipped ? 'Equipped' : 'Equip') : 'Use Item'}
              </button>
            )}
          </div>
        ))}
        {items.length === 0 && (
          <div className="col-span-full py-10 text-center text-sm text-slate-400">
            No items in this category yet. Visit MegaMart, Diner, or Pixel Apparel!
          </div>
        )}
      </div>
    </div>
  );
}

// ==================== 55 MISSIONS ====================
function MissionsPanel({ hud, engine, onClose }: { hud: HudSnapshot; engine: GameEngine; onClose: () => void }) {
  const [cat, setCat] = useState<'all' | MissionCategory>('all');
  const all = engine.getMissionList();
  const filtered = all.filter((m) => cat === 'all' || m.category === cat);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1">
          <button
            onClick={() => setCat('all')}
            className={`px-2.5 py-1 text-xs rounded cursor-pointer ${cat === 'all' ? 'bg-amber-500 text-slate-950 font-semibold' : 'bg-slate-800 text-slate-300'}`}
          >
            All (55)
          </button>
          {(Object.keys(MISSION_CATEGORY_LABELS) as MissionCategory[]).map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={`px-2.5 py-1 text-xs rounded cursor-pointer ${cat === c ? 'bg-amber-500 text-slate-950 font-semibold' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
            >
              {MISSION_CATEGORY_LABELS[c]}
            </button>
          ))}
        </div>
        {hud.activeMission && (
          <button onClick={() => engine.abandonMission()} className="px-3 py-1 text-xs bg-rose-900/60 hover:bg-rose-800 text-rose-200 rounded cursor-pointer">
            Abandon Active
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filtered.map((m) => {
          const done = hud.completedMissionIds.includes(m.id);
          const active = hud.activeMission?.id === m.id;
          return (
            <div
              key={m.id}
              className={`border rounded p-3 flex flex-col justify-between gap-2 ${
                active
                  ? 'bg-amber-950/35 border-amber-400/60'
                  : done
                  ? 'bg-emerald-950/20 border-emerald-500/30'
                  : 'bg-slate-800/60 border-white/10'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="font-semibold text-sm text-white">
                    {m.num}. {m.title}
                  </div>
                  <span className="font-mono-num text-xs text-emerald-400 whitespace-nowrap">
                    ${m.rewardCash.toLocaleString()}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {MISSION_CATEGORY_LABELS[m.category]} · {DISTRICT_NAMES[m.district]}
                </div>
                <p className="text-xs text-slate-300 mt-1.5 leading-snug">{m.description}</p>
              </div>
              <div className="flex items-center justify-between gap-2 mt-1">
                <span className="text-[11px] text-slate-400">
                  {done ? 'Completed' : active ? 'In Progress' : `${m.objectives.length} objectives`}
                </span>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => engine.setWaypoint(m.startX, m.startY, m.title)}
                    className="px-2 py-1 text-xs bg-slate-700 hover:bg-slate-600 text-slate-200 rounded flex items-center gap-1 cursor-pointer"
                  >
                    <MapPin className="w-3 h-3" /> Pin
                  </button>
                  <button
                    onClick={() => { engine.startMission(m.id); onClose(); }}
                    className={`px-3 py-1 text-xs font-semibold rounded cursor-pointer ${
                      active
                        ? 'bg-amber-400 text-slate-950'
                        : done
                        ? 'bg-emerald-700/60 hover:bg-emerald-600 text-emerald-100'
                        : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                    }`}
                  >
                    {active ? 'Active' : done ? 'Replay' : 'Start'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ==================== CHARACTER SELECT & CUSTOMIZER ====================
function CharacterPanel({ hud, engine }: { hud: HudSnapshot; engine: GameEngine }) {
  const [app, setApp] = useState<CharacterAppearance>({ ...hud.player.appearance });

  const apply = (patch: Partial<CharacterAppearance>) => {
    const next = { ...app, ...patch };
    setApp(next);
    engine.updateAppearance(next);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="flex flex-col items-center gap-4 bg-slate-800/50 border border-white/10 rounded p-4">
        <PixelPortrait appearance={app} bg="#0f172a" size={140} />
        <div className="text-center">
          <div className="font-display font-bold text-2xl text-white">{app.name}</div>
          <div className="text-xs text-slate-400 mt-0.5">Level {hud.player.level} · {app.bio || 'Custom Citizen'}</div>
        </div>
        <div className="w-full grid grid-cols-3 gap-2 text-center text-[11px] font-mono-num text-slate-300 pt-2 border-t border-white/10">
          <div><div className="text-amber-400">{Math.round((app.speedBonus ?? 1) * 100)}%</div>Speed</div>
          <div><div className="text-sky-400">{Math.round((app.drivingBonus ?? 1) * 100)}%</div>Drive</div>
          <div><div className="text-emerald-400">{Math.round((app.healthBonus ?? 1) * 100)}%</div>Health</div>
        </div>
      </div>

      <div className="md:col-span-2 flex flex-col gap-4">
        <div>
          <div className="text-xs font-semibold text-slate-400 mb-2">Playable Characters</div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {CHARACTER_PRESETS.map((pr) => (
              <button
                key={pr.presetId}
                onClick={() => apply({ ...pr })}
                className={`p-2 rounded border flex flex-col items-center gap-1.5 cursor-pointer ${
                  app.presetId === pr.presetId ? 'border-amber-400 bg-amber-500/15' : 'border-white/10 bg-slate-800/60 hover:bg-slate-800'
                }`}
              >
                <PixelPortrait appearance={pr} bg="#0f172a" size={44} />
                <span className="text-[11px] font-medium text-white truncate w-full text-center">{pr.name.split(' ')[0]}</span>
              </button>
            ))}
          </div>
        </div>

        <ColorRow label="Skin Tone" colors={SKIN_TONES} active={app.skin} onPick={(skin) => apply({ skin })} />
        <ColorRow label="Hair Color" colors={HAIR_COLORS} active={app.hair} onPick={(hair) => apply({ hair })} />
        <ColorRow label="Top / Jacket" colors={OUTFIT_COLORS} active={app.shirt} onPick={(shirt) => apply({ shirt })} />
        <ColorRow label="Pants" colors={OUTFIT_COLORS} active={app.pants} onPick={(pants) => apply({ pants })} />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <div className="text-xs font-semibold text-slate-400 mb-1.5">Hairstyle</div>
            <div className="flex flex-wrap gap-1">
              {HAIR_STYLES.map((hs) => (
                <button
                  key={hs}
                  onClick={() => apply({ hairStyle: hs })}
                  className={`px-2.5 py-1 text-xs rounded capitalize cursor-pointer ${app.hairStyle === hs ? 'bg-amber-500 text-slate-950 font-semibold' : 'bg-slate-800 text-slate-300'}`}
                >
                  {hs}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-400 mb-1.5">Accessory</div>
            <div className="flex flex-wrap gap-1">
              {ACCESSORIES.map((ac) => (
                <button
                  key={ac}
                  onClick={() => apply({ accessory: ac })}
                  className={`px-2.5 py-1 text-xs rounded capitalize cursor-pointer ${app.accessory === ac ? 'bg-amber-500 text-slate-950 font-semibold' : 'bg-slate-800 text-slate-300'}`}
                >
                  {ac}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ColorRow({ label, colors, active, onPick }: { label: string; colors: string[]; active: string; onPick: (c: string) => void }) {
  return (
    <div>
      <div className="text-xs font-semibold text-slate-400 mb-1.5">{label}</div>
      <div className="flex flex-wrap gap-1.5">
        {colors.map((c) => (
          <button
            key={c}
            onClick={() => onPick(c)}
            style={{ backgroundColor: c }}
            className={`w-7 h-7 rounded border-2 cursor-pointer ${active === c ? 'border-amber-400 scale-110' : 'border-white/20'}`}
          />
        ))}
      </div>
    </div>
  );
}

// ==================== VEHICLES & DEALERSHIP ====================
function VehiclesPanel({ hud, engine }: { hud: HudSnapshot; engine: GameEngine }) {
  const [filter, setFilter] = useState<'all' | 'owned' | 'air' | 'water' | 'land'>('all');
  const list = VEHICLE_SPECS.filter((s) =>
    filter === 'all' ? true : filter === 'owned' ? hud.ownedVehicleIds.includes(s.id) : s.domain === filter
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-1.5">
        {(['all', 'owned', 'land', 'air', 'water'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1 text-xs rounded capitalize cursor-pointer ${filter === f ? 'bg-amber-500 text-slate-950 font-semibold' : 'bg-slate-800 text-slate-300'}`}
          >
            {f === 'owned' ? `My Garage (${hud.ownedVehicleIds.length})` : f}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {list.map((spec) => {
          const owned = hud.ownedVehicleIds.includes(spec.id);
          return (
            <div key={spec.id} className="bg-slate-800/70 border border-white/10 rounded p-3 flex flex-col justify-between gap-2">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-bold text-lg text-white">{spec.name}</span>
                  <span className="text-[11px] uppercase tracking-wide text-slate-400">{spec.vClass}</span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">{spec.description}</p>
                <div className="flex gap-3 font-mono-num text-[11px] text-slate-300 mt-2">
                  <span>SPD {Math.round(spec.maxSpeed * 0.42)}</span>
                  <span>HP {spec.maxHealth}</span>
                  <span className="capitalize text-sky-300">{spec.domain}</span>
                </div>
              </div>
              <div className="flex gap-1.5 mt-1">
                {owned ? (
                  <>
                    <button
                      onClick={() => engine.spawnOwnedVehicle(spec.id)}
                      className="flex-1 py-1.5 text-xs font-semibold rounded bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                    >
                      Deliver Now
                    </button>
                    <button
                      onClick={() => engine.sellVehicle(spec.id)}
                      className="px-2.5 py-1.5 text-xs rounded bg-slate-700 hover:bg-rose-800 text-slate-200 cursor-pointer"
                    >
                      Sell
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => engine.buyVehicle(spec.id)}
                    className="flex-1 py-1.5 text-xs font-semibold rounded bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer font-mono-num"
                  >
                    Buy ${spec.price.toLocaleString()}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ==================== GARAGE ====================
function GaragePanel({ hud, engine, onOpenVehicles }: { hud: HudSnapshot; engine: GameEngine; onOpenVehicles: () => void }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="bg-slate-800/60 border border-white/10 rounded p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-400">Active / Nearest Vehicle</div>
          <div className="font-display font-bold text-2xl text-white">
            {hud.vehicle ? `${hud.vehicle.name} (Stage ${hud.vehicle.upgradeLevel})` : 'Bring any car close to the garage'}
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={() => engine.customizeActiveVehicle('repair')} className="px-4 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white rounded flex items-center gap-1.5 cursor-pointer">
            <Wrench className="w-4 h-4" /> Repair ($150)
          </button>
          <button onClick={() => engine.customizeActiveVehicle('upgrade')} className="px-4 py-2 text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded flex items-center gap-1.5 cursor-pointer">
            <Zap className="w-4 h-4" /> Tune Engine
          </button>
          <button onClick={onOpenVehicles} className="px-4 py-2 text-xs font-semibold bg-slate-700 hover:bg-slate-600 text-white rounded cursor-pointer">
            Dealership
          </button>
        </div>
      </div>

      <div>
        <div className="text-xs font-semibold text-slate-300 flex items-center gap-1.5 mb-2">
          <Paintbrush className="w-3.5 h-3.5 text-amber-400" /> Custom Paint Job ($300 each)
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {PAINT_PALETTE.map((p) => (
            <button
              key={p.hex}
              onClick={() => engine.customizeActiveVehicle('paint', p.hex)}
              className="flex flex-col items-center gap-1 p-2 bg-slate-800 hover:bg-slate-700 border border-white/10 rounded cursor-pointer"
            >
              <span className="w-full h-6 rounded" style={{ backgroundColor: p.hex }} />
              <span className="text-[11px] text-slate-200 truncate w-full text-center">{p.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ==================== SHOPS / VENDING / ATM / REAL ESTATE ====================
function ShopPanel({ hud, engine }: { hud: HudSnapshot; engine: GameEngine }) {
  const cat = hud.activeShopContext?.category;
  const catalog: ShopCatalogItem[] =
    cat === 'clothing' ? CLOTHING_ITEMS : cat === 'restaurant' ? RESTAURANT_ITEMS : SUPERMARKET_ITEMS;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {catalog.map((item) => (
        <div key={item.id} className="bg-slate-800/70 border border-white/10 rounded p-3 flex flex-col justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              {item.color && <span className="w-4 h-4 rounded-sm border border-white/30" style={{ backgroundColor: item.color }} />}
              <span className="font-semibold text-sm text-white">{item.name}</span>
            </div>
            <p className="text-xs text-slate-400 mt-1">{item.description}</p>
          </div>
          <button
            onClick={() => engine.buyShopItem(item)}
            className="w-full py-1.5 text-xs font-semibold rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-mono-num cursor-pointer"
          >
            Buy ${item.price}
          </button>
        </div>
      ))}
    </div>
  );
}

function VendingPanel({ engine }: { hud: HudSnapshot; engine: GameEngine }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      {VENDING_ITEMS.map((item) => (
        <div key={item.id} className="bg-slate-800/70 border border-white/10 rounded p-4 flex flex-col justify-between gap-3">
          <div>
            <div className="font-semibold text-base text-white">{item.name}</div>
            <p className="text-xs text-slate-400 mt-1">{item.description}</p>
          </div>
          <button onClick={() => engine.buyShopItem(item)} className="w-full py-2 text-xs font-semibold rounded bg-sky-500 hover:bg-sky-400 text-slate-950 font-mono-num cursor-pointer">
            Vend ${item.price}
          </button>
        </div>
      ))}
    </div>
  );
}

function AtmPanel({ hud, engine }: { hud: HudSnapshot; engine: GameEngine }) {
  return (
    <div className="flex flex-col gap-5 max-w-md mx-auto py-4">
      <div className="grid grid-cols-2 gap-3 text-center">
        <div className="bg-slate-800/70 border border-white/10 rounded p-4">
          <div className="text-xs text-slate-400">Cash on Hand</div>
          <div className="font-mono-num font-bold text-2xl text-emerald-400">${hud.player.money.toLocaleString()}</div>
        </div>
        <div className="bg-slate-800/70 border border-white/10 rounded p-4">
          <div className="text-xs text-slate-400">Bank Balance</div>
          <div className="font-mono-num font-bold text-2xl text-sky-400">${hud.player.bank.toLocaleString()}</div>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <div className="text-xs font-semibold text-slate-400">Deposit Cash</div>
        <div className="grid grid-cols-3 gap-2">
          {[500, 2000, hud.player.money].map((amt, i) => (
            <button key={i} onClick={() => engine.bankAction('deposit', amt)} className="py-2 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-mono-num font-semibold rounded cursor-pointer">
              {i === 2 ? 'Deposit All' : `+$${amt}`}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <div className="text-xs font-semibold text-slate-400">Withdraw Cash</div>
        <div className="grid grid-cols-3 gap-2">
          {[500, 2000, hud.player.bank].map((amt, i) => (
            <button key={i} onClick={() => engine.bankAction('withdraw', amt)} className="py-2 bg-sky-700 hover:bg-sky-600 text-white text-xs font-mono-num font-semibold rounded cursor-pointer">
              {i === 2 ? 'Withdraw All' : `-$${amt}`}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function RealEstatePanel({ hud, engine }: { hud: HudSnapshot; engine: GameEngine }) {
  const props = engine.getPurchasableProperties();
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {props.map((b) => {
        const owned = hud.ownedBuildingIds.includes(b.id);
        return (
          <div key={b.id} className="bg-slate-800/70 border border-white/10 rounded p-4 flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 font-semibold text-white text-sm">
                <Home className="w-4 h-4 text-amber-400" /> {b.name}
              </div>
              <div className="text-xs text-slate-400 mt-0.5">{DISTRICT_NAMES[b.district]} · {b.floors ?? 1} Floors</div>
            </div>
            <button
              onClick={() => (owned ? engine.setWaypoint(b.doorX, b.doorY, b.name) : engine.buyProperty(b.id))}
              className={`px-3 py-1.5 text-xs font-semibold rounded font-mono-num cursor-pointer ${
                owned ? 'bg-emerald-700 text-white' : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
              }`}
            >
              {owned ? 'Set GPS' : `$${b.price?.toLocaleString()}`}
            </button>
          </div>
        );
      })}
    </div>
  );
}

// ==================== FISHING MINI-GAME ====================
function FishingPanel({ engine, onClose }: { engine: GameEngine; onClose: () => void }) {
  const [pos, setPos] = useState(0);
  const [dir, setDir] = useState(1);
  const [result, setResult] = useState<string | null>(null);

  useEffect(() => {
    const id = setInterval(() => {
      setPos((p) => {
        const next = p + dir * 3.5;
        if (next >= 100) { setDir(-1); return 100; }
        if (next <= 0) { setDir(1); return 0; }
        return next;
      });
    }, 20);
    return () => clearInterval(id);
  }, [dir]);

  const reelIn = () => {
    const hit = pos >= 38 && pos <= 62;
    if (hit) {
      const fishPool = [
        { name: 'Pixel Bass', val: 160 },
        { name: 'Golden Koi', val: 380 },
        { name: 'Pacific Snapper', val: 240 },
        { name: 'Sunset Marlin', val: 520 },
      ];
      const f = fishPool[Math.floor(Math.random() * fishPool.length)];
      engine.completeFishCatch(true, f.name, f.val);
      setResult(`Caught ${f.name}! +$${f.val}`);
    } else {
      engine.completeFishCatch(false, '', 0);
      setResult('Missed the sweet spot — try again!');
    }
  };

  return (
    <div className="flex flex-col items-center gap-5 py-6 max-w-md mx-auto text-center">
      <FishIcon className="w-12 h-12 text-sky-400" />
      <div>
        <h3 className="font-display font-bold text-2xl text-white">Strike When the Hook Hits the Green Zone!</h3>
        <p className="text-xs text-slate-400 mt-1">Catch rare fish for extra cash at Vespucci Pier or Paleto Lake.</p>
      </div>
      <div className="relative w-full h-8 bg-slate-800 border border-white/15 rounded overflow-hidden">
        <div className="absolute top-0 bottom-0 left-[38%] right-[38%] bg-emerald-500/45 border-x border-emerald-400" />
        <div className="absolute top-0 bottom-0 w-2 bg-amber-400 shadow-lg" style={{ left: `calc(${pos}% - 4px)` }} />
      </div>
      {result && <div className="text-sm font-semibold text-amber-300">{result}</div>}
      <div className="flex gap-3">
        <button onClick={reelIn} className="px-6 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm rounded cursor-pointer">
          Reel In!
        </button>
        <button onClick={onClose} className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm rounded cursor-pointer">
          Done
        </button>
      </div>
    </div>
  );
}

// ==================== SETTINGS ====================
function SettingsPanel({ hud, engine }: { hud: HudSnapshot; engine: GameEngine }) {
  const [s, setS] = useState(engine.getSettings());
  const update = (patch: Partial<typeof s>) => {
    const next = { ...s, ...patch };
    setS(next);
    engine.updateSettings(patch);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="flex flex-col gap-4">
        <h3 className="font-display font-bold text-xl text-white">Audio & Display</h3>
        <label className="flex flex-col gap-1 text-xs text-slate-300">
          Music Volume ({Math.round(s.musicVolume * 100)}%)
          <input type="range" min={0} max={1} step={0.05} value={s.musicVolume} onChange={(e) => update({ musicVolume: Number(e.target.value) })} className="accent-amber-500" />
        </label>
        <label className="flex flex-col gap-1 text-xs text-slate-300">
          SFX Volume ({Math.round(s.sfxVolume * 100)}%)
          <input type="range" min={0} max={1} step={0.05} value={s.sfxVolume} onChange={(e) => update({ sfxVolume: Number(e.target.value) })} className="accent-amber-500" />
        </label>
        <div className="flex flex-wrap gap-3 text-xs">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={s.muted} onChange={(e) => update({ muted: e.target.checked })} className="accent-amber-500" /> Mute All
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={s.showMinimap} onChange={(e) => update({ showMinimap: e.target.checked })} className="accent-amber-500" /> Show Minimap
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={s.showFps} onChange={(e) => update({ showFps: e.target.checked })} className="accent-amber-500" /> Show FPS
          </label>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <h3 className="font-display font-bold text-xl text-white">World Environment</h3>
        <div>
          <div className="text-xs text-slate-400 mb-1.5">Weather</div>
          <div className="flex flex-wrap gap-1.5">
            {(['sunny', 'cloudy', 'rainy', 'thunderstorm', 'fog'] as WeatherType[]).map((w) => (
              <button
                key={w}
                onClick={() => engine.setWeather(w)}
                className={`px-2.5 py-1 text-xs rounded capitalize cursor-pointer ${hud.weather === w ? 'bg-amber-500 text-slate-950 font-semibold' : 'bg-slate-800 text-slate-300'}`}
              >
                {w}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-400 mb-1.5">Season</div>
          <div className="flex flex-wrap gap-1.5">
            {(['spring', 'summer', 'autumn', 'winter'] as SeasonType[]).map((se) => (
              <button
                key={se}
                onClick={() => engine.setSeason(se)}
                className={`px-2.5 py-1 text-xs rounded capitalize cursor-pointer ${hud.season === se ? 'bg-amber-500 text-slate-950 font-semibold' : 'bg-slate-800 text-slate-300'}`}
              >
                {se}
              </button>
            ))}
          </div>
        </div>
        <label className="flex flex-col gap-1 text-xs text-slate-300">
          Time of Day ({Math.floor(hud.timeOfDay)}:00)
          <input type="range" min={0} max={23} step={1} value={Math.floor(hud.timeOfDay)} onChange={(e) => engine.setTimeOfDay(Number(e.target.value))} className="accent-amber-500" />
        </label>
      </div>
    </div>
  );
}

// ==================== SAVE / LOAD ====================
function SaveLoadPanel({ engine }: { engine: GameEngine }) {
  const [slots, setSlots] = useState(engine.getSaveSlots());
  const refresh = () => setSlots(engine.getSaveSlots());

  return (
    <div className="flex flex-col gap-3">
      {slots.map((sl) => (
        <div key={sl.slot} className="bg-slate-800/70 border border-white/10 rounded p-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="font-display font-bold text-xl text-white">Save Slot {sl.slot}</div>
            {sl.exists ? (
              <div className="text-xs text-slate-300 mt-0.5 font-mono-num">
                {sl.name} · ${sl.money?.toLocaleString()} · {sl.missionsCompleted} missions · {sl.timestamp}
              </div>
            ) : (
              <div className="text-xs text-slate-500 mt-0.5">Empty Slot</div>
            )}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => { engine.saveGame(sl.slot); refresh(); }}
              className="px-4 py-2 text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" /> Save Here
            </button>
            {sl.exists && (
              <button
                onClick={() => engine.loadGame(sl.slot)}
                className="px-4 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white rounded flex items-center gap-1.5 cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5" /> Load
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

// ==================== ACHIEVEMENTS ====================
function AchievementsPanel({ hud }: { hud: HudSnapshot }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {ACHIEVEMENTS.map((a) => {
        const unlocked = hud.unlockedAchievements.includes(a.id);
        return (
          <div
            key={a.id}
            className={`border rounded p-3 flex items-center gap-3 ${
              unlocked ? 'bg-amber-950/30 border-amber-400/50' : 'bg-slate-800/40 border-white/10 opacity-70'
            }`}
          >
            <div className={`p-2 rounded ${unlocked ? 'bg-amber-500 text-slate-950' : 'bg-slate-700 text-slate-400'}`}>
              {unlocked ? <Check className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            </div>
            <div>
              <div className="font-semibold text-sm text-white">{a.title}</div>
              <div className="text-xs text-slate-400">{a.description}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ==================== STATS & LEADERBOARD ====================
function StatsPanel({ hud, engine }: { hud: HudSnapshot; engine: GameEngine }) {
  const board = engine.getLeaderboard();
  const s = hud.stats;
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div>
        <h3 className="font-display font-bold text-xl text-white mb-3">Career Stats</h3>
        <div className="grid grid-cols-2 gap-2.5 text-xs">
          {[
            ['Career Score', s.bestScore.toLocaleString()],
            ['Missions Cleared', `${s.missionsCompleted} / 55`],
            ['Collectibles', `${hud.collectiblesFound} / ${hud.collectiblesTotal}`],
            ['Vehicles Driven', `${s.vehiclesDriven.length} / ${VEHICLE_SPECS.length}`],
            ['Interiors Visited', `${s.buildingsVisited.length}`],
            ['Total Earned', `$${s.moneyEarned.toLocaleString()}`],
            ['Fish Caught', `${s.fishCaught}`],
            ['Props Smashed', `${s.propsDestroyed}`],
            ['Highest Wanted', `${s.highestWanted} Stars`],
            ['Distance Driven', `${Math.round(s.distanceDriven / 40)} m`],
          ].map(([k, v]) => (
            <div key={k} className="bg-slate-800/60 border border-white/10 rounded p-2.5">
              <div className="text-slate-400">{k}</div>
              <div className="font-mono-num font-bold text-sm text-white mt-0.5">{v}</div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h3 className="font-display font-bold text-xl text-white mb-3 flex items-center gap-2">
          <Trophy className="w-5 h-5 text-amber-400" /> Local Leaderboard
        </h3>
        <div className="flex flex-col gap-2">
          {board.map((row, idx) => (
            <div key={idx} className="bg-slate-800/60 border border-white/10 rounded px-3 py-2 flex items-center justify-between text-xs">
              <div className="flex items-center gap-3">
                <span className="font-mono-num font-bold text-amber-400 w-5">#{idx + 1}</span>
                <div>
                  <div className="font-semibold text-white">{row.name}</div>
                  <div className="text-slate-400">{row.missions} missions · ${row.cash.toLocaleString()}</div>
                </div>
              </div>
              <span className="font-mono-num font-bold text-sm text-emerald-400">{row.score.toLocaleString()}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ==================== GTA PHONE / SANDBOX MENU ====================
function PhonePanel({
  engine,
  onClose,
  onOpenOverlay,
}: {
  engine: GameEngine;
  onClose: () => void;
  onOpenOverlay: (ov: OverlayType) => void;
}) {
  const keys = engine.getWorldData().keyLocations;
  const teleports: { label: string; x: number; y: number }[] = [
    { label: 'Downtown Hub', x: engine.getWorldData().spawnX, y: engine.getWorldData().spawnY },
    { label: 'Pacific Bank', x: keys.bank?.x ?? 1728, y: keys.bank?.y ?? 1856 },
    { label: 'Club Mirage', x: keys.nightclub?.x ?? 2720, y: keys.nightclub?.y ?? 2048 },
    { label: 'Auto Garage', x: keys.garage?.x ?? 2432, y: keys.garage?.y ?? 2048 },
    { label: 'Beach & Pier', x: keys.beach_cafe?.x ?? 736, y: keys.beach_cafe?.y ?? 2368 },
    { label: 'Airport Runway', x: keys.airport?.x ?? 3328, y: keys.airport?.y ?? 4000 },
    { label: 'Pacific Harbor', x: keys.harbor?.x ?? 1152, y: keys.harbor?.y ?? 4000 },
    { label: 'Paleto Lake', x: keys.lake_cabin?.x ?? 2560, y: keys.lake_cabin?.y ?? 704 },
    { label: 'Mt. Chiliad Peak', x: 134 * 32, y: 22 * 32 },
  ];

  return (
    <div className="flex flex-col gap-5">
      {/* Quick Chaos & Sandbox Actions */}
      <div>
        <div className="text-xs font-semibold text-amber-400 uppercase tracking-wide mb-2">
          Instant Actions & Sandbox
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button onClick={() => engine.sandboxHealAndGear()} className="py-2.5 px-3 text-xs font-semibold bg-emerald-700 hover:bg-emerald-600 text-white rounded cursor-pointer">
            Full HP + Armor + Ammo
          </button>
          <button onClick={() => engine.sandboxGiveCash(10000)} className="py-2.5 px-3 text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded cursor-pointer">
            +$10,000 Cash
          </button>
          <button onClick={() => { engine.spawnBodyguard(); onClose(); }} className="py-2.5 px-3 text-xs font-semibold bg-sky-700 hover:bg-sky-600 text-white rounded cursor-pointer">
            Spawn Bodyguard [B]
          </button>
          <button onClick={() => { engine.detonateNearbyVehicles(); onClose(); }} className="py-2.5 px-3 text-xs font-semibold bg-rose-700 hover:bg-rose-600 text-white rounded cursor-pointer">
            Explode Nearby Cars!
          </button>
          <button onClick={() => engine.sandboxSetWanted(0)} className="py-2 px-3 text-xs font-semibold bg-slate-700 hover:bg-slate-600 text-emerald-300 rounded cursor-pointer">
            Clear Police (0★)
          </button>
          <button onClick={() => engine.sandboxSetWanted(3)} className="py-2 px-3 text-xs font-semibold bg-slate-700 hover:bg-amber-700 text-amber-300 rounded cursor-pointer">
            Police Chase (3★)
          </button>
          <button onClick={() => engine.sandboxSetWanted(5)} className="py-2 px-3 text-xs font-semibold bg-slate-700 hover:bg-rose-700 text-rose-300 rounded cursor-pointer">
            Max Chaos (5★)
          </button>
          <button onClick={() => onOpenOverlay('FISHING')} className="py-2 px-3 text-xs font-semibold bg-cyan-800 hover:bg-cyan-700 text-cyan-100 rounded cursor-pointer">
            Fishing Mini-Game
          </button>
        </div>
      </div>

      {/* Instant Teleport */}
      <div>
        <div className="text-xs font-semibold text-sky-400 uppercase tracking-wide mb-2">
          Instant Teleport
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
          {teleports.map((tp) => (
            <button
              key={tp.label}
              onClick={() => { engine.teleportTo(tp.x, tp.y, tp.label); onClose(); }}
              className="py-2 px-2.5 text-xs bg-slate-800 hover:bg-sky-700/60 border border-white/10 text-slate-100 rounded cursor-pointer truncate"
            >
              {tp.label}
            </button>
          ))}
        </div>
      </div>

      {/* Spawn ANY Vehicle Immediately */}
      <div>
        <div className="text-xs font-semibold text-emerald-400 uppercase tracking-wide mb-2">
          Spawn Any Vehicle Right Next to You (18 Models)
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
          {VEHICLE_SPECS.map((spec) => (
            <button
              key={spec.id}
              onClick={() => { engine.spawnAnyVehicle(spec.id); onClose(); }}
              className="p-2 text-left bg-slate-800/80 hover:bg-amber-500/25 border border-white/10 hover:border-amber-400/60 rounded cursor-pointer"
            >
              <div className="text-xs font-semibold text-white truncate">{spec.name}</div>
              <div className="text-[10px] text-slate-400 uppercase">{spec.vClass}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Quick Apps */}
      <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
        <button onClick={() => onOpenOverlay('GARAGE')} className="px-3 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-amber-300 rounded cursor-pointer">Auto Garage</button>
        <button onClick={() => onOpenOverlay('REAL_ESTATE')} className="px-3 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-emerald-300 rounded cursor-pointer">Real Estate</button>
        <button onClick={() => onOpenOverlay('CHARACTER')} className="px-3 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-sky-300 rounded cursor-pointer">Character</button>
        <button onClick={() => onOpenOverlay('SETTINGS')} className="px-3 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 rounded cursor-pointer">Weather / Time</button>
        <button onClick={() => onOpenOverlay('SAVE_LOAD')} className="px-3 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 rounded cursor-pointer">Save / Load</button>
      </div>
    </div>
  );
}

