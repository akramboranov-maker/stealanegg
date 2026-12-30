import {
  MAP_TILES,
  ROAD_STEP,
  TILE_SIZE,
  WORLD_SIZE,
} from './constants';
import {
  Building,
  BuildingCategory,
  Collectible,
  DistrictId,
  InteriorProp,
  InteriorScene,
  NPC,
  TileType,
  TrafficLight,
  VehicleEntity,
  WorldProp,
} from './types';
import { VEHICLE_MAP } from './vehicles';

// Deterministic pseudo-random generator for reproducible world layout
function mulberry32(seed: number) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface RailPoint {
  x: number;
  y: number;
  angle: number;
}

export interface WorldData {
  tiles: TileType[][];
  buildings: Building[];
  props: WorldProp[];
  trafficLights: TrafficLight[];
  collectibles: Collectible[];
  initialVehicles: VehicleEntity[];
  initialNpcs: NPC[];
  railPoints: RailPoint[];
  spawnX: number;
  spawnY: number;
  keyLocations: Record<string, { x: number; y: number; name: string }>;
}

export const RAIL_RECT = {
  x1: 27 * TILE_SIZE,
  y1: 36 * TILE_SIZE,
  x2: 147 * TILE_SIZE,
  y2: 113 * TILE_SIZE,
};

export function sampleRailLoop(progress: number): RailPoint {
  const p = ((progress % 1) + 1) % 1;
  const { x1, y1, x2, y2 } = RAIL_RECT;
  const w = x2 - x1;
  const h = y2 - y1;
  const perim = 2 * (w + h);
  let d = p * perim;
  if (d < w) return { x: x1 + d, y: y1, angle: 0 };
  d -= w;
  if (d < h) return { x: x2, y: y1 + d, angle: Math.PI / 2 };
  d -= h;
  if (d < w) return { x: x2 - d, y: y2, angle: Math.PI };
  d -= w;
  return { x: x1, y: y2 - d, angle: -Math.PI / 2 };
}

export function getDistrictAt(wx: number, wy: number): DistrictId {
  const tx = Math.floor(wx / TILE_SIZE);
  const ty = Math.floor(wy / TILE_SIZE);

  if (ty >= 116 && tx >= 82) return 'airport';
  if (ty >= 116 && tx >= 28 && tx < 82) return 'harbor';
  if (tx < 30 && ty >= 26) return 'beach';
  if (tx >= 112 && ty < 48) return 'mountains';
  if (tx >= 60 && tx < 112 && ty < 46) return 'countryside';
  if (tx < 60 && ty < 46) return 'suburbs';
  if (tx >= 114 && ty >= 46 && ty < 116) return 'industrial';
  if (tx >= 46 && tx < 114 && ty >= 46 && ty < 110) return 'downtown';
  return 'highway';
}

export const ROAD_XS = [32, 48, 64, 80, 96, 112, 128, 144];
export const ROAD_YS = [48, 64, 80, 96, 112];

export function isRoadTile(tx: number, ty: number): boolean {
  if (tx < 16 || tx > 152 || ty < 16 || ty > 144) return false;
  // Horizontal major avenues
  for (const ry of ROAD_YS) {
    if (ty === ry || ty === ry + 1) {
      if (tx >= 26 && tx <= 146) return true;
    }
  }
  // Vertical major avenues
  for (const rx of ROAD_XS) {
    if (tx === rx || tx === rx + 1) {
      if (ty >= 24 && ty <= 118) return true;
    }
  }
  return false;
}

export function isHighwayTile(tx: number, ty: number): boolean {
  // Ring highway outer border
  if ((tx === 32 || tx === 33 || tx === 112 || tx === 113) && ty >= 48 && ty <= 113) return true;
  if ((ty === 48 || ty === 49 || ty === 112 || ty === 113) && tx >= 32 && tx <= 113) return true;
  return false;
}

function isRailTile(tx: number, ty: number): boolean {
  const rx1 = Math.floor(RAIL_RECT.x1 / TILE_SIZE);
  const ry1 = Math.floor(RAIL_RECT.y1 / TILE_SIZE);
  const rx2 = Math.floor(RAIL_RECT.x2 / TILE_SIZE);
  const ry2 = Math.floor(RAIL_RECT.y2 / TILE_SIZE);
  if ((ty === ry1 || ty === ry2) && tx >= rx1 && tx <= rx2) return true;
  if ((tx === rx1 || tx === rx2) && ty >= ry1 && ty <= ry2) return true;
  return false;
}

const NPC_FIRST_NAMES = [
  'Alex', 'Jordan', 'Maya', 'Sam', 'Carlos', 'Nina', 'Devon', 'Tessa',
  'Leo', 'Chloe', 'Mateo', 'Rina', 'Jules', 'Omar', 'Priya', 'Ben',
  'Sofia', 'Grant', 'Hana', 'Miles', 'Zoe', 'Liam', 'Ivy', 'Noah',
];

const NPC_SKINS = ['#f5d0b5', '#e7bd98', '#d6a57c', '#b97d4b', '#8d5524', '#6b3f1d'];
const NPC_HAIRS = ['#0f172a', '#3b1f14', '#78350f', '#b45309', '#facc15', '#475569'];
const NPC_SHIRTS = ['#2563eb', '#dc2626', '#16a34a', '#f59e0b', '#9333ea', '#0891b2', '#e2e8f0', '#ec4899', '#84cc16', '#f97316'];
const NPC_PANTS = ['#1e293b', '#334155', '#1e3a8a', '#3f3f46', '#451a03'];

export function createNPC(
  id: string,
  x: number,
  y: number,
  role: NPC['role'],
  rand: () => number,
  overrideName?: string
): NPC {
  const isPolice = role === 'police';
  const isMedic = role === 'medic';
  const isGuard = role === 'guard';
  const isGang = role === 'gang';
  return {
    id,
    name: overrideName || NPC_FIRST_NAMES[Math.floor(rand() * NPC_FIRST_NAMES.length)],
    x,
    y,
    angle: rand() * Math.PI * 2,
    vx: 0,
    vy: 0,
    skin: NPC_SKINS[Math.floor(rand() * NPC_SKINS.length)],
    hair: NPC_HAIRS[Math.floor(rand() * NPC_HAIRS.length)],
    shirt: isPolice
      ? '#1d4ed8'
      : isMedic
      ? '#f8fafc'
      : isGuard
      ? '#334155'
      : isGang
      ? '#991b1b'
      : NPC_SHIRTS[Math.floor(rand() * NPC_SHIRTS.length)],
    pants: isPolice ? '#0f172a' : NPC_PANTS[Math.floor(rand() * NPC_PANTS.length)],
    hairStyle: Math.floor(rand() * 4),
    hatColor: isPolice ? '#0f172a' : rand() > 0.72 ? NPC_SHIRTS[Math.floor(rand() * NPC_SHIRTS.length)] : null,
    role,
    state: 'walk',
    walkTimer: 1 + rand() * 3,
    animTime: rand() * 10,
    health: isPolice || isGuard ? 95 : isGang ? 80 : 60,
    maxHealth: isPolice || isGuard ? 95 : isGang ? 80 : 60,
    speechTimer: 0,
    attackCooldown: 0,
    isEnemy: isGang,
  };
}

