export type Rarity =
  | 'Common'
  | 'Uncommon'
  | 'Rare'
  | 'Epic'
  | 'Legendary'
  | 'Mythic'
  | 'Secret';

export type PetTier = 'D' | 'C' | 'B' | 'A' | 'S' | 'SS';

export type VoxelEggStyle =
  | 'jade_bamboo'
  | 'mossy_golem'
  | 'panda_mech'
  | 'frost_dino'
  | 'cloud_angel'
  | 'unicorn_crystal'
  | 'warden_stone'
  | 'phoenix_flame'
  | 'demon_bat'
  | 'shadow_void'
  | 'lava_moth'
  | 'golden_pharaoh'
  | 'antler_core';

export interface EggDef {
  id: string;
  name: string;
  rarity: Rarity;
  price: number;
  income: number;
  weight: number;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  emissiveColor?: string;
  style: VoxelEggStyle;
  metalness: number;
  roughness: number;
  zoneId: string;
}

export const RARITY_COLORS: Record<Rarity, string> = {
  Common: '#94a3b8',
  Uncommon: '#4ade80',
  Rare: '#38bdf8',
  Epic: '#e879f9',
  Legendary: '#facc15',
  Mythic: '#fb923c',
  Secret: '#f43f5e',
};

export const PET_TIER_COLORS: Record<PetTier, string> = {
  SS: '#e879f9',
  S: '#fb7185',
  A: '#fb923c',
  B: '#facc15',
  C: '#4ade80',
  D: '#94a3b8',
};

export interface ZoneDef {
  id: string;
  name: string;
  zStart: number; // south edge (larger z)
  zEnd: number;   // north edge (smaller z)
  groundHex: string;
  groundAltHex: string;
  wallHex: string;
  wallLipHex: string;
  eggPool: string[];
  accentColor: string;
}

/** HUGE multi-biome corridor stretching from FOREST all the way to ALIEN PLANET */
export const ZONES: ZoneDef[] = [
  {
    id: 'forest',
    name: 'FOREST',
    zStart: 38,
    zEnd: -100,
    groundHex: '#5cf229',
    groundAltHex: '#4ee320',
    wallHex: '#d89b67',
    wallLipHex: '#45d923',
    eggPool: ['jade_bamboo', 'mossy_golem', 'panda_mech'],
    accentColor: '#4ade80',
  },
  {
    id: 'desert',
    name: 'DESERT',
    zStart: -100,
    zEnd: -220,
    groundHex: '#fbbf24',
    groundAltHex: '#f59e0b',
    wallHex: '#c26512',
    wallLipHex: '#fcd34d',
    eggPool: ['panda_mech', 'frost_dino', 'golden_pharaoh'],
    accentColor: '#fbbf24',
  },
  {
    id: 'ice',
    name: 'ICE GLACIER',
    zStart: -220,
    zEnd: -340,
    groundHex: '#7dd3fc',
    groundAltHex: '#38bdf8',
    wallHex: '#0284c7',
    wallLipHex: '#e0f2fe',
    eggPool: ['frost_dino', 'cloud_angel', 'warden_stone'],
    accentColor: '#38bdf8',
  },
  {
    id: 'volcano',
    name: 'VOLCANO',
    zStart: -340,
    zEnd: -460,
    groundHex: '#3f3f46',
    groundAltHex: '#27272a',
    wallHex: '#7f1d1d',
    wallLipHex: '#f97316',
    eggPool: ['phoenix_flame', 'demon_bat', 'lava_moth'],
    accentColor: '#f97316',
  },
  {
    id: 'sky',
    name: 'SKY HEAVEN',
    zStart: -460,
    zEnd: -580,
    groundHex: '#f8fafc',
    groundAltHex: '#e0f2fe',
    wallHex: '#fde68a',
    wallLipHex: '#ffffff',
    eggPool: ['cloud_angel', 'unicorn_crystal', 'golden_pharaoh'],
    accentColor: '#facc15',
  },
  {
    id: 'alien',
    name: 'ALIEN PLANET',
    zStart: -580,
    zEnd: -720,
    groundHex: '#4c1d95',
    groundAltHex: '#3b0764',
    wallHex: '#0f172a',
    wallLipHex: '#22d3ee',
    eggPool: ['shadow_void', 'lava_moth', 'antler_core', 'golden_pharaoh'],
    accentColor: '#e879f9',
  },
];

