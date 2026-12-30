import { AudioEngine } from './audio';
import {
  ACHIEVEMENTS,
  CHARACTER_PRESETS,
  DEFAULT_SETTINGS,
  DISTRICT_NAMES,
  MAP_TILES,
  RADIO_STATIONS,
  TILE_SIZE,
  WEAPONS,
  WORLD_SIZE,
} from './constants';
import { STARTER_INVENTORY, ShopCatalogItem } from './items';
import { createMissions } from './missions';
import { ExplosionFx, renderGame, SkidMark } from './renderer';
import {
  Building,
  BuildingCategory,
  CharacterAppearance,
  CutsceneLine,
  FloatingText,
  GameScreen,
  GameSettings,
  GameStats,
  HudSnapshot,
  InteriorScene,
  InventoryItem,
  LeaderboardEntry,
  MinimapData,
  MissionDef,
  NPC,
  OverlayType,
  Particle,
  PlayerState,
  Projectile,
  SaveSlotMeta,
  SeasonType,
  VehicleEntity,
  WeatherType,
  WorldEvent,
} from './types';
import { VEHICLE_MAP } from './vehicles';
import {
  buildInteriorScene,
  createNPC,
  generateWorld,
  getDistrictAt,
  ROAD_XS,
  ROAD_YS,
  sampleRailLoop,
  WorldData,
} from './worldGen';

const SAVE_KEY_PREFIX = 'gta5_pixel_world_slot_';
const LEADERBOARD_KEY = 'gta5_pixel_world_leaderboard';
const SETTINGS_KEY = 'gta5_pixel_world_settings';

interface SavedState {
  player: PlayerState;
  timeOfDay: number;
  dayCount: number;
  weather: WeatherType;
  season: SeasonType;
  completedMissionIds: string[];
  ownedVehicleIds: string[];
  ownedBuildingIds: string[];
  collectedIds: string[];
  inventory: InventoryItem[];
  unlockedAchievements: string[];
  stats: GameStats;
  mode: 'story' | 'freeroam';
  timestamp: string;
}