export function generateWorld(): WorldData {
  const rand = mulberry32(20260505);
  const tiles: TileType[][] = Array.from({ length: MAP_TILES }, () =>
    Array.from({ length: MAP_TILES }, () => 'grass' as TileType)
  );

  // 1. Base terrain & biomes
  for (let ty = 0; ty < MAP_TILES; ty++) {
    for (let tx = 0; tx < MAP_TILES; tx++) {
      // Ocean west & south edges
      if (tx < 12 || ty > 144) {
        tiles[ty][tx] = 'deep_water';
      } else if (tx < 18 || (ty > 136 && tx < 82)) {
        tiles[ty][tx] = 'water';
      } else if (tx < 29 && ty >= 22 && ty <= 136) {
        // Beach strip
        tiles[ty][tx] = tx < 20 ? 'sand' : tx < 27 ? 'sand' : 'sidewalk';
      } else if (tx >= 114 && ty < 46) {
        // Mountains in NE
        const dx = tx - 134;
        const dy = ty - 22;
        const dist = Math.hypot(dx, dy);
        if (dist < 10) tiles[ty][tx] = 'snow';
        else if (dist < 18) tiles[ty][tx] = 'mountain';
        else tiles[ty][tx] = 'dirt';
      } else if (tx >= 60 && tx < 114 && ty < 46) {
        // Countryside + Fishing lake
        const dx = tx - 86;
        const dy = ty - 24;
        if (dx * dx * 0.55 + dy * dy < 36) tiles[ty][tx] = 'water';
        else if (dx * dx * 0.55 + dy * dy < 52) tiles[ty][tx] = 'sand';
        else tiles[ty][tx] = 'grass';
      } else if (tx >= 82 && ty >= 116 && ty <= 144 && tx <= 152) {
        // Airport concrete apron
        tiles[ty][tx] = 'concrete';
        if (ty >= 127 && ty <= 132 && tx >= 88 && tx <= 146) {
          tiles[ty][tx] = 'runway';
        }
      } else if (tx >= 28 && tx < 82 && ty >= 116 && ty <= 142) {
        // Harbor concrete piers with water channels
        const isPier =
          (tx >= 32 && tx <= 42) ||
          (tx >= 50 && tx <= 60) ||
          (tx >= 68 && tx <= 78);
        if (ty > 125 && !isPier) tiles[ty][tx] = 'water';
        else tiles[ty][tx] = 'concrete';
      } else if (tx >= 114 && ty >= 46 && ty < 116) {
        tiles[ty][tx] = 'concrete';
      } else if (tx >= 48 && tx < 112 && ty >= 48 && ty < 112) {
        tiles[ty][tx] = 'plaza';
      } else {
        tiles[ty][tx] = 'grass';
      }

      // Fishing pier extending west into ocean
      if (ty >= 72 && ty <= 75 && tx >= 8 && tx <= 24) {
        tiles[ty][tx] = 'wood_pier';
      }
      // Small secondary boardwalk pier
      if (ty >= 98 && ty <= 100 && tx >= 11 && tx <= 24) {
        tiles[ty][tx] = 'wood_pier';
      }
      // Mountain winding dirt road
      if (tx >= 112 && tx <= 130 && Math.abs(ty - Math.floor(38 - (tx - 112) * 0.7)) <= 1) {
        tiles[ty][tx] = 'dirt';
      }
    }
  }

  // 2. Roads, sidewalks, highways
  for (let ty = 0; ty < MAP_TILES; ty++) {
    for (let tx = 0; tx < MAP_TILES; tx++) {
      if (isHighwayTile(tx, ty)) {
        tiles[ty][tx] = 'highway';
      } else if (isRoadTile(tx, ty)) {
        tiles[ty][tx] = 'road';
      }
    }
  }

  // Sidewalks flanking urban roads
  for (let ty = 1; ty < MAP_TILES - 1; ty++) {
    for (let tx = 1; tx < MAP_TILES - 1; tx++) {
      if (tiles[ty][tx] === 'road' || tiles[ty][tx] === 'highway') continue;
      if (tiles[ty][tx] === 'water' || tiles[ty][tx] === 'deep_water' || tiles[ty][tx] === 'wood_pier' || tiles[ty][tx] === 'runway') continue;
      const adjRoad =
        tiles[ty - 1][tx] === 'road' ||
        tiles[ty + 1][tx] === 'road' ||
        tiles[ty][tx - 1] === 'road' ||
        tiles[ty][tx + 1] === 'road';
      if (adjRoad && tx >= 29 && tx <= 148 && ty >= 24 && ty <= 116) {
        tiles[ty][tx] = 'sidewalk';
      }
    }
  }

  // 3. Railroad loop
  for (let ty = 0; ty < MAP_TILES; ty++) {
    for (let tx = 0; tx < MAP_TILES; tx++) {
      if (isRailTile(tx, ty)) {
        tiles[ty][tx] = 'rail';
      }
    }
  }

  // 4. Buildings — 100+ unique, varied buildings positioned strictly inside city blocks
  const buildings: Building[] = [];
  const keyLocations: Record<string, { x: number; y: number; name: string }> = {};
  let bId = 1;

  const canPlaceBuilding = (tx: number, ty: number, tw: number, th: number): boolean => {
    for (let y = ty - 1; y <= ty + th; y++) {
      for (let x = tx - 1; x <= tx + tw; x++) {
        if (x < 19 || x >= MAP_TILES - 4 || y < 14 || y >= MAP_TILES - 12) return false;
        const t = tiles[y][x];
        if (
          t === 'road' ||
          t === 'highway' ||
          t === 'water' ||
          t === 'deep_water' ||
          t === 'rail' ||
          t === 'runway' ||
          t === 'wood_pier' ||
          t === 'snow' ||
          t === 'mountain'
        ) {
          return false;
        }
      }
    }
    const bx = tx * TILE_SIZE;
    const by = ty * TILE_SIZE;
    const bw = tw * TILE_SIZE;
    const bh = th * TILE_SIZE;
    for (const b of buildings) {
      if (bx < b.x + b.w + 18 && bx + bw + 18 > b.x && by < b.y + b.h + 18 && by + bh + 18 > b.y) {
        return false;
      }
    }
    return true;
  };

  const addBuilding = (
    name: string,
    category: BuildingCategory,
    tx: number,
    ty: number,
    tw: number,
    th: number,
    roofColor: string,
    wallColor: string,
    accentColor: string,
    height: number,
    opts?: {
      enterable?: boolean;
      signText?: string;
      neonColor?: string;
      price?: number;
      floors?: number;
      key?: string;
      force?: boolean;
    }
  ): Building | null => {
    if (!opts?.force && !canPlaceBuilding(tx, ty, tw, th)) return null;
    const x = tx * TILE_SIZE;
    const y = ty * TILE_SIZE;
    const w = tw * TILE_SIZE;
    const h = th * TILE_SIZE;
    const b: Building = {
      id: `b_${bId++}`,
      name,
      category,
      district: getDistrictAt(x + w / 2, y + h / 2),
      x,
      y,
      w,
      h,
      height,
      roofColor,
      wallColor,
      accentColor,
      enterable: opts?.enterable ?? false,
      doorX: x + w / 2,
      doorY: y + h + 14,
      signText: opts?.signText,
      neonColor: opts?.neonColor,
      price: opts?.price,
      owned: false,
      floors: opts?.floors ?? 1,
    };
    buildings.push(b);
    if (opts?.key) {
      keyLocations[opts.key] = { x: b.doorX, y: b.doorY + 24, name: b.name };
    }
    return b;
  };

  // Signature Downtown Enterable Landmarks (placed neatly in 14x14 blocks)
  // Block (50..63, 50..63)
  addBuilding('Pacific Standard Bank', 'bank', 51, 51, 6, 5, '#475569', '#e2e8f0', '#f59e0b', 42, {
    enterable: true, signText: 'BANK', neonColor: '#f59e0b', floors: 2, key: 'bank', force: true,
  });
  addBuilding('Maze Plaza Tower', 'office', 58, 51, 5, 5, '#1e293b', '#334155', '#38bdf8', 74, {
    enterable: true, signText: 'OFFICES', neonColor: '#38bdf8', floors: 4, key: 'office', force: true,
  });
  addBuilding('Downtown Diner', 'restaurant', 51, 58, 5, 4, '#991b1b', '#fef3c7', '#ef4444', 22, {
    enterable: true, signText: 'DINER', neonColor: '#ef4444', key: 'restaurant', force: true,
  });
  addBuilding('Pixel Apparel', 'clothing', 57, 58, 5, 4, '#4c1d95', '#f1f5f9', '#c084fc', 24, {
    enterable: true, signText: 'STYLE', neonColor: '#c084fc', key: 'clothing', force: true,
  });

  // Block (66..79, 50..63)
  addBuilding('LPPD Headquarters', 'police', 67, 51, 6, 5, '#1e3a8a', '#cbd5e1', '#3b82f6', 36, {
    enterable: true, signText: 'POLICE', neonColor: '#3b82f6', floors: 2, key: 'police', force: true,
  });
  addBuilding('Pillbox Medical Center', 'hospital', 74, 51, 5, 5, '#f8fafc', '#e2e8f0', '#ef4444', 46, {
    enterable: true, signText: 'HOSPITAL', neonColor: '#ef4444', floors: 3, key: 'hospital', force: true,
  });
  addBuilding('MegaMart 24/7', 'supermarket', 67, 58, 6, 4, '#065f46', '#ecfdf5', '#10b981', 20, {
    enterable: true, signText: 'MARKET', neonColor: '#10b981', key: 'supermarket', force: true,
  });
  addBuilding('Los Pixelos Auto Garage', 'garage', 74, 58, 5, 4, '#3f3f46', '#52525b', '#f97316', 24, {
    enterable: true, signText: 'GARAGE', neonColor: '#f97316', key: 'garage', force: true,
  });

  // Block (82..95, 50..63)
  addBuilding('Rockford Shopping Mall', 'mall', 83, 51, 11, 5, '#312e81', '#e0e7ff', '#a855f7', 38, {
    enterable: true, signText: 'MALL', neonColor: '#a855f7', floors: 2, key: 'mall', force: true,
  });
  addBuilding('Club Mirage', 'nightclub', 83, 58, 5, 4, '#18181b', '#27272a', '#ec4899', 26, {
    enterable: true, signText: 'MIRAGE', neonColor: '#ec4899', key: 'nightclub', force: true,
  });
  addBuilding('Eclipse Penthouse', 'apartment', 90, 58, 4, 4, '#0f172a', '#475569', '#facc15', 68, {
    enterable: true, signText: 'APT', neonColor: '#facc15', price: 45000, floors: 5, key: 'apartment', force: true,
  });

  // Block (66..79, 66..79) — Spawn hub & dealership!
  addBuilding('Premium Motorsport', 'dealership', 67, 67, 6, 5, '#7f1d1d', '#f1f5f9', '#f59e0b', 28, {
    enterable: true, signText: 'MOTORS', neonColor: '#f59e0b', key: 'dealership', force: true,
  });
  addBuilding('Arcadia Sky Tower', 'skyscraper', 74, 67, 5, 5, '#0f172a', '#1e293b', '#38bdf8', 94, { force: true });
  addBuilding('Central Park Apartments', 'apartment', 67, 74, 5, 4, '#334155', '#94a3b8', '#22c55e', 52, {
    enterable: true, signText: 'HOME', neonColor: '#22c55e', price: 18000, floors: 3, key: 'starter_apt', force: true,
  });
  addBuilding('Burger Pixel Express', 'restaurant', 74, 74, 5, 4, '#b45309', '#fef3c7', '#fbbf24', 20, {
    enterable: true, signText: 'BURGERS', neonColor: '#fbbf24', force: true,
  });

  // Block (50..63, 66..79)
  addBuilding('Civic Center Plaza', 'office', 51, 67, 6, 5, '#1e293b', '#64748b', '#0ea5e9', 64, { enterable: true, floors: 3, force: true });
  addBuilding('Skyline Residences', 'apartment', 58, 67, 5, 5, '#475569', '#cbd5e1', '#f59e0b', 58, { enterable: true, price: 32000, floors: 4, force: true });
  addBuilding('Metro Bank Annex', 'skyscraper', 51, 74, 5, 4, '#0c4a6e', '#38bdf8', '#7dd3fc', 86, { force: true });
  addBuilding('Downtown Threads', 'clothing', 58, 74, 5, 4, '#831843', '#fce7f3', '#f472b6', 22, { enterable: true, signText: 'DRIP', neonColor: '#f472b6', force: true });

  // Block (82..95, 66..79)
  addBuilding('Union Depository', 'skyscraper', 83, 67, 6, 5, '#78350f', '#d97706', '#fde047', 88, { force: true });
  addBuilding('Starlight Suites', 'skyscraper', 90, 67, 5, 5, '#1e1b4b', '#312e81', '#c084fc', 96, { force: true });
  addBuilding('Harborview Hospital East', 'hospital', 83, 74, 5, 4, '#e2e8f0', '#cbd5e1', '#ef4444', 40, { enterable: true, force: true });
  addBuilding('Suburban Cuts & Wear', 'supermarket', 90, 74, 5, 4, '#064e3b', '#d1fae5', '#34d399', 22, { enterable: true, signText: 'SHOP', neonColor: '#34d399', force: true });

  // Airport Hangar & Control Tower
  addBuilding('Control Tower', 'tower', 102, 119, 4, 4, '#475569', '#e2e8f0', '#f59e0b', 68, { key: 'airport', force: true });
  addBuilding('Alpha Hangar', 'hangar', 110, 118, 9, 6, '#334155', '#64748b', '#38bdf8', 26, { force: true });
  addBuilding('Bravo Hangar', 'hangar', 124, 118, 9, 6, '#1e293b', '#475569', '#f97316', 26, { force: true });

  // Beach Lighthouse & Boardwalk Cafes
  addBuilding('Vespucci Pier Cafe', 'restaurant', 21, 70, 5, 3, '#0e7490', '#cffafe', '#22d3ee', 18, {
    enterable: true, signText: 'CAFE', neonColor: '#22d3ee', key: 'beach_cafe', force: true,
  });
  addBuilding('Coastal Lighthouse', 'lighthouse', 19, 30, 3, 3, '#dc2626', '#f8fafc', '#facc15', 60, {
    key: 'lighthouse', force: true,
  });

  // Harbor Warehouses
  addBuilding('Dock 7 Warehouse', 'warehouse', 33, 118, 7, 5, '#475569', '#334155', '#f59e0b', 22, { key: 'harbor', force: true });
  addBuilding('Cargo Depot West', 'warehouse', 51, 118, 7, 5, '#7c2d12', '#9a3412', '#fdba74', 22, { force: true });
  addBuilding('Maritime Supply Co', 'warehouse', 69, 118, 7, 5, '#1e3a8a', '#1d4ed8', '#93c5fd', 22, { force: true });

  // Countryside Cabin & Mountain Lodge
  addBuilding('Paleto Lake Cabin', 'house', 78, 17, 5, 4, '#78350f', '#d6d3d1', '#b45309', 18, {
    enterable: true, price: 15000, key: 'lake_cabin', force: true,
  });
  addBuilding('Chiliad Summit Lodge', 'house', 126, 26, 5, 4, '#451a03', '#a8a29e', '#ef4444', 20, {
    enterable: true, key: 'mountain_lodge', force: true,
  });

  // Procedurally fill Downtown, Suburbs, Industrial, and Beach blocks with varied buildings
  const downtownRoofs = ['#1e293b', '#0f172a', '#334155', '#3f3f46', '#1e3a8a', '#312e81', '#115e59'];
  const downtownWalls = ['#475569', '#64748b', '#334155', '#94a3b8', '#1e293b'];
  const houseRoofs = ['#991b1b', '#7c2d12', '#1e3a8a', '#065f46', '#581c87', '#713f12', '#334155'];
  const houseWalls = ['#fef3c7', '#f1f5f9', '#e2e8f0', '#ffedd5', '#dcfce7', '#e0f2fe'];

  // Fill Downtown southern blocks (y: 82..110) & eastern block (x: 98..110)
  for (let by = 50; by <= 104; by += 6) {
    for (let bx = 35; bx <= 106; bx += 6) {
      if (rand() > 0.78) continue;
      const tw = 4 + (rand() > 0.5 ? 1 : 0);
      const th = 3 + (rand() > 0.45 ? 1 : 0);
      const roof = downtownRoofs[Math.floor(rand() * downtownRoofs.length)];
      const wall = downtownWalls[Math.floor(rand() * downtownWalls.length)];
      const cat: BuildingCategory =
        rand() > 0.72 ? 'apartment' : rand() > 0.42 ? 'skyscraper' : rand() > 0.2 ? 'office' : 'supermarket';
      const enterable = cat === 'apartment' || cat === 'supermarket' || rand() > 0.85;
      addBuilding(
        cat === 'skyscraper' ? `Tower ${bId}` : cat === 'apartment' ? `Suites ${bId}` : cat === 'supermarket' ? `QuickMart ${bId}` : `Plaza ${bId}`,
        cat,
        bx,
        by,
        tw,
        th,
        roof,
        wall,
        rand() > 0.5 ? '#38bdf8' : '#f59e0b',
        cat === 'skyscraper' ? 54 + Math.floor(rand() * 48) : 26 + Math.floor(rand() * 32),
        {
          enterable,
          price: cat === 'apartment' ? 16000 + Math.floor(rand() * 20) * 1000 : undefined,
          floors: cat === 'apartment' || cat === 'office' ? 2 + Math.floor(rand() * 3) : 1,
        }
      );
    }
  }

  // Fill Suburbs (NW) with houses & small shops
  for (let by = 20; by <= 44; by += 5) {
    for (let bx = 31; bx <= 60; bx += 5) {
      if (rand() > 0.75) continue;
      const isShop = rand() > 0.88;
      const roof = isShop ? '#0f766e' : houseRoofs[Math.floor(rand() * houseRoofs.length)];
      const wall = isShop ? '#f8fafc' : houseWalls[Math.floor(rand() * houseWalls.length)];
      addBuilding(
        isShop ? `Corner Store ${bId}` : `Vinewood House ${bId}`,
        isShop ? 'supermarket' : 'house',
        bx,
        by,
        4,
        3,
        roof,
        wall,
        '#f59e0b',
        16 + Math.floor(rand() * 6),
        {
          enterable: rand() > 0.55 || isShop,
          price: !isShop && rand() > 0.7 ? 12000 + Math.floor(rand() * 14) * 1000 : undefined,
          signText: isShop ? '24/7' : undefined,
        }
      );
    }
  }

  // Fill Industrial (East) with warehouses, factories & garages
  for (let by = 50; by <= 106; by += 7) {
    for (let bx = 116; bx <= 142; bx += 8) {
      if (rand() > 0.82) continue;
      const isGarage = rand() > 0.82;
      addBuilding(
        isGarage ? `Eastgate Mod Shop ${bId}` : `Industrial Depot ${bId}`,
        isGarage ? 'garage' : 'warehouse',
        bx,
        by,
        6,
        4,
        isGarage ? '#3f3f46' : rand() > 0.5 ? '#475569' : '#7c2d12',
        isGarage ? '#52525b' : '#334155',
        isGarage ? '#f97316' : '#f59e0b',
        22 + Math.floor(rand() * 10),
        {
          enterable: isGarage,
          signText: isGarage ? 'GARAGE' : undefined,
          neonColor: isGarage ? '#f97316' : undefined,
        }
      );
    }
  }

  // Beach bungalows
  for (let by = 40; by <= 118; by += 10) {
    addBuilding(
      `Beachfront Villa ${bId}`,
      'house',
      23,
      by,
      3,
      3,
      rand() > 0.5 ? '#0284c7' : '#d97706',
      '#fefce8',
      '#38bdf8',
      15,
      { enterable: rand() > 0.65, price: 24000 }
    );
  }

  // 5. Traffic lights at every major urban intersection
  const trafficLights: TrafficLight[] = [];
  for (const ry of ROAD_YS) {
    for (const rx of ROAD_XS) {
      if (rx >= 32 && rx <= 128 && ry >= 48 && ry <= 112) {
        trafficLights.push({
          id: `tl_${rx}_${ry}`,
          x: (rx + 1) * TILE_SIZE,
          y: (ry + 1) * TILE_SIZE,
          phase: ((rx + ry) % 32) / 32,
        });
      }
    }
  }

  // 6. Props (trees, palms, pines, lamps, hydrants, crates, ATMs, vending, fishing spots)
  const props: WorldProp[] = [];
  let pId = 1;
  const collidesBuilding = (x: number, y: number, r: number) =>
    buildings.some((b) => x + r > b.x - 10 && x - r < b.x + b.w + 10 && y + r > b.y - 10 && y - r < b.y + b.h + 18);

  // Street lamps along urban avenues
  for (const ry of ROAD_YS) {
    for (let tx = 34; tx <= 126; tx += 8) {
      const lx = tx * TILE_SIZE;
      const ly = (ry - 1) * TILE_SIZE + 12;
      if (tiles[ry - 1]?.[tx] === 'sidewalk' && !collidesBuilding(lx, ly, 10)) {
        props.push({ id: `p_${pId++}`, kind: 'lamp', x: lx, y: ly, radius: 5, destructible: false, health: 999, destroyed: false, variant: 0 });
      }
      if (tx % 16 === 6 && tiles[ry + 2]?.[tx] === 'sidewalk' && !collidesBuilding(lx, (ry + 2) * TILE_SIZE + 18, 10)) {
        props.push({ id: `p_${pId++}`, kind: 'hydrant', x: lx, y: (ry + 2) * TILE_SIZE + 18, radius: 6, destructible: true, health: 25, destroyed: false, variant: 0 });
      }
    }
  }

  // Outdoor ATMs & Vending machines near Downtown hub
  const bankKey = keyLocations.bank;
  if (bankKey) {
    props.push({ id: `p_${pId++}`, kind: 'atm_outdoor', x: bankKey.x - 42, y: bankKey.y - 26, radius: 10, destructible: false, health: 999, destroyed: false, variant: 0, label: 'ATM' });
  }
  const mktKey = keyLocations.supermarket;
  if (mktKey) {
    props.push({ id: `p_${pId++}`, kind: 'vending_outdoor', x: mktKey.x + 48, y: mktKey.y - 26, radius: 10, destructible: false, health: 999, destroyed: false, variant: 0, label: 'Vending Machine' });
  }

  // Fishing spots on pier and lake
  props.push({ id: `p_${pId++}`, kind: 'fishing_spot', x: 9 * TILE_SIZE, y: 73.5 * TILE_SIZE, radius: 18, destructible: false, health: 999, destroyed: false, variant: 0, label: 'Fishing Pier' });
  props.push({ id: `p_${pId++}`, kind: 'fishing_spot', x: 12 * TILE_SIZE, y: 99 * TILE_SIZE, radius: 18, destructible: false, health: 999, destroyed: false, variant: 1, label: 'South Pier Fishing' });
  props.push({ id: `p_${pId++}`, kind: 'fishing_spot', x: 80 * TILE_SIZE, y: 24 * TILE_SIZE, radius: 22, destructible: false, health: 999, destroyed: false, variant: 2, label: 'Paleto Lake Fishing' });

  // Natural foliage, destructible crates/barrels/trash cans
  for (let i = 0; i < 420; i++) {
    const tx = 18 + Math.floor(rand() * (MAP_TILES - 24));
    const ty = 14 + Math.floor(rand() * (MAP_TILES - 22));
    const t = tiles[ty][tx];
    const x = tx * TILE_SIZE + 16;
    const y = ty * TILE_SIZE + 16;
    if (collidesBuilding(x, y, 16)) continue;

    if (t === 'sand' && tx >= 20 && tx <= 26 && rand() > 0.45) {
      props.push({ id: `p_${pId++}`, kind: 'palm', x, y, radius: 10, destructible: false, health: 999, destroyed: false, variant: Math.floor(rand() * 3) });
    } else if (t === 'grass' && ty < 46 && tx >= 60 && tx < 114) {
      props.push({ id: `p_${pId++}`, kind: 'tree', x, y, radius: 12, destructible: false, health: 999, destroyed: false, variant: Math.floor(rand() * 3) });
    } else if ((t === 'dirt' || t === 'mountain') && tx >= 112 && ty < 46) {
      props.push({ id: `p_${pId++}`, kind: rand() > 0.28 ? 'pine' : 'rock', x, y, radius: 12, destructible: false, health: 999, destroyed: false, variant: Math.floor(rand() * 3) });
    } else if (t === 'concrete' && tx >= 114 && ty >= 46 && ty < 116) {
      const k = rand() > 0.5 ? 'crate' : 'barrel';
      props.push({ id: `p_${pId++}`, kind: k, x, y, radius: 10, destructible: true, health: 30, destroyed: false, variant: Math.floor(rand() * 2) });
    } else if (t === 'sidewalk') {
      const k = rand() > 0.5 ? 'trash' : rand() > 0.5 ? 'bench' : 'cone';
      props.push({ id: `p_${pId++}`, kind: k, x, y, radius: 8, destructible: true, health: 20, destroyed: false, variant: 0 });
    } else if (t === 'grass') {
      props.push({ id: `p_${pId++}`, kind: rand() > 0.4 ? 'tree' : 'bush', x, y, radius: 10, destructible: false, health: 999, destroyed: false, variant: Math.floor(rand() * 3) });
    }
  }

  // 7. Collectibles (20 hidden treasures across all 9 districts)
  const collectibles: Collectible[] = [
    { id: 'c_1', kind: 'star', x: 70 * TILE_SIZE, y: 69 * TILE_SIZE + 180, district: 'downtown', value: 1500, collected: false, label: 'Downtown Gold Star' },
    { id: 'c_2', kind: 'briefcase', x: 54 * TILE_SIZE, y: 50 * TILE_SIZE, district: 'downtown', value: 3000, collected: false, label: 'Bank Alley Briefcase' },
    { id: 'c_3', kind: 'vinyl', x: 85 * TILE_SIZE, y: 63 * TILE_SIZE, district: 'downtown', value: 1800, collected: false, label: 'Club Mirage Vinyl' },
    { id: 'c_4', kind: 'star', x: 20 * TILE_SIZE, y: 33 * TILE_SIZE, district: 'beach', value: 2200, collected: false, label: 'Lighthouse Beacon Star' },
    { id: 'c_5', kind: 'briefcase', x: 10 * TILE_SIZE, y: 74 * TILE_SIZE, district: 'beach', value: 2500, collected: false, label: 'Pier End Case' },
    { id: 'c_6', kind: 'trophy', x: 134 * TILE_SIZE, y: 22 * TILE_SIZE, district: 'mountains', value: 5000, collected: false, label: 'Mount Chiliad Summit Trophy' },
    { id: 'c_7', kind: 'star', x: 81 * TILE_SIZE, y: 20 * TILE_SIZE, district: 'countryside', value: 1700, collected: false, label: 'Lake Cabin Star' },
    { id: 'c_8', kind: 'briefcase', x: 37 * TILE_SIZE, y: 126 * TILE_SIZE, district: 'harbor', value: 3200, collected: false, label: 'Dock 7 Contraband' },
    { id: 'c_9', kind: 'star', x: 73 * TILE_SIZE, y: 132 * TILE_SIZE, district: 'harbor', value: 2000, collected: false, label: 'East Pier Star' },
    { id: 'c_10', kind: 'trophy', x: 140 * TILE_SIZE, y: 130 * TILE_SIZE, district: 'airport', value: 4500, collected: false, label: 'Runway Alpha Trophy' },
    { id: 'c_11', kind: 'vinyl', x: 118 * TILE_SIZE, y: 124 * TILE_SIZE, district: 'airport', value: 2000, collected: false, label: 'Hangar Pilot Tape' },
    { id: 'c_12', kind: 'briefcase', x: 136 * TILE_SIZE, y: 84 * TILE_SIZE, district: 'industrial', value: 2800, collected: false, label: 'Freight Yard Case' },
    { id: 'c_13', kind: 'star', x: 122 * TILE_SIZE, y: 60 * TILE_SIZE, district: 'industrial', value: 1600, collected: false, label: 'Smelter Yard Star' },
    { id: 'c_14', kind: 'vinyl', x: 40 * TILE_SIZE, y: 30 * TILE_SIZE, district: 'suburbs', value: 1500, collected: false, label: 'Vinewood Record' },
    { id: 'c_15', kind: 'star', x: 52 * TILE_SIZE, y: 26 * TILE_SIZE, district: 'suburbs', value: 1500, collected: false, label: 'Hillcrest Star' },
    { id: 'c_16', kind: 'briefcase', x: 100 * TILE_SIZE, y: 92 * TILE_SIZE, district: 'downtown', value: 2700, collected: false, label: 'East Plaza Case' },
    { id: 'c_17', kind: 'trophy', x: 96 * TILE_SIZE, y: 38 * TILE_SIZE, district: 'countryside', value: 2500, collected: false, label: 'Valley Marker' },
    { id: 'c_18', kind: 'star', x: 13 * TILE_SIZE, y: 99 * TILE_SIZE, district: 'beach', value: 1900, collected: false, label: 'South Pier Star' },
    { id: 'c_19', kind: 'briefcase', x: 58 * TILE_SIZE, y: 130 * TILE_SIZE, district: 'harbor', value: 3100, collected: false, label: 'Cargo Crane Case' },
    { id: 'c_20', kind: 'trophy', x: 64 * TILE_SIZE, y: 102 * TILE_SIZE, district: 'downtown', value: 3500, collected: false, label: 'Midtown Golden Cup' },
  ];

  // 8. Spawn initial vehicles (all 18 classes represented immediately on the map!)
  const initialVehicles: VehicleEntity[] = [];
  let vUid = 1;
  const makeVeh = (
    specId: string,
    x: number,
    y: number,
    angle: number,
    opts?: Partial<VehicleEntity>
  ): VehicleEntity => {
    const spec = VEHICLE_MAP[specId];
    return {
      uid: `v_${vUid++}`,
      specId,
      x,
      y,
      angle,
      speed: 0,
      vx: 0,
      vy: 0,
      steerAngle: 0,
      color: opts?.color || spec.defaultColors[Math.floor(rand() * spec.defaultColors.length)],
      health: spec.maxHealth,
      maxHealth: spec.maxHealth,
      altitude: 0,
      lightsOn: false,
      sirenOn: false,
      braking: false,
      owned: opts?.owned ?? false,
      driver: opts?.driver ?? 'none',
      trafficAxis: opts?.trafficAxis,
      trafficDir: opts?.trafficDir,
      smokeTimer: 0,
      upgradeLevel: opts?.upgradeLevel ?? 0,
      trainProgress: opts?.trainProgress,
      carIndex: opts?.carIndex,
    };
  };

  // Player spawn near Downtown Hub / Dealership
  const spawnX = 72 * TILE_SIZE;
  const spawnY = 80.5 * TILE_SIZE + 54;

  // Guaranteed parked showcase vehicles right near Downtown, Beach, Airport, Harbor, Police, Hospital
  initialVehicles.push(
    makeVeh('sports_comet', spawnX + 90, spawnY - 8, 0, { color: '#dc2626', owned: true }),
    makeVeh('super_zenith', 70 * TILE_SIZE, 73 * TILE_SIZE, 0, { color: '#f97316' }),
    makeVeh('muscle_dominator', 78 * TILE_SIZE, 72 * TILE_SIZE, Math.PI, { color: '#1e3a8a' }),
    makeVeh('moto_viper', spawnX - 95, spawnY - 6, 0, { color: '#10b981' }),
    makeVeh('suv_mesa', 64 * TILE_SIZE + 48, 56 * TILE_SIZE, Math.PI / 2, { color: '#334155' }),
    makeVeh('pickup_bison', 84 * TILE_SIZE, 28 * TILE_SIZE, 0, { color: '#9a3412' }),
    makeVeh('bike_cruiser', 23 * TILE_SIZE, 75 * TILE_SIZE, Math.PI / 2, { color: '#0ea5e9' }),
    makeVeh('police_cruiser', 70 * TILE_SIZE, 57 * TILE_SIZE, 0, { color: '#0f172a' }),
    makeVeh('ambulance', 76 * TILE_SIZE, 57 * TILE_SIZE, 0, { color: '#f8fafc' }),
    makeVeh('firetruck', 60 * TILE_SIZE, 64.5 * TILE_SIZE, 0, { color: '#dc2626' }),
    makeVeh('city_bus', 56 * TILE_SIZE, 80.5 * TILE_SIZE, 0, { color: '#0284c7' }),
    makeVeh('cargo_truck', 120 * TILE_SIZE, 72 * TILE_SIZE, Math.PI / 2, { color: '#64748b' }),
    makeVeh('taxi_cab', 66 * TILE_SIZE, 80.5 * TILE_SIZE, 0, { color: '#facc15' }),
    // Airport Aircraft & Helicopter
    makeVeh('plane_duster', 98 * TILE_SIZE, 129.5 * TILE_SIZE, 0, { color: '#f8fafc' }),
    makeVeh('heli_buzz', 108 * TILE_SIZE, 125 * TILE_SIZE, 0, { color: '#0284c7' }),
    makeVeh('heli_buzz', 76 * TILE_SIZE, 49 * TILE_SIZE, 0, { color: '#1e293b' }),
    // Boats moored at Harbor & Beach
    makeVeh('boat_marlin', 46 * TILE_SIZE, 132 * TILE_SIZE, Math.PI / 2, { color: '#f8fafc' }),
    makeVeh('boat_marlin', 64 * TILE_SIZE, 134 * TILE_SIZE, Math.PI / 2, { color: '#06b6d4' }),
    makeVeh('boat_marlin', 14 * TILE_SIZE, 77 * TILE_SIZE, -Math.PI / 2, { color: '#f97316' }),
    // Animated Freight/Passenger Train (locomotive + 2 carriages)
    makeVeh('train_loco', RAIL_RECT.x1, RAIL_RECT.y1, 0, { driver: 'traffic', trainProgress: 0.08, carIndex: 0 }),
    makeVeh('train_loco', RAIL_RECT.x1, RAIL_RECT.y1, 0, { driver: 'traffic', trainProgress: 0.072, carIndex: 1 }),
    makeVeh('train_loco', RAIL_RECT.x1, RAIL_RECT.y1, 0, { driver: 'traffic', trainProgress: 0.064, carIndex: 2 })
  );

  // Active AI Traffic cars cruising city roads
  const trafficPool = ['sedan_civic', 'taxi_cab', 'suv_mesa', 'sports_comet', 'muscle_dominator', 'pickup_bison', 'city_bus', 'cargo_truck', 'police_cruiser'];
  for (let i = 0; i < 40; i++) {
    const horiz = i % 2 === 0;
    const specId = trafficPool[Math.floor(rand() * trafficPool.length)];
    if (horiz) {
      const ry = ROAD_YS[Math.floor(rand() * ROAD_YS.length)];
      const dir: 1 | -1 = rand() > 0.5 ? 1 : -1;
      const x = (35 + rand() * 88) * TILE_SIZE;
      const y = (ry + (dir === 1 ? 1.45 : 0.55)) * TILE_SIZE;
      initialVehicles.push(
        makeVeh(specId, x, y, dir === 1 ? 0 : Math.PI, {
          driver: specId === 'police_cruiser' ? 'police' : 'traffic',
          trafficAxis: 'h',
          trafficDir: dir,
          speed: 95 + rand() * 55,
        })
      );
    } else {
      const rx = ROAD_XS[Math.floor(rand() * ROAD_XS.length)];
      const dir: 1 | -1 = rand() > 0.5 ? 1 : -1;
      const x = (rx + (dir === 1 ? 0.55 : 1.45)) * TILE_SIZE;
      const y = (50 + rand() * 60) * TILE_SIZE;
      initialVehicles.push(
        makeVeh(specId, x, y, dir === 1 ? Math.PI / 2 : -Math.PI / 2, {
          driver: specId === 'police_cruiser' ? 'police' : 'traffic',
          trafficAxis: 'v',
          trafficDir: dir,
          speed: 95 + rand() * 55,
        })
      );
    }
  }

  // 9. Spawn 130+ lively NPCs across Downtown, Suburbs, Beach, Harbor, Industrial, Countryside
  const initialNpcs: NPC[] = [];
  for (let i = 0; i < 130; i++) {
    let x = spawnX;
    let y = spawnY;
    let role: NPC['role'] = 'citizen';

    if (i < 75) {
      // Downtown bustling sidewalks
      const ry = ROAD_YS[Math.floor(rand() * ROAD_YS.length)];
      x = (36 + rand() * 78) * TILE_SIZE;
      y = (ry + (rand() > 0.5 ? -0.55 : 2.55)) * TILE_SIZE;
      role = i < 8 ? 'police' : i < 13 ? 'medic' : i < 20 ? 'vip' : 'citizen';
    } else if (i < 95) {
      // Beach tourists
      x = (19 + rand() * 8) * TILE_SIZE;
      y = (42 + rand() * 76) * TILE_SIZE;
      role = 'tourist';
    } else if (i < 110) {
      // Industrial & Harbor workers / guards
      x = (116 + rand() * 26) * TILE_SIZE;
      y = (52 + rand() * 58) * TILE_SIZE;
      role = i % 3 === 0 ? 'gang' : 'worker';
    } else {
      // Suburbs & countryside
      x = (32 + rand() * 60) * TILE_SIZE;
      y = (22 + rand() * 24) * TILE_SIZE;
      role = 'citizen';
    }

    if (!collidesBuilding(x, y, 8)) {
      initialNpcs.push(createNPC(`npc_${i}`, x, y, role, rand));
    }
  }

  // Precompute rail loop polyline for crisp map/renderer drawing
  const railPoints: RailPoint[] = [];
  for (let i = 0; i < 160; i++) {
    railPoints.push(sampleRailLoop(i / 160));
  }

  return {
    tiles,
    buildings,
    props,
    trafficLights,
    collectibles,
    initialVehicles,
    initialNpcs,
    railPoints,
    spawnX,
    spawnY,
    keyLocations,
  };
}