export function getZoneAtZ(z: number): ZoneDef {
  for (const zn of ZONES) {
    if (z <= zn.zStart && z >= zn.zEnd) return zn;
  }
  return z > 0 ? ZONES[0] : ZONES[ZONES.length - 1];
}

export type GuardianSpecies = 'bear' | 'snake' | 'yeti' | 'dragon' | 'griffin' | 'alien';

export interface GuardianDef {
  zoneId: string;
  species: GuardianSpecies;
  name: string;
  primaryColor: string;
  secondaryColor: string;
  eyeColor: string;
  homeX: number;
  homeZ: number;
  patrolSpeed: number;
  chaseSpeed: number;
  scale: number;
}

export const ZONE_GUARDIANS: GuardianDef[] = [
  {
    zoneId: 'forest',
    species: 'bear',
    name: 'FOREST BEAR',
    primaryColor: '#78350f',
    secondaryColor: '#b45309',
    eyeColor: '#facc15',
    homeX: -12,
    homeZ: -55,
    patrolSpeed: 7.5,
    chaseSpeed: 15.0,
    scale: 1.35,
  },
  {
    zoneId: 'desert',
    species: 'snake',
    name: 'DESERT SNAKE',
    primaryColor: '#f59e0b',
    secondaryColor: '#78350f',
    eyeColor: '#fef08a',
    homeX: 0,
    homeZ: -160,
    patrolSpeed: 11.5,
    chaseSpeed: 17.0,
    scale: 1.25,
  },
  {
    zoneId: 'ice',
    species: 'yeti',
    name: 'ICE YETI',
    primaryColor: '#f0f9ff',
    secondaryColor: '#38bdf8',
    eyeColor: '#0284c7',
    homeX: 0,
    homeZ: -280,
    patrolSpeed: 8.5,
    chaseSpeed: 18.5,
    scale: 1.45,
  },
  {
    zoneId: 'volcano',
    species: 'dragon',
    name: 'LAVA DRAGON',
    primaryColor: '#1f2937',
    secondaryColor: '#f97316',
    eyeColor: '#fde047',
    homeX: 0,
    homeZ: -400,
    patrolSpeed: 9.8,
    chaseSpeed: 20.5,
    scale: 1.42,
  },
  {
    zoneId: 'sky',
    species: 'griffin',
    name: 'SKY GRIFFIN',
    primaryColor: '#fef08a',
    secondaryColor: '#f8fafc',
    eyeColor: '#0ea5e9',
    homeX: 0,
    homeZ: -520,
    patrolSpeed: 10.6,
    chaseSpeed: 22.0,
    scale: 1.38,
  },
  {
    zoneId: 'alien',
    species: 'alien',
    name: 'ALIEN BEAST',
    primaryColor: '#7e22ce',
    secondaryColor: '#22d3ee',
    eyeColor: '#e879f9',
    homeX: 0,
    homeZ: -650,
    patrolSpeed: 11.5,
    chaseSpeed: 24.5,
    scale: 1.5,
  },
];

export const GUARDIAN_BY_ZONE: Record<string, GuardianDef> = Object.fromEntries(
  ZONE_GUARDIANS.map((g) => [g.zoneId, g]),
);

