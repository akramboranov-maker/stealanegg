export type GameScreen = 'MENU' | 'PLAYING' | 'PAUSED' | 'BUSTED' | 'WASTED';

export type OverlayType =
  | null
  | 'MAP'
  | 'INVENTORY'
  | 'MISSIONS'
  | 'CHARACTER'
  | 'VEHICLES'
  | 'SHOP'
  | 'GARAGE'
  | 'ATM'
  | 'VENDING'
  | 'REAL_ESTATE'
  | 'FISHING'
  | 'SETTINGS'
  | 'SAVE_LOAD'
  | 'ACHIEVEMENTS'
  | 'STATS'
  | 'PHONE';

export type WeatherType = 'sunny' | 'cloudy' | 'rainy' | 'thunderstorm' | 'fog';
export type SeasonType = 'spring' | 'summer' | 'autumn' | 'winter';
export type DistrictId =
  | 'downtown'
  | 'suburbs'
  | 'industrial'
  | 'beach'
  | 'mountains'
  | 'countryside'
  | 'airport'
  | 'harbor'
  | 'highway';

export type TileType =
  | 'grass'
  | 'road'
  | 'highway'
  | 'sidewalk'
  | 'water'
  | 'deep_water'
  | 'sand'
  | 'dirt'
  | 'concrete'
  | 'plaza'
  | 'rail'
  | 'runway'
  | 'mountain'
  | 'snow'
  | 'wood_pier';

export type BuildingCategory =
  | 'house'
  | 'apartment'
  | 'mall'
  | 'restaurant'
  | 'hospital'
  | 'police'
  | 'bank'
  | 'garage'
  | 'clothing'
  | 'supermarket'
  | 'nightclub'
  | 'office'
  | 'skyscraper'
  | 'warehouse'
  | 'hangar'
  | 'tower'
  | 'dealership'
  | 'lighthouse';

export type VehicleClass =
  | 'sports'
  | 'supercar'
  | 'muscle'
  | 'suv'
  | 'pickup'
  | 'motorcycle'
  | 'bicycle'
  | 'police'
  | 'ambulance'
  | 'firetruck'
  | 'bus'
  | 'truck'
  | 'train'
  | 'helicopter'
  | 'airplane'
  | 'boat'
  | 'sedan'
  | 'taxi';

export interface CharacterAppearance {
  presetId: string;
  name: string;
  skin: string;
  hair: string;
  hairStyle: 'short' | 'fade' | 'long' | 'mohawk' | 'buzz' | 'ponytail' | 'afro';
  shirt: string;
  pants: string;
  shoes: string;
  accessory: 'none' | 'sunglasses' | 'cap' | 'beanie' | 'bandana' | 'chain' | 'headphones';
  bio?: string;
  speedBonus?: number;
  healthBonus?: number;
  drivingBonus?: number;
}

export interface VehicleSpec {
  id: string;
  name: string;
  vClass: VehicleClass;
  width: number;
  height: number;
  maxSpeed: number;
  accel: number;
  brake: number;
  turnRate: number;
  maxHealth: number;
  price: number;
  defaultColors: string[];
  domain: 'land' | 'air' | 'water' | 'rail';
  seats: number;
  description: string;
}

export interface VehicleEntity {
  uid: string;
  specId: string;
  x: number;
  y: number;
  angle: number;
  speed: number;
  vx: number;
  vy: number;
  steerAngle: number;
  color: string;
  health: number;
  maxHealth: number;
  altitude: number; // for heli/airplane
  lightsOn: boolean;
  sirenOn: boolean;
  braking: boolean;
  owned: boolean;
  driver: 'none' | 'player' | 'traffic' | 'police';
  trafficAxis?: 'h' | 'v';
  trafficDir?: 1 | -1;
  targetLane?: number;
  smokeTimer: number;
  locked?: boolean;
  upgradeLevel: number; // 0..3
  trainProgress?: number; // 0..1 along rail loop
  carIndex?: number;
}

export interface Building {
  id: string;
  name: string;
  category: BuildingCategory;
  district: DistrictId;
  x: number;
  y: number;
  w: number;
  h: number;
  height: number; // visual roof elevation
  roofColor: string;
  wallColor: string;
  accentColor: string;
  enterable: boolean;
  doorX: number;
  doorY: number;
  signText?: string;
  neonColor?: string;
  price?: number; // for purchasable apartments
  owned?: boolean;
  floors?: number;
}

export interface InteriorProp {
  x: number;
  y: number;
  w: number;
  h: number;
  kind:
    | 'counter'
    | 'table'
    | 'chair'
    | 'bed'
    | 'sofa'
    | 'shelf'
    | 'rack'
    | 'plant'
    | 'atm'
    | 'vending'
    | 'desk'
    | 'bar'
    | 'dancefloor'
    | 'elevator'
    | 'vault'
    | 'carlift'
    | 'bed_hospital'
    | 'rug'
    | 'tv'
    | 'computer';
  color: string;
  solid: boolean;
  interact?: 'shop' | 'atm' | 'vending' | 'elevator' | 'heal' | 'garage' | 'rest' | 'wardrobe' | 'mission' | 'dance' | 'vault';
  label?: string;
}