export function buildInteriorScene(building: Building, floor = 1): InteriorScene {
  const rand = mulberry32(building.id.charCodeAt(2) * 997 + floor * 31);
  const w = 640;
  const h = 440;
  const props: InteriorProp[] = [];
  const npcs: NPC[] = [];

  let floorColor = '#1e293b';
  let floorPattern: InteriorScene['floorPattern'] = 'tile';
  let wallColor = '#334155';

  switch (building.category) {
    case 'bank':
      floorColor = '#e2e8f0';
      floorPattern = 'marble';
      wallColor = '#334155';
      props.push(
        { x: 120, y: 70, w: 400, h: 36, kind: 'counter', color: '#78350f', solid: true, interact: 'atm', label: 'Bank Teller' },
        { x: 52, y: 140, w: 40, h: 52, kind: 'atm', color: '#0f172a', solid: true, interact: 'atm', label: 'ATM Terminal' },
        { x: 520, y: 70, w: 72, h: 64, kind: 'vault', color: '#475569', solid: true, interact: 'vault', label: 'Vault Door' },
        { x: 60, y: 310, w: 32, h: 32, kind: 'plant', color: '#16a34a', solid: true },
        { x: 540, y: 310, w: 32, h: 32, kind: 'plant', color: '#16a34a', solid: true }
      );
      npcs.push(createNPC('int_teller', 320, 128, 'shopkeeper', rand, 'Bank Teller'));
      break;

    case 'restaurant':
      floorColor = '#fef3c7';
      floorPattern = 'tile';
      wallColor = '#7f1d1d';
      props.push(
        { x: 140, y: 68, w: 360, h: 36, kind: 'counter', color: '#b91c1c', solid: true, interact: 'shop', label: 'Order Food' },
        { x: 80, y: 190, w: 76, h: 48, kind: 'table', color: '#92400e', solid: true },
        { x: 280, y: 190, w: 76, h: 48, kind: 'table', color: '#92400e', solid: true },
        { x: 480, y: 190, w: 76, h: 48, kind: 'table', color: '#92400e', solid: true },
        { x: 80, y: 290, w: 76, h: 48, kind: 'table', color: '#92400e', solid: true },
        { x: 480, y: 290, w: 76, h: 48, kind: 'table', color: '#92400e', solid: true },
        { x: 560, y: 68, w: 40, h: 48, kind: 'vending', color: '#ef4444', solid: true, interact: 'vending', label: 'Soda Machine' }
      );
      npcs.push(createNPC('int_chef', 320, 56, 'shopkeeper', rand, 'Chef Marco'));
      npcs.push(createNPC('int_diner1', 120, 255, 'citizen', rand));
      break;

    case 'supermarket':
      floorColor = '#ecfdf5';
      floorPattern = 'tile';
      wallColor = '#065f46';
      props.push(
        { x: 180, y: 66, w: 280, h: 34, kind: 'counter', color: '#047857', solid: true, interact: 'shop', label: 'Checkout Counter' },
        { x: 70, y: 155, w: 120, h: 32, kind: 'shelf', color: '#64748b', solid: true },
        { x: 260, y: 155, w: 120, h: 32, kind: 'shelf', color: '#64748b', solid: true },
        { x: 450, y: 155, w: 120, h: 32, kind: 'shelf', color: '#64748b', solid: true },
        { x: 70, y: 255, w: 120, h: 32, kind: 'shelf', color: '#64748b', solid: true },
        { x: 450, y: 255, w: 120, h: 32, kind: 'shelf', color: '#64748b', solid: true },
        { x: 560, y: 66, w: 40, h: 48, kind: 'vending', color: '#0284c7', solid: true, interact: 'vending', label: 'Vending Machine' },
        { x: 50, y: 66, w: 40, h: 48, kind: 'atm', color: '#1e293b', solid: true, interact: 'atm', label: 'ATM' }
      );
      npcs.push(createNPC('int_clerk', 320, 52, 'shopkeeper', rand, 'Cashier'));
      break;

    case 'clothing':
      floorColor = '#f5f3ff';
      floorPattern = 'wood';
      wallColor = '#4c1d95';
      props.push(
        { x: 200, y: 70, w: 240, h: 34, kind: 'counter', color: '#581c87', solid: true, interact: 'shop', label: 'Buy Clothes' },
        { x: 70, y: 170, w: 96, h: 28, kind: 'rack', color: '#ec4899', solid: true, interact: 'wardrobe', label: 'Wardrobe Mirror' },
        { x: 470, y: 170, w: 96, h: 28, kind: 'rack', color: '#38bdf8', solid: true },
        { x: 70, y: 270, w: 96, h: 28, kind: 'rack', color: '#f59e0b', solid: true },
        { x: 470, y: 270, w: 96, h: 28, kind: 'rack', color: '#10b981', solid: true },
        { x: 240, y: 220, w: 160, h: 100, kind: 'rug', color: '#c4b5fd', solid: false }
      );
      npcs.push(createNPC('int_stylist', 320, 52, 'shopkeeper', rand, 'Stylist Jade'));
      break;

    case 'hospital':
      floorColor = '#f8fafc';
      floorPattern = 'tile';
      wallColor = '#0284c7';
      props.push(
        { x: 180, y: 70, w: 260, h: 34, kind: 'counter', color: '#dc2626', solid: true, interact: 'heal', label: 'Medical Desk ($100 Full Heal)' },
        { x: 70, y: 160, w: 80, h: 42, kind: 'bed_hospital', color: '#e0f2fe', solid: true },
        { x: 70, y: 250, w: 80, h: 42, kind: 'bed_hospital', color: '#e0f2fe', solid: true },
        { x: 480, y: 160, w: 80, h: 42, kind: 'bed_hospital', color: '#e0f2fe', solid: true },
        { x: 480, y: 250, w: 80, h: 42, kind: 'bed_hospital', color: '#e0f2fe', solid: true }
      );
      npcs.push(createNPC('int_doc', 320, 54, 'medic', rand, 'Dr. Alvarez'));
      break;

    case 'police':
      floorColor = '#cbd5e1';
      floorPattern = 'tile';
      wallColor = '#1e3a8a';
      props.push(
        { x: 190, y: 72, w: 260, h: 34, kind: 'counter', color: '#0f172a', solid: true, interact: 'mission', label: 'Chief Desk' },
        { x: 70, y: 170, w: 110, h: 44, kind: 'desk', color: '#334155', solid: true },
        { x: 460, y: 170, w: 110, h: 44, kind: 'desk', color: '#334155', solid: true },
        { x: 70, y: 270, w: 110, h: 44, kind: 'desk', color: '#334155', solid: true }
      );
      npcs.push(createNPC('int_chief', 320, 56, 'police', rand, 'Captain Briggs'));
      break;

    case 'nightclub':
      floorColor = '#0f172a';
      floorPattern = 'neon';
      wallColor = '#1e1b4b';
      props.push(
        { x: 170, y: 150, w: 300, h: 170, kind: 'dancefloor', color: '#ec4899', solid: false, interact: 'dance', label: 'Hit the Dancefloor' },
        { x: 150, y: 66, w: 340, h: 36, kind: 'bar', color: '#701a75', solid: true, interact: 'shop', label: 'VIP Bar' },
        { x: 50, y: 190, w: 60, h: 110, kind: 'sofa', color: '#9d174d', solid: true },
        { x: 530, y: 190, w: 60, h: 110, kind: 'sofa', color: '#9d174d', solid: true }
      );
      npcs.push(createNPC('int_dj', 320, 52, 'vip', rand, 'DJ Nova'));
      npcs.push(createNPC('int_club1', 250, 220, 'citizen', rand));
      npcs.push(createNPC('int_club2', 390, 240, 'citizen', rand));
      break;

    case 'garage':
    case 'dealership':
      floorColor = '#334155';
      floorPattern = 'concrete';
      wallColor = '#1e293b';
      props.push(
        { x: 150, y: 145, w: 140, h: 90, kind: 'carlift', color: '#f97316', solid: false, interact: 'garage', label: 'Vehicle Customization & Repair' },
        { x: 350, y: 145, w: 140, h: 90, kind: 'carlift', color: '#f59e0b', solid: false, interact: 'garage', label: 'Dealership / Storage' },
        { x: 200, y: 66, w: 240, h: 32, kind: 'counter', color: '#7c2d12', solid: true, interact: 'garage', label: 'Service Desk' }
      );
      npcs.push(createNPC('int_mech', 320, 52, 'worker', rand, 'Mechanic Joe'));
      break;

    case 'mall':
      floorColor = '#f1f5f9';
      floorPattern = 'marble';
      wallColor = '#312e81';
      props.push(
        { x: 90, y: 80, w: 140, h: 34, kind: 'counter', color: '#10b981', solid: true, interact: 'shop', label: 'Market Kiosk' },
        { x: 410, y: 80, w: 140, h: 34, kind: 'counter', color: '#ec4899', solid: true, interact: 'wardrobe', label: 'Fashion Outlet' },
        { x: 52, y: 210, w: 40, h: 48, kind: 'atm', color: '#0f172a', solid: true, interact: 'atm', label: 'Mall ATM' },
        { x: 548, y: 210, w: 40, h: 48, kind: 'vending', color: '#0284c7', solid: true, interact: 'vending', label: 'Mall Vending' },
        { x: 260, y: 200, w: 120, h: 80, kind: 'plant', color: '#15803d', solid: true }
      );
      npcs.push(createNPC('int_shop1', 160, 62, 'shopkeeper', rand));
      npcs.push(createNPC('int_shop2', 480, 62, 'shopkeeper', rand));
      npcs.push(createNPC('int_mall1', 210, 310, 'citizen', rand));
      break;

    case 'office':
      floorColor = '#cbd5e1';
      floorPattern = 'carpet';
      wallColor = '#1e293b';
      props.push(
        { x: 100, y: 120, w: 120, h: 46, kind: 'desk', color: '#475569', solid: true },
        { x: 420, y: 120, w: 120, h: 46, kind: 'desk', color: '#475569', solid: true },
        { x: 100, y: 240, w: 120, h: 46, kind: 'desk', color: '#475569', solid: true },
        { x: 420, y: 240, w: 120, h: 46, kind: 'desk', color: '#475569', solid: true },
        { x: 260, y: 80, w: 120, h: 48, kind: 'computer', color: '#0ea5e9', solid: true, interact: 'mission', label: 'Workstation Terminal' }
      );
      npcs.push(createNPC('int_exec', 320, 148, 'vip', rand, `Floor ${floor} Director`));
      break;

    default:
      // House / Apartment
      floorColor = '#d6d3d1';
      floorPattern = 'wood';
      wallColor = '#44403c';
      props.push(
        { x: 70, y: 82, w: 96, h: 66, kind: 'bed', color: '#2563eb', solid: true, interact: 'rest', label: 'Rest & Full Heal' },
        { x: 430, y: 82, w: 120, h: 36, kind: 'tv', color: '#0f172a', solid: true },
        { x: 430, y: 180, w: 120, h: 44, kind: 'sofa', color: '#78350f', solid: true },
        { x: 240, y: 185, w: 140, h: 90, kind: 'rug', color: '#b45309', solid: false },
        { x: 70, y: 260, w: 80, h: 34, kind: 'rack', color: '#f59e0b', solid: true, interact: 'wardrobe', label: 'Wardrobe' }
      );
      break;
  }

  // Add working Elevator to multi-floor buildings
  if ((building.floors ?? 1) > 1) {
    props.push({
      x: 560,
      y: 350,
      w: 52,
      h: 48,
      kind: 'elevator',
      color: '#facc15',
      solid: false,
      interact: 'elevator',
      label: `Elevator (Floor ${floor}/${building.floors})`,
    });
  }

  return {
    buildingId: building.id,
    category: building.category,
    name: building.name,
    floor,
    maxFloors: building.floors ?? 1,
    w,
    h,
    floorColor,
    floorPattern,
    wallColor,
    exitX: w / 2,
    exitY: h - 38,
    props,
    npcs,
  };
}

export { WORLD_SIZE, ROAD_STEP };