export const EGG_CATALOG: EggDef[] = [
  { id: 'jade_bamboo', name: 'Jade Bamboo', rarity: 'Common', price: 30, income: 6, weight: 42, primaryColor: '#65a30d', secondaryColor: '#ecfccb', accentColor: '#3f6212', style: 'jade_bamboo', metalness: 0.08, roughness: 0.55, zoneId: 'forest' },
  { id: 'mossy_golem', name: 'Mossy Golem', rarity: 'Common', price: 85, income: 18, weight: 34, primaryColor: '#b48a5a', secondaryColor: '#4ade80', accentColor: '#166534', style: 'mossy_golem', metalness: 0.05, roughness: 0.85, zoneId: 'forest' },
  { id: 'panda_mech', name: 'Panda Pipe', rarity: 'Uncommon', price: 220, income: 48, weight: 24, primaryColor: '#f8fafc', secondaryColor: '#27131a', accentColor: '#334155', style: 'panda_mech', metalness: 0.35, roughness: 0.35, zoneId: 'desert' },
  { id: 'frost_dino', name: 'Frost Dino', rarity: 'Uncommon', price: 540, income: 115, weight: 18, primaryColor: '#0284c7', secondaryColor: '#38bdf8', accentColor: '#e0f2fe', emissiveColor: '#0ea5e9', style: 'frost_dino', metalness: 0.25, roughness: 0.28, zoneId: 'ice' },
  { id: 'cloud_angel', name: 'Cloud Angel', rarity: 'Rare', price: 1300, income: 280, weight: 12.5, primaryColor: '#bae6fd', secondaryColor: '#ffffff', accentColor: '#7dd3fc', emissiveColor: '#bae6fd', style: 'cloud_angel', metalness: 0.12, roughness: 0.25, zoneId: 'sky' },
  { id: 'unicorn_crystal', name: 'Unicorn Crystal', rarity: 'Rare', price: 3100, income: 660, weight: 9.5, primaryColor: '#fbcfe8', secondaryColor: '#38bdf8', accentColor: '#fde047', emissiveColor: '#f472b6', style: 'unicorn_crystal', metalness: 0.45, roughness: 0.16, zoneId: 'sky' },
  { id: 'warden_stone', name: 'Warden Stone', rarity: 'Epic', price: 7500, income: 1600, weight: 6.4, primaryColor: '#64748b', secondaryColor: '#94a3b8', accentColor: '#e2e8f0', emissiveColor: '#475569', style: 'warden_stone', metalness: 0.25, roughness: 0.72, zoneId: 'ice' },
  { id: 'shadow_void', name: 'Shadow Void', rarity: 'Epic', price: 18500, income: 3900, weight: 4.5, primaryColor: '#1e1b2e', secondaryColor: '#f472b6', accentColor: '#fef08a', emissiveColor: '#e879f9', style: 'shadow_void', metalness: 0.65, roughness: 0.22, zoneId: 'alien' },
  { id: 'phoenix_flame', name: 'Phoenix Flame', rarity: 'Legendary', price: 46000, income: 10200, weight: 2.9, primaryColor: '#ef4444', secondaryColor: '#facc15', accentColor: '#f97316', emissiveColor: '#ea580c', style: 'phoenix_flame', metalness: 0.45, roughness: 0.2, zoneId: 'volcano' },
  { id: 'demon_bat', name: 'Demon Bat', rarity: 'Legendary', price: 115000, income: 26000, weight: 1.9, primaryColor: '#291518', secondaryColor: '#991b1b', accentColor: '#09090b', emissiveColor: '#dc2626', style: 'demon_bat', metalness: 0.35, roughness: 0.38, zoneId: 'volcano' },
  { id: 'lava_moth', name: 'Lava Moth', rarity: 'Mythic', price: 290000, income: 68000, weight: 1.05, primaryColor: '#f97316', secondaryColor: '#15803d', accentColor: '#fef08a', emissiveColor: '#f59e0b', style: 'lava_moth', metalness: 0.48, roughness: 0.22, zoneId: 'alien' },
  { id: 'golden_pharaoh', name: 'Golden Pharaoh', rarity: 'Mythic', price: 760000, income: 185000, weight: 0.65, primaryColor: '#d97706', secondaryColor: '#4ade80', accentColor: '#facc15', emissiveColor: '#eab308', style: 'golden_pharaoh', metalness: 0.88, roughness: 0.16, zoneId: 'desert' },
  { id: 'antler_core', name: 'Antler Core', rarity: 'Secret', price: 2200000, income: 550000, weight: 0.35, primaryColor: '#fdf2f8', secondaryColor: '#db2777', accentColor: '#5c2d16', emissiveColor: '#ec4899', style: 'antler_core', metalness: 0.55, roughness: 0.14, zoneId: 'alien' },
];

export const EGG_MAP: Record<string, EggDef> = Object.fromEntries(EGG_CATALOG.map((e) => [e.id, e]));