export interface InteriorScene {
  buildingId: string;
  category: BuildingCategory;
  name: string;
  floor: number;
  maxFloors: number;
  w: number;
  h: number;
  floorColor: string;
  floorPattern: 'wood' | 'tile' | 'marble' | 'concrete' | 'carpet' | 'neon';
  wallColor: string;
  exitX: number;
  exitY: number;
  props: InteriorProp[];
  npcs: NPC[];
}

export interface WorldProp {
  id: string;
  kind: 'tree' | 'palm' | 'pine' | 'lamp' | 'hydrant' | 'crate' | 'trash' | 'bench' | 'cone' | 'barrel' | 'bush' | 'billboard' | 'pier_post' | 'rock' | 'atm_outdoor' | 'vending_outdoor' | 'fishing_spot';
  x: number;
  y: number;
  radius: number;
  destructible: boolean;
  health: number;
  destroyed: boolean;
  variant: number;
  label?: string;
}

export interface TrafficLight {
  id: string;
  x: number;
  y: number;
  phase: number; // offset
}

export interface NPC {
  id: string;
  name: string;
  x: number;
  y: number;
  angle: number;
  vx: number;
  vy: number;
  skin: string;
  hair: string;
  shirt: string;
  pants: string;
  hairStyle: number;
  hatColor: string | null;
  role: 'citizen' | 'police' | 'shopkeeper' | 'medic' | 'guard' | 'tourist' | 'worker' | 'gang' | 'vip';
  state: 'walk' | 'idle' | 'flee' | 'chase' | 'talk' | 'shop';
  walkTimer: number;
  animTime: number;
  health: number;
  maxHealth: number;
  speech?: string;
  speechTimer: number;
  attackCooldown: number;
  homeBuildingId?: string;
  aggro?: boolean;
  isEnemy?: boolean;
}

export interface WeaponDef {
  id: string;
  slot: number;
  name: string;
  kind: 'melee' | 'projectile';
  damage: number;
  range: number;
  cooldown: number;
  speed?: number;
  color: string;
  ammoCost: number;
  description: string;
}

