import { MAP_TILES, TILE_SIZE, WEAPONS } from './constants';
import { getPropSprite, getTileSprite, getVehicleSprite } from './pixelAtlas';
import {
  Building,
  Collectible,
  FloatingText,
  InteriorScene,
  NPC,
  Particle,
  PlayerState,
  Projectile,
  SeasonType,
  TrafficLight,
  VehicleEntity,
  WeatherType,
  WorldEvent,
  WorldProp,
} from './types';
import { VEHICLE_MAP } from './vehicles';
import { WorldData } from './worldGen';

export interface SkidMark {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  alpha: number;
}

export interface ExplosionFx {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  radius: number;
}

export interface RenderState {
  world: WorldData;
  player: PlayerState;
  vehicles: VehicleEntity[];
  npcs: NPC[];
  projectiles: Projectile[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  skidMarks?: SkidMark[];
  explosions?: ExplosionFx[];
  interior: InteriorScene | null;
  cameraX: number;
  cameraY: number;
  zoom: number;
  timeOfDay: number;
  weather: WeatherType;
  season: SeasonType;
  globalTime: number;
  lightningFlash: number;
  lightPhase: number;
  missionTarget: { x: number; y: number; label: string } | null;
  waypoint: { x: number; y: number } | null;
  worldEvent: WorldEvent | null;
  screenShake: number;
  isMenuBg?: boolean;
}

// Reusable low-res pixel buffer for authentic chunky GTA 1/2 retro pixel art!
let pixCanvas: HTMLCanvasElement | null = null;
let pixCtx: CanvasRenderingContext2D | null = null;

function ensurePixelBuffer(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  if (!pixCanvas) {
    pixCanvas = document.createElement('canvas');
    pixCtx = pixCanvas.getContext('2d')!;
  }
  if (pixCanvas.width !== w || pixCanvas.height !== h) {
    pixCanvas.width = w;
    pixCanvas.height = h;
  }
  pixCtx!.imageSmoothingEnabled = false;
  return [pixCanvas, pixCtx!];
}

export function renderGame(screenCtx: CanvasRenderingContext2D, width: number, height: number, state: RenderState) {
  // True pixel-art resolution downscale (2x chunky nearest-neighbor pixels!)
  const PIXEL_FACTOR = 2;
  const bw = Math.max(160, Math.floor(width / PIXEL_FACTOR));
  const bh = Math.max(120, Math.floor(height / PIXEL_FACTOR));
  const [buf, ctx] = ensurePixelBuffer(bw, bh);

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = state.interior ? '#0a0d12' : '#083f5e';
  ctx.fillRect(0, 0, bw, bh);

  if (state.interior) {
    renderInterior(ctx, bw, bh, state);
    ctx.restore();
    blitPixelBuffer(screenCtx, buf, width, height);
    return;
  }

  // Scale zoom into buffer space (keeping crisp visible world framing!)
  const worldZoom = state.zoom * 0.68;
  const shakeX = state.screenShake > 0 ? Math.round((Math.random() - 0.5) * state.screenShake * 6) : 0;
  const shakeY = state.screenShake > 0 ? Math.round((Math.random() - 0.5) * state.screenShake * 6) : 0;

  ctx.translate(Math.round(bw / 2 + shakeX), Math.round(bh / 2 + shakeY));
  ctx.scale(worldZoom, worldZoom);
  ctx.translate(-Math.round(state.cameraX), -Math.round(state.cameraY));

  const halfW = bw / (2 * worldZoom) + 96;
  const halfH = bh / (2 * worldZoom) + 96;
  const minTX = Math.max(0, Math.floor((state.cameraX - halfW) / TILE_SIZE));
  const maxTX = Math.min(MAP_TILES - 1, Math.ceil((state.cameraX + halfW) / TILE_SIZE));
  const minTY = Math.max(0, Math.floor((state.cameraY - halfH) / TILE_SIZE));
  const maxTY = Math.min(MAP_TILES - 1, Math.ceil((state.cameraY + halfH) / TILE_SIZE));

  const nightFactor = getNightFactor(state.timeOfDay);
  const t = state.globalTime;
  const waterFrame = Math.floor(t * 2) & 1;

  // 1. Baked Pixel-Art Terrain Tiles + Curb Bevels + Crisp Road Markings
  for (let ty = minTY; ty <= maxTY; ty++) {
    const row = state.world.tiles[ty];
    const py = ty * TILE_SIZE;
    for (let tx = minTX; tx <= maxTX; tx++) {
      const tile = row[tx];
      const px = tx * TILE_SIZE;
      const variant = (tx * 73856093 ^ ty * 19349663) & 3;
      const sprite = getTileSprite(tile, variant, state.season, waterFrame);
      ctx.drawImage(sprite, px, py, TILE_SIZE, TILE_SIZE);

      // Authentic GTA 1/2 road lane markings, crosswalks & sidewalk curb shadows!
      if (tile === 'road' || tile === 'highway') {
        const nTile = state.world.tiles[ty - 1]?.[tx];
        const sTile = state.world.tiles[ty + 1]?.[tx];
        const wTile = row[tx - 1];
        const eTile = row[tx + 1];
        const nRoad = nTile === 'road' || nTile === 'highway';
        const sRoad = sTile === 'road' || sTile === 'highway';
        const wRoad = wTile === 'road' || wTile === 'highway';
        const eRoad = eTile === 'road' || eTile === 'highway';

        // Curb drop shadow & crisp white edge stripes bordering sidewalks
        if (!nRoad) {
          ctx.fillStyle = 'rgba(0,0,0,0.45)';
          ctx.fillRect(px, py, TILE_SIZE, 4);
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(px, py + 4, TILE_SIZE, 2);
        }
        if (!sRoad) {
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(px, py + TILE_SIZE - 4, TILE_SIZE, 2);
          ctx.fillStyle = '#5c472c';
          ctx.fillRect(px, py + TILE_SIZE - 2, TILE_SIZE, 2);
        }
        if (!wRoad) {
          ctx.fillStyle = 'rgba(0,0,0,0.42)';
          ctx.fillRect(px, py, 4, TILE_SIZE);
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(px + 4, py, 2, TILE_SIZE);
        }
        if (!eRoad) {
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(px + TILE_SIZE - 4, py, 2, TILE_SIZE);
          ctx.fillStyle = '#5c472c';
          ctx.fillRect(px + TILE_SIZE - 2, py, 2, TILE_SIZE);
        }

        // Yellow center dashed lane lines
        if (eRoad && wRoad && !nRoad && sRoad) {
          ctx.fillStyle = tile === 'highway' ? '#fef08a' : '#facc15';
          ctx.fillRect(px + 6, py + TILE_SIZE - 2, 16, 3);
        }
        if (nRoad && sRoad && !wRoad && eRoad) {
          ctx.fillStyle = tile === 'highway' ? '#fef08a' : '#facc15';
          ctx.fillRect(px + TILE_SIZE - 2, py + 6, 3, 16);
        }

        // Crisp crosswalk zebra stripes entering intersections
        const atInter = (nRoad && sRoad && eRoad && wRoad);
        if (!atInter && ((nRoad && sRoad && (eTile === 'road' || wTile === 'road') && !eRoad && !wRoad))) {
          // handled by edge
        }
        if (nRoad && sRoad && eRoad && !wRoad && tx % 2 === 0) {
          ctx.fillStyle = 'rgba(241,245,249,0.55)';
          for (let i = 3; i < 29; i += 6) ctx.fillRect(px + 2, py + i, 10, 3);
        }
      } else if (tile === 'sidewalk') {
        // Raised dark stone curb edge touching grass/road
        const nTile = state.world.tiles[ty - 1]?.[tx];
        const sTile = state.world.tiles[ty + 1]?.[tx];
        const wTile = row[tx - 1];
        const eTile = row[tx + 1];
        ctx.fillStyle = '#6e5636';
        if (nTile === 'road' || nTile === 'highway') ctx.fillRect(px, py, TILE_SIZE, 2);
        if (sTile === 'road' || sTile === 'highway') ctx.fillRect(px, py + TILE_SIZE - 2, TILE_SIZE, 2);
        if (wTile === 'road' || wTile === 'highway') ctx.fillRect(px, py, 2, TILE_SIZE);
        if (eTile === 'road' || eTile === 'highway') ctx.fillRect(px + TILE_SIZE - 2, py, 2, TILE_SIZE);
      } else if (tile === 'runway') {
        if (ty === 129 && tx % 2 === 0) {
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(px + 2, py + TILE_SIZE - 2, 24, 4);
        }
        if (ty === 127 || ty === 132) {
          ctx.fillStyle = '#facc15';
          ctx.fillRect(px, ty === 127 ? py : py + TILE_SIZE - 2, TILE_SIZE, 2);
        }
      } else if (tile === 'rail') {
        const horizRail = row[tx - 1] === 'rail' || row[tx + 1] === 'rail';
        ctx.fillStyle = '#451a03';
        if (horizRail) {
          for (let i = 0; i < 4; i++) ctx.fillRect(px + i * 8 + 2, py + 4, 4, TILE_SIZE - 8);
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(px, py + 8, TILE_SIZE, 3);
          ctx.fillRect(px, py + TILE_SIZE - 11, TILE_SIZE, 3);
        } else {
          for (let i = 0; i < 4; i++) ctx.fillRect(px + 4, py + i * 8 + 2, TILE_SIZE - 8, 4);
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(px + 8, py, 3, TILE_SIZE);
          ctx.fillRect(px + TILE_SIZE - 11, py, 3, TILE_SIZE);
        }
      }
    }
  }

  // 2. Persistent Tire Skid Marks on Asphalt
  if (state.skidMarks && state.skidMarks.length > 0) {
    ctx.strokeStyle = 'rgba(10, 12, 16, 0.45)';
    ctx.lineWidth = 3;
    for (const sk of state.skidMarks) {
      if (Math.abs(sk.x1 - state.cameraX) > halfW || Math.abs(sk.y1 - state.cameraY) > halfH) continue;
      ctx.globalAlpha = Math.max(0.05, sk.alpha);
      ctx.beginPath();
      ctx.moveTo(sk.x1, sk.y1);
      ctx.lineTo(sk.x2, sk.y2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // 3. Mission / Waypoint / Event Ground Rings
  if (state.waypoint) drawBeacon(ctx, state.waypoint.x, state.waypoint.y, '#38bdf8', t, 28);
  if (state.missionTarget) drawBeacon(ctx, state.missionTarget.x, state.missionTarget.y, '#facc15', t, 38);
  if (state.worldEvent) drawBeacon(ctx, state.worldEvent.x, state.worldEvent.y, '#ec4899', t, 34);

  // 4. Collectibles
  for (const col of state.world.collectibles) {
    if (col.collected) continue;
    if (Math.abs(col.x - state.cameraX) > halfW || Math.abs(col.y - state.cameraY) > halfH) continue;
    drawCollectible(ctx, col, t);
  }

  // 5. Traffic lights
  for (const tl of state.world.trafficLights) {
    if (Math.abs(tl.x - state.cameraX) > halfW || Math.abs(tl.y - state.cameraY) > halfH) continue;
    drawTrafficLight(ctx, tl, state.lightPhase);
  }

  // 6. Lower Props (crates, barrels, hydrants, benches, ATMs, vending, fishing spots)
  for (const prop of state.world.props) {
    if (prop.destroyed) continue;
    if (Math.abs(prop.x - state.cameraX) > halfW || Math.abs(prop.y - state.cameraY) > halfH) continue;
    if (prop.kind !== 'tree' && prop.kind !== 'palm' && prop.kind !== 'pine' && prop.kind !== 'lamp') {
      drawProp(ctx, prop, t, nightFactor);
    }
  }

  // 7. Ground Vehicles (Baked Outlined Pixel Sprites!)
  for (const v of state.vehicles) {
    if (v.altitude > 6) continue;
    if (Math.abs(v.x - state.cameraX) > halfW || Math.abs(v.y - state.cameraY) > halfH) continue;
    drawVehicle(ctx, v, t, nightFactor);
  }

  // 8. NPCs (Outlined Pixel Pedestrians with Diagonal Shadows!)
  for (const npc of state.npcs) {
    if (Math.abs(npc.x - state.cameraX) > halfW || Math.abs(npc.y - state.cameraY) > halfH) continue;
    drawNpc(ctx, npc, t);
  }

  // 9. Player
  if (!state.player.inVehicleUid && !state.isMenuBg) {
    drawPlayer(ctx, state.player, t);
  }

  // 10. 2.5D Pixel Buildings with Detailed Rooftops, Hazard Helipads & Neon Signs
  for (const b of state.world.buildings) {
    if (b.x + b.w < state.cameraX - halfW || b.x > state.cameraX + halfW || b.y + b.h < state.cameraY - halfH || b.y > state.cameraY + halfH) {
      continue;
    }
    drawBuilding(ctx, b, nightFactor, t);
  }

  // 11. Tall Lush Pixel Foliage & Lamps
  for (const prop of state.world.props) {
    if (prop.destroyed) continue;
    if (Math.abs(prop.x - state.cameraX) > halfW || Math.abs(prop.y - state.cameraY) > halfH) continue;
    if (prop.kind === 'tree' || prop.kind === 'palm' || prop.kind === 'pine' || prop.kind === 'lamp') {
      drawProp(ctx, prop, t, nightFactor);
    }
  }

  // 12. Airborne Helicopters & Planes with dramatic Searchlight Cone!
  for (const v of state.vehicles) {
    if (v.altitude <= 6) continue;
    if (Math.abs(v.x - state.cameraX) > halfW + 100 || Math.abs(v.y - state.cameraY) > halfH + 100) continue;
    drawVehicle(ctx, v, t, nightFactor);
  }

  // 13. Fiery Multi-Layer GTA 1/2 Pixel Explosions!
  if (state.explosions) {
    for (const ex of state.explosions) {
      drawExplosion(ctx, ex);
    }
  }

  // 14. Projectiles & Particles
  for (const p of state.projectiles) {
    ctx.fillStyle = p.color;
    ctx.fillRect(Math.round(p.x - p.radius), Math.round(p.y - p.radius), p.radius * 2, p.radius * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(p.x - 1), Math.round(p.y - 1), 2, 2);
  }
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.alpha * (pt.life / pt.maxLife));
    ctx.fillStyle = pt.color;
    ctx.fillRect(Math.round(pt.x - pt.size / 2), Math.round(pt.y - pt.size / 2), Math.ceil(pt.size), Math.ceil(pt.size));
  }
  ctx.globalAlpha = 1;

  // 15. Additive Warm Glow Pools (Headlights, Police Red/Blue Siren Bloom, Street Lamps!)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Police flashing red/blue halos ALWAYS glow vividly (classic GTA 1/2 signature look!)
  for (const v of state.vehicles) {
    if (Math.abs(v.x - state.cameraX) > halfW || Math.abs(v.y - state.cameraY) > halfH) continue;
    const spec = VEHICLE_MAP[v.specId];
    if (!spec) continue;

    if (spec.vClass === 'police' && (v.sirenOn || v.driver === 'police')) {
      const flash = Math.floor(t * 11) % 2 === 0;
      const gRed = ctx.createRadialGradient(v.x - 6, v.y, 2, v.x - 6, v.y, flash ? 38 : 20);
      gRed.addColorStop(0, flash ? 'rgba(255,40,40,0.85)' : 'rgba(255,40,40,0.28)');
      gRed.addColorStop(1, 'rgba(255,0,0,0)');
      ctx.fillStyle = gRed;
      ctx.beginPath();
      ctx.arc(v.x - 6, v.y, 40, 0, Math.PI * 2);
      ctx.fill();

      const gBlue = ctx.createRadialGradient(v.x + 6, v.y, 2, v.x + 6, v.y, !flash ? 38 : 20);
      gBlue.addColorStop(0, !flash ? 'rgba(40,140,255,0.85)' : 'rgba(40,140,255,0.28)');
      gBlue.addColorStop(1, 'rgba(0,100,255,0)');
      ctx.fillStyle = gBlue;
      ctx.beginPath();
      ctx.arc(v.x + 6, v.y, 40, 0, Math.PI * 2);
      ctx.fill();
    }

    // Helicopter dramatic angled searchlight cone
    if (spec.vClass === 'helicopter' && v.altitude > 6) {
      ctx.save();
      ctx.translate(v.x, v.y);
      ctx.rotate(v.angle);
      const beam = ctx.createLinearGradient(12, 0, 145, 0);
      beam.addColorStop(0, 'rgba(224,242,254,0.62)');
      beam.addColorStop(1, 'rgba(224,242,254,0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(10, -4);
      ctx.lineTo(145, -38);
      ctx.lineTo(145, 38);
      ctx.lineTo(10, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Warm street headlight cones at dusk/night
    if (nightFactor > 0.12 && (v.lightsOn || v.driver !== 'none') && spec.vClass !== 'bicycle' && spec.vClass !== 'train') {
      ctx.save();
      ctx.translate(v.x, v.y);
      ctx.rotate(v.angle);
      const cone = ctx.createLinearGradient(spec.width * 0.4, 0, spec.width * 0.4 + 90, 0);
      cone.addColorStop(0, `rgba(254, 240, 138, ${0.32 * nightFactor})`);
      cone.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(spec.width * 0.4, -spec.height * 0.4);
      ctx.lineTo(spec.width * 0.4 + 90, -34);
      ctx.lineTo(spec.width * 0.4 + 90, 34);
      ctx.lineTo(spec.width * 0.4, spec.height * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // Warm golden streetlamp light pools across beige sidewalks at dusk/night!
  if (nightFactor > 0.1) {
    for (const prop of state.world.props) {
      if (prop.kind !== 'lamp') continue;
      if (Math.abs(prop.x - state.cameraX) > halfW || Math.abs(prop.y - state.cameraY) > halfH) continue;
      const grad = ctx.createRadialGradient(prop.x, prop.y, 4, prop.x, prop.y, 58);
      grad.addColorStop(0, `rgba(255, 196, 61, ${0.38 * nightFactor})`);
      grad.addColorStop(1, 'rgba(255, 180, 40, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(prop.x, prop.y, 58, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // 16. Floating Pixel Popups
  ctx.font = '700 8px "Press Start 2P", monospace';
  ctx.textAlign = 'center';
  for (const ft of state.floatingTexts) {
    const a = Math.max(0, ft.life / ft.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = '#000000';
    ctx.fillText(ft.text, Math.round(ft.x + 1), Math.round(ft.y + 1));
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
  }
  ctx.globalAlpha = 1;

  ctx.restore(); // back to pixel buffer screen space

  // 17. Day/Night Atmospheric Tint (gritty amber dusk / deep midnight blue!)
  if (nightFactor > 0.02) {
    ctx.fillStyle = `rgba(8, 16, 36, ${nightFactor * 0.5})`;
    ctx.fillRect(0, 0, bw, bh);
  } else if (state.timeOfDay >= 17.5 && state.timeOfDay <= 20) {
    const s = Math.sin(((state.timeOfDay - 17.5) / 2.5) * Math.PI);
    ctx.fillStyle = `rgba(217, 119, 6, ${s * 0.16})`;
    ctx.fillRect(0, 0, bw, bh);
  }

  // 18. Dynamic Weather in Pixel Buffer
  renderWeather(ctx, bw, bh, state.weather, state.globalTime, state.lightningFlash);

  // 19. Subtle Retro CRT Pixel Grid Scanlines & Vignette (makes it POP like classic GTA!)
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let y = 0; y < bh; y += 2) {
    ctx.fillRect(0, y, bw, 1);
  }

  // 20. Blit Low-Res Pixel Buffer crisp full-screen with nearest-neighbor scaling!
  blitPixelBuffer(screenCtx, buf, width, height);

  // 21. Crisp Off-Screen Mission Arrow on top
  if (state.missionTarget && !state.isMenuBg) {
    const sx = width / 2 + (state.missionTarget.x - state.cameraX) * worldZoom * PIXEL_FACTOR;
    const sy = height / 2 + (state.missionTarget.y - state.cameraY) * worldZoom * PIXEL_FACTOR;
    if (sx < 40 || sx > width - 40 || sy < 60 || sy > height - 60) {
      const ang = Math.atan2(sy - height / 2, sx - width / 2);
      const radius = Math.min(width, height) * 0.36;
      const ax = width / 2 + Math.cos(ang) * radius;
      const ay = height / 2 + Math.sin(ang) * radius;
      screenCtx.save();
      screenCtx.translate(ax, ay);
      screenCtx.rotate(ang);
      screenCtx.fillStyle = '#facc15';
      screenCtx.strokeStyle = '#000000';
      screenCtx.lineWidth = 3;
      screenCtx.beginPath();
      screenCtx.moveTo(16, 0);
      screenCtx.lineTo(-11, -10);
      screenCtx.lineTo(-5, 0);
      screenCtx.lineTo(-11, 10);
      screenCtx.closePath();
      screenCtx.fill();
      screenCtx.stroke();
      screenCtx.restore();
    }
  }
}

function blitPixelBuffer(screenCtx: CanvasRenderingContext2D, buf: HTMLCanvasElement, w: number, h: number) {
  screenCtx.save();
  screenCtx.imageSmoothingEnabled = false;
  screenCtx.clearRect(0, 0, w, h);
  screenCtx.drawImage(buf, 0, 0, buf.width, buf.height, 0, 0, w, h);
  screenCtx.restore();
}

export function getNightFactor(timeOfDay: number): number {
  if (timeOfDay >= 20.5 || timeOfDay < 5.0) return 0.9;
  if (timeOfDay >= 18.5 && timeOfDay < 20.5) return ((timeOfDay - 18.5) / 2.0) * 0.9;
  if (timeOfDay >= 5.0 && timeOfDay < 7.0) return (1 - (timeOfDay - 5.0) / 2.0) * 0.9;
  return 0;
}

function drawExplosion(ctx: CanvasRenderingContext2D, ex: ExplosionFx) {
  const prog = 1 - ex.life / ex.maxLife;
  const r = ex.radius * (0.45 + prog * 0.95);
  ctx.save();
  ctx.translate(Math.round(ex.x), Math.round(ex.y));

  // Outer billowing dark pixel smoke ring
  ctx.globalAlpha = Math.max(0, 1 - prog * 0.9);
  ctx.fillStyle = '#1f2937';
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + prog * 1.4;
    ctx.fillRect(Math.cos(a) * r * 0.65 - 6, Math.sin(a) * r * 0.65 - 6, 12, 12);
  }
  // Crimson-orange fire shell
  ctx.fillStyle = '#ea580c';
  ctx.fillRect(-r * 0.65, -r * 0.65, r * 1.3, r * 1.3);
  // Bright amber fireball
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(-r * 0.45, -r * 0.45, r * 0.9, r * 0.9);
  // Blinding yellow-white core
  ctx.fillStyle = prog < 0.4 ? '#fef9c3' : '#fde047';
  ctx.fillRect(-r * 0.28, -r * 0.28, r * 0.56, r * 0.56);
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawBeacon(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, t: number, r: number) {
  const pulse = 1 + Math.sin(t * 5) * 0.16;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.arc(x, y, r * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawCollectible(ctx: CanvasRenderingContext2D, col: Collectible, t: number) {
  const bob = Math.sin(t * 4 + col.x) * 3;
  ctx.save();
  ctx.translate(Math.round(col.x), Math.round(col.y + bob));
  ctx.fillStyle = col.kind === 'briefcase' ? 'rgba(34,197,94,0.32)' : 'rgba(250,204,21,0.34)';
  ctx.fillRect(-10, -10, 20, 20);
  if (col.kind === 'star') {
    ctx.fillStyle = '#000';
    ctx.fillRect(-7, -7, 14, 14);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-6, -2, 12, 4);
    ctx.fillRect(-2, -6, 4, 12);
    ctx.fillRect(-4, -4, 8, 8);
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(-2, -2, 4, 4);
  } else {
    ctx.fillStyle = '#000';
    ctx.fillRect(-8, -6, 16, 12);
    ctx.fillStyle = col.kind === 'briefcase' ? '#16a34a' : '#f59e0b';
    ctx.fillRect(-7, -5, 14, 10);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-2, -1, 4, 2);
  }
  ctx.restore();
}

function drawTrafficLight(ctx: CanvasRenderingContext2D, tl: TrafficLight, phase: number) {
  const local = (phase + tl.phase) % 1;
  const nsGreen = local < 0.45;
  ctx.fillStyle = '#090b0f';
  ctx.fillRect(tl.x - 4, tl.y - 4, 8, 8);
  ctx.fillStyle = nsGreen ? '#22c55e' : '#ef4444';
  ctx.fillRect(tl.x - 2, tl.y - 2, 4, 4);
}

function drawProp(ctx: CanvasRenderingContext2D, prop: WorldProp, t: number, nightFactor: number) {
  ctx.save();
  ctx.translate(Math.round(prop.x), Math.round(prop.y));

  if (prop.kind === 'tree' || prop.kind === 'palm' || prop.kind === 'pine' || prop.kind === 'bush' || prop.kind === 'crate' || prop.kind === 'barrel') {
    const spr = getPropSprite(prop.kind, prop.variant);
    const scale = prop.kind === 'tree' || prop.kind === 'palm' ? 1.5 : prop.kind === 'pine' ? 1.4 : 1.3;
    const dw = Math.round(spr.width * scale);
    const dh = Math.round(spr.height * scale);
    // Grounded directional shadow!
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fillRect(-dw / 2 + 5, -dh / 2 + 6, dw, dh);
    ctx.drawImage(spr, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
    return;
  }

  switch (prop.kind) {
    case 'rock':
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-9, -6, 18, 12);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(-8, -5, 16, 10);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-6, -4, 8, 4);
      break;
    case 'lamp':
      ctx.fillStyle = '#090b0f';
      ctx.fillRect(-2, -14, 5, 18);
      ctx.fillStyle = '#475569';
      ctx.fillRect(-1, -13, 3, 16);
      ctx.fillStyle = nightFactor > 0.15 ? '#fef08a' : '#cbd5e1';
      ctx.fillRect(-3, -15, 7, 5);
      break;
    case 'hydrant':
      ctx.fillStyle = '#090b0f';
      ctx.fillRect(-5, -6, 10, 12);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-4, -5, 8, 10);
      ctx.fillStyle = '#fca5a5';
      ctx.fillRect(-2, -4, 3, 3);
      break;
    case 'trash':
      ctx.fillStyle = '#090b0f';
      ctx.fillRect(-7, -7, 14, 14);
      ctx.fillStyle = '#475569';
      ctx.fillRect(-6, -6, 12, 12);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-4, -4, 8, 8);
      break;
    case 'bench':
      ctx.fillStyle = '#090b0f';
      ctx.fillRect(-13, -5, 26, 10);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(-12, -4, 24, 8);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(-12, -4, 24, 3);
      break;
    case 'cone':
      ctx.fillStyle = '#090b0f';
      ctx.fillRect(-5, -5, 10, 10);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(-4, -4, 8, 8);
      ctx.fillStyle = '#fff';
      ctx.fillRect(-2, -2, 4, 4);
      break;
    case 'atm_outdoor':
      ctx.fillStyle = '#090b0f';
      ctx.fillRect(-9, -11, 18, 22);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-8, -10, 16, 20);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(-6, -8, 12, 7);
      break;
    case 'vending_outdoor':
      ctx.fillStyle = '#090b0f';
      ctx.fillRect(-9, -12, 18, 24);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-8, -11, 16, 22);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(-6, -9, 12, 11);
      break;
    case 'fishing_spot':
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 12 + Math.sin(t * 4) * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-2, -8, 4, 12);
      break;
  }
  ctx.restore();
}

function drawBuilding(ctx: CanvasRenderingContext2D, b: Building, nightFactor: number, t: number) {
  const depth = Math.min(32, b.height * 0.36);

  // Heavy grounded drop shadow onto beige sidewalks
  ctx.fillStyle = 'rgba(0,0,0,0.44)';
  ctx.fillRect(b.x + 12, b.y + 12, b.w, b.h);

  // Outer crisp black pixel border
  ctx.fillStyle = '#090b10';
  ctx.fillRect(b.x - 1, b.y - depth * 0.16 - 1, b.w + 2, b.h + depth * 0.16 + 2);

  // South front vertical facade
  ctx.fillStyle = b.wallColor;
  ctx.fillRect(b.x, b.y + b.h - depth, b.w, depth);
  // Subtle dark grime gradient at street base
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.fillRect(b.x, b.y + b.h - 6, b.w, 6);

  // Lit pixel window strips on facade (glowing warm yellow at dusk/night!)
  const winCols = Math.max(2, Math.floor((b.w - 14) / 14));
  for (let i = 0; i < winCols; i++) {
    const wx = b.x + 8 + i * 14;
    const wy = b.y + b.h - depth + 5;
    const lit = nightFactor > 0.18 ? ((i * 7 + b.x) % 4 !== 0) : ((i + b.y) % 5 === 0);
    ctx.fillStyle = '#090b10';
    ctx.fillRect(wx - 1, wy - 1, 9, Math.max(6, depth - 12));
    ctx.fillStyle = lit ? '#fbbf24' : '#1e293b';
    ctx.fillRect(wx, wy, 7, Math.max(4, depth - 14));
    if (lit) {
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(wx + 1, wy + 1, 3, 2);
    }
  }

  // Roof top surface with double bevel stone parapet
  const ry = Math.round(b.y - depth * 0.16);
  const rh = Math.round(b.h - depth + depth * 0.16);
  ctx.fillStyle = b.roofColor;
  ctx.fillRect(b.x, ry, b.w, rh);

  // Parapet stone rim highlight & inner roof recess shadow (classic GTA 1/2 roof depth!)
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 3;
  ctx.strokeRect(b.x + 2, ry + 2, b.w - 4, rh - 4);
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(b.x + 6, ry + 6, b.w - 12, rh - 12);

  // Rooftop mechanical units / helipads / skylights
  if (b.category === 'skyscraper' || b.category === 'office') {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(b.x + 12, ry + 12, 20, 16);
    ctx.fillStyle = '#475569';
    ctx.fillRect(b.x + 14, ry + 14, 16, 12);
    if (b.height > 70) {
      // Classic yellow/black hazard helipad border like screenshot!
      const hx = b.x + b.w / 2 - 22;
      const hy = ry + rh / 2 - 22;
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 4;
      ctx.strokeRect(hx, hy, 44, 44);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(hx + 2, hy + 2, 40, 40);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(hx + 12, hy + 10, 4, 24);
      ctx.fillRect(hx + 28, hy + 10, 4, 24);
      ctx.fillRect(hx + 16, hy + 20, 12, 4);
    }
  } else if (b.category === 'police') {
    // Classic yellow hazard perimeter + SWAT/POLICE rooftop pad
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.strokeRect(b.x + 14, ry + 12, b.w - 28, rh - 24);
    ctx.fillStyle = Math.floor(t * 8) % 2 === 0 ? '#ef4444' : '#3b82f6';
    ctx.fillRect(b.x + b.w / 2 - 12, ry + rh / 2 - 4, 24, 8);
  } else if (b.category === 'hospital') {
    const cx = b.x + b.w / 2;
    const cy = ry + rh / 2;
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(cx - 14, cy - 5, 28, 10);
    ctx.fillRect(cx - 5, cy - 14, 10, 28);
  } else if (b.category === 'house') {
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(b.x + 6, ry + rh / 2 - 2, b.w - 12, 4);
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.fillRect(b.x + 6, ry + rh / 2 + 2, b.w - 12, 4);
  } else if (b.category === 'mall') {
    ctx.fillStyle = '#38bdf8';
    ctx.globalAlpha = 0.5;
    ctx.fillRect(b.x + 28, ry + 14, b.w - 56, 32);
    ctx.globalAlpha = 1;
  }

  // Enterable door mat
  if (b.enterable) {
    ctx.fillStyle = '#090b10';
    ctx.fillRect(b.doorX - 11, b.y + b.h - 10, 22, 11);
    ctx.fillStyle = b.owned ? '#22c55e' : '#f59e0b';
    ctx.fillRect(b.doorX - 9, b.y + b.h - 8, 18, 8);
    const pulse = 0.5 + Math.sin(t * 5) * 0.28;
    ctx.fillStyle = b.owned ? `rgba(34,197,94,${pulse})` : `rgba(250,204,21,${pulse})`;
    ctx.fillRect(b.doorX - 12, b.y + b.h + 2, 24, 9);
  }

  // Stenciled glowing pixel sign
  if (b.signText) {
    ctx.font = '700 8px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    const sx = Math.round(b.x + b.w / 2);
    const sy = Math.round(b.y + b.h - depth - 8);
    ctx.fillStyle = '#090b10';
    ctx.fillText(b.signText, sx + 1, sy + 1);
    ctx.fillStyle = b.neonColor || '#facc15';
    ctx.fillText(b.signText, sx, sy);
  }
}

function drawVehicle(ctx: CanvasRenderingContext2D, v: VehicleEntity, t: number, nightFactor: number) {
  const spec = VEHICLE_MAP[v.specId];
  if (!spec) return;

  const spr = getVehicleSprite(spec.id, spec.vClass, v.color, v.carIndex);
  const drawW = spec.width * 1.08;
  const drawH = spec.height * 1.08;
  const altScale = 1 + v.altitude * 0.008;
  const shadowOffset = 4 + v.altitude * 0.55;

  ctx.save();
  ctx.translate(Math.round(v.x), Math.round(v.y));

  // Grounded drop shadow
  ctx.save();
  ctx.translate(shadowOffset, shadowOffset);
  ctx.rotate(v.angle);
  ctx.fillStyle = v.altitude > 10 ? 'rgba(0,0,0,0.28)' : 'rgba(0,0,0,0.48)';
  ctx.fillRect(-drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();

  ctx.scale(altScale, altScale);
  ctx.rotate(v.angle);

  // Boat wake foam
  if (spec.vClass === 'boat' && Math.abs(v.speed) > 15) {
    ctx.strokeStyle = 'rgba(224,242,254,0.68)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-drawW / 2, -drawH * 0.35);
    ctx.lineTo(-drawW / 2 - 20, -drawH * 0.85);
    ctx.moveTo(-drawW / 2, drawH * 0.35);
    ctx.lineTo(-drawW / 2 - 20, drawH * 0.85);
    ctx.stroke();
  }

  // Draw crisp baked pixel-art vehicle sprite!
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(spr, -drawW / 2, -drawH / 2, drawW, drawH);

  // Animated helicopter rotor blades
  if (spec.vClass === 'helicopter') {
    ctx.save();
    ctx.rotate(t * 24);
    ctx.fillStyle = 'rgba(15,23,42,0.75)';
    ctx.fillRect(-drawW * 0.82, -2, drawW * 1.64, 4);
    ctx.fillRect(-2, -drawW * 0.82, 4, drawW * 1.64);
    ctx.fillStyle = 'rgba(226,232,240,0.55)';
    ctx.fillRect(-drawW * 0.78, -1, drawW * 1.56, 2);
    ctx.restore();
  }

  // Active flashing brake lights
  if (v.braking && spec.domain === 'land') {
    ctx.fillStyle = '#ff2020';
    ctx.fillRect(-drawW / 2 - 2, -drawH * 0.38, 4, 4);
    ctx.fillRect(-drawW / 2 - 2, drawH * 0.38 - 4, 4, 4);
  }

  // Bright headlight dots at night
  if (nightFactor > 0.25 && spec.domain === 'land') {
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(drawW / 2 - 1, -drawH * 0.38, 3, 4);
    ctx.fillRect(drawW / 2 - 1, drawH * 0.38 - 4, 3, 4);
  }

  ctx.restore();
}

function drawNpc(ctx: CanvasRenderingContext2D, npc: NPC, t: number) {
  const walking = npc.state === 'walk' || npc.state === 'flee' || npc.state === 'chase';
  const swing = walking ? Math.sin(npc.animTime * 10) * 3.5 : 0;

  ctx.save();
  ctx.translate(Math.round(npc.x), Math.round(npc.y));

  // Crisp diagonal GTA 1/2 pedestrian shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(-4 + 4, -5 + 5, 11, 11);

  ctx.rotate(npc.angle);
  // Black pixel outline around shoulders & legs
  ctx.fillStyle = '#050608';
  ctx.fillRect(-5, -8, 10, 16);
  // Swinging legs
  ctx.fillStyle = npc.pants;
  ctx.fillRect(-3 + swing * 0.6, -6, 6, 5);
  ctx.fillRect(-3 - swing * 0.6, 1, 6, 5);
  // Torso jacket
  ctx.fillStyle = npc.shirt;
  ctx.fillRect(-4, -7, 8, 14);
  // Arms
  ctx.fillStyle = npc.skin;
  ctx.fillRect(-1 - swing, -9, 4, 3);
  ctx.fillRect(-1 + swing, 6, 4, 3);
  // Head outlined
  ctx.fillStyle = '#050608';
  ctx.fillRect(-5, -5, 10, 10);
  ctx.fillStyle = npc.skin;
  ctx.fillRect(-4, -4, 8, 8);
  // Hair or hat
  ctx.fillStyle = npc.hatColor || npc.hair;
  ctx.fillRect(-5, -4, 5, 8);
  ctx.restore();

  if (npc.health < npc.maxHealth) {
    ctx.fillStyle = '#000';
    ctx.fillRect(npc.x - 12, npc.y - 18, 24, 5);
    ctx.fillStyle = npc.isEnemy || npc.role === 'police' ? '#ef4444' : '#22c55e';
    ctx.fillRect(npc.x - 11, npc.y - 17, 22 * Math.max(0, npc.health / npc.maxHealth), 3);
  }

  if (npc.speech && npc.speechTimer > 0) {
    ctx.font = '700 6px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    const tw = ctx.measureText(npc.speech).width + 8;
    ctx.fillRect(npc.x - tw / 2, npc.y - 30 - Math.sin(t * 2), tw, 12);
    ctx.fillStyle = '#000';
    ctx.fillText(npc.speech, npc.x, npc.y - 22 - Math.sin(t * 2));
  }
}

function drawPlayer(ctx: CanvasRenderingContext2D, p: PlayerState, t: number) {
  const app = p.appearance;
  const swing = p.moving ? Math.sin(p.animTime * (p.sprinting ? 14 : 10)) * 4 : 0;

  ctx.save();
  ctx.translate(Math.round(p.x), Math.round(p.y));

  // Crisp directional shadow
  ctx.fillStyle = 'rgba(0,0,0,0.48)';
  ctx.fillRect(-4 + 5, -5 + 6, 12, 12);

  ctx.translate(0, -Math.round(p.z));

  // High-visibility retro golden ring around player
  ctx.strokeStyle = 'rgba(250,204,21,0.75)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-11, -11, 22, 22);

  ctx.rotate(p.angle);

  if (p.swimming) {
    ctx.strokeStyle = 'rgba(186,230,253,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 10 + Math.sin(t * 6) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Outlined pixel body silhouette
  ctx.fillStyle = '#050608';
  ctx.fillRect(-6, -9, 12, 18);

  if (!p.swimming) {
    ctx.fillStyle = app.pants;
    ctx.fillRect(-4 + swing * 0.7, -7, 7, 5);
    ctx.fillRect(-4 - swing * 0.7, 2, 7, 5);
  }
  ctx.fillStyle = app.shirt;
  ctx.fillRect(-5, -8, 10, 16);

  // Arms
  ctx.fillStyle = app.skin;
  ctx.fillRect(-1 - swing, -10, 5, 3);
  ctx.fillRect(-1 + swing, 7, 5, 3);

  // Active Weapon silhouette
  const wDef = WEAPONS[p.selectedWeapon];
  if (wDef && wDef.id !== 'fists') {
    ctx.fillStyle = '#000';
    ctx.fillRect(4, 6, 12, 5);
    ctx.fillStyle = wDef.color;
    ctx.fillRect(5, 7, 10, 3);
  }

  // Outlined pixel head
  ctx.fillStyle = '#050608';
  ctx.fillRect(-6, -6, 12, 12);
  ctx.fillStyle = app.skin;
  ctx.fillRect(-5, -5, 10, 10);
  ctx.fillStyle = app.hair;
  ctx.fillRect(-6, -5, 6, 10);
  if (app.accessory === 'sunglasses') {
    ctx.fillStyle = '#09090b';
    ctx.fillRect(3, -4, 2, 8);
  } else if (app.accessory === 'cap') {
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-4, -5, 9, 10);
  }
  ctx.restore();
}

function renderInterior(ctx: CanvasRenderingContext2D, width: number, height: number, state: RenderState) {
  const inter = state.interior!;
  const scale = Math.min(width / (inter.w + 48), height / (inter.h + 56), 1.1);
  const ox = (width - inter.w * scale) / 2;
  const oy = (height - inter.h * scale) / 2;

  ctx.save();
  ctx.translate(Math.round(ox), Math.round(oy));
  ctx.scale(scale, scale);

  ctx.fillStyle = inter.wallColor;
  ctx.fillRect(-14, -22, inter.w + 28, inter.h + 36);
  ctx.fillStyle = inter.floorColor;
  ctx.fillRect(0, 0, inter.w, inter.h);

  if (inter.floorPattern === 'tile' || inter.floorPattern === 'marble') {
    ctx.strokeStyle = 'rgba(15,23,42,0.14)';
    for (let x = 0; x < inter.w; x += 32) {
      for (let y = 0; y < inter.h; y += 32) ctx.strokeRect(x, y, 32, 32);
    }
  } else if (inter.floorPattern === 'neon') {
    for (let x = 0; x < inter.w; x += 40) {
      for (let y = 0; y < inter.h; y += 40) {
        const beat = Math.floor(state.globalTime * 4 + x + y) % 4;
        ctx.fillStyle = beat === 0 ? 'rgba(236,72,153,0.18)' : beat === 1 ? 'rgba(56,189,248,0.16)' : 'rgba(15,23,42,0.22)';
        ctx.fillRect(x, y, 38, 38);
      }
    }
  }

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 10px "Press Start 2P", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`${inter.name.toUpperCase()} F${inter.floor}`, inter.w / 2, -7);

  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(inter.exitX - 38, inter.h - 14, 76, 16);
  ctx.fillStyle = '#000';
  ctx.font = '700 7px "Press Start 2P", monospace';
  ctx.fillText('EXIT [E]', inter.exitX, inter.h - 3);

  for (const pr of inter.props) {
    if (pr.kind === 'dancefloor') {
      for (let dx = 0; dx < pr.w; dx += 30) {
        for (let dy = 0; dy < pr.h; dy += 30) {
          const c = Math.floor(state.globalTime * 5 + dx * 0.1 + dy * 0.1) % 4;
          ctx.fillStyle = ['#ec4899', '#38bdf8', '#a855f7', '#facc15'][c];
          ctx.globalAlpha = 0.65;
          ctx.fillRect(pr.x + dx + 2, pr.y + dy + 2, 26, 26);
        }
      }
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = '#000';
      ctx.fillRect(pr.x - 1, pr.y - 1, pr.w + 2, pr.h + 2);
      ctx.fillStyle = pr.color;
      ctx.fillRect(pr.x, pr.y, pr.w, pr.h);
    }
  }

  for (const npc of inter.npcs) drawNpc(ctx, npc, state.globalTime);
  drawPlayer(ctx, state.player, state.globalTime);
  ctx.restore();
}

function renderWeather(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  weather: WeatherType,
  t: number,
  lightningFlash: number
) {
  if (weather === 'cloudy') {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
    ctx.fillRect(0, 0, w, h);
  } else if (weather === 'fog') {
    const grad = ctx.createRadialGradient(w / 2, h / 2, 50, w / 2, h / 2, Math.max(w, h) * 0.72);
    grad.addColorStop(0, 'rgba(203, 213, 225, 0.14)');
    grad.addColorStop(1, 'rgba(148, 163, 184, 0.52)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  } else if (weather === 'rainy' || weather === 'thunderstorm') {
    ctx.fillStyle = weather === 'thunderstorm' ? 'rgba(10, 15, 30, 0.3)' : 'rgba(15, 23, 42, 0.18)';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(186, 230, 253, 0.5)';
    const count = weather === 'thunderstorm' ? 90 : 55;
    for (let i = 0; i < count; i++) {
      const rx = ((i * 57.3 + t * 240) % (w + 40)) - 20;
      const ry = ((i * 93.1 + t * 420) % (h + 40)) - 20;
      ctx.fillRect(rx, ry, 1, 7);
    }
  }
  if (lightningFlash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${lightningFlash * 0.6})`;
    ctx.fillRect(0, 0, w, h);
  }
}