/** 36 iconic Pets spanning SS -> S -> A -> B -> C -> D inspired by Steal an Egg Pets Tier List! */
export interface PetDef {
  id: string;
  name: string;
  tier: PetTier;
  color: string;
  accent: string;
  multBonus: number; // additive multiplier bonus (e.g. 0.12 = +12%)
  hasWings?: boolean;
  hasHalo?: boolean;
}

export const PET_CATALOG: PetDef[] = [
  // D Tier
  { id: 'chicken', name: 'Chicken', tier: 'D', color: '#fef9c3', accent: '#f97316', multBonus: 0.08 },
  { id: 'frog', name: 'Frog', tier: 'D', color: '#4ade80', accent: '#166534', multBonus: 0.1 },
  { id: 'dog', name: 'Pup', tier: 'D', color: '#d97706', accent: '#78350f', multBonus: 0.12 },
  { id: 'cat', name: 'Kitty', tier: 'D', color: '#e2e8f0', accent: '#f472b6', multBonus: 0.12 },
  { id: 'duck', name: 'Duck', tier: 'D', color: '#facc15', accent: '#ea580c', multBonus: 0.14 },
  { id: 'llama', name: 'Llama', tier: 'D', color: '#f5f5f4', accent: '#a8a29e', multBonus: 0.15 },

  // C Tier
  { id: 'penguin', name: 'Penguin', tier: 'C', color: '#1e293b', accent: '#38bdf8', multBonus: 0.22 },
  { id: 'fox', name: 'Fox', tier: 'C', color: '#f97316', accent: '#fff7ed', multBonus: 0.24 },
  { id: 'panda', name: 'Panda', tier: 'C', color: '#f8fafc', accent: '#0f172a', multBonus: 0.26 },
  { id: 'turtle', name: 'Turtle', tier: 'C', color: '#15803d', accent: '#86efac', multBonus: 0.26 },
  { id: 'croc', name: 'Crocodile', tier: 'C', color: '#22c55e', accent: '#14532d', multBonus: 0.28 },
  { id: 'owl', name: 'Night Owl', tier: 'C', color: '#92400e', accent: '#fde68a', multBonus: 0.3 },

  // B Tier
  { id: 'tiger', name: 'Tiger', tier: 'B', color: '#fb923c', accent: '#1c1917', multBonus: 0.45 },
  { id: 'shark', name: 'Shark', tier: 'B', color: '#0284c7', accent: '#e0f2fe', multBonus: 0.48 },
  { id: 'mammoth', name: 'Mammoth', tier: 'B', color: '#78350f', accent: '#fef3c7', multBonus: 0.5 },
  { id: 'spider', name: 'Lava Spider', tier: 'B', color: '#1f2937', accent: '#ef4444', multBonus: 0.52 },
  { id: 'golem', name: 'Stone Golem', tier: 'B', color: '#64748b', accent: '#38bdf8', multBonus: 0.55 },
  { id: 'orca', name: 'Orca', tier: 'B', color: '#0f172a', accent: '#f8fafc', multBonus: 0.58 },

  // A Tier
  { id: 'red_panda', name: 'Red Panda', tier: 'A', color: '#dc2626', accent: '#fef3c7', multBonus: 0.85 },
  { id: 'cerberus', name: 'Cerberus', tier: 'A', color: '#7f1d1d', accent: '#fb923c', multBonus: 0.92 },
  { id: 'bat_king', name: 'Shadow Bat', tier: 'A', color: '#3b0764', accent: '#f472b6', multBonus: 0.95, hasWings: true },
  { id: 'moth_lord', name: 'Sacred Moth', tier: 'A', color: '#f59e0b', accent: '#fef08a', multBonus: 1.0, hasWings: true },
  { id: 'leviathan', name: 'Leviathan', tier: 'A', color: '#0e7490', accent: '#67e8f9', multBonus: 1.1 },
  { id: 'winged_lion', name: 'Winged Lion', tier: 'A', color: '#fde047', accent: '#f97316', multBonus: 1.15, hasWings: true },

  // S Tier
  { id: 'phoenix', name: 'Phoenix', tier: 'S', color: '#ef4444', accent: '#facc15', multBonus: 1.8, hasWings: true },
  { id: 'ice_dragon', name: 'Ice Dragon', tier: 'S', color: '#38bdf8', accent: '#e0f2fe', multBonus: 1.9, hasWings: true },
  { id: 'void_dragon', name: 'Void Dragon', tier: 'S', color: '#581c87', accent: '#e879f9', multBonus: 2.0, hasWings: true },
  { id: 'golden_rex', name: 'Golden T-Rex', tier: 'S', color: '#facc15', accent: '#b45309', multBonus: 2.2 },
  { id: 'storm_dragon', name: 'Storm Dragon', tier: 'S', color: '#1d4ed8', accent: '#67e8f9', multBonus: 2.4, hasWings: true },
  { id: 'grim_reaper', name: 'Void Reaper', tier: 'S', color: '#09090b', accent: '#c084fc', multBonus: 2.6, hasHalo: true },

  // SS Tier (Ultra Rare!)
  { id: 'world_burner', name: 'World Burner', tier: 'SS', color: '#b91c1c', accent: '#fde047', multBonus: 4.5, hasWings: true, hasHalo: true },
  { id: 'archangel', name: 'Archangel', tier: 'SS', color: '#ffffff', accent: '#facc15', multBonus: 5.0, hasWings: true, hasHalo: true },
  { id: 'celestial', name: 'Galaxy Unicorn', tier: 'SS', color: '#f472b6', accent: '#22d3ee', multBonus: 5.5, hasWings: true, hasHalo: true },
  { id: 'alien_lord', name: 'Alien Overlord', tier: 'SS', color: '#22d3ee', accent: '#a855f7', multBonus: 6.5, hasWings: true, hasHalo: true },
  { id: 'mythic_stag', name: 'Mythic Stag', tier: 'SS', color: '#fdf2f8', accent: '#f43f5e', multBonus: 7.5, hasHalo: true },
  { id: 'prism_god', name: 'Prism Phoenix', tier: 'SS', color: '#ff7eb6', accent: '#7afcff', multBonus: 9.0, hasWings: true, hasHalo: true },
];