const NPC_CHAT = [
  'Sunny day in Los Pixelos!',
  'Watch the traffic on 5th.',
  'Heard Club Mirage is packed tonight.',
  'Nice ride, friend!',
  'Careful near Eastgate after dark.',
  'I love Vespucci Pier.',
  'Best burgers are downtown!',
  'Did the train just pass?',
];

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private audio = new AudioEngine();
  private world: WorldData;
  public missions: MissionDef[];

  private screen: GameScreen = 'MENU';
  private mode: 'story' | 'freeroam' = 'story';
  private overlay: OverlayType = null;

  private player: PlayerState;
  private vehicles: VehicleEntity[] = [];
  private npcs: NPC[] = [];
  private projectiles: Projectile[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private skidMarks: SkidMark[] = [];
  private explosions: ExplosionFx[] = [];
  private interior: InteriorScene | null = null;
  private exteriorReturnPos = { x: 0, y: 0 };

  private inventory: InventoryItem[] = [];
  private completedMissionIds: string[] = [];
  private ownedVehicleIds: string[] = ['sports_comet'];
  private ownedBuildingIds: string[] = [];
  private unlockedAchievements: string[] = [];

  private activeMission: MissionDef | null = null;
  private missionObjIndex = 0;
  private missionCheckpointIndex = 0;
  private missionTimer: number | null = null;
  private activeCutscene: { mission: MissionDef; lines: CutsceneLine[]; index: number; onComplete: () => void } | null = null;

  private activeShopContext: { buildingId: string; name: string; category: BuildingCategory } | null = null;

  private timeOfDay = 19.2;
  private dayCount = 1;
  private weather: WeatherType = 'sunny';
  private weatherTimer = 90;
  private season: SeasonType = 'summer';
  private lightningFlash = 0;
  private lightPhase = 0;
  private globalTime = 0;

  private cameraX = 0;
  private cameraY = 0;
  private zoom = 1.18;
  private screenShake = 0;

  private radioIndex = 1; // West Coast 104.5 default
  private settings: GameSettings = { ...DEFAULT_SETTINGS };
  private stats: GameStats = this.emptyStats();
  private waypoint: { x: number; y: number; label: string } | null = null;
  private worldEvent: WorldEvent | null = null;
  private worldEventTimer = 25;

  private prompt: { key: string; text: string; action?: string } | null = null;
  private toast: { text: string; kind: 'info' | 'success' | 'warning' | 'money' | 'mission'; id: number } | null = null;
  private toastTimer = 0;
  private toastSeq = 1;

  private keys = new Set<string>();
  private mouseX = 0;
  private mouseY = 0;
  private mouseDown = false;
  private footstepTimer = 0;
  private autoSaveTimer = 35;

  private rafId: number | null = null;
  private lastTs = 0;
  private fps = 60;
  private fpsAccum = 0;
  private fpsFrames = 0;
  private hudEmitTimer = 0;

  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onOverlayRequest: (overlay: OverlayType) => void;

  constructor(
    canvas: HTMLCanvasElement,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    onOverlayRequest: (overlay: OverlayType) => void
  ) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.onHudUpdate = onHudUpdate;
    this.onOverlayRequest = onOverlayRequest;

    this.loadSettings();
    this.world = generateWorld();
    this.missions = createMissions(this.world.keyLocations);
    this.vehicles = this.world.initialVehicles.map((v) => ({ ...v }));
    this.npcs = this.world.initialNpcs.map((n) => ({ ...n }));
    this.inventory = STARTER_INVENTORY.map((i) => ({ ...i }));
    this.player = this.createDefaultPlayer(CHARACTER_PRESETS[0]);
    this.cameraX = this.player.x;
    this.cameraY = this.player.y;

    this.bindEvents();
    this.resize();
    this.emitHud();
    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private emptyStats(): GameStats {
    return {
      missionsCompleted: 0,
      distanceDriven: 0,
      distanceWalked: 0,
      vehiclesDriven: [],
      buildingsVisited: [],
      collectiblesFound: 0,
      fishCaught: 0,
      propsDestroyed: 0,
      moneyEarned: 0,
      highestWanted: 0,
      playTimeSeconds: 0,
      enemiesDefeated: 0,
      racesWon: 0,
      bestScore: 0,
    };
  }

  private createDefaultPlayer(appearance: CharacterAppearance): PlayerState {
    const maxHp = Math.round(100 * (appearance.healthBonus ?? 1));
    return {
      x: this.world.spawnX,
      y: this.world.spawnY,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      health: maxHp,
      maxHealth: maxHp,
      stamina: 100,
      maxStamina: 100,
      armor: 25,
      maxArmor: 100,
      money: 2500,
      bank: 5000,
      xp: 0,
      level: 1,
      wanted: 0,
      wantedTimer: 0,
      wantedPoints: 0,
      z: 0,
      vz: 0,
      crouching: false,
      sprinting: false,
      swimming: false,
      moving: false,
      animTime: 0,
      attackTimer: 0,
      selectedWeapon: 0,
      ammo: 60,
      inVehicleUid: null,
      interiorId: null,
      interiorFloor: 1,
      appearance: { ...appearance },
      invulnerableTimer: 0,
    };
  }

  private bindEvents() {
    window.addEventListener('resize', this.resize);
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    this.canvas.addEventListener('mousemove', this.handleMouseMove);
    this.canvas.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mouseup', this.handleMouseUp);
    this.canvas.addEventListener('wheel', this.handleWheel, { passive: false });
  }

  public destroy() {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.canvas.removeEventListener('mousemove', this.handleMouseMove);
    this.canvas.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('mouseup', this.handleMouseUp);
    this.canvas.removeEventListener('wheel', this.handleWheel);
  }

  private resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  private handleMouseMove = (e: MouseEvent) => {
    const rect = this.canvas.getBoundingClientRect();
    this.mouseX = e.clientX - rect.left;
    this.mouseY = e.clientY - rect.top;
  };

  private handleMouseDown = (e: MouseEvent) => {
    this.audio.unlock();
    if (e.button === 0) {
      this.mouseDown = true;
      if (this.screen === 'PLAYING' && !this.overlay && !this.activeCutscene) {
        this.performAttack();
      }
    }
  };

  private handleMouseUp = () => {
    this.mouseDown = false;
  };

  private handleWheel = (e: WheelEvent) => {
    if (this.screen !== 'PLAYING' || this.overlay) return;
    e.preventDefault();
    this.zoom = Math.max(0.65, Math.min(1.65, this.zoom - Math.sign(e.deltaY) * 0.08));
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    this.audio.unlock();
    const c = this.settings.controls;
    if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      if (this.screen === 'PLAYING' || this.activeCutscene) e.preventDefault();
    }

    if (this.activeCutscene && (e.code === 'Space' || e.code === 'Enter' || e.code === c.interact)) {
      this.advanceCutscene();
      return;
    }

    if (this.screen === 'PLAYING') {
      if (e.code === c.pause) {
        if (this.overlay) {
          this.setOverlay(null);
        } else {
          this.screen = 'PAUSED';
          this.emitHud();
        }
        return;
      }
      if (e.code === c.map) {
        this.onOverlayRequest(this.overlay === 'MAP' ? null : 'MAP');
        return;
      }
      if (e.code === c.inventory) {
        this.onOverlayRequest(this.overlay === 'INVENTORY' ? null : 'INVENTORY');
        return;
      }
      if (e.code === c.character) {
        this.onOverlayRequest(this.overlay === 'CHARACTER' ? null : 'CHARACTER');
        return;
      }

      if (!this.overlay) {
        if (e.code === c.interact) this.handleInteract();
        if (e.code === c.exit) this.exitVehicleOrInterior();
        if (e.code === c.radio) this.cycleRadio();
        if (e.code === c.horn) this.honkHorn();
        if (e.code === 'Digit1') this.selectWeapon(0);
        if (e.code === 'Digit2') this.selectWeapon(1);
        if (e.code === 'Digit3') this.selectWeapon(2);
        if (e.code === 'Digit4') this.selectWeapon(3);
        if (e.code === 'Digit5') this.selectWeapon(4);
        if (e.code === 'KeyL') this.toggleLights();
        if (e.code === 'KeyG' && this.player.inVehicleUid) this.toggleSiren();
        if (e.code === 'KeyJ') this.onOverlayRequest('MISSIONS');
        if (e.code === 'KeyP') {
          this.onOverlayRequest(this.overlay === 'PHONE' ? null : 'PHONE');
          return;
        }
        if (e.code === 'KeyQ') this.triggerChaosBlast();
        if (e.code === 'KeyB') this.spawnBodyguard();
        if (e.code === c.jump && !this.player.inVehicleUid && this.player.z <= 0.1 && !this.player.swimming) {
          this.player.vz = 190;
        }
      }
      if (e.code === 'KeyP' && this.overlay === 'PHONE') {
        this.onOverlayRequest(null);
        return;
      }
    } else if (this.screen === 'PAUSED' && e.code === c.pause) {
      this.screen = 'PLAYING';
      this.emitHud();
    }

    this.keys.add(e.code);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  // ==================== PUBLIC API FOR REACT UI ====================

  public getWorldData(): WorldData {
    return this.world;
  }

  public getSettings(): GameSettings {
    return this.settings;
  }

  public updateSettings(patch: Partial<GameSettings>) {
    this.settings = { ...this.settings, ...patch };
    if (patch.controls) {
      this.settings.controls = { ...this.settings.controls, ...patch.controls };
    }
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch {
      // ignore
    }
    this.emitHud();
  }

  private loadSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        this.settings = { ...DEFAULT_SETTINGS, ...parsed, controls: { ...DEFAULT_SETTINGS.controls, ...(parsed.controls || {}) } };
      }
    } catch {
      // ignore
    }
  }

  public setOverlay(ov: OverlayType) {
    this.overlay = ov;
    this.keys.clear();
    this.mouseDown = false;
    this.emitHud();
  }

  public startGame(mode: 'story' | 'freeroam', appearance?: CharacterAppearance) {
    this.audio.unlock();
    this.audio.playSfx('click');
    this.mode = mode;
    this.screen = 'PLAYING';
    this.overlay = null;
    if (appearance) {
      this.player.appearance = { ...appearance };
      this.player.maxHealth = Math.round(100 * (appearance.healthBonus ?? 1));
      this.player.health = this.player.maxHealth;
    }
    if (mode === 'story' && !this.activeMission && this.completedMissionIds.length === 0) {
      this.startMission(this.missions[0].id);
    } else {
      this.showToast(mode === 'story' ? 'Story Mode Active — Check Missions [J]' : 'Free Roam — Explore All 9 Districts!', 'info');
    }
    this.emitHud();
  }

  public resumeGame() {
    this.audio.unlock();
    this.audio.playSfx('click');
    this.screen = 'PLAYING';
    this.overlay = null;
    this.emitHud();
  }

  public pauseGame() {
    this.audio.playSfx('click');
    this.screen = 'PAUSED';
    this.overlay = null;
    this.keys.clear();
    this.emitHud();
  }

  public returnToMenu() {
    this.audio.playSfx('click');
    this.screen = 'MENU';
    this.overlay = null;
    this.emitHud();
  }

  public respawnAfterFail() {
    this.audio.playSfx('click');
    const isBusted = this.screen === 'BUSTED';
    const target = isBusted ? this.world.keyLocations.police : this.world.keyLocations.hospital;
    this.player.x = target?.x ?? this.world.spawnX;
    this.player.y = target?.y ?? this.world.spawnY;
    this.player.health = this.player.maxHealth;
    this.player.stamina = this.player.maxStamina;
    this.player.wanted = 0;
    this.player.wantedPoints = 0;
    this.player.wantedTimer = 0;
    this.player.inVehicleUid = null;
    this.interior = null;
    this.player.interiorId = null;
    const fine = Math.min(this.player.money, isBusted ? 250 : 150);
    this.player.money -= fine;
    this.screen = 'PLAYING';
    this.showToast(isBusted ? `Released from LPPD (-$${fine} fine)` : `Discharged from Pillbox Medical (-$${fine})`, 'warning');
    this.emitHud();
  }

  public updateAppearance(appearance: CharacterAppearance) {
    this.player.appearance = { ...appearance };
    this.player.maxHealth = Math.round(100 * (appearance.healthBonus ?? 1));
    this.player.health = Math.min(this.player.health, this.player.maxHealth);
    this.emitHud();
  }

  public selectWeapon(slot: number) {
    if (slot >= 0 && slot < WEAPONS.length) {
      this.player.selectedWeapon = slot;
      this.audio.playSfx('click');
      this.emitHud();
    }
  }

  public cycleRadio() {
    this.radioIndex = (this.radioIndex + 1) % RADIO_STATIONS.length;
    const st = RADIO_STATIONS[this.radioIndex];
    this.showToast(`Radio: ${st.name} (${st.genre})`, 'info');
    this.audio.playSfx('click');
    this.emitHud();
  }

  public setWeather(w: WeatherType) {
    this.weather = w;
    this.showToast(`Weather changed to ${w}`, 'info');
    this.emitHud();
  }

  public setSeason(s: SeasonType) {
    this.season = s;
    this.showToast(`Season changed to ${s}`, 'info');
    this.emitHud();
  }

  public setTimeOfDay(hour: number) {
    this.timeOfDay = ((hour % 24) + 24) % 24;
    this.emitHud();
  }

  public setWaypoint(x: number, y: number, label = 'Custom Waypoint') {
    this.waypoint = { x, y, label };
    this.showToast(`GPS Waypoint set: ${label}`, 'info');
    this.audio.playSfx('click');
    this.emitHud();
  }

  public clearWaypoint() {
    this.waypoint = null;
    this.emitHud();
  }

  public getMinimapData(): MinimapData {
    const target = this.getCurrentMissionTarget();
    return {
      playerX: this.player.x,
      playerY: this.player.y,
      playerAngle: this.player.angle,
      buildings: this.world.buildings.map((b) => ({
        x: b.x, y: b.y, w: b.w, h: b.h, category: b.category, enterable: b.enterable,
      })),
      vehicles: this.vehicles.slice(0, 60).map((v) => ({
        x: v.x, y: v.y, isPolice: v.specId === 'police_cruiser', isOwned: v.owned,
      })),
      npcs: this.npcs.slice(0, 80).map((n) => ({
        x: n.x, y: n.y, isPolice: n.role === 'police', isEnemy: !!n.isEnemy || n.aggro === true,
      })),
      missionTarget: target ? { x: target.x, y: target.y } : null,
      waypoint: this.waypoint ? { x: this.waypoint.x, y: this.waypoint.y } : null,
      worldEvent: this.worldEvent ? { x: this.worldEvent.x, y: this.worldEvent.y } : null,
    };
  }

  public getMissionList() {
    return this.missions;
  }

  public startMission(missionId: string) {
    const m = this.missions.find((x) => x.id === missionId);
    if (!m) return;
    this.audio.unlock();
    this.screen = 'PLAYING';
    this.overlay = null;
    this.activeMission = JSON.parse(JSON.stringify(m));
    this.missionObjIndex = 0;
    this.missionCheckpointIndex = 0;
    this.missionTimer = m.timeLimit ?? null;
    if (m.wantedTrigger) {
      this.addWanted(m.wantedTrigger * 25);
    }
    this.showToast(`Mission Started: ${m.title}`, 'mission');
    this.audio.playSfx('pickup');

    if (m.cutscene && m.cutscene.length > 0) {
      this.activeCutscene = {
        mission: m,
        lines: m.cutscene,
        index: 0,
        onComplete: () => {},
      };
    }
    this.emitHud();
  }

  public abandonMission() {
    if (!this.activeMission) return;
    this.showToast(`Mission canceled: ${this.activeMission.title}`, 'warning');
    this.activeMission = null;
    this.missionTimer = null;
    this.emitHud();
  }

  public advanceCutscene() {
    if (!this.activeCutscene) return;
    this.activeCutscene.index++;
    this.audio.playSfx('click');
    if (this.activeCutscene.index >= this.activeCutscene.lines.length) {
      const cb = this.activeCutscene.onComplete;
      this.activeCutscene = null;
      cb();
    }
    this.emitHud();
  }

  public useInventoryItem(itemId: string) {
    const idx = this.inventory.findIndex((i) => i.id === itemId);
    if (idx === -1) return;
    const item = this.inventory[idx];

    if (item.category === 'clothing' && item.color) {
      this.inventory.forEach((i) => {
        if (i.category === 'clothing') i.equipped = false;
      });
      item.equipped = true;
      this.player.appearance.shirt = item.color;
      this.showToast(`Equipped ${item.name}`, 'success');
      this.audio.playSfx('pickup');
      this.emitHud();
      return;
    }

    if (item.id === 'ammo_pack') {
      this.player.ammo += 30;
      this.showToast('+30 Pulse Cells loaded', 'success');
    } else if (item.healAmount || item.staminaAmount || item.armorAmount) {
      if (item.healAmount) this.player.health = Math.min(this.player.maxHealth, this.player.health + item.healAmount);
      if (item.staminaAmount) this.player.stamina = Math.min(this.player.maxStamina, this.player.stamina + item.staminaAmount);
      if (item.armorAmount) this.player.armor = Math.min(this.player.maxArmor, this.player.armor + item.armorAmount);
      this.showToast(`Used ${item.name}`, 'success');
    } else {
      this.showToast(`${item.name}: ${item.description}`, 'info');
      return;
    }

    item.quantity--;
    if (item.quantity <= 0) this.inventory.splice(idx, 1);
    this.audio.playSfx('pickup');
    this.emitHud();
  }

  public buyShopItem(item: ShopCatalogItem) {
    if (this.player.money < item.price) {
      this.showToast(`Need $${item.price.toLocaleString()} cash!`, 'warning');
      return;
    }
    this.player.money -= item.price;
    this.audio.playSfx('cash');

    if (item.category === 'clothing' && item.color) {
      const existing = this.inventory.find((i) => i.id === item.id);
      if (!existing) {
        this.inventory.push({
          id: item.id, name: item.name, category: 'clothing', quantity: 1,
          description: item.description, color: item.color, price: item.price,
        });
      }
      this.player.appearance.shirt = item.color;
      this.inventory.forEach((i) => { if (i.category === 'clothing') i.equipped = i.id === item.id; });
      this.showToast(`Bought & equipped ${item.name}!`, 'money');
    } else if (item.id === 'ammo_pack') {
      this.player.ammo += 30;
      this.showToast(`Bought 30 Pulse Cells (-$${item.price})`, 'money');
    } else {
      const ex = this.inventory.find((i) => i.id === item.id);
      if (ex) ex.quantity++;
      else {
        this.inventory.push({
          id: item.id, name: item.name, category: item.category, quantity: 1,
          description: item.description, price: item.price,
          healAmount: item.healAmount, staminaAmount: item.staminaAmount, armorAmount: item.armorAmount,
        });
      }
      this.showToast(`Purchased ${item.name} (-$${item.price})`, 'money');
    }
    this.emitHud();
  }

  public buyVehicle(specId: string, color?: string) {
    const spec = VEHICLE_MAP[specId];
    if (!spec) return;
    if (this.ownedVehicleIds.includes(specId)) {
      this.spawnOwnedVehicle(specId, color);
      return;
    }
    if (this.player.money < spec.price) {
      this.showToast(`Not enough cash! Need $${spec.price.toLocaleString()}.`, 'warning');
      return;
    }
    this.player.money -= spec.price;
    this.ownedVehicleIds.push(specId);
    this.inventory.push({
      id: `key_${specId}`, name: `${spec.name} Key`, category: 'vehicle_key',
      quantity: 1, description: `Unlocks and delivers ${spec.name}.`,
    });
    this.spawnOwnedVehicle(specId, color || spec.defaultColors[0]);
    this.audio.playSfx('cash');
    this.showToast(`Purchased ${spec.name}! Delivered nearby.`, 'money');
    this.emitHud();
  }

  public sellVehicle(specId: string) {
    const spec = VEHICLE_MAP[specId];
    if (!spec || !this.ownedVehicleIds.includes(specId)) return;
    const refund = Math.round(spec.price * 0.65);
    this.player.money += refund;
    this.ownedVehicleIds = this.ownedVehicleIds.filter((id) => id !== specId);
    this.inventory = this.inventory.filter((i) => i.id !== `key_${specId}`);
    this.audio.playSfx('cash');
    this.showToast(`Sold ${spec.name} for $${refund.toLocaleString()}`, 'money');
    this.emitHud();
  }

  public spawnOwnedVehicle(specId: string, color?: string) {
    const spec = VEHICLE_MAP[specId];
    if (!spec) return;
    const targetX = this.interior ? this.exteriorReturnPos.x + 56 : this.player.x + Math.cos(this.player.angle) * 78;
    const targetY = this.interior ? this.exteriorReturnPos.y + 24 : this.player.y + Math.sin(this.player.angle) * 78;
    const v: VehicleEntity = {
      uid: `v_owned_${Date.now()}`,
      specId,
      x: targetX,
      y: targetY,
      angle: 0,
      speed: 0,
      vx: 0,
      vy: 0,
      steerAngle: 0,
      color: color || spec.defaultColors[0],
      health: spec.maxHealth,
      maxHealth: spec.maxHealth,
      altitude: 0,
      lightsOn: false,
      sirenOn: false,
      braking: false,
      owned: true,
      driver: 'none',
      smokeTimer: 0,
      upgradeLevel: 0,
    };
    this.vehicles.push(v);
    this.showToast(`${spec.name} delivered right outside!`, 'success');
    this.audio.playSfx('pickup');
    this.emitHud();
  }

  public customizeActiveVehicle(action: 'repair' | 'paint' | 'upgrade', color?: string) {
    const v = this.getActiveOrNearestVehicle(160);
    if (!v) {
      this.showToast('Bring a vehicle near you first!', 'warning');
      return;
    }
    const spec = VEHICLE_MAP[v.specId];
    if (action === 'repair') {
      const cost = 150;
      if (this.player.money < cost) {
        this.showToast(`Need $${cost} to repair.`, 'warning');
        return;
      }
      this.player.money -= cost;
      v.health = v.maxHealth;
      this.showToast(`${spec.name} fully repaired!`, 'success');
    } else if (action === 'paint' && color) {
      const cost = 300;
      if (this.player.money < cost) {
        this.showToast(`Need $${cost} for custom paint.`, 'warning');
        return;
      }
      this.player.money -= cost;
      v.color = color;
      this.showToast(`${spec.name} repainted!`, 'success');
    } else if (action === 'upgrade') {
      if (v.upgradeLevel >= 3) {
        this.showToast('Already maxed at Stage 3!', 'info');
        return;
      }
      const cost = 1500 * (v.upgradeLevel + 1);
      if (this.player.money < cost) {
        this.showToast(`Need $${cost.toLocaleString()} for Stage ${v.upgradeLevel + 1} tune.`, 'warning');
        return;
      }
      this.player.money -= cost;
      v.upgradeLevel++;
      v.maxHealth += 40;
      v.health = v.maxHealth;
      this.showToast(`${spec.name} tuned to Stage ${v.upgradeLevel}!`, 'success');
    }
    this.audio.playSfx('cash');
    this.emitHud();
  }

  public bankAction(action: 'deposit' | 'withdraw', amount: number) {
    if (amount <= 0) return;
    if (action === 'deposit') {
      const amt = Math.min(this.player.money, amount);
      this.player.money -= amt;
      this.player.bank += amt;
      this.showToast(`Deposited $${amt.toLocaleString()} to bank`, 'money');
    } else {
      const amt = Math.min(this.player.bank, amount);
      this.player.bank -= amt;
      this.player.money += amt;
      this.showToast(`Withdrew $${amt.toLocaleString()} cash`, 'money');
    }
    this.audio.playSfx('cash');
    this.emitHud();
  }

  public buyProperty(buildingId: string) {
    const b = this.world.buildings.find((x) => x.id === buildingId);
    if (!b || !b.price || b.owned) return;
    if (this.player.money + this.player.bank < b.price) {
      this.showToast(`Need $${b.price.toLocaleString()} total funds!`, 'warning');
      return;
    }
    if (this.player.money >= b.price) {
      this.player.money -= b.price;
    } else {
      const rem = b.price - this.player.money;
      this.player.money = 0;
      this.player.bank -= rem;
    }
    b.owned = true;
    this.ownedBuildingIds.push(b.id);
    this.unlockAchievement('homeowner');
    this.audio.playSfx('mission');
    this.showToast(`Purchased ${b.name}! It is now your safehouse.`, 'success');
    this.emitHud();
  }

  public getPurchasableProperties(): Building[] {
    return this.world.buildings.filter((b) => !!b.price);
  }

  public completeFishCatch(success: boolean, fishName: string, value: number) {
    if (!success) {
      this.showToast('The fish slipped away! Try again.', 'warning');
      return;
    }
    const hasLure = this.inventory.some((i) => i.id === 'fishing_lure');
    const payout = hasLure ? Math.round(value * 1.4) : value;
    this.awardMoney(payout, `Caught ${fishName}`);
    this.stats.fishCaught++;
    if (this.stats.fishCaught >= 3) this.unlockAchievement('angler');
    this.audio.playSfx('splash');
    this.advanceMissionIfMatch('fish');
    this.emitHud();
  }

  // ==================== SAVE / LOAD / LEADERBOARD ====================

  public getSaveSlots(): SaveSlotMeta[] {
    return [1, 2, 3].map((slot) => {
      try {
        const raw = localStorage.getItem(`${SAVE_KEY_PREFIX}${slot}`);
        if (!raw) return { slot, exists: false };
        const d: SavedState = JSON.parse(raw);
        return {
          slot,
          exists: true,
          name: d.player.appearance.name,
          money: d.player.money + d.player.bank,
          missionsCompleted: d.completedMissionIds.length,
          district: getDistrictAt(d.player.x, d.player.y),
          timestamp: d.timestamp,
          playTime: Math.round(d.stats.playTimeSeconds),
        };
      } catch {
        return { slot, exists: false };
      }
    });
  }

  public saveGame(slot: number, silent = false) {
    const data: SavedState = {
      player: this.player,
      timeOfDay: this.timeOfDay,
      dayCount: this.dayCount,
      weather: this.weather,
      season: this.season,
      completedMissionIds: this.completedMissionIds,
      ownedVehicleIds: this.ownedVehicleIds,
      ownedBuildingIds: this.ownedBuildingIds,
      collectedIds: this.world.collectibles.filter((c) => c.collected).map((c) => c.id),
      inventory: this.inventory,
      unlockedAchievements: this.unlockedAchievements,
      stats: { ...this.stats, bestScore: this.computeScore() },
      mode: this.mode,
      timestamp: new Date().toLocaleString(),
    };
    try {
      localStorage.setItem(`${SAVE_KEY_PREFIX}${slot}`, JSON.stringify(data));
      this.recordLeaderboard();
      if (!silent) {
        this.showToast(`Game saved to Slot ${slot}`, 'success');
        this.audio.playSfx('cash');
      }
    } catch {
      if (!silent) this.showToast('Storage quota full — save failed.', 'warning');
    }
    this.emitHud();
  }

  public loadGame(slot: number) {
    try {
      const raw = localStorage.getItem(`${SAVE_KEY_PREFIX}${slot}`);
      if (!raw) {
        this.showToast(`Slot ${slot} is empty`, 'warning');
        return;
      }
      const d: SavedState = JSON.parse(raw);
      this.player = d.player;
      this.timeOfDay = d.timeOfDay;
      this.dayCount = d.dayCount;
      this.weather = d.weather;
      this.season = d.season;
      this.completedMissionIds = d.completedMissionIds || [];
      this.ownedVehicleIds = d.ownedVehicleIds || ['sports_comet'];
      this.ownedBuildingIds = d.ownedBuildingIds || [];
      this.inventory = d.inventory || STARTER_INVENTORY.map((i) => ({ ...i }));
      this.unlockedAchievements = d.unlockedAchievements || [];
      this.stats = d.stats || this.emptyStats();
      this.mode = d.mode || 'story';
      this.interior = null;
      this.player.interiorId = null;
      this.player.inVehicleUid = null;

      this.world.collectibles.forEach((c) => {
        c.collected = (d.collectedIds || []).includes(c.id);
      });
      this.world.buildings.forEach((b) => {
        b.owned = this.ownedBuildingIds.includes(b.id);
      });

      this.screen = 'PLAYING';
      this.overlay = null;
      this.showToast(`Loaded Slot ${slot} — Welcome back!`, 'success');
      this.audio.playSfx('mission');
      this.emitHud();
    } catch {
      this.showToast('Could not read save data.', 'warning');
    }
  }

  public getLeaderboard(): LeaderboardEntry[] {
    try {
      const raw = localStorage.getItem(LEADERBOARD_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return [
      { name: 'Elena Reyes', score: 18400, missions: 14, cash: 62000, date: 'Record' },
      { name: 'Victor Kane', score: 12200, missions: 9, cash: 41000, date: 'Record' },
      { name: 'Marcus Cole', score: 6800, missions: 5, cash: 19500, date: 'Record' },
    ];
  }

  private computeScore(): number {
    return (
      this.completedMissionIds.length * 1000 +
      this.stats.collectiblesFound * 450 +
      this.stats.fishCaught * 150 +
      Math.floor((this.player.money + this.player.bank) / 10) +
      this.unlockedAchievements.length * 300
    );
  }

  private recordLeaderboard() {
    const score = this.computeScore();
    const list = this.getLeaderboard().filter((e) => e.name !== this.player.appearance.name || e.score > score);
    list.push({
      name: this.player.appearance.name,
      score,
      missions: this.completedMissionIds.length,
      cash: this.player.money + this.player.bank,
      date: new Date().toLocaleDateString(),
    });
    list.sort((a, b) => b.score - a.score);
    try {
      localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(list.slice(0, 8)));
    } catch {
      // ignore
    }
  }

  // ==================== MAIN SIMULATION LOOP ====================

  private loop = (ts: number) => {
    const rawDt = (ts - this.lastTs) / 1000;
    this.lastTs = ts;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    this.fpsAccum += rawDt;
    this.fpsFrames++;
    if (this.fpsAccum >= 0.5) {
      this.fps = Math.round(this.fpsFrames / this.fpsAccum);
      this.fpsAccum = 0;
      this.fpsFrames = 0;
    }

    this.globalTime += dt;
    this.lightPhase = (this.lightPhase + dt * 0.085) % 1;

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toast = null;
    }
    if (this.lightningFlash > 0) this.lightningFlash = Math.max(0, this.lightningFlash - dt * 3);
    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt * 4);

    if (this.screen === 'MENU') {
      // Live animated city backdrop for Main Menu!
      this.updateTrafficAndTrain(dt);
      this.updateNpcs(dt);
      this.cameraX = 72 * TILE_SIZE + Math.cos(this.globalTime * 0.14) * 380;
      this.cameraY = 72 * TILE_SIZE + Math.sin(this.globalTime * 0.11) * 260;
      this.zoom = 0.92;
      this.timeOfDay = (this.timeOfDay + dt * 0.12) % 24;
    } else if (this.screen === 'PLAYING' && !this.overlay && !this.activeCutscene) {
      this.updateSimulation(dt);
    }

    // Audio continuous update
    const veh = this.player.inVehicleUid ? this.vehicles.find((v) => v.uid === this.player.inVehicleUid) : null;
    const spec = veh ? VEHICLE_MAP[veh.specId] : null;
    this.audio.updateContinuous(
      dt,
      this.settings,
      !!veh,
      veh && spec ? veh.speed / spec.maxSpeed : 0,
      this.player.wanted > 0,
      this.weather,
      RADIO_STATIONS[this.radioIndex],
      this.screen === 'PLAYING'
    );

    // Render frame
    const missionTarget = this.getCurrentMissionTarget();
    renderGame(this.ctx, window.innerWidth, window.innerHeight, {
      world: this.world,
      player: this.player,
      vehicles: this.vehicles,
      npcs: this.npcs,
      projectiles: this.projectiles,
      particles: this.particles,
      floatingTexts: this.floatingTexts,
      skidMarks: this.skidMarks,
      explosions: this.explosions,
      interior: this.interior,
      cameraX: this.cameraX,
      cameraY: this.cameraY,
      zoom: this.zoom * this.settings.pixelScale,
      timeOfDay: this.timeOfDay,
      weather: this.weather,
      season: this.season,
      globalTime: this.globalTime,
      lightningFlash: this.lightningFlash,
      lightPhase: this.lightPhase,
      missionTarget,
      waypoint: this.waypoint,
      worldEvent: this.worldEvent,
      screenShake: this.screenShake,
      isMenuBg: this.screen === 'MENU',
    });

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.09) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  private updateSimulation(dt: number) {
    this.stats.playTimeSeconds += dt;
    this.autoSaveTimer -= dt;
    if (this.autoSaveTimer <= 0) {
      this.autoSaveTimer = 45;
      this.saveGame(1, true);
    }

    // Day/night cycle
    this.timeOfDay += dt * 0.045 * this.settings.dayCycleSpeed;
    if (this.timeOfDay >= 24) {
      this.timeOfDay -= 24;
      this.dayCount++;
      if (this.dayCount % 4 === 0) {
        const order: SeasonType[] = ['spring', 'summer', 'autumn', 'winter'];
        this.season = order[(order.indexOf(this.season) + 1) % order.length];
        this.showToast(`New Season: ${this.season.toUpperCase()}`, 'info');
      }
    }

    // Weather transitions & thunder
    if (this.settings.autoWeather) {
      this.weatherTimer -= dt;
      if (this.weatherTimer <= 0) {
        this.weatherTimer = 65 + Math.random() * 55;
        const pool: WeatherType[] = ['sunny', 'sunny', 'cloudy', 'rainy', 'thunderstorm', 'fog'];
        this.weather = pool[Math.floor(Math.random() * pool.length)];
        this.showToast(`Weather shifted: ${this.weather}`, 'info');
      }
    }
    if (this.weather === 'thunderstorm' && Math.random() < dt * 0.14) {
      this.lightningFlash = 1;
      this.audio.playSfx('thunder');
    }

    // Random dynamic world events
    this.worldEventTimer -= dt;
    if (this.worldEventTimer <= 0 && !this.worldEvent) {
      this.spawnRandomWorldEvent();
      this.worldEventTimer = 65;
    }
    if (this.worldEvent) {
      this.worldEvent.timer -= dt;
      if (Math.hypot(this.player.x - this.worldEvent.x, this.player.y - this.worldEvent.y) < 52 && !this.interior) {
        this.awardMoney(this.worldEvent.reward, this.worldEvent.title);
        this.audio.playSfx('mission');
        this.worldEvent = null;
      } else if (this.worldEvent.timer <= 0) {
        this.worldEvent = null;
      }
    }

    // Player movement (inside interior or open world)
    if (this.interior) {
      this.updatePlayerInterior(dt);
    } else if (this.player.inVehicleUid) {
      this.updatePlayerVehicle(dt);
    } else {
      this.updatePlayerOnFoot(dt);
    }

    // Held left click rapid fire (works on foot AND drive-by in vehicles!)
    if (this.mouseDown && this.player.attackTimer <= 0) {
      this.performAttack();
    }

    this.updateTrafficAndTrain(dt);
    this.updateNpcs(dt);
    this.updateWantedSystem(dt);
    this.updateProjectiles(dt);
    this.updateParticlesAndTexts(dt);
    this.updateCollectibles();
    this.updateMissionProgress(dt);
    this.updateContextPrompt();

    // Smooth camera follow
    const targetX = this.player.x;
    const targetY = this.player.y;
    this.cameraX += (targetX - this.cameraX) * Math.min(1, dt * 8);
    this.cameraY += (targetY - this.cameraY) * Math.min(1, dt * 8);

    // Check wealth achievements
    if (this.player.money + this.player.bank >= 10000) this.unlockAchievement('rich_10k');
    if (this.stats.moneyEarned >= 100000) this.unlockAchievement('rich_100k');
  }

  private updatePlayerOnFoot(dt: number) {
    const p = this.player;
    const c = this.settings.controls;
    p.attackTimer = Math.max(0, p.attackTimer - dt);
    p.invulnerableTimer = Math.max(0, p.invulnerableTimer - dt);

    let dx = 0;
    let dy = 0;
    if (this.keys.has(c.up) || this.keys.has('ArrowUp')) dy -= 1;
    if (this.keys.has(c.down) || this.keys.has('ArrowDown')) dy += 1;
    if (this.keys.has(c.left) || this.keys.has('ArrowLeft')) dx -= 1;
    if (this.keys.has(c.right) || this.keys.has('ArrowRight')) dx += 1;

    p.crouching = this.keys.has(c.crouch);
    p.sprinting = (this.keys.has(c.sprint) || this.keys.has('ShiftRight')) && !p.crouching && p.stamina > 4 && (dx !== 0 || dy !== 0);

    const tile = this.getTileAt(p.x, p.y);
    p.swimming = tile === 'water' || tile === 'deep_water';

    const baseSpeed = p.swimming ? 95 : p.crouching ? 95 : p.sprinting ? 230 : 155;
    const speed = baseSpeed * (p.appearance.speedBonus ?? 1);

    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
      p.vx = dx * speed;
      p.vy = dy * speed;
      p.moving = true;
      p.animTime += dt;
      if (p.sprinting) {
        p.stamina = Math.max(0, p.stamina - dt * 22);
      }
      this.footstepTimer -= dt;
      if (this.footstepTimer <= 0 && p.z <= 1) {
        this.footstepTimer = p.sprinting ? 0.24 : 0.36;
        this.audio.playSfx(p.swimming ? 'splash' : 'footstep');
      }
    } else {
      p.vx = 0;
      p.vy = 0;
      p.moving = false;
    }

    if (!p.sprinting) {
      p.stamina = Math.min(p.maxStamina, p.stamina + dt * 16);
    }

    // Jump gravity
    if (p.z > 0 || p.vz > 0) {
      p.z += p.vz * dt;
      p.vz -= 640 * dt;
      if (p.z <= 0) {
        p.z = 0;
        p.vz = 0;
      }
    }

    // Collision sliding
    const nextX = Math.max(24, Math.min(WORLD_SIZE - 24, p.x + p.vx * dt));
    const nextY = Math.max(24, Math.min(WORLD_SIZE - 24, p.y + p.vy * dt));
    if (!this.collidesWorld(nextX, p.y, 9)) {
      this.stats.distanceWalked += Math.abs(nextX - p.x);
      p.x = nextX;
    }
    if (!this.collidesWorld(p.x, nextY, 9)) {
      this.stats.distanceWalked += Math.abs(nextY - p.y);
      p.y = nextY;
    }

    // Aim toward mouse cursor
    const wx = this.cameraX + (this.mouseX - window.innerWidth / 2) / (this.zoom * this.settings.pixelScale);
    const wy = this.cameraY + (this.mouseY - window.innerHeight / 2) / (this.zoom * this.settings.pixelScale);
    p.angle = Math.atan2(wy - p.y, wx - p.x);
  }

  private updatePlayerInterior(dt: number) {
    const p = this.player;
    const inter = this.interior!;
    const c = this.settings.controls;
    let dx = 0;
    let dy = 0;
    if (this.keys.has(c.up) || this.keys.has('ArrowUp')) dy -= 1;
    if (this.keys.has(c.down) || this.keys.has('ArrowDown')) dy += 1;
    if (this.keys.has(c.left) || this.keys.has('ArrowLeft')) dx -= 1;
    if (this.keys.has(c.right) || this.keys.has('ArrowRight')) dx += 1;

    const speed = 155;
    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
      p.moving = true;
      p.animTime += dt;
      p.angle = Math.atan2(dy, dx);
    } else {
      p.moving = false;
    }

    const nx = Math.max(18, Math.min(inter.w - 18, p.x + dx * speed * dt));
    const ny = Math.max(18, Math.min(inter.h - 18, p.y + dy * speed * dt));

    const hitProp = (x: number, y: number) =>
      inter.props.some((pr) => pr.solid && x + 10 > pr.x && x - 10 < pr.x + pr.w && y + 10 > pr.y && y - 10 < pr.y + pr.h);

    if (!hitProp(nx, p.y)) p.x = nx;
    if (!hitProp(p.x, ny)) p.y = ny;

    // Interior NPC gentle idle bobbing
    for (const n of inter.npcs) n.animTime += dt * 0.6;
  }

  private updatePlayerVehicle(dt: number) {
    const p = this.player;
    const v = this.vehicles.find((x) => x.uid === p.inVehicleUid);
    if (!v) {
      p.inVehicleUid = null;
      return;
    }
    const spec = VEHICLE_MAP[v.specId];
    const c = this.settings.controls;

    // Riding the train keeps it on rails (player can accelerate/brake speed!)
    if (spec.domain === 'rail') {
      const throttle = (this.keys.has(c.up) || this.keys.has('ArrowUp') ? 1 : 0) - (this.keys.has(c.down) || this.keys.has('ArrowDown') ? 1 : 0);
      v.speed = Math.max(0, Math.min(spec.maxSpeed, (v.speed || 110) + throttle * 140 * dt));
      v.trainProgress = ((v.trainProgress ?? 0) + (v.speed * dt) / 15000) % 1;
      const pt = sampleRailLoop(v.trainProgress);
      v.x = pt.x;
      v.y = pt.y;
      v.angle = pt.angle;
      p.x = v.x;
      p.y = v.y;
      p.angle = v.angle;
      return;
    }

    const tuneMult = 1 + v.upgradeLevel * 0.12;
    const driverBonus = p.appearance.drivingBonus ?? 1;
    const maxSpeed = spec.maxSpeed * tuneMult * driverBonus;
    const accel = spec.accel * tuneMult;

    let gas = 0;
    let steer = 0;
    if (this.keys.has(c.up) || this.keys.has('ArrowUp')) gas += 1;
    if (this.keys.has(c.down) || this.keys.has('ArrowDown')) gas -= 1;
    if (this.keys.has(c.left) || this.keys.has('ArrowLeft')) steer -= 1;
    if (this.keys.has(c.right) || this.keys.has('ArrowRight')) steer += 1;

    v.braking = gas < 0 && v.speed > 15;
    v.steerAngle = steer;

    if (gas > 0) v.speed += accel * dt;
    else if (gas < 0) v.speed -= spec.brake * dt;
    else v.speed *= Math.pow(0.18, dt);

    v.speed = Math.max(-maxSpeed * 0.45, Math.min(maxSpeed, v.speed));

    // Steering response
    if (spec.domain === 'air') {
      v.angle += steer * spec.turnRate * dt;
      if (Math.abs(v.speed) > 45 || spec.vClass === 'helicopter') {
        v.altitude = Math.min(34, v.altitude + dt * 20);
      } else {
        v.altitude = Math.max(0, v.altitude - dt * 16);
      }
      if (spec.vClass === 'helicopter') {
        // Helicopters can strafe/rotate in place
        v.speed *= 0.99;
      }
    } else if (Math.abs(v.speed) > 8) {
      const dirSign = v.speed >= 0 ? 1 : -1;
      const steerScale = Math.min(1, Math.abs(v.speed) / 90);
      v.angle += steer * spec.turnRate * steerScale * dirSign * dt;
    }

    const nx = Math.max(32, Math.min(WORLD_SIZE - 32, v.x + Math.cos(v.angle) * v.speed * dt));
    const ny = Math.max(32, Math.min(WORLD_SIZE - 32, v.y + Math.sin(v.angle) * v.speed * dt));

    const nextTile = this.getTileAt(nx, ny);
    const inWater = nextTile === 'water' || nextTile === 'deep_water';

    // Domain constraints
    if (spec.domain === 'water' && !inWater) {
      v.speed *= -0.2;
    } else if (spec.domain === 'land' && inWater && v.altitude < 4) {
      v.speed *= 0.4;
      this.spawnParticles(v.x, v.y, '#7dd3fc', 4, 60);
    } else if (spec.domain === 'air' && v.altitude > 10) {
      // Fly cleanly OVER all buildings!
      v.x = nx;
      v.y = ny;
    } else {
      const hitBuilding = this.collidesWorld(nx, ny, Math.min(spec.width, spec.height) * 0.42);
      if (hitBuilding) {
        if (Math.abs(v.speed) > 80) {
          this.audio.playSfx('crash');
          this.screenShake = Math.min(1.2, Math.abs(v.speed) / 260);
          v.health = Math.max(10, v.health - Math.abs(v.speed) * 0.05);
          this.spawnParticles(v.x, v.y, '#facc15', 6, 90);
          if (Math.abs(v.speed) > 180) {
            this.explosions.push({ x: v.x, y: v.y, life: 0.48, maxLife: 0.48, radius: 34 });
          }
        }
        v.speed *= -0.35;
      } else {
        if (spec.domain === 'land' && (v.braking || (Math.abs(steer) > 0.5 && Math.abs(v.speed) > 140))) {
          const perpX = -Math.sin(v.angle) * (spec.height * 0.34);
          const perpY = Math.cos(v.angle) * (spec.height * 0.34);
          const backX = -Math.cos(v.angle) * (spec.width * 0.3);
          const backY = -Math.sin(v.angle) * (spec.width * 0.3);
          this.skidMarks.push({ x1: v.x + backX + perpX, y1: v.y + backY + perpY, x2: nx + backX + perpX, y2: ny + backY + perpY, alpha: 0.6 });
          this.skidMarks.push({ x1: v.x + backX - perpX, y1: v.y + backY - perpY, x2: nx + backX - perpX, y2: ny + backY - perpY, alpha: 0.6 });
          if (this.skidMarks.length > 220) this.skidMarks.splice(0, 2);
        }
        this.stats.distanceDriven += Math.hypot(nx - v.x, ny - v.y);
        v.x = nx;
        v.y = ny;
      }
    }

    // Auto headlights at night
    v.lightsOn = this.timeOfDay >= 19 || this.timeOfDay < 6.5 || v.lightsOn;

    // Damage smoke
    if (v.health < v.maxHealth * 0.4) {
      v.smokeTimer -= dt;
      if (v.smokeTimer <= 0) {
        v.smokeTimer = 0.08;
        this.spawnParticles(v.x, v.y, v.health < v.maxHealth * 0.2 ? '#f97316' : '#64748b', 2, 35);
      }
    }

    // Destructible props plowing
    for (const pr of this.world.props) {
      if (pr.destroyed || !pr.destructible || v.altitude > 8) continue;
      if (Math.hypot(pr.x - v.x, pr.y - v.y) < 26 && Math.abs(v.speed) > 50) {
        pr.destroyed = true;
        this.stats.propsDestroyed++;
        this.audio.playSfx('crash');
        this.spawnParticles(pr.x, pr.y, '#f59e0b', 10, 120);
        this.addFloatingText(pr.x, pr.y - 10, 'SMASH!', '#facc15');
      }
    }

    // Bump NPCs (triggers wanted!)
    if (v.altitude < 6 && Math.abs(v.speed) > 100) {
      for (const npc of this.npcs) {
        if (Math.hypot(npc.x - v.x, npc.y - v.y) < 24) {
          npc.health -= 45;
          npc.state = 'flee';
          npc.speech = 'Watch it!';
          npc.speechTimer = 2;
          this.spawnParticles(npc.x, npc.y, '#ef4444', 6, 80);
          this.addWanted(18);
          v.speed *= 0.85;
        }
      }
    }

    p.x = v.x;
    p.y = v.y;
    p.angle = v.angle;
  }

  private updateTrafficAndTrain(dt: number) {
    // 1. Move animated train loop (all cars follow locomotive smoothly)
    const loco = this.vehicles.find((v) => v.specId === 'train_loco' && v.carIndex === 0);
    if (loco && loco.driver !== 'player') {
      loco.trainProgress = ((loco.trainProgress ?? 0) + dt * 0.015) % 1;
      const pt = sampleRailLoop(loco.trainProgress);
      loco.x = pt.x;
      loco.y = pt.y;
      loco.angle = pt.angle;
      loco.speed = 180;
    }
    if (loco) {
      for (const v of this.vehicles) {
        if (v.specId === 'train_loco' && v.carIndex && v.carIndex > 0) {
          const p = ((loco.trainProgress ?? 0) - v.carIndex * 0.008 + 1) % 1;
          const pt = sampleRailLoop(p);
          v.x = pt.x;
          v.y = pt.y;
          v.angle = pt.angle;
        }
      }
    }

    // 2. Traffic & Police AI cars
    for (const v of this.vehicles) {
      if (v.driver === 'none' || v.driver === 'player' || v.specId === 'train_loco') continue;

      if (v.driver === 'police' && this.player.wanted > 0 && !this.interior) {
        // Active pursuit toward player!
        v.sirenOn = true;
        const dist = Math.hypot(this.player.x - v.x, this.player.y - v.y);
        const targetAng = Math.atan2(this.player.y - v.y, this.player.x - v.x);
        let diff = targetAng - v.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        v.angle += Math.sign(diff) * Math.min(Math.abs(diff), 2.4 * dt);
        const pursuitSpeed = Math.min(220, 120 + this.player.wanted * 18);
        const nx = v.x + Math.cos(v.angle) * pursuitSpeed * dt;
        const ny = v.y + Math.sin(v.angle) * pursuitSpeed * dt;
        if (!this.collidesWorld(nx, ny, 14) && dist > 60) {
          v.x = nx;
          v.y = ny;
        }
        if (dist < 140 && this.player.wanted >= 2 && !this.player.inVehicleUid) {
          this.damagePlayer(dt * (8 + this.player.wanted * 3));
        }
        continue;
      }

      v.sirenOn = false;

      // Normal lane-following traffic stopping at red traffic lights
      const tx = Math.floor(v.x / TILE_SIZE);
      const ty = Math.floor(v.y / TILE_SIZE);
      let shouldStop = false;
      for (const tl of this.world.trafficLights) {
        if (Math.hypot(tl.x - v.x, tl.y - v.y) < 58 && Math.hypot(tl.x - v.x, tl.y - v.y) > 22) {
          const local = (this.lightPhase + tl.phase) % 1;
          const nsGreen = local < 0.45;
          if ((v.trafficAxis === 'v' && !nsGreen) || (v.trafficAxis === 'h' && nsGreen)) {
            shouldStop = true;
            break;
          }
        }
      }
      // Pause politely for player right in front
      if (!this.interior && Math.hypot(this.player.x - v.x, this.player.y - v.y) < 42) shouldStop = true;

      v.braking = shouldStop;
      const moveSpd = shouldStop ? 0 : Math.max(85, v.speed || 105);

      if (v.trafficAxis === 'h') {
        const dir = v.trafficDir ?? 1;
        v.x += dir * moveSpd * dt;
        v.angle = dir === 1 ? 0 : Math.PI;
        if (v.x > 144 * TILE_SIZE) {
          v.trafficDir = -1;
          v.y = (ROAD_YS[Math.floor(Math.random() * ROAD_YS.length)] + 0.55) * TILE_SIZE;
        } else if (v.x < 33 * TILE_SIZE) {
          v.trafficDir = 1;
          v.y = (ROAD_YS[Math.floor(Math.random() * ROAD_YS.length)] + 1.45) * TILE_SIZE;
        }
      } else {
        const dir = v.trafficDir ?? 1;
        v.y += dir * moveSpd * dt;
        v.angle = dir === 1 ? Math.PI / 2 : -Math.PI / 2;
        if (v.y > 113 * TILE_SIZE) {
          v.trafficDir = -1;
          v.x = (ROAD_XS[Math.floor(Math.random() * ROAD_XS.length)] + 1.45) * TILE_SIZE;
        } else if (v.y < 49 * TILE_SIZE) {
          v.trafficDir = 1;
          v.x = (ROAD_XS[Math.floor(Math.random() * ROAD_XS.length)] + 0.55) * TILE_SIZE;
        }
      }

      // Respawn if somehow drifted far off map
      if (tx < 16 || tx > 152 || ty < 16 || ty > 144) {
        v.x = 72 * TILE_SIZE;
        v.y = 80.5 * TILE_SIZE;
      }
    }
  }

  private updateNpcs(dt: number) {
    for (let i = this.npcs.length - 1; i >= 0; i--) {
      const npc = this.npcs[i];
      if (npc.health <= 0) {
        this.spawnParticles(npc.x, npc.y, '#facc15', 10, 90);
        this.awardMoney(npc.isEnemy ? 220 : npc.role === 'police' ? 300 : 120, npc.isEnemy ? 'Target Defeated' : 'Cash Dropped');
        if (npc.isEnemy || npc.aggro) {
          this.stats.enemiesDefeated++;
          this.advanceMissionIfMatch('defeat');
        }
        // Respawn citizen gently elsewhere to keep city lively
        const fresh = createNPC(`npc_r_${Date.now()}_${i}`, (40 + Math.random() * 68) * TILE_SIZE, (52 + Math.random() * 52) * TILE_SIZE, npc.role === 'police' ? 'police' : 'citizen', Math.random);
        this.npcs[i] = fresh;
        continue;
      }

      // Friendly Bodyguard ally AI!
      if (npc.role === 'guard' && !npc.isEnemy && !npc.aggro) {
        const dPlayer = Math.hypot(this.player.x - npc.x, this.player.y - npc.y);
        if (dPlayer > 68) {
          const ang = Math.atan2(this.player.y - npc.y, this.player.x - npc.x);
          npc.angle = ang;
          const spd = dPlayer > 220 ? 195 : 138;
          const nx = npc.x + Math.cos(ang) * spd * dt;
          const ny = npc.y + Math.sin(ang) * spd * dt;
          if (!this.collidesWorld(nx, ny, 8)) { npc.x = nx; npc.y = ny; }
          npc.state = 'walk';
        } else {
          npc.state = 'idle';
        }
        // Auto-attack nearby enemies or chasing police
        const threat = this.npcs.find((t) => t !== npc && (t.isEnemy || t.aggro || (t.role === 'police' && this.player.wanted > 0)) && Math.hypot(t.x - npc.x, t.y - npc.y) < 230);
        if (threat && npc.attackCooldown <= 0) {
          npc.attackCooldown = 0.7;
          const aim = Math.atan2(threat.y - npc.y, threat.x - npc.x);
          npc.angle = aim;
          this.projectiles.push({
            id: `bg_${Date.now()}_${Math.random()}`,
            x: npc.x + Math.cos(aim) * 14,
            y: npc.y + Math.sin(aim) * 14,
            vx: Math.cos(aim) * 520,
            vy: Math.sin(aim) * 520,
            damage: 32,
            owner: 'player',
            color: '#22c55e',
            life: 0.75,
            radius: 4,
          });
        }
        continue;
      }

      npc.animTime += dt;
      npc.speechTimer = Math.max(0, npc.speechTimer - dt);
      npc.attackCooldown = Math.max(0, npc.attackCooldown - dt);
      npc.walkTimer -= dt;

      const distPlayer = Math.hypot(this.player.x - npc.x, this.player.y - npc.y);

      if (npc.role === 'police' && this.player.wanted > 0 && !this.interior && distPlayer < 320) {
        npc.state = 'chase';
        const ang = Math.atan2(this.player.y - npc.y, this.player.x - npc.x);
        npc.angle = ang;
        const nx = npc.x + Math.cos(ang) * 112 * dt;
        const ny = npc.y + Math.sin(ang) * 112 * dt;
        if (!this.collidesWorld(nx, ny, 8)) {
          npc.x = nx;
          npc.y = ny;
        }
        if (distPlayer < 170 && npc.attackCooldown <= 0) {
          npc.attackCooldown = 1.4;
          this.fireEnemyProjectile(npc.x, npc.y, ang, 'police', '#38bdf8');
        }
        continue;
      }

      if ((npc.isEnemy || npc.aggro) && !this.interior && distPlayer < 260) {
        npc.state = 'chase';
        const ang = Math.atan2(this.player.y - npc.y, this.player.x - npc.x);
        npc.angle = ang;
        if (distPlayer > 48) {
          const nx = npc.x + Math.cos(ang) * 95 * dt;
          const ny = npc.y + Math.sin(ang) * 95 * dt;
          if (!this.collidesWorld(nx, ny, 8)) {
            npc.x = nx;
            npc.y = ny;
          }
        }
        if (distPlayer < 180 && npc.attackCooldown <= 0) {
          npc.attackCooldown = 1.6;
          this.fireEnemyProjectile(npc.x, npc.y, ang, 'enemy', '#ef4444');
        }
        continue;
      }

      if (npc.state === 'flee' && distPlayer < 280) {
        const ang = Math.atan2(npc.y - this.player.y, npc.x - this.player.x);
        npc.angle = ang;
        const nx = npc.x + Math.cos(ang) * 135 * dt;
        const ny = npc.y + Math.sin(ang) * 135 * dt;
        if (!this.collidesWorld(nx, ny, 8)) {
          npc.x = nx;
          npc.y = ny;
        }
        continue;
      }

      // Casual city wandering & random chatter
      if (npc.walkTimer <= 0) {
        npc.walkTimer = 1.8 + Math.random() * 3.5;
        npc.state = Math.random() > 0.25 ? 'walk' : 'idle';
        npc.angle = Math.random() * Math.PI * 2;
        if (Math.random() < 0.08 && distPlayer < 260) {
          npc.speech = NPC_CHAT[Math.floor(Math.random() * NPC_CHAT.length)];
          npc.speechTimer = 3.2;
        }
      }

      if (npc.state === 'walk') {
        const nx = npc.x + Math.cos(npc.angle) * 42 * dt;
        const ny = npc.y + Math.sin(npc.angle) * 42 * dt;
        if (!this.collidesWorld(nx, ny, 8) && this.getTileAt(nx, ny) !== 'water' && this.getTileAt(nx, ny) !== 'deep_water') {
          npc.x = nx;
          npc.y = ny;
        } else {
          npc.angle += Math.PI * 0.75;
        }
      }
    }
  }

  private updateWantedSystem(dt: number) {
    const p = this.player;
    if (p.wanted <= 0) return;

    // Check if any police officer or cruiser has LOS nearby
    const spotted = !this.interior && (
      this.npcs.some((n) => n.role === 'police' && Math.hypot(n.x - p.x, n.y - p.y) < 280) ||
      this.vehicles.some((v) => v.driver === 'police' && Math.hypot(v.x - p.x, v.y - p.y) < 300)
    );

    if (spotted) {
      p.wantedTimer = Math.min(18, p.wantedTimer + dt * 1.5);
    } else {
      p.wantedTimer -= dt;
      if (p.wantedTimer <= 0) {
        p.wanted = 0;
        p.wantedPoints = 0;
        this.showToast('Wanted Level Cleared — Clean Getaway!', 'success');
        this.unlockAchievement('escaped');
        this.audio.playSfx('pickup');
        this.advanceMissionIfMatch('escape_police');
      }
    }
  }

  private addWanted(points: number) {
    const p = this.player;
    p.wantedPoints = Math.min(125, p.wantedPoints + points);
    const stars = Math.min(5, Math.max(1, Math.ceil(p.wantedPoints / 25)));
    if (stars > p.wanted) {
      p.wanted = stars;
      p.wantedTimer = 16;
      if (stars > this.stats.highestWanted) this.stats.highestWanted = stars;
      if (stars >= 5) this.unlockAchievement('most_wanted');
      this.showToast(`Wanted Level: ${'★'.repeat(stars)}`, 'warning');
    } else {
      p.wantedTimer = 16;
    }
  }

  private performAttack() {
    if (this.interior) return;
    const p = this.player;
    const wDef = WEAPONS[p.selectedWeapon];
    if (!wDef || p.attackTimer > 0) return;

    p.attackTimer = wDef.cooldown;

    // Aim toward mouse cursor cleanly for drive-by shooting inside cars too!
    const aimAngle = p.inVehicleUid
      ? Math.atan2(
          this.cameraY + (this.mouseY - window.innerHeight / 2) / (this.zoom * this.settings.pixelScale * 0.68) - p.y,
          this.cameraX + (this.mouseX - window.innerWidth / 2) / (this.zoom * this.settings.pixelScale * 0.68) - p.x
        )
      : p.angle;

    if (wDef.kind === 'projectile' || p.inVehicleUid) {
      const fireColor = wDef.kind === 'projectile' ? wDef.color : '#38bdf8';
      const fireDmg = wDef.kind === 'projectile' ? wDef.damage : 28;
      const fireSpd = wDef.speed ?? 600;
      const cost = wDef.kind === 'projectile' ? wDef.ammoCost : 0;
      if (cost > 0 && p.ammo < cost) {
        this.showToast('Out of ammo! Press [P] Phone to refill!', 'warning');
        return;
      }
      if (cost > 0) p.ammo -= cost;
      this.audio.playSfx('blaster');
      this.projectiles.push({
        id: `pr_${Date.now()}_${Math.random()}`,
        x: p.x + Math.cos(aimAngle) * 18,
        y: p.y + Math.sin(aimAngle) * 18,
        vx: Math.cos(aimAngle) * fireSpd,
        vy: Math.sin(aimAngle) * fireSpd,
        damage: fireDmg,
        owner: 'player',
        color: fireColor,
        life: 0.9,
        radius: wDef.id === 'paint_cannon' ? 6 : 4,
      });
      this.screenShake = Math.max(this.screenShake, 0.25);
    } else {
      this.audio.playSfx('punch');
      this.spawnParticles(p.x + Math.cos(p.angle) * 26, p.y + Math.sin(p.angle) * 26, wDef.color, 5, 80);

      // Melee hits on NPCs
      for (const npc of this.npcs) {
        const d = Math.hypot(npc.x - p.x, npc.y - p.y);
        if (d <= wDef.range) {
          npc.health -= wDef.damage;
          npc.state = npc.isEnemy ? 'chase' : 'flee';
          if (npc.role === 'police') this.addWanted(28);
          else if (!npc.isEnemy) this.addWanted(14);
          this.audio.playSfx('hit');
          this.spawnParticles(npc.x, npc.y, '#ef4444', 6, 90);
          this.addFloatingText(npc.x, npc.y - 16, `-${wDef.damage}`, '#ef4444');
        }
      }

      // Melee hits on destructible props
      for (const pr of this.world.props) {
        if (pr.destroyed || !pr.destructible) continue;
        if (Math.hypot(pr.x - p.x, pr.y - p.y) <= wDef.range + 10) {
          pr.health -= wDef.damage;
          this.audio.playSfx('hit');
          if (pr.health <= 0) {
            pr.destroyed = true;
            this.stats.propsDestroyed++;
            this.spawnParticles(pr.x, pr.y, '#f59e0b', 10, 120);
            this.awardMoney(35, 'Crate Bonus');
          }
        }
      }
    }
  }

  private fireEnemyProjectile(x: number, y: number, angle: number, owner: 'enemy' | 'police', color: string) {
    this.projectiles.push({
      id: `ep_${Date.now()}_${Math.random()}`,
      x: x + Math.cos(angle) * 14,
      y: y + Math.sin(angle) * 14,
      vx: Math.cos(angle) * 380,
      vy: Math.sin(angle) * 380,
      damage: owner === 'police' ? 10 : 8,
      owner,
      color,
      life: 1.1,
      radius: 4,
    });
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.life -= dt;
      if (pr.life <= 0 || this.collidesWorld(pr.x, pr.y, 2)) {
        this.spawnParticles(pr.x, pr.y, pr.color, 4, 60);
        this.projectiles.splice(i, 1);
        continue;
      }

      if (pr.owner === 'player') {
        let hit = false;
        for (const npc of this.npcs) {
          if (Math.hypot(npc.x - pr.x, npc.y - pr.y) < 16) {
            npc.health -= pr.damage;
            npc.aggro = npc.isEnemy || npc.role === 'police';
            if (!npc.aggro) npc.state = 'flee';
            this.addWanted(npc.role === 'police' ? 28 : npc.isEnemy ? 6 : 16);
            this.audio.playSfx('hit');
            this.spawnParticles(npc.x, npc.y, '#ef4444', 7, 100);
            this.addFloatingText(npc.x, npc.y - 16, `-${pr.damage}`, pr.color);
            hit = true;
            break;
          }
        }
        if (!hit) {
          for (const v of this.vehicles) {
            if (v.uid === this.player.inVehicleUid || v.specId === 'train_loco') continue;
            const spec = VEHICLE_MAP[v.specId];
            if (!spec) continue;
            if (Math.hypot(v.x - pr.x, v.y - pr.y) < Math.max(spec.width, spec.height) * 0.48) {
              v.health -= pr.damage;
              this.spawnParticles(pr.x, pr.y, '#facc15', 6, 90);
              this.audio.playSfx('hit');
              if (v.health <= 0) {
                this.explodeVehicle(v);
              }
              hit = true;
              break;
            }
          }
        }
        if (!hit) {
          for (const prop of this.world.props) {
            if (!prop.destroyed && prop.destructible && Math.hypot(prop.x - pr.x, prop.y - pr.y) < prop.radius + 10) {
              prop.health -= pr.damage;
              if (prop.health <= 0) {
                prop.destroyed = true;
                this.stats.propsDestroyed++;
                this.awardMoney(40, 'Destroyed!');
                this.spawnParticles(prop.x, prop.y, '#f59e0b', 14, 140);
                this.explosions.push({ x: prop.x, y: prop.y, life: 0.55, maxLife: 0.55, radius: prop.kind === 'barrel' ? 48 : 30 });
                this.screenShake = Math.max(this.screenShake, prop.kind === 'barrel' ? 0.7 : 0.35);
                this.audio.playSfx('crash');
              }
              if (pr.radius >= 6) {
                this.explodeArea(pr.x, pr.y, 70, 55);
              }
              hit = true;
              break;
            }
          }
        }
        if (hit) this.projectiles.splice(i, 1);
      } else {
        if (!this.interior && Math.hypot(this.player.x - pr.x, this.player.y - pr.y) < 16) {
          this.damagePlayer(pr.damage);
          this.projectiles.splice(i, 1);
        }
      }
    }
  }

  private damagePlayer(amount: number) {
    const p = this.player;
    if (p.invulnerableTimer > 0) return;
    if (p.armor > 0) {
      const absorb = Math.min(p.armor, amount * 0.65);
      p.armor -= absorb;
      amount -= absorb;
    }
    p.health -= amount;
    this.screenShake = Math.max(this.screenShake, 0.35);
    if (p.health <= 0) {
      p.health = 0;
      this.screen = p.wanted > 0 ? 'BUSTED' : 'WASTED';
      this.emitHud();
    }
  }

  private updateParticlesAndTexts(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.92;
      pt.vy *= 0.92;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y -= 28 * dt;
      ft.life -= dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
    for (let i = this.explosions.length - 1; i >= 0; i--) {
      this.explosions[i].life -= dt;
      if (this.explosions[i].life <= 0) this.explosions.splice(i, 1);
    }
    for (let i = this.skidMarks.length - 1; i >= 0; i--) {
      this.skidMarks[i].alpha -= dt * 0.02;
      if (this.skidMarks[i].alpha <= 0) this.skidMarks.splice(i, 1);
    }
  }

  private updateCollectibles() {
    if (this.interior || this.player.inVehicleUid) return;
    for (const col of this.world.collectibles) {
      if (col.collected) continue;
      if (Math.hypot(col.x - this.player.x, col.y - this.player.y) < 28) {
        col.collected = true;
        this.stats.collectiblesFound++;
        this.awardMoney(col.value, col.label);
        this.inventory.push({
          id: col.id, name: col.label, category: 'collectible', quantity: 1,
          description: `Rare treasure discovered in ${DISTRICT_NAMES[col.district]}.`,
        });
        this.audio.playSfx('mission');
        if (this.stats.collectiblesFound >= 10) this.unlockAchievement('collector');
      }
    }
  }

  // ==================== INTERACTIONS (E / F) ====================

  private updateContextPrompt() {
    this.prompt = null;
    const p = this.player;

    if (this.interior) {
      if (Math.hypot(p.x - this.interior.exitX, p.y - (this.interior.h - 24)) < 46) {
        this.prompt = { key: 'E', text: `Exit ${this.interior.name}` };
        return;
      }
      for (const pr of this.interior.props) {
        if (!pr.interact) continue;
        const cx = pr.x + pr.w / 2;
        const cy = pr.y + pr.h / 2;
        if (Math.hypot(p.x - cx, p.y - cy) < Math.max(pr.w, pr.h) * 0.7 + 26) {
          this.prompt = { key: 'E', text: pr.label || 'Interact' };
          return;
        }
      }
      return;
    }

    if (p.inVehicleUid) {
      const v = this.vehicles.find((x) => x.uid === p.inVehicleUid);
      if (v) {
        const spec = VEHICLE_MAP[v.specId];
        this.prompt = { key: 'F', text: `Exit ${spec.name} · [R] Radio · [L] Lights` };
      }
      return;
    }

    // Nearby vehicle
    const nearestV = this.getActiveOrNearestVehicle(58);
    if (nearestV) {
      const spec = VEHICLE_MAP[nearestV.specId];
      this.prompt = { key: 'E', text: `Enter ${spec.name}` };
      return;
    }

    // Nearby enterable building door
    for (const b of this.world.buildings) {
      if (!b.enterable) continue;
      if (Math.hypot(p.x - b.doorX, p.y - b.doorY) < 42) {
        this.prompt = { key: 'E', text: `Enter ${b.name}` };
        return;
      }
    }

    // Nearby interactive outdoor prop (ATM, Vending, Fishing Spot)
    for (const pr of this.world.props) {
      if (pr.kind === 'atm_outdoor' || pr.kind === 'vending_outdoor' || pr.kind === 'fishing_spot') {
        if (Math.hypot(p.x - pr.x, p.y - pr.y) < 42) {
          this.prompt = { key: 'E', text: pr.label || 'Interact' };
          return;
        }
      }
    }

    // Nearby NPC talk
    const nearNpc = this.npcs.find((n) => Math.hypot(n.x - p.x, n.y - p.y) < 38);
    if (nearNpc) {
      this.prompt = { key: 'E', text: `Talk to ${nearNpc.name}` };
    }
  }

  public handleInteract() {
    const p = this.player;

    if (this.interior) {
      if (Math.hypot(p.x - this.interior.exitX, p.y - (this.interior.h - 24)) < 50) {
        this.exitInterior();
        return;
      }
      for (const pr of this.interior.props) {
        if (!pr.interact) continue;
        const cx = pr.x + pr.w / 2;
        const cy = pr.y + pr.h / 2;
        if (Math.hypot(p.x - cx, p.y - cy) < Math.max(pr.w, pr.h) * 0.7 + 30) {
          this.triggerInteriorProp(pr.interact);
          return;
        }
      }
      return;
    }

    if (p.inVehicleUid) {
      this.exitVehicleOrInterior();
      return;
    }

    // 1. Enter or HIJACK nearest vehicle (generous 92px radius — even moving traffic!)
    const nearestV = this.getActiveOrNearestVehicle(92);
    if (nearestV) {
      this.enterVehicle(nearestV);
      return;
    }

    // 2. Enter building
    for (const b of this.world.buildings) {
      if (!b.enterable) continue;
      if (Math.hypot(p.x - b.doorX, p.y - b.doorY) < 56) {
        this.enterBuilding(b);
        return;
      }
    }

    // 3. Outdoor props
    for (const pr of this.world.props) {
      if (Math.hypot(p.x - pr.x, p.y - pr.y) < 52) {
        if (pr.kind === 'atm_outdoor') { this.onOverlayRequest('ATM'); return; }
        if (pr.kind === 'vending_outdoor') { this.onOverlayRequest('VENDING'); return; }
        if (pr.kind === 'fishing_spot') { this.onOverlayRequest('FISHING'); return; }
      }
    }

    // 4. Talk to NPC
    const nearNpc = this.npcs.find((n) => Math.hypot(n.x - p.x, n.y - p.y) < 48);
    if (nearNpc) {
      nearNpc.speech = NPC_CHAT[Math.floor(Math.random() * NPC_CHAT.length)];
      nearNpc.speechTimer = 4;
      this.audio.playSfx('click');
      this.advanceMissionIfMatch('talk');
    }
  }

  private enterVehicle(v: VehicleEntity) {
    const spec = VEHICLE_MAP[v.specId];
    // Eject startled traffic/police driver onto the street on hijack!
    if (v.driver === 'traffic' || v.driver === 'police') {
      const ejected = createNPC(
        `ejected_${Date.now()}`,
        v.x - Math.sin(v.angle) * 32,
        v.y + Math.cos(v.angle) * 32,
        v.driver === 'police' ? 'police' : 'citizen',
        Math.random
      );
      ejected.state = v.driver === 'police' ? 'chase' : 'flee';
      ejected.speech = v.driver === 'police' ? 'STOP! THIEF!' : 'Hey! My car!';
      ejected.speechTimer = 3.5;
      this.npcs.push(ejected);
      this.addWanted(v.driver === 'police' ? 28 : 14);
      v.speed *= 0.25;
    }

    this.player.inVehicleUid = v.uid;
    v.driver = 'player';
    v.lightsOn = this.timeOfDay >= 19 || this.timeOfDay < 6.5;
    this.audio.playSfx('door');
    this.showToast(`Driving ${spec.name}`, 'info');

    if (!this.stats.vehiclesDriven.includes(spec.id)) {
      this.stats.vehiclesDriven.push(spec.id);
      if (this.stats.vehiclesDriven.length >= 8) this.unlockAchievement('car_buff');
    }
    this.unlockAchievement('first_wheels');
    if (spec.domain === 'air') this.unlockAchievement('pilot');
    if (spec.domain === 'water') this.unlockAchievement('captain');
    if (spec.domain === 'rail') this.unlockAchievement('conductor');
    if (spec.vClass === 'police') this.addWanted(12);

    this.advanceMissionIfMatch('drive_vehicle', spec.vClass);
    this.emitHud();
  }

  // ==================== FULL SANDBOX & CHAOS ACTIONS ====================

  public explodeArea(x: number, y: number, radius: number, damage: number) {
    this.explosions.push({ x, y, life: 0.65, maxLife: 0.65, radius: radius * 0.72 });
    this.spawnParticles(x, y, '#f97316', 22, 180);
    this.spawnParticles(x, y, '#fde047', 12, 120);
    this.screenShake = Math.max(this.screenShake, 0.85);
    this.audio.playSfx('crash');
    this.audio.playSfx('thunder');

    for (const npc of this.npcs) {
      if (npc.role === 'guard' && !npc.isEnemy) continue;
      if (Math.hypot(npc.x - x, npc.y - y) < radius) {
        npc.health -= damage;
        npc.state = 'flee';
      }
    }
    for (const pr of this.world.props) {
      if (!pr.destroyed && pr.destructible && Math.hypot(pr.x - x, pr.y - y) < radius) {
        pr.destroyed = true;
        this.stats.propsDestroyed++;
      }
    }
    for (const v of [...this.vehicles]) {
      if (v.specId === 'train_loco') continue;
      if (Math.hypot(v.x - x, v.y - y) < radius && v.uid !== this.player.inVehicleUid) {
        v.health -= damage * 1.4;
        if (v.health <= 0) this.explodeVehicle(v);
      }
    }
  }

  private explodeVehicle(v: VehicleEntity) {
    const idx = this.vehicles.findIndex((x) => x.uid === v.uid);
    if (idx === -1) return;
    const vx = v.x;
    const vy = v.y;
    const wasPlayer = v.uid === this.player.inVehicleUid;
    this.vehicles.splice(idx, 1);
    if (wasPlayer) this.player.inVehicleUid = null;
    this.explodeArea(vx, vy, 110, 75);
    this.addWanted(25);
    this.awardMoney(350, 'BOOM! Vehicle Bonus');
    // Spawn replacement vehicle cleanly far away to keep city busy
    const freshSpec = ['sedan_civic', 'taxi_cab', 'sports_comet', 'suv_mesa'][Math.floor(Math.random() * 4)];
    const spec = VEHICLE_MAP[freshSpec];
    this.vehicles.push({
      uid: `v_resp_${Date.now()}_${Math.random()}`,
      specId: freshSpec,
      x: (38 + Math.random() * 68) * TILE_SIZE,
      y: ROAD_YS[Math.floor(Math.random() * ROAD_YS.length)] * TILE_SIZE + 16,
      angle: 0, speed: 95, vx: 0, vy: 0, steerAngle: 0,
      color: spec.defaultColors[0], health: spec.maxHealth, maxHealth: spec.maxHealth,
      altitude: 0, lightsOn: true, sirenOn: false, braking: false,
      owned: false, driver: 'traffic', trafficAxis: 'h', trafficDir: 1,
      smokeTimer: 0, upgradeLevel: 0,
    });
  }

  public triggerChaosBlast() {
    if (this.interior) return;
    const dist = 78;
    const tx = this.player.x + Math.cos(this.player.angle) * dist;
    const ty = this.player.y + Math.sin(this.player.angle) * dist;
    this.explodeArea(tx, ty, 95, 85);
    this.addWanted(20);
    this.emitHud();
  }

  public detonateNearbyVehicles() {
    const targets = this.vehicles.filter((v) => v.uid !== this.player.inVehicleUid && v.specId !== 'train_loco' && Math.hypot(v.x - this.player.x, v.y - this.player.y) < 380);
    if (targets.length === 0) {
      this.explodeArea(this.player.x + 80, this.player.y, 90, 60);
      return;
    }
    targets.slice(0, 6).forEach((v) => this.explodeVehicle(v));
    this.showToast('BOOM! Chain Explosion!', 'warning');
    this.emitHud();
  }

  public spawnAnyVehicle(specId: string) {
    const spec = VEHICLE_MAP[specId];
    if (!spec) return;
    if (this.interior) this.exitInterior();
    const ang = this.player.angle;
    const v: VehicleEntity = {
      uid: `v_free_${Date.now()}`,
      specId,
      x: this.player.x + Math.cos(ang) * 70,
      y: this.player.y + Math.sin(ang) * 70,
      angle: ang,
      speed: 0, vx: 0, vy: 0, steerAngle: 0,
      color: spec.defaultColors[0],
      health: spec.maxHealth, maxHealth: spec.maxHealth,
      altitude: 0, lightsOn: true, sirenOn: false, braking: false,
      owned: true, driver: 'none', smokeTimer: 0, upgradeLevel: 3,
    };
    this.vehicles.push(v);
    this.showToast(`${spec.name} spawned! Press [E]`, 'success');
    this.audio.playSfx('pickup');
    this.emitHud();
  }

  public spawnBodyguard() {
    const ally = createNPC(`ally_${Date.now()}`, this.player.x + 36, this.player.y + 12, 'guard', Math.random, 'Bodyguard');
    ally.shirt = '#22c55e';
    ally.health = 200;
    ally.maxHealth = 200;
    ally.isEnemy = false;
    ally.speech = 'Got your back!';
    ally.speechTimer = 3.5;
    this.npcs.push(ally);
    this.showToast('Armed Bodyguard Joined You!', 'success');
    this.audio.playSfx('pickup');
    this.emitHud();
  }

  public teleportTo(x: number, y: number, label: string) {
    if (this.interior) {
      this.interior = null;
      this.player.interiorId = null;
      this.activeShopContext = null;
    }
    this.player.inVehicleUid = null;
    this.player.x = x;
    this.player.y = y;
    this.cameraX = x;
    this.cameraY = y;
    this.showToast(`Teleported to ${label}`, 'info');
    this.audio.playSfx('door');
    this.emitHud();
  }

  public sandboxHealAndGear() {
    this.player.health = this.player.maxHealth;
    this.player.stamina = this.player.maxStamina;
    this.player.armor = this.player.maxArmor;
    this.player.ammo = Math.max(this.player.ammo, 250);
    this.showToast('Full HP, Armor & 250 Ammo!', 'success');
    this.audio.playSfx('levelup');
    this.emitHud();
  }

  public sandboxGiveCash(amount: number) {
    this.awardMoney(amount, 'Sandbox Bonus');
    this.audio.playSfx('cash');
    this.emitHud();
  }

  public sandboxSetWanted(stars: number) {
    this.player.wanted = Math.max(0, Math.min(5, stars));
    this.player.wantedPoints = this.player.wanted * 25;
    this.player.wantedTimer = this.player.wanted > 0 ? 18 : 0;
    this.showToast(stars === 0 ? 'Wanted Level Cleared!' : `Wanted Level: ${'★'.repeat(stars)}`, stars === 0 ? 'success' : 'warning');
    this.emitHud();
  }

  private exitVehicleOrInterior() {
    if (this.interior) {
      this.exitInterior();
      return;
    }
    const v = this.vehicles.find((x) => x.uid === this.player.inVehicleUid);
    if (v) {
      v.driver = v.specId === 'train_loco' ? 'traffic' : 'none';
      v.altitude = 0;
      const spec = VEHICLE_MAP[v.specId];
      this.player.x = v.x - Math.sin(v.angle) * (spec.height * 0.9 + 16);
      this.player.y = v.y + Math.cos(v.angle) * (spec.height * 0.9 + 16);
      this.player.inVehicleUid = null;
      this.audio.playSfx('door');
      this.emitHud();
    }
  }

  private enterBuilding(b: Building) {
    this.exteriorReturnPos = { x: b.doorX, y: b.doorY + 18 };
    this.interior = buildInteriorScene(b, 1);
    this.player.interiorId = b.id;
    this.player.interiorFloor = 1;
    this.player.x = this.interior.exitX;
    this.player.y = this.interior.exitY - 12;
    this.activeShopContext = { buildingId: b.id, name: b.name, category: b.category };
    this.audio.playSfx('door');
    this.showToast(`Entered ${b.name}`, 'info');

    if (!this.stats.buildingsVisited.includes(b.category)) {
      this.stats.buildingsVisited.push(b.category);
      if (this.stats.buildingsVisited.length >= 5) this.unlockAchievement('interior_explorer');
    }
    this.advanceMissionIfMatch('enter_building', undefined, b.category);
    this.emitHud();
  }

  private exitInterior() {
    this.interior = null;
    this.player.interiorId = null;
    this.player.x = this.exteriorReturnPos.x;
    this.player.y = this.exteriorReturnPos.y;
    this.activeShopContext = null;
    this.audio.playSfx('door');
    this.emitHud();
  }

  private triggerInteriorProp(action: string) {
    if (!this.interior) return;
    switch (action) {
      case 'shop':
        this.onOverlayRequest('SHOP');
        break;
      case 'atm':
        this.onOverlayRequest('ATM');
        break;
      case 'vending':
        this.onOverlayRequest('VENDING');
        break;
      case 'garage':
        this.onOverlayRequest('GARAGE');
        break;
      case 'wardrobe':
        this.onOverlayRequest('CHARACTER');
        break;
      case 'mission':
        this.onOverlayRequest('MISSIONS');
        break;
      case 'heal':
        if (this.player.money >= 100) {
          this.player.money -= 100;
          this.player.health = this.player.maxHealth;
          this.player.stamina = this.player.maxStamina;
          this.showToast('Full medical recovery! (-$100)', 'success');
          this.audio.playSfx('cash');
        } else {
          this.showToast('Need $100 for treatment.', 'warning');
        }
        break;
      case 'rest':
        this.player.health = this.player.maxHealth;
        this.player.stamina = this.player.maxStamina;
        this.timeOfDay = (this.timeOfDay + 6) % 24;
        this.showToast('Rested! Health & stamina fully restored.', 'success');
        this.audio.playSfx('pickup');
        break;
      case 'elevator': {
        const b = this.world.buildings.find((x) => x.id === this.interior!.buildingId);
        if (b && (b.floors ?? 1) > 1) {
          const nextFloor = (this.interior.floor % (b.floors ?? 1)) + 1;
          this.interior = buildInteriorScene(b, nextFloor);
          this.player.interiorFloor = nextFloor;
          this.showToast(`Elevator arrived at Floor ${nextFloor}`, 'info');
          this.audio.playSfx('door');
        }
        break;
      }
      case 'vault':
        this.addWanted(35);
        this.awardMoney(1200, 'Vault Cash Bundle');
        this.showToast('Security alarm triggered! Escape LPPD!', 'warning');
        break;
      case 'dance':
        this.player.stamina = this.player.maxStamina;
        this.showToast('Vibing on the dancefloor! Stamina refilled!', 'success');
        this.spawnParticles(this.player.x, this.player.y, '#ec4899', 14, 120);
        break;
    }
    this.emitHud();
  }

  private toggleLights() {
    const v = this.vehicles.find((x) => x.uid === this.player.inVehicleUid);
    if (v) {
      v.lightsOn = !v.lightsOn;
      this.audio.playSfx('click');
    }
  }

  private toggleSiren() {
    const v = this.vehicles.find((x) => x.uid === this.player.inVehicleUid);
    if (v && (v.specId === 'police_cruiser' || v.specId === 'ambulance' || v.specId === 'firetruck')) {
      v.sirenOn = !v.sirenOn;
      this.audio.playSfx('horn');
    }
  }

  private honkHorn() {
    if (this.player.inVehicleUid) {
      this.audio.playSfx('horn');
      this.addFloatingText(this.player.x, this.player.y - 24, 'HONK!', '#fef08a');
    }
  }

  // ==================== MISSIONS & WORLD EVENTS ====================

  private getCurrentMissionTarget(): { x: number; y: number; label: string } | null {
    if (!this.activeMission) return null;
    const obj = this.activeMission.objectives[this.missionObjIndex];
    if (!obj) return null;
    if (obj.type === 'race' && obj.checkpoints && obj.checkpoints[this.missionCheckpointIndex]) {
      const cp = obj.checkpoints[this.missionCheckpointIndex];
      return { x: cp.x, y: cp.y, label: obj.label };
    }
    if (obj.x !== undefined && obj.y !== undefined) {
      return { x: obj.x, y: obj.y, label: obj.label };
    }
    return null;
  }

  private updateMissionProgress(dt: number) {
    if (!this.activeMission) return;
    if (this.missionTimer !== null) {
      this.missionTimer -= dt;
      if (this.missionTimer <= 0) {
        this.showToast(`Mission failed (time ran out): ${this.activeMission.title}`, 'warning');
        this.activeMission = null;
        this.missionTimer = null;
        return;
      }
    }

    const obj = this.activeMission.objectives[this.missionObjIndex];
    if (!obj) return;

    if ((obj.type === 'goto' || obj.type === 'collect' || obj.type === 'deliver') && obj.x !== undefined && obj.y !== undefined) {
      if (Math.hypot(this.player.x - obj.x, this.player.y - obj.y) < (obj.radius ?? 72)) {
        this.nextObjective();
      }
    } else if (obj.type === 'race' && obj.checkpoints) {
      const cp = obj.checkpoints[this.missionCheckpointIndex];
      if (cp && Math.hypot(this.player.x - cp.x, this.player.y - cp.y) < 76) {
        this.audio.playSfx('pickup');
        this.spawnParticles(cp.x, cp.y, '#facc15', 10, 100);
        this.missionCheckpointIndex++;
        if (this.missionCheckpointIndex >= obj.checkpoints.length) {
          this.missionCheckpointIndex = 0;
          this.nextObjective();
        }
      }
    } else if (obj.type === 'escape_police' && this.player.wanted === 0) {
      this.nextObjective();
    }
  }

  private advanceMissionIfMatch(type: string, vClass?: string, bCat?: BuildingCategory) {
    if (!this.activeMission) return;
    const obj = this.activeMission.objectives[this.missionObjIndex];
    if (!obj || obj.type !== type) return;

    if (type === 'drive_vehicle') {
      if (obj.vehicleClass && vClass && vClass !== obj.vehicleClass && !(obj.vehicleClass === 'airplane' && vClass === 'helicopter')) return;
      this.nextObjective();
    } else if (type === 'enter_building') {
      if (obj.buildingCategory && bCat !== obj.buildingCategory) return;
      this.nextObjective();
    } else if (type === 'defeat' || type === 'fish') {
      obj.current = (obj.current ?? 0) + 1;
      if (obj.current >= (obj.count ?? 1)) this.nextObjective();
    } else {
      this.nextObjective();
    }
  }

  private nextObjective() {
    if (!this.activeMission) return;
    this.missionObjIndex++;
    if (this.missionObjIndex >= this.activeMission.objectives.length) {
      this.completeActiveMission();
    } else {
      this.audio.playSfx('pickup');
      const next = this.activeMission.objectives[this.missionObjIndex];
      this.showToast(`Next: ${next.label}`, 'mission');
    }
  }

  private completeActiveMission() {
    const m = this.activeMission!;
    this.activeMission = null;
    this.missionTimer = null;
    if (!this.completedMissionIds.includes(m.id)) {
      this.completedMissionIds.push(m.id);
      this.stats.missionsCompleted = this.completedMissionIds.length;
    }
    if (m.category === 'racing') this.stats.racesWon++;
    this.awardMoney(m.rewardCash, `Mission Complete: ${m.title}`);
    this.awardXp(m.rewardXp);
    if (m.rewardItem) {
      this.inventory.push({
        id: `rew_${m.id}`, name: m.rewardItem, category: 'mission', quantity: 1,
        description: `Reward earned from ${m.title}.`,
      });
    }
    this.audio.playSfx('mission');
    this.unlockAchievement('first_mission');
    if (this.completedMissionIds.length >= 10) this.unlockAchievement('ten_missions');
    if (this.completedMissionIds.length >= 50) this.unlockAchievement('fifty_missions');
    this.saveGame(1, true);
    this.emitHud();
  }

  private spawnRandomWorldEvent() {
    const spots = [
      { x: 64 * TILE_SIZE, y: 80 * TILE_SIZE, title: 'Armored Cash Drop', reward: 1200 },
      { x: 24 * TILE_SIZE, y: 74 * TILE_SIZE, title: 'Boardwalk Crate Bonus', reward: 950 },
      { x: 118 * TILE_SIZE, y: 70 * TILE_SIZE, title: 'Eastgate Contraband', reward: 1500 },
      { x: 48 * TILE_SIZE, y: 34 * TILE_SIZE, title: 'Suburban Lost Briefcase', reward: 1100 },
    ];
    const pick = spots[Math.floor(Math.random() * spots.length)];
    this.worldEvent = {
      id: `we_${Date.now()}`,
      title: pick.title,
      description: 'Grab the glowing pink beacon before it expires!',
      x: pick.x,
      y: pick.y,
      reward: pick.reward,
      timer: 55,
      kind: 'cash_drop',
    };
    this.showToast(`World Event: ${pick.title} ($${pick.reward})`, 'info');
  }

  // ==================== HELPERS ====================

  private awardMoney(amount: number, reason: string) {
    this.player.money += amount;
    this.stats.moneyEarned += amount;
    this.addFloatingText(this.player.x, this.player.y - 26, `+$${amount.toLocaleString()}`, '#4ade80');
    this.showToast(`${reason} · +$${amount.toLocaleString()}`, 'money');
  }

  private awardXp(xp: number) {
    this.player.xp += xp;
    const needed = this.player.level * 500;
    if (this.player.xp >= needed) {
      this.player.level++;
      this.player.maxHealth += 10;
      this.player.health = this.player.maxHealth;
      this.audio.playSfx('levelup');
      this.showToast(`Level Up! Now Level ${this.player.level} (+10 Max HP)`, 'success');
    }
  }

  private unlockAchievement(id: string) {
    if (this.unlockedAchievements.includes(id)) return;
    this.unlockedAchievements.push(id);
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (def) {
      this.showToast(`Achievement Unlocked: ${def.title}`, 'success');
      this.audio.playSfx('levelup');
    }
  }

  private showToast(text: string, kind: 'info' | 'success' | 'warning' | 'money' | 'mission') {
    this.toast = { text, kind, id: this.toastSeq++ };
    this.toastTimer = 3.2;
  }

  private addFloatingText(x: number, y: number, text: string, color: string) {
    this.floatingTexts.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
  }

  private spawnParticles(x: number, y: number, color: string, count: number, speed: number) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.7) * speed;
      this.particles.push({
        x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
        size: 3 + Math.random() * 4, color, alpha: 1, life: 0.35 + Math.random() * 0.25, maxLife: 0.6,
      });
    }
  }

  private getTileAt(wx: number, wy: number) {
    const tx = Math.max(0, Math.min(MAP_TILES - 1, Math.floor(wx / TILE_SIZE)));
    const ty = Math.max(0, Math.min(MAP_TILES - 1, Math.floor(wy / TILE_SIZE)));
    return this.world.tiles[ty][tx];
  }

  private collidesWorld(x: number, y: number, r: number): boolean {
    for (const b of this.world.buildings) {
      if (x + r > b.x && x - r < b.x + b.w && y + r > b.y && y - r < b.y + b.h) {
        return true;
      }
    }
    return false;
  }

  private getActiveOrNearestVehicle(maxDist: number): VehicleEntity | null {
    if (this.player.inVehicleUid) {
      return this.vehicles.find((v) => v.uid === this.player.inVehicleUid) || null;
    }
    let best: VehicleEntity | null = null;
    let bestD = maxDist;
    for (const v of this.vehicles) {
      const d = Math.hypot(v.x - this.player.x, v.y - this.player.y);
      if (d < bestD) {
        bestD = d;
        best = v;
      }
    }
    return best;
  }

  private emitHud() {
    const p = this.player;
    const dist = getDistrictAt(p.x, p.y);
    const veh = p.inVehicleUid ? this.vehicles.find((x) => x.uid === p.inVehicleUid) : null;
    const spec = veh ? VEHICLE_MAP[veh.specId] : null;
    const target = this.getCurrentMissionTarget();
    const curObj = this.activeMission?.objectives[this.missionObjIndex];

    const snap: HudSnapshot = {
      screen: this.screen,
      mode: this.mode,
      player: {
        x: Math.round(p.x),
        y: Math.round(p.y),
        health: Math.round(p.health),
        maxHealth: p.maxHealth,
        stamina: Math.round(p.stamina),
        maxStamina: p.maxStamina,
        armor: Math.round(p.armor),
        maxArmor: p.maxArmor,
        money: Math.round(p.money),
        bank: Math.round(p.bank),
        xp: p.xp,
        level: p.level,
        wanted: p.wanted,
        wantedEscaping: p.wanted > 0 && p.wantedTimer < 14,
        wantedProgress: Math.max(0, Math.min(1, p.wantedTimer / 16)),
        selectedWeapon: p.selectedWeapon,
        ammo: p.ammo,
        swimming: p.swimming,
        crouching: p.crouching,
        interiorName: this.interior?.name ?? null,
        interiorFloor: this.interior?.floor ?? 1,
        appearance: { ...p.appearance },
      },
      district: dist,
      districtName: this.interior ? this.interior.name : DISTRICT_NAMES[dist],
      timeOfDay: this.timeOfDay,
      dayCount: this.dayCount,
      weather: this.weather,
      season: this.season,
      vehicle: veh && spec ? {
        uid: veh.uid,
        name: spec.name,
        vClass: spec.vClass,
        speedKmh: Math.round(Math.abs(veh.speed) * 0.42),
        health: Math.round(veh.health),
        maxHealth: veh.maxHealth,
        color: veh.color,
        lightsOn: veh.lightsOn,
        sirenOn: veh.sirenOn,
        altitude: Math.round(veh.altitude),
        domain: spec.domain,
        upgradeLevel: veh.upgradeLevel,
      } : null,
      radioStation: RADIO_STATIONS[this.radioIndex],
      activeMission: this.activeMission && curObj ? {
        id: this.activeMission.id,
        num: this.activeMission.num,
        title: this.activeMission.title,
        category: this.activeMission.category,
        objectiveText: curObj.label,
        progress: curObj.type === 'race' ? this.missionCheckpointIndex : (curObj.current ?? 0),
        target: curObj.type === 'race' ? (curObj.checkpoints?.length ?? 1) : (curObj.count ?? 1),
        rewardCash: this.activeMission.rewardCash,
        timeLeft: this.missionTimer !== null ? Math.ceil(this.missionTimer) : null,
        targetX: target?.x,
        targetY: target?.y,
      } : null,
      cutscene: this.activeCutscene ? {
        missionTitle: this.activeCutscene.mission.title,
        line: this.activeCutscene.lines[this.activeCutscene.index],
        index: this.activeCutscene.index,
        total: this.activeCutscene.lines.length,
      } : null,
      prompt: this.prompt,
      toast: this.toast,
      worldEvent: this.worldEvent,
      fps: this.fps,
      completedMissionIds: [...this.completedMissionIds],
      ownedVehicleIds: [...this.ownedVehicleIds],
      ownedBuildingIds: [...this.ownedBuildingIds],
      inventory: this.inventory.map((i) => ({ ...i })),
      collectiblesFound: this.stats.collectiblesFound,
      collectiblesTotal: this.world.collectibles.length,
      unlockedAchievements: [...this.unlockedAchievements],
      stats: { ...this.stats, bestScore: this.computeScore() },
      waypoint: this.waypoint,
      activeShopContext: this.activeShopContext,
    };

    this.onHudUpdate(snap);
  }
}
