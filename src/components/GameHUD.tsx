import { useEffect, useRef } from 'react';
import {
  Cloud,
  CloudLightning,
  CloudRain,
  Compass,
  Flag,
  Flame,
  Heart,
  Map as MapIcon,
  Backpack,
  Radio,
  Smartphone,
  Star,
  Sun,
  User,
  Car,
  Home,
  Pause,
  Wind,
} from 'lucide-react';
import { WEAPONS } from '../game/constants';
import { GameEngine } from '../game/engine';
import { HudSnapshot, OverlayType } from '../game/types';
import { PixelPortrait } from './PixelPortrait';

interface Props {
  hud: HudSnapshot;
  engine: GameEngine | null;
  showMinimap: boolean;
  showFps: boolean;
  onOpenOverlay: (ov: OverlayType) => void;
  onPause: () => void;
}

function formatClock(hour: number): string {
  const h = Math.floor(hour) % 24;
  const m = Math.floor((hour - Math.floor(hour)) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function GameHUD({ hud, engine, showMinimap, showFps, onOpenOverlay, onPause }: Props) {
  const minimapRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!engine || !showMinimap) return;
    const canvas = minimapRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const data = engine.getMinimapData();
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const r = Math.min(w, h) / 2 - 4;
    const viewSpan = 1350;
    const scale = w / viewSpan;

    ctx.clearRect(0, 0, w, h);

    // Classic circular GTA 1/2 radar clipping mask!
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    // Deep dark radar base
    ctx.fillStyle = '#0d1520';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(cx, cy);

    // Golden-amber street grid blocks (classic GTA 1 radar aesthetic!)
    const world = engine.getWorldData();
    const step = 4;
    for (let ty = 0; ty < world.tiles.length; ty += step) {
      for (let tx = 0; tx < world.tiles[ty].length; tx += step) {
        const wx = tx * 32;
        const wy = ty * 32;
        const rx = (wx - data.playerX) * scale;
        const ry = (wy - data.playerY) * scale;
        if (Math.abs(rx) > r + 10 || Math.abs(ry) > r + 10) continue;
        const t = world.tiles[ty][tx];
        if (t === 'road' || t === 'highway') {
          ctx.fillStyle = '#eab308';
          ctx.fillRect(rx, ry, step * 32 * scale + 1, step * 32 * scale + 1);
        } else if (t === 'water' || t === 'deep_water') {
          ctx.fillStyle = '#0c4a6e';
          ctx.fillRect(rx, ry, step * 32 * scale + 1, step * 32 * scale + 1);
        } else if (t === 'grass') {
          ctx.fillStyle = '#143318';
          ctx.fillRect(rx, ry, step * 32 * scale + 1, step * 32 * scale + 1);
        }
      }
    }

    // Building footprints
    for (const b of data.buildings) {
      const rx = (b.x - data.playerX) * scale;
      const ry = (b.y - data.playerY) * scale;
      const rw = Math.max(2, b.w * scale);
      const rh = Math.max(2, b.h * scale);
      if (Math.abs(rx) > r + 10 || Math.abs(ry) > r + 10) continue;
      ctx.fillStyle = b.enterable ? '#f59e0b' : '#475569';
      ctx.fillRect(rx, ry, rw, rh);
    }

    // Nearby vehicles
    for (const v of data.vehicles) {
      const rx = (v.x - data.playerX) * scale;
      const ry = (v.y - data.playerY) * scale;
      if (Math.hypot(rx, ry) > r - 4) continue;
      ctx.fillStyle = v.isPolice ? '#38bdf8' : v.isOwned ? '#22c55e' : '#e2e8f0';
      ctx.fillRect(rx - 1.5, ry - 1.5, 3, 3);
    }

    // Mission objective / waypoint / event beacons
    const drawBlip = (bx: number, by: number, color: string, rad: number) => {
      let rx = (bx - data.playerX) * scale;
      let ry = (by - data.playerY) * scale;
      const dist = Math.hypot(rx, ry);
      if (dist > r - 7) {
        rx = (rx / dist) * (r - 7);
        ry = (ry / dist) * (r - 7);
      }
      ctx.fillStyle = color;
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(rx, ry, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    };
    if (data.waypoint) drawBlip(data.waypoint.x, data.waypoint.y, '#38bdf8', 4);
    if (data.worldEvent) drawBlip(data.worldEvent.x, data.worldEvent.y, '#ec4899', 4);
    if (data.missionTarget) drawBlip(data.missionTarget.x, data.missionTarget.y, '#fde047', 4.5);

    // Player chevron
    ctx.rotate(data.playerAngle);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(-4, -4);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
    ctx.restore();

    // Metallic radar ring border
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }, [hud, engine, showMinimap]);

  const WeatherIcon =
    hud.weather === 'rainy'
      ? CloudRain
      : hud.weather === 'thunderstorm'
      ? CloudLightning
      : hud.weather === 'fog'
      ? Wind
      : hud.weather === 'cloudy'
      ? Cloud
      : Sun;

  const hpPct = Math.max(0, Math.min(100, (hud.player.health / hud.player.maxHealth) * 100));
  const totalHearts = 5;
  const filledHearts = Math.ceil((hpPct / 100) * totalHearts);
  const armorPct = Math.max(0, Math.min(100, (hud.player.armor / hud.player.maxArmor) * 100));
  const stamPct = Math.max(0, Math.min(100, (hud.player.stamina / hud.player.maxStamina) * 100));
  const cashPadded = String(hud.player.money).padStart(7, '0');

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4">
      {/* TOP BAR: Location/Mission left, Retro Cash/Hearts/Wanted right */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-2 max-w-sm">
          <div className="bg-black/80 border-2 border-slate-600/80 px-3 py-1.5 flex items-center gap-2.5 text-[11px] shadow-lg">
            <span className="font-pixel text-[10px] text-amber-400 pixel-shadow whitespace-nowrap">
              {hud.districtName.toUpperCase()}
            </span>
            <span className="text-slate-500">|</span>
            <span className="font-mono-num text-slate-200 flex items-center gap-1 whitespace-nowrap">
              <WeatherIcon className="w-3.5 h-3.5 text-sky-300" />
              {formatClock(hud.timeOfDay)}
            </span>
            {showFps && <span className="font-mono-num text-emerald-400">{hud.fps}</span>}
          </div>

          {hud.activeMission && (
            <div className="bg-black/85 border-2 border-amber-400/70 px-3 py-2 text-xs shadow-lg">
              <div className="flex items-center justify-between gap-3">
                <span className="font-pixel text-[9px] text-amber-300 pixel-shadow truncate leading-relaxed">
                  M{hud.activeMission.num}: {hud.activeMission.title}
                </span>
                {hud.activeMission.timeLeft !== null && (
                  <span className="font-pixel text-[9px] text-rose-400 whitespace-nowrap">
                    {hud.activeMission.timeLeft}S
                  </span>
                )}
              </div>
              <div className="text-slate-100 mt-1 text-[11px] leading-snug">{hud.activeMission.objectiveText}</div>
              <div className="flex items-center gap-2 text-emerald-300 mt-1 font-mono-num text-[10px]">
                <span>+${hud.activeMission.rewardCash.toLocaleString()}</span>
                {hud.activeMission.target > 1 && (
                  <span className="text-amber-300">
                    ({hud.activeMission.progress}/{hud.activeMission.target})
                  </span>
                )}
              </div>
            </div>
          )}

          {hud.worldEvent && (
            <div className="bg-pink-950/90 border-2 border-pink-400 px-3 py-1.5 text-[10px] font-pixel text-pink-100">
              {hud.worldEvent.title} ${hud.worldEvent.reward}
            </div>
          )}
        </div>

        {/* Top-right: Classic GTA 2 Zero-Padded Cash, Hearts & Wanted Stars! */}
        <div className="flex flex-col items-end gap-2">
          <div className="bg-black/80 border-2 border-slate-700 px-3 py-2 flex flex-col items-end gap-1.5 shadow-xl">
            {/* Retro golden-green zero-padded cash ticker ($0002500) */}
            <div className="font-pixel text-lg md:text-xl text-lime-300 pixel-shadow tracking-wider leading-none">
              ${cashPadded}
            </div>

            {/* Classic Pixel Hearts Row (GTA 2 style!) */}
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((h) => (
                <Heart
                  key={h}
                  className={`w-4 h-4 ${
                    h <= filledHearts ? 'text-rose-500 fill-rose-500 drop-shadow-[0_0_4px_rgba(244,63,94,0.8)]' : 'text-slate-700 fill-slate-900'
                  }`}
                />
              ))}
              <span className="font-pixel text-[8px] text-sky-300 ml-2">LV{hud.player.level}</span>
            </div>

            {/* Wanted Stars */}
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((s) => {
                const active = s <= hud.player.wanted;
                return (
                  <Star
                    key={s}
                    className={`w-4 h-4 ${
                      active
                        ? hud.player.wantedEscaping
                          ? 'text-sky-400 fill-sky-400 animate-pulse'
                          : 'text-amber-400 fill-amber-400 drop-shadow-[0_0_5px_rgba(251,191,36,0.9)]'
                        : 'text-slate-800 fill-slate-950'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div className="pointer-events-auto flex items-center gap-1 bg-black/80 border-2 border-slate-700 p-1 shadow-lg">
            <button onClick={() => onOpenOverlay('PHONE')} title="Phone / Sandbox Menu [P]" className="px-2 py-1 bg-amber-500/25 border border-amber-400/70 hover:bg-amber-500/40 text-amber-300 flex items-center gap-1 cursor-pointer">
              <Smartphone className="w-4 h-4" />
              <span className="font-pixel text-[7px] hidden sm:inline">P</span>
            </button>
            <button onClick={() => engine?.triggerChaosBlast()} title="Explosion Blast [Q]" className="px-2 py-1 bg-rose-500/25 border border-rose-400/60 hover:bg-rose-500/40 text-rose-300 flex items-center gap-1 cursor-pointer">
              <Flame className="w-4 h-4" />
              <span className="font-pixel text-[7px] hidden sm:inline">Q</span>
            </button>
            <button onClick={() => onOpenOverlay('MAP')} title="Map [M]" className="p-1.5 hover:bg-white/10 text-amber-300 cursor-pointer">
              <MapIcon className="w-4 h-4" />
            </button>
            <button onClick={() => onOpenOverlay('MISSIONS')} title="Missions [J]" className="p-1.5 hover:bg-white/10 text-amber-300 cursor-pointer">
              <Flag className="w-4 h-4" />
            </button>
            <button onClick={() => onOpenOverlay('INVENTORY')} title="Inventory [I]" className="p-1.5 hover:bg-white/10 text-slate-200 cursor-pointer">
              <Backpack className="w-4 h-4" />
            </button>
            <button onClick={() => onOpenOverlay('CHARACTER')} title="Character [Tab]" className="p-1.5 hover:bg-white/10 text-slate-200 cursor-pointer">
              <User className="w-4 h-4" />
            </button>
            <button onClick={() => onOpenOverlay('VEHICLES')} title="Vehicles" className="p-1.5 hover:bg-white/10 text-slate-200 cursor-pointer">
              <Car className="w-4 h-4" />
            </button>
            <button onClick={() => onOpenOverlay('REAL_ESTATE')} title="Properties" className="p-1.5 hover:bg-white/10 text-emerald-300 cursor-pointer">
              <Home className="w-4 h-4" />
            </button>
            <button onClick={() => engine?.cycleRadio()} title="Radio [R]" className="p-1.5 hover:bg-white/10 text-sky-300 cursor-pointer">
              <Radio className="w-4 h-4" />
            </button>
            <button onClick={onPause} title="Pause [ESC]" className="p-1.5 hover:bg-white/10 text-slate-200 cursor-pointer">
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* CENTER TOAST */}
      {hud.toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-20">
          <div className="px-4 py-1.5 bg-black/90 border-2 border-amber-400 text-amber-200 font-pixel text-[9px] pixel-shadow whitespace-nowrap">
            {hud.toast.text}
          </div>
        </div>
      )}

      {/* CUTSCENE DIALOGUE BOX */}
      {hud.cutscene && (
        <div className="pointer-events-auto fixed bottom-8 left-1/2 -translate-x-1/2 w-[min(680px,92vw)] z-30 bg-black/95 border-2 border-amber-400 p-4 shadow-2xl">
          <div className="flex items-start gap-4">
            <PixelPortrait
              skin={hud.cutscene.line.skin}
              hair={hud.cutscene.line.hair}
              shirt={hud.cutscene.line.color}
              bg="#0f172a"
              size={68}
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="font-pixel text-xs text-amber-400 pixel-shadow">
                    {hud.cutscene.line.speaker}
                  </span>
                  <span className="text-xs text-slate-400 ml-2">{hud.cutscene.line.role}</span>
                </div>
                <span className="font-mono-num text-xs text-slate-500">
                  {hud.cutscene.index + 1}/{hud.cutscene.total}
                </span>
              </div>
              <p className="text-slate-100 text-sm mt-2 leading-relaxed">“{hud.cutscene.line.text}”</p>
              <div className="mt-3 flex justify-end">
                <button
                  onClick={() => engine?.advanceCutscene()}
                  className="px-4 py-2 text-[10px] font-pixel bg-amber-400 hover:bg-amber-300 text-black border-2 border-black cursor-pointer"
                >
                  {hud.cutscene.index + 1 >= hud.cutscene.total ? 'START' : 'NEXT'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM BAR: Classic Circular Radar Left, Prompt Center, Retro Equipment/Speed Right */}
      <div className="flex items-end justify-between gap-4">
        <div className="flex flex-col items-center gap-1.5">
          {showMinimap && !hud.player.interiorName && (
            <div className="relative">
              <canvas ref={minimapRef} width={140} height={140} className="block pixel-crisp" />
              <span className="absolute -top-2 left-1/2 -translate-x-1/2 font-pixel text-[9px] text-white pixel-shadow">
                N
              </span>
            </div>
          )}
          <div className="w-[140px] flex flex-col gap-1 bg-black/80 border-2 border-slate-700 p-1">
            <div className="h-2 bg-slate-900 overflow-hidden">
              <div className="h-full bg-rose-500" style={{ width: `${hpPct}%` }} />
            </div>
            <div className="flex gap-1">
              <div className="h-1.5 flex-1 bg-slate-900 overflow-hidden">
                <div className="h-full bg-sky-400" style={{ width: `${armorPct}%` }} />
              </div>
              <div className="h-1.5 flex-1 bg-slate-900 overflow-hidden">
                <div className="h-full bg-amber-400" style={{ width: `${stamPct}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* Center Context Prompt */}
        {hud.prompt && !hud.cutscene && (
          <div className="pointer-events-auto mb-1">
            <button
              onClick={() => engine?.handleInteract()}
              className="bg-black/90 hover:bg-slate-900 border-2 border-amber-400 px-3.5 py-2 flex items-center gap-2 text-xs text-white shadow-lg cursor-pointer"
            >
              <span className="font-pixel text-[10px] bg-amber-400 text-black px-1.5 py-0.5">
                {hud.prompt.key}
              </span>
              <span className="font-mono-num whitespace-nowrap">{hud.prompt.text}</span>
            </button>
          </div>
        )}

        {/* Bottom-right: Speedometer OR Weapon Slots */}
        <div className="flex flex-col items-end gap-1.5">
          {hud.vehicle ? (
            <div className="bg-black/85 border-2 border-slate-700 px-3 py-2 min-w-[190px] shadow-xl">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-pixel text-[9px] text-white pixel-shadow">
                  {hud.vehicle.name}
                </span>
                <span className="font-pixel text-sm text-amber-400 pixel-shadow">
                  {hud.vehicle.speedKmh}
                </span>
              </div>
              <div className="flex items-center justify-between text-[10px] font-mono-num text-slate-300 mt-1.5">
                <span>HULL {Math.round((hud.vehicle.health / hud.vehicle.maxHealth) * 100)}%</span>
                <span>STG {hud.vehicle.upgradeLevel}</span>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] mt-1 pt-1 border-t border-white/15" style={{ color: hud.radioStation.color }}>
                <Compass className="w-3 h-3 shrink-0" />
                <span className="truncate font-mono-num">{hud.radioStation.name}</span>
              </div>
            </div>
          ) : (
            <div className="pointer-events-auto flex items-center gap-1 bg-black/85 border-2 border-slate-700 p-1 shadow-xl">
              {WEAPONS.map((w, idx) => {
                const selected = hud.player.selectedWeapon === idx;
                return (
                  <button
                    key={w.id}
                    onClick={() => engine?.selectWeapon(idx)}
                    className={`px-2 py-1 text-left transition-colors cursor-pointer border ${
                      selected
                        ? 'bg-amber-500/30 border-amber-400 text-amber-200'
                        : 'border-transparent text-slate-400 hover:text-white'
                    }`}
                  >
                    <div className="font-pixel text-[7px] leading-none">{w.slot}</div>
                    <div className="text-[10px] font-mono-num whitespace-nowrap mt-1">{w.name.split(' ')[0]}</div>
                  </button>
                );
              })}
              <div className="px-2 border-l border-white/20 font-pixel text-[9px] text-lime-300">
                {String(hud.player.ammo).padStart(2, '0')}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