export const PET_MAP: Record<string, PetDef> = Object.fromEntries(PET_CATALOG.map((p) => [p.id, p]));

export function rollPetFromEgg(eggDef: EggDef): PetDef {
  const tierMap: Record<Rarity, PetTier[]> = {
    Common: ['D', 'D', 'D', 'C'],
    Uncommon: ['D', 'C', 'C', 'B'],
    Rare: ['C', 'B', 'B', 'A'],
    Epic: ['B', 'A', 'A', 'S'],
    Legendary: ['A', 'S', 'S', 'SS'],
    Mythic: ['S', 'S', 'SS'],
    Secret: ['SS'],
  };
  const choices = tierMap[eggDef.rarity];
  const tier = choices[Math.floor(Math.random() * choices.length)];
  const pool = PET_CATALOG.filter((p) => p.tier === tier);
  return pool[Math.floor(Math.random() * pool.length)] ?? PET_CATALOG[0];
}

/** Trail Shop Catalog (Speed Trails streaming behind your character!) */
export interface TrailDef {
  id: string;
  name: string;
  color: string;
  secondaryColor: string;
  cost: number;
  speedBonus: number;
  cashBonus: number; // e.g. 0.25 = +25%
}

export const TRAIL_CATALOG: TrailDef[] = [
  { id: 'breeze', name: 'Sky Breeze', color: '#38bdf8', secondaryColor: '#e0f2fe', cost: 150, speedBonus: 2.0, cashBonus: 0.1 },
  { id: 'emerald', name: 'Emerald Dash', color: '#4ade80', secondaryColor: '#bbf7d0', cost: 650, speedBonus: 3.5, cashBonus: 0.25 },
  { id: 'flame', name: 'Solar Flame', color: '#f97316', secondaryColor: '#fef08a', cost: 2400, speedBonus: 5.0, cashBonus: 0.45 },
  { id: 'frost', name: 'Cryo Shard', color: '#22d3ee', secondaryColor: '#ffffff', cost: 8500, speedBonus: 6.5, cashBonus: 0.7 },
  { id: 'cyber', name: 'Cyber Neon', color: '#e879f9', secondaryColor: '#38bdf8', cost: 28000, speedBonus: 8.5, cashBonus: 1.0 },
  { id: 'rainbow', name: 'Rainbow Prism', color: '#fb7185', secondaryColor: '#facc15', cost: 95000, speedBonus: 11.0, cashBonus: 1.6 },
  { id: 'alien', name: 'Alien Warp', color: '#a855f7', secondaryColor: '#22d3ee', cost: 320000, speedBonus: 14.5, cashBonus: 2.5 },
];