export interface Projectile {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  owner: 'player' | 'enemy' | 'police';
  color: string;
  life: number;
  radius: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity?: number;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface Collectible {
  id: string;
  kind: 'star' | 'briefcase' | 'vinyl' | 'trophy';
  x: number;
  y: number;
  district: DistrictId;
  value: number;
  collected: boolean;
  label: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: 'food' | 'clothing' | 'equipment' | 'collectible' | 'vehicle_key' | 'mission' | 'misc';
  quantity: number;
  description: string;
  price?: number;
  healAmount?: number;
  staminaAmount?: number;
  armorAmount?: number;
  color?: string;
  equipped?: boolean;
}

export type MissionCategory =
  | 'story'
  | 'side'
  | 'driving'
  | 'delivery'
  | 'racing'
  | 'exploration'
  | 'social'
  | 'challenge'
  | 'secret';

export type ObjectiveType =
  | 'goto'
  | 'collect'
  | 'deliver'
  | 'race'
  | 'defeat'
  | 'talk'
  | 'escape_police'
  | 'drive_vehicle'
  | 'fish'
  | 'enter_building';

export interface MissionObjective {
  type: ObjectiveType;
  label: string;
  x?: number;
  y?: number;
  radius?: number;
  count?: number;
  current?: number;
  checkpoints?: { x: number; y: number }[];
  vehicleClass?: VehicleClass;
  buildingCategory?: BuildingCategory;
  targetName?: string;
}

export interface CutsceneLine {
  speaker: string;
  role: string;
  text: string;
  color: string;
  skin: string;
  hair: string;
}

export interface MissionDef {
  id: string;
  num: number;
  title: string;
  category: MissionCategory;
  description: string;
  district: DistrictId;
  startX: number;
  startY: number;
  rewardCash: number;
  rewardXp: number;
  rewardItem?: string;
  wantedTrigger?: number;
  timeLimit?: number;
  objectives: MissionObjective[];
  cutscene?: CutsceneLine[];
  unlocksAfter?: string;
}

export interface RadioStation {
  id: string;
  name: string;
  genre: string;
  bpm: number;
  notes: number[];
  bass: number[];
  color: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  health: number;
  maxHealth: number;
  stamina: number;
  maxStamina: number;
  armor: number;
  maxArmor: number;
  money: number;
  bank: number;
  xp: number;
  level: number;
  wanted: number; // 0..5
  wantedTimer: number; // countdown when unseen
  wantedPoints: number;
  z: number; // jump altitude
  vz: number;
  crouching: boolean;
  sprinting: boolean;
  swimming: boolean;
  moving: boolean;
  animTime: number;
  attackTimer: number;
  selectedWeapon: number; // 0..4
  ammo: number;
  inVehicleUid: string | null;
  interiorId: string | null;
  interiorFloor: number;
  appearance: CharacterAppearance;
  invulnerableTimer: number;
}

export interface ControlsConfig {
  up: string;
  down: string;
  left: string;
  right: string;
  sprint: string;
  jump: string;
  crouch: string;
  interact: string;
  exit: string;
  map: string;
  inventory: string;
  character: string;
  pause: string;
  radio: string;
  horn: string;
}

export interface GameSettings {
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  autoWeather: boolean;
  dayCycleSpeed: number; // 1 = normal
  trafficDensity: 'low' | 'medium' | 'high';
  showMinimap: boolean;
  showFps: boolean;
  pixelScale: number; // 1, 1.25, 1.5
  controls: ControlsConfig;
}

export interface GameStats {
  missionsCompleted: number;
  distanceDriven: number;
  distanceWalked: number;
  vehiclesDriven: string[];
  buildingsVisited: string[];
  collectiblesFound: number;
  fishCaught: number;
  propsDestroyed: number;
  moneyEarned: number;
  highestWanted: number;
  playTimeSeconds: number;
  enemiesDefeated: number;
  racesWon: number;
  bestScore: number;
}

export interface LeaderboardEntry {
  name: string;
  score: number;
  missions: number;
  cash: number;
  date: string;
}

export interface SaveSlotMeta {
  slot: number;
  exists: boolean;
  name?: string;
  money?: number;
  missionsCompleted?: number;
  district?: DistrictId;
  timestamp?: string;
  playTime?: number;
}

export interface WorldEvent {
  id: string;
  title: string;
  description: string;
  x: number;
  y: number;
  reward: number;
  timer: number;
  kind: 'cash_drop' | 'car_chase' | 'street_race' | 'crate_bonus';
}

export interface HudSnapshot {
  screen: GameScreen;
  mode: 'story' | 'freeroam';
  player: {
    x: number;
    y: number;
    health: number;
    maxHealth: number;
    stamina: number;
    maxStamina: number;
    armor: number;
    maxArmor: number;
    money: number;
    bank: number;
    xp: number;
    level: number;
    wanted: number;
    wantedEscaping: boolean;
    wantedProgress: number;
    selectedWeapon: number;
    ammo: number;
    swimming: boolean;
    crouching: boolean;
    interiorName: string | null;
    interiorFloor: number;
    appearance: CharacterAppearance;
  };
  district: DistrictId;
  districtName: string;
  timeOfDay: number; // 0..24
  dayCount: number;
  weather: WeatherType;
  season: SeasonType;
  vehicle: {
    uid: string;
    name: string;
    vClass: VehicleClass;
    speedKmh: number;
    health: number;
    maxHealth: number;
    color: string;
    lightsOn: boolean;
    sirenOn: boolean;
    altitude: number;
    domain: string;
    upgradeLevel: number;
  } | null;
  radioStation: RadioStation;
  activeMission: {
    id: string;
    num: number;
    title: string;
    category: MissionCategory;
    objectiveText: string;
    progress: number;
    target: number;
    rewardCash: number;
    timeLeft: number | null;
    targetX?: number;
    targetY?: number;
  } | null;
  cutscene: {
    missionTitle: string;
    line: CutsceneLine;
    index: number;
    total: number;
  } | null;
  prompt: {
    key: string;
    text: string;
    action?: string;
  } | null;
  toast: {
    text: string;
    kind: 'info' | 'success' | 'warning' | 'money' | 'mission';
    id: number;
  } | null;
  worldEvent: WorldEvent | null;
  fps: number;
  completedMissionIds: string[];
  ownedVehicleIds: string[];
  ownedBuildingIds: string[];
  inventory: InventoryItem[];
  collectiblesFound: number;
  collectiblesTotal: number;
  unlockedAchievements: string[];
  stats: GameStats;
  waypoint: { x: number; y: number; label: string } | null;
  activeShopContext: { buildingId: string; name: string; category: BuildingCategory } | null;
}

export interface MinimapData {
  playerX: number;
  playerY: number;
  playerAngle: number;
  buildings: { x: number; y: number; w: number; h: number; category: BuildingCategory; enterable: boolean }[];
  vehicles: { x: number; y: number; isPolice: boolean; isOwned: boolean }[];
  npcs: { x: number; y: number; isPolice: boolean; isEnemy: boolean }[];
  missionTarget: { x: number; y: number } | null;
  waypoint: { x: number; y: number } | null;
  worldEvent: { x: number; y: number } | null;
}