export const TRAIL_MAP: Record<string, TrailDef> = Object.fromEntries(TRAIL_CATALOG.map((t) => [t.id, t]));

export interface PenLevelDef {
  level: number;
  slots: number;
  incomeBonus: number;
  cost: number;
}

export const PEN_LEVELS: PenLevelDef[] = [
  { level: 1, slots: 4, incomeBonus: 1.0, cost: 0 },
  { level: 2, slots: 6, incomeBonus: 1.3, cost: 250 },
  { level: 3, slots: 8, incomeBonus: 1.7, cost: 1800 },
  { level: 4, slots: 10, incomeBonus: 2.3, cost: 12000 },
  { level: 5, slots: 12, incomeBonus: 3.4, cost: 85000 },
];

export interface TreadmillLevelDef {
  level: number;
  name: string;
  speedPerTick: number;
  tickInterval: number;
  beltSpeed: number;
  screenColor: string;
  cost: number;
}

export const TREADMILL_LEVELS: TreadmillLevelDef[] = [
  { level: 1, name: 'Starter', speedPerTick: 5, tickInterval: 0.38, beltSpeed: 2.6, screenColor: '#22d3ee', cost: 0 },
  { level: 2, name: 'Turbo', speedPerTick: 14, tickInterval: 0.34, beltSpeed: 3.6, screenColor: '#4ade80', cost: 200 },
  { level: 3, name: 'Hyper', speedPerTick: 32, tickInterval: 0.3, beltSpeed: 4.8, screenColor: '#facc15', cost: 950 },
  { level: 4, name: 'Cyber', speedPerTick: 75, tickInterval: 0.27, beltSpeed: 6.0, screenColor: '#e879f9', cost: 3800 },
  { level: 5, name: 'Solar', speedPerTick: 165, tickInterval: 0.24, beltSpeed: 7.4, screenColor: '#f97316', cost: 15000 },
  { level: 6, name: 'Quantum', speedPerTick: 360, tickInterval: 0.21, beltSpeed: 8.8, screenColor: '#38bdf8', cost: 62000 },
  { level: 7, name: 'Galaxy', speedPerTick: 820, tickInterval: 0.18, beltSpeed: 10.4, screenColor: '#a855f7', cost: 240000 },
  { level: 8, name: 'Alien Warp', speedPerTick: 2000, tickInterval: 0.15, beltSpeed: 12.2, screenColor: '#fb7185', cost: 950000 },
];

export const MAX_PEDESTALS = 12;

export interface UpgradeDef {
  id: 'speed' | 'bat' | 'shield' | 'luck' | 'income';
  name: string;
  desc: string;
  baseCost: number;
  costMult: number;
  maxLevel: number;
  accent: string;
}

export const UPGRADE_DEFS: UpgradeDef[] = [
  { id: 'speed', name: 'Turbo Boots', desc: '+14% run speed per level for fast steals', baseCost: 120, costMult: 1.85, maxLevel: 8, accent: '#38bdf8' },
  { id: 'bat', name: 'Mega Slap Bat', desc: 'Stronger knockback & wider hit reach', baseCost: 180, costMult: 1.9, maxLevel: 8, accent: '#fb7185' },
  { id: 'shield', name: 'Titan Shield', desc: '+8s base lock duration & faster cooldown', baseCost: 220, costMult: 1.9, maxLevel: 6, accent: '#22d3ee' },
  { id: 'luck', name: 'Lucky Clover', desc: 'Boosts Mythic & Secret egg spawns', baseCost: 350, costMult: 2.15, maxLevel: 7, accent: '#4ade80' },
  { id: 'income', name: 'Cash Magnet', desc: '+25% passive $/sec from every placed egg', baseCost: 280, costMult: 2.0, maxLevel: 8, accent: '#facc15' },
];

export function getUpgradeCost(def: UpgradeDef, currentLevel: number): number {
  return Math.round(def.baseCost * Math.pow(def.costMult, currentLevel));
}

export interface RivalProfile {
  id: string;
  name: string;
  shirtColor: string;
  pantsColor: string;
  accentColor: string;
  hairColor: string;
  plotCenter: [number, number];
  facing: number;
  skill: number;
}

export const SAFE_ZONE_Z = 10.5;

export const RIVAL_PROFILES: RivalProfile[] = [
  { id: 'blaze', name: 'BLAZE', shirtColor: '#ef4444', pantsColor: '#1e293b', accentColor: '#fb923c', hairColor: '#451a03', plotCenter: [-33, 24], facing: Math.PI, skill: 0.78 },
  { id: 'vex', name: 'VEX', shirtColor: '#a855f7', pantsColor: '#1e1b4b', accentColor: '#e879f9', hairColor: '#3b0764', plotCenter: [-16.5, 24], facing: Math.PI, skill: 0.85 },
  { id: 'nova', name: 'NOVA', shirtColor: '#3b82f6', pantsColor: '#0f172a', accentColor: '#38bdf8', hairColor: '#1e3a8a', plotCenter: [16.5, 24], facing: Math.PI, skill: 0.92 },
  { id: 'kai', name: 'KAI', shirtColor: '#f59e0b', pantsColor: '#1c1917', accentColor: '#fef08a', hairColor: '#09090b', plotCenter: [33, 24], facing: Math.PI, skill: 0.88 },
];

export const PLAYER_PLOT_CENTER: [number, number] = [0, 24];
export const PLOT_HALF_W = 7.2;
export const PLOT_HALF_D = 5.8;
export const CARPET_LENGTH = 68;
export const CARPET_WIDTH = 5.4;
export const CARPET_Z = 2;

export function getRebirthCost(rebirths: number): number {
  return Math.round(15000 * Math.pow(3.6, rebirths));
}

export function formatMoney(n: number): string {
  if (!Number.isFinite(n)) return '$0';
  const abs = Math.abs(n);
  if (abs >= 1_000_000_000_000) return `$${(n / 1_000_000_000_000).toFixed(2)}T`;
  if (abs >= 1_000_000_000) return `$${(n / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (abs >= 10_000) return `$${(n / 1_000).toFixed(1)}K`;
  return `$${Math.floor(n).toLocaleString()}`;
}

export function pickWeightedEgg(luckLevel: number, eventBoost = 1): EggDef {
  const effectiveLuck = luckLevel + (eventBoost > 1 ? 5 : 0);
  const weights = EGG_CATALOG.map((e) => {
    const mult =
      e.rarity === 'Common'
        ? 1
        : e.rarity === 'Uncommon'
          ? 1 + effectiveLuck * 0.16
          : e.rarity === 'Rare'
            ? 1 + effectiveLuck * 0.45
            : e.rarity === 'Epic'
              ? 1 + effectiveLuck * 0.72
              : e.rarity === 'Legendary'
                ? 1 + effectiveLuck * 1.1
                : e.rarity === 'Mythic'
                  ? 1 + effectiveLuck * 1.65
                  : 1 + effectiveLuck * 2.4;
    return e.weight * mult * (e.rarity === 'Secret' || e.rarity === 'Mythic' ? eventBoost : 1);
  });
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < EGG_CATALOG.length; i++) {
    r -= weights[i];
    if (r <= 0) return EGG_CATALOG[i];
  }
  return EGG_CATALOG[0];
}

export function getFuseResult(eggIds: string[]): EggDef {
  const indices = eggIds.map((id) => Math.max(0, EGG_CATALOG.findIndex((e) => e.id === id)));
  const avg = indices.reduce((a, b) => a + b, 0) / Math.max(1, indices.length);
  const target = Math.min(EGG_CATALOG.length - 1, Math.round(avg + 1.6 + Math.random() * 0.8));
  return EGG_CATALOG[target];
}
