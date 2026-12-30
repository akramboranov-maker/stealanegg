import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  CARPET_LENGTH,
  CARPET_WIDTH,
  CARPET_Z,
  EGG_CATALOG,
  EGG_MAP,
  MAX_PEDESTALS,
  PEN_LEVELS,
  PET_MAP,
  PET_TIER_COLORS,
  PLAYER_PLOT_CENTER,
  PLOT_HALF_D,
  PLOT_HALF_W,
  RARITY_COLORS,
  RIVAL_PROFILES,
  SAFE_ZONE_Z,
  TRAIL_MAP,
  TREADMILL_LEVELS,
  UPGRADE_DEFS,
  ZONES,
  ZONE_GUARDIANS,
  GUARDIAN_BY_ZONE,
  formatMoney,
  getFuseResult,
  getRebirthCost,
  getUpgradeCost,
  getZoneAtZ,
  pickWeightedEgg,
  rollPetFromEgg,
  type EggDef,
  type GuardianDef,
  type RivalProfile,
} from './eggCatalog';
import {
  buildAvatarMesh,
  buildEggMesh,
  buildFuseMachine,
  buildMultiZoneWorld,
  buildPetMesh,
  buildSafeZoneLine,
  buildShopStall,
  buildTrailShopStall,
  buildTreadmill,
  buildUpgradePenSign,
  buildWoodenFence,
  buildZoneGuardian,
  type AvatarRig,
  type GuardianRig,
} from './models3d';
import { sound3d } from './sound3d';
import {
  createCarpetTexture,
  createLabelSprite,
  createStonePathTexture,
  createUpgradePenSignTexture,
  disposeLabelSprite,
  setTextureAnisotropy,
} from './textures3d';

const SAVE_KEY = 'steal_an_egg_3d_world_v3';

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();

export interface PedestalSlot {
  index: number;
  x: number;
  z: number;
  eggDefId: string | null;
  storedCash: number;
  eggMesh: THREE.Group | null;
  labelSprite: THREE.Sprite | null;
  padBase: THREE.Mesh;
  padRing: THREE.Mesh;
  beamMesh: THREE.Mesh | null;
}

export interface BasePlot {
  ownerId: string;
  name: string;
  color: string;
  centerX: number;
  centerZ: number;
  pedestals: PedestalSlot[];
  shieldMesh: THREE.Group;
  shieldActive: boolean;
  shieldTimer: number;
  shieldCooldown: number;
  shieldLabel: THREE.Sprite;
  lockPadPos: [number, number];
  collectPadPos: [number, number];
}

interface WorldEgg {
  uid: number;
  def: EggDef;
  x: number;
  z: number;
  onCarpet: boolean;
  zoneId: string;
  mesh: THREE.Group;
  label: THREE.Sprite;
  beam: THREE.Mesh;
}

interface DroppedEgg {
  uid: number;
  def: EggDef;
  x: number;
  z: number;
  vy: number;
  y: number;
  mesh: THREE.Group;
  label: THREE.Sprite;
  age: number;
  stolenFrom: string | null;
}

interface RivalActor {
  profile: RivalProfile;
  rig: AvatarRig;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  vy: number;
  angle: number;
  spinX: number;
  spinZ: number;
  spinVx: number;
  spinVz: number;
  stunTimer: number;
  slapCooldown: number;
  swingTimer: number;
  carryingDefId: string | null;
  carryingFrom: string | null;
  carryMesh: THREE.Group | null;
  state: 'patrol' | 'to_carpet' | 'to_player' | 'return_home' | 'chase_player';
  targetEggUid: number | null;
  decisionTimer: number;
  walkPhase: number;
}

interface GuardianActor {
  def: GuardianDef;
  rig: GuardianRig;
  x: number;
  z: number;
  vx: number;
  vz: number;
  angle: number;
  patrolDir: number;
  enraged: boolean;
  stunTimer: number;
  phase: number;
  biteCooldown: number;
}

interface BurstParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface FloatingPopup {
  sprite: THREE.Sprite;
  vy: number;
  life: number;
}

export interface PedestalSnapshot {
  index: number;
  unlocked: boolean;
  eggId: string | null;
  eggName: string;
  rarity: string;
  incomePerSec: number;
  storedCash: number;
  price: number;
}

export interface HudSnapshot {
  started: boolean;
  cash: number;
  incomePerSec: number;
  pendingBaseCash: number;
  rebirths: number;
  rebirthCost: number;
  multiplier: number;
  speedPoints: number;
  onTreadmill: boolean;
  treadmillLevel: number;
  treadmillName: string;
  treadmillGain: number;
  treadmillNextCost: number | null;
  treadmillScreenColor: string;
  zoneName: string;
  zoneColor: string;
  penLevel: number;
  penSlots: number;
  penNextCost: number | null;
  shieldActive: boolean;
  shieldTimer: number;
  shieldCooldown: number;
  slapCooldown: number;
  carriedEgg: { id: string; name: string; rarity: string; stolenFrom: string | null } | null;
  pedestals: PedestalSnapshot[];
  fuseSlots: string[];
  slowMode: boolean;
  luckBoostActive: boolean;
  eventTimerSec: number;
  ownedTrails: string[];
  equippedTrail: string | null;
  upgrades: Record<string, number>;
  hatchedPets: Record<string, number>;
  totalSteals: number;
  totalHatched: number;
  discoveredEggs: string[];
  prompt: { key: string; text: string; color: string } | null;
  alert: string | null;
  toast: { id: number; text: string; color: string } | null;
  petReveal: { id: number; name: string; tier: string; tierColor: string; color: string; bonusPct: number } | null;
  muted: boolean;
  rivalsSummary: Array<{ name: string; color: string; eggs: number; locked: boolean }>;
}

interface SaveData {
  cash: number;
  speedPoints: number;
  treadmillLevel?: number;
  rebirths: number;
  penLevel: number;
  ownedTrails: string[];
  equippedTrail: string | null;
  upgrades: Record<string, number>;
  pedestals: Array<{ eggId: string | null; storedCash: number }>;
  fuseSlots: string[];
  hatchedPets: Record<string, number>;
  discoveredEggs: string[];
  totalSteals: number;
  totalHatched: number;
}

export class StealEggEngine {
  private container: HTMLElement;
  private onHudUpdate: (snap: HudSnapshot) => void;
  private onOpenModal: (m: 'shop' | 'trails' | 'eggs' | 'pets' | 'fuse' | 'rebirth') => void;

  private isSoftwareGl = false;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  private carpetTex!: THREE.CanvasTexture;
  private treadmillBeltTex!: THREE.CanvasTexture;
  private treadmillGroup: THREE.Group | null = null;
  private treadmillScreenMat: THREE.MeshBasicMaterial | null = null;
  private treadmillFrameMat: THREE.MeshStandardMaterial | null = null;
  private treadmillSideRails: THREE.Group | null = null;
  private treadmillTurboPods: THREE.Group | null = null;
  private treadmillWarpArch: THREE.Mesh | null = null;
  private treadmillSignSprite: THREE.Sprite | null = null;
  private treadmillTargetScale = 1.0;
  private treadmillCurScale = 1.0;
  private treadmillPop = 0;
  private penSignScreenMat: THREE.MeshBasicMaterial | null = null;
  private fuseLabelSprite: THREE.Sprite | null = null;
  private fuseMachineGroup: THREE.Group | null = null;
  private guardians: GuardianActor[] = [];

  private bases = new Map<string, BasePlot>();
  private worldEggs: WorldEgg[] = [];
  private droppedEggs: DroppedEgg[] = [];
  private rivals: RivalActor[] = [];
  private petMeshes: THREE.Group[] = [];
  private particles: BurstParticle[] = [];
  private popups: FloatingPopup[] = [];

  private treadmillPos: [number, number] = [-11.5, 14.5];
  private fusePos: [number, number] = [-26.5, 14.5];
  private shopPos: [number, number] = [11.5, 14.5];
  private trailShopPos: [number, number] = [26.5, 14.5];
  private penSignPos: [number, number] = [6.6, PLAYER_PLOT_CENTER[1] - PLOT_HALF_D - 0.5];

  // Player state
  private playerRig!: AvatarRig;
  private px = 0;
  private py = 0;
  private pz = 16;
  private pvx = 0;
  private pvy = 0;
  private pvz = 0;
  private pAngle = Math.PI;
  private pSpinX = 0;
  private pSpinZ = 0;
  private pSpinVx = 0;
  private pSpinVz = 0;
  private pGrounded = true;
  private walkPhase = 0;
  private slapCooldown = 0;
  private swingTimer = 0;
  private stunTimer = 0;
  private onTreadmill = false;
  private treadmillTick = 0;
  private trailSpawnTimer = 0;
  private carryingDefId: string | null = null;
  private carryingFrom: string | null = null;
  private carryMesh: THREE.Group | null = null;

  // Camera
  private camYaw = 0;
  private camPitch = 0.36;
  private camDist = 17.5;
  private camCurrentPos = new THREE.Vector3(0, 13, 34);
  private camCurrentLook = new THREE.Vector3(0, 2, 10);
  private isDragging = false;
  private lastDragX = 0;
  private lastDragY = 0;
  private screenShake = 0;
  private hitstop = 0;

  // Progression
  public started = false;
  private cash = 250;
  private speedPoints = 50;
  private treadmillLevel = 1;
  private rebirths = 0;
  private penLevel = 1;
  private ownedTrails = new Set<string>();
  private equippedTrail: string | null = null;
  private upgrades: Record<string, number> = { speed: 0, bat: 0, shield: 0, luck: 0, income: 0 };
  private fuseSlots: string[] = [];
  private hatchedPets: Record<string, number> = {};
  private discoveredEggs = new Set<string>();
  private totalSteals = 0;
  private totalHatched = 0;
  private slowMode = false;
  private luckBoostActive = false;
  private eventTimer = 180;

  // Timers
  private spawnTimer = 0.3;
  private nextUid = 1;
  private hudEmitTimer = 0;
  private saveTimer = 0;
  private toast: { id: number; text: string; color: string; timer: number } | null = null;
  private petReveal: { id: number; name: string; tier: string; tierColor: string; color: string; bonusPct: number; timer: number } | null = null;
  private alertText: string | null = null;
  private alertTimer = 0;
  private currentPrompt: { key: string; text: string; color: string } | null = null;
  private activePromptAction: (() => void) | null = null;

  private keys = new Set<string>();
  private particleGeo = new THREE.BoxGeometry(0.32, 0.32, 0.32);

  constructor(
    container: HTMLElement,
    onHudUpdate: (snap: HudSnapshot) => void,
    onOpenModal: (m: 'shop' | 'trails' | 'eggs' | 'pets' | 'fuse' | 'rebirth') => void,
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.onOpenModal = onOpenModal;

    this.initRenderer();
    this.initScene();
    this.loadSave();
    this.refreshPenVisuals();
    this.refreshTreadmillVisuals();
    this.seedInitialEggs();
    this.rebuildPlayerPets();
    this.bindEvents();
    this.emitHud();
    this.tick();
  }

  private initRenderer() {
    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    this.container.appendChild(this.renderer.domElement);
    setTextureAnisotropy(this.renderer.capabilities.getMaxAnisotropy());
  }

  private initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#38bdf8');
    this.scene.fog = new THREE.Fog('#7dd3fc', 110, 480);

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(60, w / h, 0.2, 920);
    this.camera.position.set(0, 13, 34);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight('#f0f9ff', '#3f6212', 0.95);
    hemi.position.set(0, 60, -40);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight('#fffbeb', 1.5);
    sun.position.set(32, 60, 28);
    sun.castShadow = !this.isSoftwareGl;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    const d = 52;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 160;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    this.scene.add(sun);

    // HUGE 6-zone corridor: FOREST -> DESERT -> ICE -> VOLCANO -> SKY HEAVEN -> ALIEN PLANET!
    buildMultiZoneWorld(this.scene);
    // Glowing Safe Zone border protecting ALL 5 players' pens!
    this.scene.add(buildSafeZoneLine(SAFE_ZONE_Z));

    // Carpet runway in Forest Hub
    const pathTex = createStonePathTexture(14, 2);
    const pathStrip = new THREE.Mesh(
      new THREE.BoxGeometry(CARPET_LENGTH + 8, 0.08, CARPET_WIDTH + 4.4),
      new THREE.MeshStandardMaterial({ map: pathTex, roughness: 0.7 }),
    );
    pathStrip.position.set(0, 0.04, CARPET_Z);
    pathStrip.receiveShadow = true;
    this.scene.add(pathStrip);

    this.carpetTex = createCarpetTexture();
    const carpet = new THREE.Mesh(
      new THREE.BoxGeometry(CARPET_LENGTH, 0.16, CARPET_WIDTH),
      new THREE.MeshStandardMaterial({ map: this.carpetTex, roughness: 0.52, metalness: 0.08 }),
    );
    carpet.position.set(0, 0.09, CARPET_Z);
    carpet.receiveShadow = true;
    this.scene.add(carpet);

    // Player wooden-fenced pen + Upgrade Pen Sign
    this.createBasePlot('player', 'YOUR PEN', '#22c55e', PLAYER_PLOT_CENTER[0], PLAYER_PLOT_CENTER[1]);
    const sign = buildUpgradePenSign(this.penSignPos[0], this.penSignPos[1], this.penLevel);
    this.penSignScreenMat = sign.screenMat;
    this.scene.add(sign.group);

    // 4 Rival wooden-fenced pens
    for (const r of RIVAL_PROFILES) {
      this.createBasePlot(r.id, `${r.name}'S PEN`, r.shirtColor, r.plotCenter[0], r.plotCenter[1]);
    }

    // Treadmill, Fuse Machine, Shop & Sell, Trail Shop!
    const tm = buildTreadmill(this.treadmillPos[0], this.treadmillPos[1]);
    this.treadmillBeltTex = tm.beltTex;
    this.treadmillGroup = tm.group;
    this.treadmillScreenMat = tm.screenMat;
    this.treadmillFrameMat = tm.frameMat;
    this.treadmillSideRails = tm.sideRails;
    this.treadmillTurboPods = tm.turboPods;
    this.treadmillWarpArch = tm.warpArch;
    this.treadmillSignSprite = tm.signSprite;
    this.scene.add(tm.group);

    const fm = buildFuseMachine(this.fusePos[0], this.fusePos[1]);
    this.fuseMachineGroup = fm.group;
    this.fuseLabelSprite = fm.label;
    this.scene.add(fm.group);

    this.scene.add(buildShopStall(this.shopPos[0], this.shopPos[1]));
    this.scene.add(buildTrailShopStall(this.trailShopPos[0], this.trailShopPos[1]));

    // 6 Zone Guardian Animals (FOREST BEAR -> DESERT SNAKE -> ICE YETI -> LAVA DRAGON -> SKY GRIFFIN -> ALIEN BEAST)!
    for (const gDef of ZONE_GUARDIANS) {
      const rig = buildZoneGuardian(gDef);
      this.scene.add(rig.root);
      this.guardians.push({
        def: gDef,
        rig,
        x: gDef.homeX,
        z: gDef.homeZ,
        vx: 0,
        vz: 0,
        angle: 0,
        patrolDir: Math.random() > 0.5 ? 1 : -1,
        enraged: false,
        stunTimer: 0,
        phase: Math.random() * 6,
        biteCooldown: 0,
      });
    }

    // Classic Roblox Bacon Hair Player Avatar matching image_423f4487.png!
    this.playerRig = buildAvatarMesh({
      shirtColor: '#18181b',
      pantsColor: '#1e2923',
      hairColor: '#924814',
      accentColor: '#0ea5e9',
      faceStyle: 'bacon',
      avatarStyle: 'bacon',
    });
    this.playerRig.root.position.set(this.px, 0, this.pz);
    this.scene.add(this.playerRig.root);

    // 4 Aggressive Rival AI Players
    for (const prof of RIVAL_PROFILES) {
      const rig = buildAvatarMesh({
        name: prof.name,
        shirtColor: prof.shirtColor,
        pantsColor: prof.pantsColor,
        hairColor: prof.hairColor,
        accentColor: prof.accentColor,
        faceStyle: 'rival',
      });
      rig.root.position.set(prof.plotCenter[0], 0, prof.plotCenter[1]);
      this.scene.add(rig.root);

      this.rivals.push({
        profile: prof,
        rig,
        x: prof.plotCenter[0],
        y: 0,
        z: prof.plotCenter[1],
        vx: 0,
        vz: 0,
        vy: 0,
        angle: prof.facing,
        spinX: 0,
        spinZ: 0,
        spinVx: 0,
        spinVz: 0,
        stunTimer: 0,
        slapCooldown: 0,
        swingTimer: 0,
        carryingDefId: null,
        carryingFrom: null,
        carryMesh: null,
        state: 'patrol',
        targetEggUid: null,
        decisionTimer: 1 + Math.random() * 2,
        walkPhase: Math.random() * 6,
      });
    }

    if (!this.isSoftwareGl) this.renderer.compile(this.scene, this.camera);
  }

  private createBasePlot(ownerId: string, name: string, themeColor: string, cx: number, cz: number) {
    const group = new THREE.Group();
    group.position.set(cx, 0, cz);
    this.scene.add(group);
    group.add(buildWoodenFence(PLOT_HALF_W, PLOT_HALF_D, ownerId === 'player'));

    const innerPad = new THREE.Mesh(
      new THREE.PlaneGeometry(PLOT_HALF_W * 2 - 0.6, PLOT_HALF_D * 2 - 0.6),
      new THREE.MeshStandardMaterial({
        color: ownerId === 'player' ? '#4ade80' : '#86efac',
        roughness: 0.78,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    innerPad.rotation.x = -Math.PI / 2;
    innerPad.position.y = 0.03;
    innerPad.receiveShadow = true;
    group.add(innerPad);

    const pedestals: PedestalSlot[] = [];
    const pedMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.35 });
    const ringGeo = new THREE.TorusGeometry(1.12, 0.085, 8, 22);
    const cols = [-4.6, -1.55, 1.55, 4.6];
    const rows = [-3.1, 0.0, 3.1];

    let idx = 0;
    for (const rz of rows) {
      for (const rx of cols) {
        const padBase = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.22, 0.48, 10), pedMat);
        padBase.position.set(rx, 0.24, rz);
        padBase.castShadow = true;
        padBase.receiveShadow = true;
        group.add(padBase);

        const padRing = new THREE.Mesh(
          ringGeo,
          new THREE.MeshStandardMaterial({ color: themeColor, emissive: themeColor, emissiveIntensity: 0.35, roughness: 0.25 }),
        );
        padRing.rotation.x = Math.PI / 2;
        padRing.position.set(rx, 0.5, rz);
        group.add(padRing);

        pedestals.push({ index: idx++, x: cx + rx, z: cz + rz, eggDefId: null, storedCash: 0, eggMesh: null, labelSprite: null, padBase, padRing, beamMesh: null });
      }
    }

    const titleSprite = createLabelSprite(
      name,
      ownerId === 'player' ? 'Pen Lv.1–5 • Safe' : 'Raid when unlocked!',
      themeColor,
      'rgba(15, 23, 42, 0.88)',
      ownerId === 'player' ? '#4ade80' : '#fca5a5',
    );
    titleSprite.scale.set(5.4, 1.65, 1);
    titleSprite.position.set(0, 6.2, ownerId === 'player' ? PLOT_HALF_D : -PLOT_HALF_D);
    group.add(titleSprite);

    const shieldMesh = new THREE.Group();
    const sMat = new THREE.MeshBasicMaterial({
      color: ownerId === 'player' ? '#22d3ee' : themeColor,
      transparent: true,
      opacity: 0.25,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const wallH = 5.4;
    const fw = new THREE.Mesh(new THREE.PlaneGeometry(PLOT_HALF_W * 2, wallH), sMat);
    fw.position.set(0, wallH / 2 + 0.1, -PLOT_HALF_D);
    const bw = new THREE.Mesh(new THREE.PlaneGeometry(PLOT_HALF_W * 2, wallH), sMat);
    bw.position.set(0, wallH / 2 + 0.1, PLOT_HALF_D);
    const lw = new THREE.Mesh(new THREE.PlaneGeometry(PLOT_HALF_D * 2, wallH), sMat);
    lw.rotation.y = Math.PI / 2;
    lw.position.set(-PLOT_HALF_W, wallH / 2 + 0.1, 0);
    const rw = new THREE.Mesh(new THREE.PlaneGeometry(PLOT_HALF_D * 2, wallH), sMat);
    rw.rotation.y = Math.PI / 2;
    rw.position.set(PLOT_HALF_W, wallH / 2 + 0.1, 0);
    const rf = new THREE.Mesh(new THREE.PlaneGeometry(PLOT_HALF_W * 2, PLOT_HALF_D * 2), sMat);
    rf.rotation.x = Math.PI / 2;
    rf.position.set(0, wallH + 0.1, 0);
    shieldMesh.add(fw, bw, lw, rw, rf);
    shieldMesh.visible = false;
    group.add(shieldMesh);

    const shieldLabel = createLabelSprite('OPEN', ownerId === 'player' ? 'Press L to Lock' : 'Steal Ready!', '#f87171', 'rgba(15,23,42,0.85)', '#fca5a5');
    shieldLabel.scale.set(3.2, 1.0, 1);
    shieldLabel.position.set(0, 4.6, ownerId === 'player' ? -PLOT_HALF_D : PLOT_HALF_D);
    group.add(shieldLabel);

    const frontZ = ownerId === 'player' ? -PLOT_HALF_D - 1.2 : PLOT_HALF_D + 1.2;
    const lockPad = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.3, 0.2, 16), new THREE.MeshStandardMaterial({ color: '#06b6d4', emissive: '#0891b2', emissiveIntensity: 0.45 }));
    lockPad.position.set(-3.2, 0.1, frontZ);
    const collectPad = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.3, 0.2, 16), new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#eab308', emissiveIntensity: 0.45 }));
    collectPad.position.set(3.2, 0.1, frontZ);
    group.add(lockPad, collectPad);

    if (ownerId === 'player') {
      const lSign = createLabelSprite('LOCK [L]', 'Shield Pen', '#22d3ee', 'rgba(15,23,42,0.88)', '#67e8f9');
      lSign.scale.set(2.8, 0.88, 1);
      lSign.position.set(-3.2, 1.6, frontZ);
      const cSign = createLabelSprite('CLAIM [C]', 'Cash Pad', '#facc15', 'rgba(15,23,42,0.88)', '#4ade80');
      cSign.scale.set(2.8, 0.88, 1);
      cSign.position.set(3.2, 1.6, frontZ);
      group.add(lSign, cSign);
    }

    this.bases.set(ownerId, {
      ownerId,
      name,
      color: themeColor,
      centerX: cx,
      centerZ: cz,
      pedestals,
      shieldMesh,
      shieldActive: false,
      shieldTimer: 0,
      shieldCooldown: ownerId === 'player' ? 0 : 10 + Math.random() * 14,
      shieldLabel,
      lockPadPos: [cx - 3.2, cz + frontZ],
      collectPadPos: [cx + 3.2, cz + frontZ],
    });
  }

  private getUnlockedSlotCount(ownerId: string): number {
    if (ownerId !== 'player') return 8;
    return (PEN_LEVELS.find((p) => p.level === this.penLevel) ?? PEN_LEVELS[0]).slots;
  }

  private refreshPenVisuals() {
    const pBase = this.bases.get('player');
    if (pBase) {
      const maxSlots = this.getUnlockedSlotCount('player');
      pBase.pedestals.forEach((s) => {
        s.padBase.visible = s.index < maxSlots;
        s.padRing.visible = s.index < maxSlots;
      });
    }
    if (this.penSignScreenMat) {
      const next = PEN_LEVELS.find((p) => p.level === this.penLevel + 1);
      if (this.penSignScreenMat.map) this.penSignScreenMat.map.dispose();
      this.penSignScreenMat.map = createUpgradePenSignTexture(this.penLevel, next ? formatMoney(next.cost) : 'MAX', !next);
      this.penSignScreenMat.needsUpdate = true;
    }
  }

  private refreshFuseLabel() {
    if (!this.fuseMachineGroup || !this.fuseLabelSprite) return;
    const pos = this.fuseLabelSprite.position.clone();
    const sc = this.fuseLabelSprite.scale.clone();
    this.fuseMachineGroup.remove(this.fuseLabelSprite);
    disposeLabelSprite(this.fuseLabelSprite);
    const lbl = createLabelSprite(
      'Fuse Machine',
      `${this.fuseSlots.length}/3 • Press E`,
      this.fuseSlots.length === 3 ? '#facc15' : '#38bdf8',
      'rgba(15, 23, 42, 0.92)',
      this.fuseSlots.length === 3 ? '#fde047' : '#bae6fd',
    );
    lbl.position.copy(pos);
    lbl.scale.copy(sc);
    this.fuseMachineGroup.add(lbl);
    this.fuseLabelSprite = lbl;
  }

  private setPedestalEgg(base: BasePlot, slot: PedestalSlot, eggDefId: string | null) {
    if (slot.eggMesh) { this.scene.remove(slot.eggMesh); slot.eggMesh = null; }
    if (slot.labelSprite) { this.scene.remove(slot.labelSprite); disposeLabelSprite(slot.labelSprite); slot.labelSprite = null; }
    if (slot.beamMesh) { this.scene.remove(slot.beamMesh); slot.beamMesh = null; }

    slot.eggDefId = eggDefId;
    if (!eggDefId) return;
    const def = EGG_MAP[eggDefId];
    if (!def) return;
    if (base.ownerId === 'player') this.discoveredEggs.add(def.id);

    const mesh = buildEggMesh(def, 1.0);
    mesh.position.set(slot.x, 0.56, slot.z);
    this.scene.add(mesh);
    slot.eggMesh = mesh;

    const lbl = createLabelSprite(def.name, `${formatMoney(this.computeEggIncome(def, base.ownerId === 'player'))}/s`, RARITY_COLORS[def.rarity], 'rgba(15,23,42,0.88)', '#4ade80');
    lbl.scale.set(2.65, 0.88, 1);
    lbl.position.set(slot.x, 3.0, slot.z);
    this.scene.add(lbl);
    slot.labelSprite = lbl;

    if (def.rarity !== 'Common' && def.rarity !== 'Uncommon') {
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.9, 11, 10, 1, true),
        new THREE.MeshBasicMaterial({ color: RARITY_COLORS[def.rarity], transparent: true, opacity: def.rarity === 'Secret' ? 0.28 : 0.16, side: THREE.DoubleSide, depthWrite: false }),
      );
      beam.position.set(slot.x, 5.8, slot.z);
      this.scene.add(beam);
      slot.beamMesh = beam;
    }
  }

  private updateShieldLabel(base: BasePlot) {
    const parent = base.shieldLabel.parent;
    const oldPos = base.shieldLabel.position.clone();
    const oldScale = base.shieldLabel.scale.clone();
    if (parent) parent.remove(base.shieldLabel);
    disposeLabelSprite(base.shieldLabel);
    const sprite = base.shieldActive
      ? createLabelSprite(`LOCKED ${Math.ceil(base.shieldTimer)}s`, 'Shield Active', '#22d3ee', 'rgba(8,47,73,0.92)', '#67e8f9')
      : createLabelSprite('OPEN', base.ownerId === 'player' ? 'Press L to Lock' : 'Steal Ready!', '#f87171', 'rgba(15,23,42,0.85)', '#fca5a5');
    sprite.position.copy(oldPos);
    sprite.scale.copy(oldScale);
    if (parent) parent.add(sprite);
    base.shieldLabel = sprite;
  }

  private computeMultiplier(): number {
    const petBonus = Object.entries(this.hatchedPets).reduce((sum, [pid, cnt]) => {
      const p = PET_MAP[pid];
      return sum + (p ? p.multBonus * cnt : 0);
    }, 0);
    const penDef = PEN_LEVELS.find((p) => p.level === this.penLevel) ?? PEN_LEVELS[0];
    const trailBonus = this.equippedTrail && TRAIL_MAP[this.equippedTrail] ? TRAIL_MAP[this.equippedTrail].cashBonus : 0;
    return Math.pow(2, this.rebirths) * penDef.incomeBonus * (1 + this.upgrades.income * 0.25 + trailBonus + petBonus);
  }

  private computeEggIncome(def: EggDef, isPlayer: boolean): number {
    return isPlayer ? def.income * this.computeMultiplier() : def.income;
  }

  private getPlayerMaxSpeed(): number {
    const trailSpd = this.equippedTrail && TRAIL_MAP[this.equippedTrail] ? TRAIL_MAP[this.equippedTrail].speedBonus : 0;
    const treadmillBonus = Math.min(26, Math.log10(Math.max(10, this.speedPoints)) * 5.2);
    return 10.5 + this.upgrades.speed * 1.4 + trailSpd + treadmillBonus;
  }

  private getPlayerIncomePerSec(): number {
    const base = this.bases.get('player');
    if (!base) return 0;
    return base.pedestals.reduce((sum, s) => sum + (s.eggDefId && EGG_MAP[s.eggDefId] ? this.computeEggIncome(EGG_MAP[s.eggDefId], true) : 0), 0);
  }

  private seedInitialEggs() {
    const pBase = this.bases.get('player')!;
    if (!pBase.pedestals.some((s) => s.eggDefId)) {
      this.setPedestalEgg(pBase, pBase.pedestals[0], 'jade_bamboo');
    }

    const rivalPools: Record<string, string[]> = {
      blaze: ['mossy_golem', 'frost_dino', 'phoenix_flame'],
      nova: ['cloud_angel', 'unicorn_crystal', 'golden_pharaoh'],
      vex: ['panda_mech', 'warden_stone', 'shadow_void'],
      kai: ['demon_bat', 'lava_moth', 'antler_core'],
    };
    for (const r of RIVAL_PROFILES) {
      const b = this.bases.get(r.id)!;
      (rivalPools[r.id] || ['jade_bamboo']).forEach((eid, idx) => {
        if (b.pedestals[idx] && !b.pedestals[idx].eggDefId) this.setPedestalEgg(b, b.pedestals[idx], eid);
      });
    }

    // Conveyor eggs in Forest Hub
    const showcase = ['jade_bamboo', 'frost_dino', 'cloud_angel', 'phoenix_flame', 'golden_pharaoh', 'antler_core'];
    showcase.forEach((eid, i) => this.spawnWorldEgg(-24 + i * 9.5, CARPET_Z, EGG_MAP[eid], true, 'forest'));

    // Wild zone eggs spread all the way down each LONG 110–140 unit biome (including Forest wilds!)
    ZONES.forEach((zn) => {
      const northMax = zn.id === 'forest' ? -12 : zn.zStart - 16;
      const span = Math.max(20, northMax - (zn.zEnd + 16));
      const count = zn.id === 'alien' ? 7 : 6;
      for (let i = 0; i < count; i++) {
        const eid = zn.eggPool[i % zn.eggPool.length];
        const t = i / Math.max(1, count - 1);
        const ex = -16 + (i % 3) * 16 + (Math.random() - 0.5) * 6;
        const ez = northMax - t * span;
        this.spawnWorldEgg(ex, ez, EGG_MAP[eid], false, zn.id);
      }
    });
  }

  private spawnWorldEgg(x: number, z: number, def: EggDef, onCarpet: boolean, zoneId: string) {
    if (!def) return;
    const mesh = buildEggMesh(def, onCarpet ? 0.94 : 1.12);
    mesh.position.set(x, 0.24, z);
    this.scene.add(mesh);

    const label = createLabelSprite(
      def.name,
      onCarpet ? `${formatMoney(def.price)} • ${formatMoney(def.income)}/s` : `WILD! • ${def.rarity}`,
      RARITY_COLORS[def.rarity],
      'rgba(15,23,42,0.9)',
      onCarpet ? (def.price <= this.cash ? '#4ade80' : '#f87171') : '#fde047',
    );
    label.scale.set(3.2, 1.04, 1);
    label.position.set(x, 2.85, z);
    this.scene.add(label);

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.9, def.rarity === 'Secret' ? 18 : 11, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: RARITY_COLORS[def.rarity], transparent: true, opacity: def.rarity === 'Secret' ? 0.34 : 0.16, side: THREE.DoubleSide, depthWrite: false }),
    );
    beam.position.set(x, 5.6, z);
    beam.visible = !onCarpet || (def.rarity !== 'Common' && def.rarity !== 'Uncommon');
    this.scene.add(beam);

    this.worldEggs.push({ uid: this.nextUid++, def, x, z, onCarpet, zoneId, mesh, label, beam });
  }

  private rebuildPlayerPets() {
    for (const m of this.petMeshes) this.scene.remove(m);
    this.petMeshes = [];
    const tierRank: Record<string, number> = { SS: 6, S: 5, A: 4, B: 3, C: 2, D: 1 };
    const valid = Object.entries(this.hatchedPets).filter(([id, cnt]) => cnt > 0 && PET_MAP[id]);
    valid.sort((a, b) => (tierRank[PET_MAP[b[0]].tier] ?? 0) - (tierRank[PET_MAP[a[0]].tier] ?? 0));
    const shown = valid.slice(0, 6);
    shown.forEach(([pid], i) => {
      const pm = buildPetMesh(PET_MAP[pid]);
      const a = this.pAngle + Math.PI + (i - (shown.length - 1) / 2) * 0.72;
      pm.position.set(this.px + Math.sin(a) * 2.6, Math.max(1.8, this.py + 1.8), this.pz + Math.cos(a) * 2.6);
      this.scene.add(pm);
      this.petMeshes.push(pm);
    });
  }

  private setRigCarriedEgg(rig: AvatarRig, current: THREE.Group | null, defId: string | null): THREE.Group | null {
    if (current) rig.carryAnchor.remove(current);
    if (!defId || !EGG_MAP[defId]) return null;
    const mesh = buildEggMesh(EGG_MAP[defId], 0.78);
    rig.carryAnchor.add(mesh);
    return mesh;
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: string, count = 12) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.particleGeo, mat);
      m.position.set(x, y, z);
      const a = Math.random() * Math.PI * 2;
      const spd = 2.5 + Math.random() * 5.5;
      this.scene.add(m);
      this.particles.push({ mesh: m, vx: Math.cos(a) * spd, vy: 3.5 + Math.random() * 5.5, vz: Math.sin(a) * spd, life: 0.45 + Math.random() * 0.35, maxLife: 0.75 });
    }
  }

  private spawnPopup(x: number, y: number, z: number, text: string, color = '#4ade80') {
    const sp = createLabelSprite(text, '', color, 'rgba(15,23,42,0.75)');
    sp.scale.set(2.0, 0.72, 1);
    sp.position.set(x, y, z);
    this.scene.add(sp);
    this.popups.push({ sprite: sp, vy: 3.4, life: 0.85 });
  }

  private showToast(text: string, color = '#4ade80') {
    this.toast = { id: Date.now() + Math.random(), text, color, timer: 2.8 };
  }

  private showAlert(text: string, secs = 3.2) {
    this.alertText = text;
    this.alertTimer = secs;
  }

  // ===== PUBLIC API =====

  public startGame() { this.started = true; sound3d.coin(2); this.emitHud(); }
  public toggleMute() { sound3d.muted = !sound3d.muted; this.emitHud(); }
  public toggleSlowMode() { this.slowMode = !this.slowMode; this.showToast(this.slowMode ? 'Slow Mode ON' : 'Slow Mode OFF', '#38bdf8'); this.emitHud(); }
  public toggleLuckSurge() { this.luckBoostActive = !this.luckBoostActive; sound3d.upgrade(); this.showToast(this.luckBoostActive ? '100x LUCK ACTIVE!' : 'Luck Surge OFF', '#facc15'); this.emitHud(); }

  public teleportZone(zoneId: string) {
    const zn = ZONES.find((z) => z.id === zoneId);
    if (!zn) return;
    this.onTreadmill = false;
    this.px = 0;
    this.pz = zoneId === 'forest' ? 16 : zn.zStart - 18;
    this.py = 0;
    this.pvx = this.pvz = this.pvy = 0;
    if (zoneId === 'forest' && !this.carryingDefId) this.calmAllGuardians();
    sound3d.jump();
    this.showToast(`Teleported to ${zn.name}!`, zn.accentColor);
    this.emitHud();
  }

  private getTreadmillDef() {
    return TREADMILL_LEVELS.find((t) => t.level === this.treadmillLevel) ?? TREADMILL_LEVELS[0];
  }

  private getTreadmillTickGain(): number {
    const td = this.getTreadmillDef();
    return td.speedPerTick + this.upgrades.speed * 4 + this.rebirths * 10;
  }

  private refreshTreadmillVisuals(withPop = false) {
    const td = this.getTreadmillDef();
    this.treadmillTargetScale = 1.0 + (this.treadmillLevel - 1) * 0.14;
    if (withPop) {
      this.treadmillPop = 0.24;
    } else {
      this.treadmillCurScale = this.treadmillTargetScale;
      if (this.treadmillGroup) this.treadmillGroup.scale.setScalar(this.treadmillCurScale);
    }

    const framePalette = ['#e2e8f0', '#bbf7d0', '#fef08a', '#f5d0fe', '#fed7aa', '#bae6fd', '#312e81', '#18181b'];
    if (this.treadmillFrameMat) {
      this.treadmillFrameMat.color.set(framePalette[Math.min(framePalette.length - 1, this.treadmillLevel - 1)]);
      this.treadmillFrameMat.metalness = this.treadmillLevel >= 5 ? 0.72 : 0.45;
    }
    if (this.treadmillScreenMat) {
      this.treadmillScreenMat.color.set(td.screenColor);
    }
    if (this.treadmillSideRails) this.treadmillSideRails.visible = this.treadmillLevel >= 2;
    if (this.treadmillTurboPods) this.treadmillTurboPods.visible = this.treadmillLevel >= 4;
    if (this.treadmillWarpArch) this.treadmillWarpArch.visible = this.treadmillLevel >= 6;

    if (this.treadmillGroup && this.treadmillSignSprite) {
      const oldPos = this.treadmillSignSprite.position.clone();
      const oldScale = this.treadmillSignSprite.scale.clone();
      this.treadmillGroup.remove(this.treadmillSignSprite);
      disposeLabelSprite(this.treadmillSignSprite);
      const next = TREADMILL_LEVELS.find((t) => t.level === this.treadmillLevel + 1);
      const sub = next ? `+${this.getTreadmillTickGain()} SPD • Next: ${formatMoney(next.cost)}` : `+${this.getTreadmillTickGain()} SPD • MAX!`;
      const sp = createLabelSprite(`TREADMILL Lv.${td.level} ${td.name}`, sub, td.screenColor, 'rgba(8, 47, 73, 0.94)', '#fef08a');
      sp.position.copy(oldPos);
      sp.scale.copy(oldScale);
      this.treadmillGroup.add(sp);
      this.treadmillSignSprite = sp;
    }
  }

  public upgradeTreadmill() {
    const next = TREADMILL_LEVELS.find((t) => t.level === this.treadmillLevel + 1);
    if (!next) {
      this.showToast('Treadmill already MAX level!', '#4ade80');
      return;
    }
    if (this.cash < next.cost) {
      sound3d.error();
      this.showToast(`Need ${formatMoney(next.cost)} to upgrade Treadmill!`, '#f87171');
      return;
    }
    this.cash -= next.cost;
    this.treadmillLevel = next.level;
    this.refreshTreadmillVisuals(true);
    sound3d.hatch();
    this.spawnBurst(this.treadmillPos[0], 2.4 * this.treadmillTargetScale, this.treadmillPos[1], next.screenColor, 30);
    this.spawnPopup(this.treadmillPos[0], 4.8 * this.treadmillTargetScale, this.treadmillPos[1], `LV.${next.level} BIGGER!`, next.screenColor);
    this.showToast(`Treadmill Lv.${next.level} ${next.name}! BIGGER & +${this.getTreadmillTickGain()} SPD/tick!`, next.screenColor);
    this.saveGame();
    this.emitHud();
  }

  public jumpOnTreadmill() {
    this.px = this.treadmillPos[0];
    this.pz = this.treadmillPos[1];
    this.pAngle = Math.PI;
    this.onTreadmill = true;
    sound3d.grab();
    const td = this.getTreadmillDef();
    this.showToast(`Running on ${td.name} Treadmill Lv.${td.level}! (+${this.getTreadmillTickGain()} SPD)`, td.screenColor);
    this.emitHud();
  }

  public buyOrEquipTrail(trailId: string) {
    const def = TRAIL_MAP[trailId];
    if (!def) return;
    if (this.ownedTrails.has(trailId)) {
      this.equippedTrail = this.equippedTrail === trailId ? null : trailId;
      sound3d.coin(2);
      this.showToast(this.equippedTrail ? `Equipped ${def.name} Trail!` : 'Trail unequipped', def.color);
      this.saveGame();
      this.emitHud();
      return;
    }
    if (this.cash < def.cost) {
      sound3d.error();
      this.showToast(`Need ${formatMoney(def.cost)} for ${def.name}!`, '#f87171');
      return;
    }
    this.cash -= def.cost;
    this.ownedTrails.add(trailId);
    this.equippedTrail = trailId;
    sound3d.hatch();
    this.spawnBurst(this.px, 2.0, this.pz, def.color, 22);
    this.showToast(`Unlocked ${def.name} Trail! (+${def.speedBonus} Speed!)`, def.color);
    this.saveGame();
    this.emitHud();
  }

  public upgradePen() {
    const next = PEN_LEVELS.find((p) => p.level === this.penLevel + 1);
    if (!next) return;
    if (this.cash < next.cost) { sound3d.error(); this.showToast(`Need ${formatMoney(next.cost)}!`, '#f87171'); return; }
    this.cash -= next.cost;
    this.penLevel = next.level;
    this.refreshPenVisuals();
    sound3d.hatch();
    this.showToast(`PEN Lv.${next.level}! (${next.slots} Slots • ${next.incomeBonus}x!)`, '#4ade80');
    this.saveGame();
    this.emitHud();
  }

  public fuseAddEgg(slotIdx: number) {
    if (this.fuseSlots.length >= 3) return;
    const base = this.bases.get('player')!;
    const slot = base.pedestals[slotIdx];
    if (!slot || !slot.eggDefId) return;
    this.cash += slot.storedCash;
    slot.storedCash = 0;
    this.fuseSlots.push(slot.eggDefId);
    this.setPedestalEgg(base, slot, null);
    this.refreshFuseLabel();
    sound3d.grab();
    this.saveGame();
    this.emitHud();
  }

  public fuseClear() {
    const base = this.bases.get('player')!;
    const maxSlots = this.getUnlockedSlotCount('player');
    while (this.fuseSlots.length > 0) {
      const eid = this.fuseSlots.pop()!;
      const empty = base.pedestals.find((s) => s.index < maxSlots && !s.eggDefId);
      if (empty) this.setPedestalEgg(base, empty, eid);
      else this.cash += Math.round((EGG_MAP[eid]?.price ?? 20) * 0.65);
    }
    this.refreshFuseLabel();
    this.saveGame();
    this.emitHud();
  }

  public fuseCraft() {
    if (this.fuseSlots.length < 3) { sound3d.error(); return; }
    const result = getFuseResult(this.fuseSlots);
    this.fuseSlots = [];
    this.refreshFuseLabel();
    const base = this.bases.get('player')!;
    const maxSlots = this.getUnlockedSlotCount('player');
    const empty = base.pedestals.find((s) => s.index < maxSlots && !s.eggDefId);
    if (empty) this.setPedestalEgg(base, empty, result.id);
    else { this.carryingDefId = result.id; this.carryingFrom = 'fuse'; this.carryMesh = this.setRigCarriedEgg(this.playerRig, this.carryMesh, result.id); }
    this.discoveredEggs.add(result.id);
    sound3d.rebirth();
    this.spawnBurst(this.fusePos[0], 2.8, this.fusePos[1], RARITY_COLORS[result.rarity], 30);
    this.showToast(`FUSED → ${result.name.toUpperCase()}!`, RARITY_COLORS[result.rarity]);
    this.saveGame();
    this.emitHud();
  }

  public triggerInteract() {
    if (!this.started) return;
    if (this.activePromptAction) { this.activePromptAction(); this.emitHud(); }
    else if (this.carryingDefId) this.dropPlayerEgg();
  }

  private launchRivalFlying(r: RivalActor, powerMult = 1.0) {
    const dx = r.x - this.px;
    const dz = r.z - this.pz;
    const dist = Math.hypot(dx, dz);
    const nx = dist > 0.01 ? dx / dist : Math.sin(this.pAngle);
    const nz = dist > 0.01 ? dz / dist : Math.cos(this.pAngle);
    const baseKnock = (34 + this.upgrades.bat * 5.5) * powerMult;
    const lift = (18.5 + this.upgrades.bat * 2.0) * Math.max(0.75, powerMult);
    r.vx = nx * baseKnock;
    r.vz = nz * baseKnock;
    r.vy = lift;
    r.y = Math.max(r.y, 0.35);
    r.spinVx = (Math.random() > 0.5 ? 1 : -1) * (10 + Math.random() * 8);
    r.spinVz = (Math.random() > 0.5 ? 1 : -1) * (9 + Math.random() * 8);
    r.stunTimer = 2.6;
    this.spawnBurst(r.x, Math.max(1.8, r.y + 1.5), r.z, '#facc15', 22);
    this.spawnBurst(r.x, Math.max(1.8, r.y + 1.5), r.z, '#ffffff', 10);
    this.spawnPopup(r.x, Math.max(3.6, r.y + 3.2), r.z, 'YEET!', '#facc15');
    this.screenShake = Math.max(this.screenShake, 0.6);
    this.hitstop = 0.045;
    if (r.carryingDefId) {
      this.dropRivalEgg(r);
      this.showToast(`UCHIB KETDI! ${r.profile.name} dropped their egg!`, '#facc15');
    } else {
      this.showToast(`BONK! ${r.profile.name} went FLYING!`, '#fb7185');
    }
  }

  public triggerSlap() {
    if (!this.started || this.slapCooldown > 0 || this.stunTimer > 0) return;
    this.slapCooldown = 0.38;
    this.swingTimer = 0.28;
    const reach = 5.6 + this.upgrades.bat * 0.45;
    let hitAny = false;
    for (const r of this.rivals) {
      const dist = Math.hypot(r.x - this.px, r.z - this.pz);
      if (dist <= reach) {
        hitAny = true;
        this.launchRivalFlying(r, 1.0);
      }
    }
    // Also knock back any chasing guardian briefly!
    for (const g of this.guardians) {
      const dx = g.x - this.px;
      const dz = g.z - this.pz;
      const dist = Math.hypot(dx, dz);
      if (dist <= reach + 1.8) {
        hitAny = true;
        const nx = dist > 0.01 ? dx / dist : Math.sin(this.pAngle);
        const nz = dist > 0.01 ? dz / dist : Math.cos(this.pAngle);
        g.vx = nx * 24;
        g.vz = nz * 24;
        g.stunTimer = 1.25;
        this.spawnBurst(g.x, 2.5, g.z, '#facc15', 16);
        this.spawnPopup(g.x, 5.2, g.z, 'STUNNED!', '#38bdf8');
        this.screenShake = Math.max(this.screenShake, 0.45);
      }
    }
    sound3d.slap(hitAny);
    this.emitHud();
  }

  public lockPlayerBase() {
    const base = this.bases.get('player')!;
    if (base.shieldActive || base.shieldCooldown > 0) return;
    base.shieldActive = true;
    base.shieldTimer = 30 + this.upgrades.shield * 8;
    base.shieldCooldown = Math.max(22, 48 - this.upgrades.shield * 4);
    base.shieldMesh.visible = true;
    this.updateShieldLabel(base);
    sound3d.shieldLock();
    this.showToast(`Pen LOCKED for ${Math.ceil(base.shieldTimer)}s!`, '#22d3ee');
    this.emitHud();
  }

  public collectPlayerCash() {
    const base = this.bases.get('player')!;
    let total = 0;
    for (const s of base.pedestals) { total += s.storedCash; s.storedCash = 0; }
    if (total >= 1) {
      this.cash += total;
      sound3d.coin(4);
      this.showToast(`Claimed ${formatMoney(total)}!`, '#4ade80');
      this.saveGame();
      this.emitHud();
    }
  }

  public dropPlayerEgg() {
    if (!this.carryingDefId) return;
    this.spawnDroppedEgg(this.carryingDefId, this.px, this.pz, this.carryingFrom);
    this.carryingDefId = null;
    this.carryingFrom = null;
    this.carryMesh = this.setRigCarriedEgg(this.playerRig, this.carryMesh, null);
    this.calmAllGuardians();
    this.emitHud();
  }

  private dropRivalEgg(r: RivalActor) {
    if (!r.carryingDefId) return;
    this.spawnDroppedEgg(r.carryingDefId, r.x, r.z, r.carryingFrom);
    r.carryingDefId = null; r.carryingFrom = null;
    r.carryMesh = this.setRigCarriedEgg(r.rig, r.carryMesh, null);
  }

  private spawnDroppedEgg(defId: string, x: number, z: number, stolenFrom: string | null) {
    const def = EGG_MAP[defId];
    if (!def) return;
    const mesh = buildEggMesh(def, 0.92);
    mesh.position.set(x, 1.4, z);
    this.scene.add(mesh);
    const label = createLabelSprite(def.name, 'Press E to Grab!', RARITY_COLORS[def.rarity], 'rgba(15,23,42,0.9)', '#fde047');
    label.scale.set(2.9, 0.95, 1);
    label.position.set(x, 3.6, z);
    this.scene.add(label);
    this.droppedEggs.push({ uid: this.nextUid++, def, x, z, y: 1.4, vy: 6.5, mesh, label, age: 0, stolenFrom });
  }

  public buyUpgrade(id: 'speed' | 'bat' | 'shield' | 'luck' | 'income') {
    const def = UPGRADE_DEFS.find((u) => u.id === id);
    if (!def) return;
    const lvl = this.upgrades[id] ?? 0;
    if (lvl >= def.maxLevel) return;
    const cost = getUpgradeCost(def, lvl);
    if (this.cash < cost) { sound3d.error(); this.showToast(`Need ${formatMoney(cost)}!`, '#f87171'); return; }
    this.cash -= cost;
    this.upgrades[id] = lvl + 1;
    sound3d.upgrade();
    this.showToast(`${def.name} Lv.${lvl + 1}!`, def.accent);
    this.saveGame();
    this.emitHud();
  }

  public hatchEgg(slotIdx: number) {
    const base = this.bases.get('player')!;
    const slot = base.pedestals[slotIdx];
    if (!slot || !slot.eggDefId) return;
    const def = EGG_MAP[slot.eggDefId];
    if (!def) return;
    this.cash += slot.storedCash;
    slot.storedCash = 0;
    this.setPedestalEgg(base, slot, null);

    // Roll a REAL tiered Pet from the 36-Pet Tier List (D -> SS)!
    const rolled = rollPetFromEgg(def);
    this.hatchedPets[rolled.id] = (this.hatchedPets[rolled.id] ?? 0) + 1;
    this.totalHatched++;
    this.rebuildPlayerPets();
    const bonusPct = Math.round(rolled.multBonus * 100);
    this.petReveal = {
      id: Date.now() + Math.random(),
      name: rolled.name,
      tier: rolled.tier,
      tierColor: PET_TIER_COLORS[rolled.tier],
      color: rolled.color,
      bonusPct,
      timer: 3.6,
    };
    sound3d.hatch();
    this.spawnBurst(slot.x, 1.8, slot.z, rolled.color, 28);
    this.spawnBurst(slot.x, 2.2, slot.z, PET_TIER_COLORS[rolled.tier], 16);
    this.spawnPopup(slot.x, 3.8, slot.z, `[${rolled.tier}] ${rolled.name}!`, PET_TIER_COLORS[rolled.tier]);
    this.showToast(`HATCHED [${rolled.tier}] ${rolled.name}! (+${bonusPct}% Cash!)`, PET_TIER_COLORS[rolled.tier]);
    this.saveGame();
    this.emitHud();
  }

  public sellEgg(slotIdx: number) {
    const base = this.bases.get('player')!;
    const slot = base.pedestals[slotIdx];
    if (!slot || !slot.eggDefId) return;
    const def = EGG_MAP[slot.eggDefId];
    if (!def) return;
    const gain = Math.round(def.price * 0.65) + Math.floor(slot.storedCash);
    slot.storedCash = 0;
    this.setPedestalEgg(base, slot, null);
    this.cash += gain;
    sound3d.coin(4);
    this.showToast(`Sold ${def.name} for ${formatMoney(gain)}`, '#4ade80');
    this.saveGame();
    this.emitHud();
  }

  public doRebirth() {
    const cost = getRebirthCost(this.rebirths);
    if (this.cash < cost) { sound3d.error(); return; }
    this.rebirths++;
    this.cash = 250 * Math.pow(2, this.rebirths);
    const base = this.bases.get('player')!;
    base.pedestals.forEach((s) => { s.storedCash = 0; this.setPedestalEgg(base, s, null); });
    this.setPedestalEgg(base, base.pedestals[0], 'jade_bamboo');
    sound3d.rebirth();
    this.showToast(`REBIRTH #${this.rebirths}! Permanent ${Math.pow(2, this.rebirths)}x!`, '#facc15');
    this.saveGame();
    this.emitHud();
  }

  public teleportHome() { this.teleportZone('forest'); }

  public resetGame() {
    try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }

    // Reset all progression back to Level 1 defaults
    this.cash = 250;
    this.speedPoints = 50;
    this.treadmillLevel = 1;
    this.rebirths = 0;
    this.penLevel = 1;
    this.ownedTrails.clear();
    this.equippedTrail = null;
    this.upgrades = { speed: 0, bat: 0, shield: 0, luck: 0, income: 0 };
    this.fuseSlots = [];
    this.hatchedPets = {};
    this.discoveredEggs = new Set(['jade_bamboo']);
    this.totalSteals = 0;
    this.totalHatched = 0;
    this.slowMode = false;
    this.luckBoostActive = false;
    this.eventTimer = 180;

    // Clear carried egg & dropped eggs in the world
    this.carryingDefId = null;
    this.carryingFrom = null;
    this.carryMesh = this.setRigCarriedEgg(this.playerRig, this.carryMesh, null);
    for (const de of this.droppedEggs) {
      this.scene.remove(de.mesh);
      this.scene.remove(de.label);
      disposeLabelSprite(de.label);
    }
    this.droppedEggs = [];

    // Respawn player back inside Safe Zone facing forward with zero velocity/spin
    this.px = 0;
    this.py = 0;
    this.pz = 16;
    this.pvx = 0;
    this.pvy = 0;
    this.pvz = 0;
    this.pAngle = Math.PI;
    this.pSpinX = 0;
    this.pSpinZ = 0;
    this.pSpinVx = 0;
    this.pSpinVz = 0;
    this.pGrounded = true;
    this.walkPhase = 0;
    this.slapCooldown = 0;
    this.swingTimer = 0;
    this.stunTimer = 0;
    this.onTreadmill = false;
    this.treadmillTick = 0;
    this.playerRig.root.position.set(this.px, 0, this.pz);
    this.playerRig.root.rotation.set(0, this.pAngle, 0);
    this.camYaw = 0;
    this.camPitch = 0.36;
    this.camDist = 17.5;
    this.screenShake = 0;
    this.hitstop = 0;

    // Reset player pen to starter egg & turn off shield
    const pBase = this.bases.get('player');
    if (pBase) {
      pBase.pedestals.forEach((s) => { s.storedCash = 0; this.setPedestalEgg(pBase, s, null); });
      this.setPedestalEgg(pBase, pBase.pedestals[0], 'jade_bamboo');
      pBase.shieldActive = false;
      pBase.shieldTimer = 0;
      pBase.shieldCooldown = 0;
      pBase.shieldMesh.visible = false;
      this.updateShieldLabel(pBase);
    }

    // Calm guardians and return them home
    this.calmAllGuardians();
    for (const g of this.guardians) {
      g.x = g.def.homeX;
      g.z = g.def.homeZ;
      g.vx = 0;
      g.vz = 0;
      g.stunTimer = 0;
      g.biteCooldown = 0;
      g.rig.root.position.set(g.x, 0, g.z);
    }

    // Clear alerts & rebuild all Level 1 visuals
    this.petReveal = null;
    this.alertText = null;
    this.alertTimer = 0;
    this.treadmillCurScale = 1.0;
    this.treadmillPop = 0;
    this.refreshPenVisuals();
    this.refreshTreadmillVisuals(false);
    this.refreshFuseLabel();
    this.rebuildPlayerPets();

    sound3d.jump();
    this.showToast('Respawned & restarted from Level 1!', '#4ade80');
    this.saveGame();
    this.emitHud();
  }

  // ===== MAIN LOOP =====

  private tick = () => {
    if (this.disposed) return;
    const dt = Math.min(0.05, this.clock.getDelta());

    if (this.hitstop > 0) this.hitstop -= dt;
    else {
      this.updateWorld(dt);
      if (this.started) {
        this.updatePlayer(dt);
        this.updateRivals(dt);
        this.updateGuardians(dt);
        this.updateProximityPrompt();
      } else {
        this.updateTitleOrbit(dt);
      }
      this.updateParticles(dt);
    }

    this.updateCamera(dt);
    this.renderer.render(this.scene, this.camera);

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.14) { this.hudEmitTimer = 0; this.emitHud(); }
    this.saveTimer += dt;
    if (this.saveTimer >= 12) { this.saveTimer = 0; this.saveGame(); }

    if (this.isSoftwareGl) this.afterDraw(this.tick);
    else this.frameId = requestAnimationFrame(this.tick);
  };

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) { if (sync) gl.deleteSync(sync); return; }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) this.frameId = window.setTimeout(poll, 5);
      else { if (sync) gl.deleteSync(sync); this.frameId = window.setTimeout(cb, 80); }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateTitleOrbit(dt: number) {
    const t = this.clock.elapsedTime;
    this.camCurrentPos.set(Math.sin(t * 0.24) * 32, 14, Math.cos(t * 0.24) * 24 + 6);
    this.camCurrentLook.set(0, 2.5, -2);
    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camCurrentLook);
    this.updateGuardians(dt * 0.6);
  }

  private setGuardianLabel(g: GuardianActor, angry: boolean) {
    const oldPos = g.rig.label.position.clone();
    const oldScale = g.rig.label.scale.clone();
    g.rig.root.remove(g.rig.label);
    disposeLabelSprite(g.rig.label);
    const lbl = angry
      ? createLabelSprite(`! ${g.def.name} !`, 'CHASING YOU!', '#ef4444', 'rgba(69,10,10,0.95)', '#fef08a')
      : createLabelSprite(g.def.name, 'Zone Guardian', g.def.secondaryColor, 'rgba(15,23,42,0.88)', '#fef08a');
    lbl.position.copy(oldPos);
    lbl.scale.copy(oldScale);
    g.rig.root.add(lbl);
    g.rig.label = lbl;
  }

  private triggerGuardianChase(zoneId: string) {
    const g = this.guardians.find((ga) => ga.def.zoneId === zoneId);
    if (!g) return;
    if (!g.enraged) {
      g.enraged = true;
      this.setGuardianLabel(g, true);
    }
    sound3d.stealAlarm();
    this.showAlert(`RUN! ${g.def.name} IS CHASING YOU!`, 4.0);
    this.spawnBurst(g.x, 3.2, g.z, '#ef4444', 18);
  }

  private calmAllGuardians() {
    for (const g of this.guardians) {
      if (g.enraged) {
        g.enraged = false;
        this.setGuardianLabel(g, false);
      }
    }
  }

  private updateGuardians(dt: number) {
    const t = this.clock.elapsedTime;
    const playerInSafeZone = this.pz >= SAFE_ZONE_Z;

    for (const g of this.guardians) {
      if (g.biteCooldown > 0) g.biteCooldown = Math.max(0, g.biteCooldown - dt);

      // Call off chase once player enters the SAFE ZONE or drops the egg
      if (g.enraged && (!this.carryingDefId || playerInSafeZone)) {
        g.enraged = false;
        this.setGuardianLabel(g, false);
      }

      // Brief stun knockback when player hits guardian with bat
      if (g.stunTimer > 0) {
        g.stunTimer -= dt;
        g.x = THREE.MathUtils.clamp(g.x + g.vx * dt, -39, 39);
        g.z = THREE.MathUtils.clamp(g.z + g.vz * dt, -712, SAFE_ZONE_Z - 2.0);
        g.vx = THREE.MathUtils.damp(g.vx, 0, 5, dt);
        g.vz = THREE.MathUtils.damp(g.vz, 0, 5, dt);
        g.rig.root.position.set(g.x, 0, g.z);
        g.rig.body.rotation.z = Math.sin(t * 24) * 0.25;
        continue;
      }
      g.rig.body.rotation.z = 0;

      let speed = g.def.patrolSpeed;
      if (g.enraged && this.started) {
        // Relentlessly chase player back across zones up to the Safe Zone border!
        const targetZ = Math.min(this.pz, SAFE_ZONE_Z - 2.0);
        const dx = this.px - g.x;
        const dz = targetZ - g.z;
        const dist = Math.hypot(dx, dz);
        speed = g.def.chaseSpeed;
        if (dist > 0.5) {
          g.x = THREE.MathUtils.clamp(g.x + (dx / dist) * speed * dt, -39, 39);
          g.z = THREE.MathUtils.clamp(g.z + (dz / dist) * speed * dt, -712, SAFE_ZONE_Z - 2.0);
          g.angle = Math.atan2(dx, dz);
        }
      } else {
        // Return to home zone Z first if displaced after a chase, then patrol horizontally
        const dzHome = g.def.homeZ - g.z;
        if (Math.abs(dzHome) > 2.5) {
          const dxHome = g.def.homeX - g.x;
          const dist = Math.hypot(dxHome, dzHome);
          speed = g.def.patrolSpeed * 1.15;
          g.x += (dxHome / dist) * speed * dt;
          g.z += (dzHome / dist) * speed * dt;
          g.angle = Math.atan2(dxHome, dzHome);
        } else {
          g.x += g.patrolDir * g.def.patrolSpeed * dt;
          if (g.x > 26) g.patrolDir = -1;
          if (g.x < -26) g.patrolDir = 1;
          g.z = g.def.homeZ + Math.sin(t * 1.8 + g.phase) * 3.0;
          g.angle = g.patrolDir > 0 ? Math.PI / 2 : -Math.PI / 2;
        }
      }

      // Animate species
      g.rig.root.position.set(g.x, 0, g.z);
      g.rig.root.rotation.y = g.angle;
      const animRate = g.enraged ? 11 : 5;
      if (g.def.species === 'snake') {
        g.rig.segments.forEach((seg, idx) => {
          seg.position.x = Math.sin(t * animRate - idx * 0.7) * (g.enraged ? 1.15 : 0.85);
        });
      } else {
        g.rig.body.position.y = Math.abs(Math.sin(t * animRate + g.phase)) * (g.enraged ? 0.55 : 0.25);
        if (g.rig.leftLeg && g.rig.rightLeg) {
          const s = Math.sin(t * animRate + g.phase) * (g.enraged ? 0.75 : 0.45);
          g.rig.leftLeg.rotation.x = s;
          g.rig.rightLeg.rotation.x = -s;
        }
        if (g.rig.leftWing && g.rig.rightWing) {
          const f = Math.sin(t * (animRate + 2) + g.phase) * 0.45;
          g.rig.leftWing.rotation.z = f;
          g.rig.rightWing.rotation.z = -f;
        }
      }

      // Attack / YEET player SKY-HIGH on contact!
      const distPlayer = Math.hypot(this.px - g.x, this.pz - g.z);
      const hitDist = g.enraged ? 4.8 : 3.9;
      if (this.started && !playerInSafeZone && distPlayer < hitDist && g.biteCooldown <= 0 && this.stunTimer <= 0) {
        g.biteCooldown = 1.8;
        const dx = this.px - g.x;
        const dz = this.pz - g.z;
        const d = Math.max(0.1, Math.hypot(dx, dz));
        // Blast player far back & sky-high with full 3D spin!
        this.pvx = (dx / d) * 34;
        this.pvz = Math.max(24, (dz / d) * 38);
        this.pvy = 23.5;
        this.py = Math.max(this.py, 0.5);
        this.pSpinVx = (Math.random() > 0.5 ? 1 : -1) * 12;
        this.pSpinVz = (Math.random() > 0.5 ? 1 : -1) * 10;
        this.stunTimer = 1.65;
        this.screenShake = 0.9;
        this.hitstop = 0.05;
        sound3d.slap(true);
        this.spawnBurst(this.px, 2.2, this.pz, '#ef4444', 24);
        this.spawnBurst(this.px, 2.2, this.pz, '#facc15', 14);
        this.spawnPopup(this.px, 4.2, this.pz, 'UCHIB KETDI!', '#ef4444');
        if (this.carryingDefId) {
          this.dropPlayerEgg();
          this.showAlert(`${g.def.name} UCHIRIB YUBORDI & TUXUMNI TUSHIRDI!`, 3.2);
        } else {
          this.showAlert(`${g.def.name} UCHIRIB YUBORDI!`, 2.4);
        }
      }
    }
  }

  private updateWorld(dt: number) {
    const beltSpeed = this.slowMode ? 1.4 : 3.2;
    this.carpetTex.offset.x -= dt * (beltSpeed * 0.11);
    const td = this.getTreadmillDef();
    this.treadmillBeltTex.offset.y -= dt * (this.onTreadmill ? td.beltSpeed : Math.max(0.9, td.beltSpeed * 0.35));
    // Smooth bouncy grow animation when Treadmill upgrades!
    if (this.treadmillGroup) {
      this.treadmillCurScale = THREE.MathUtils.damp(this.treadmillCurScale, this.treadmillTargetScale, 8, dt);
      this.treadmillPop = THREE.MathUtils.damp(this.treadmillPop, 0, 9, dt);
      const s = this.treadmillCurScale + this.treadmillPop;
      this.treadmillGroup.scale.setScalar(s);
    }
    if (this.treadmillWarpArch && this.treadmillWarpArch.visible) {
      this.treadmillWarpArch.rotation.z += dt * (this.onTreadmill ? 2.4 : 0.8);
    }

    this.eventTimer -= dt;
    if (this.eventTimer <= 0) {
      this.eventTimer = 180;
      this.luckBoostActive = !this.luckBoostActive;
      this.showToast(this.luckBoostActive ? '100x LUCK EVENT ACTIVE!' : 'Event ended', '#e879f9');
    }

    if (this.toast) { this.toast.timer -= dt; if (this.toast.timer <= 0) this.toast = null; }
    if (this.petReveal) { this.petReveal.timer -= dt; if (this.petReveal.timer <= 0) this.petReveal = null; }
    if (this.alertTimer > 0) { this.alertTimer -= dt; if (this.alertTimer <= 0) this.alertText = null; }

    // Smooth biome sky & fog tint every frame as player sprints down the massive 758-unit corridor!
    const curZone = getZoneAtZ(this.pz);
    const skyMap: Record<string, [string, string]> = {
      forest: ['#38bdf8', '#7dd3fc'],
      desert: ['#60a5fa', '#fde68a'],
      ice: ['#0ea5e9', '#bae6fd'],
      volcano: ['#451a03', '#fb923c'],
      sky: ['#93c5fd', '#fef9c3'],
      alien: ['#1e1b4b', '#6b21a8'],
    };
    const [bgHex, fogHex] = skyMap[curZone.id] ?? skyMap.forest;
    (this.scene.background as THREE.Color).lerp(new THREE.Color(bgHex), Math.min(1, dt * 2.2));
    if (this.scene.fog instanceof THREE.Fog) this.scene.fog.color.lerp(new THREE.Color(fogHex), Math.min(1, dt * 2.2));

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = this.slowMode ? 3.8 : 2.5;
      if (this.worldEggs.filter((e) => e.onCarpet).length < 10) {
        this.spawnWorldEgg(-CARPET_LENGTH / 2 + 1.5, CARPET_Z, pickWeightedEgg(this.upgrades.luck, this.luckBoostActive ? 10 : 1), true, 'forest');
      }

      // Respawn wild biome eggs across the full length of each zone
      ZONES.forEach((zn) => {
        if (this.worldEggs.filter((e) => !e.onCarpet && e.zoneId === zn.id).length < 4) {
          const eid = zn.eggPool[Math.floor(Math.random() * zn.eggPool.length)];
          const northMax = zn.id === 'forest' ? -12 : zn.zStart - 16;
          const span = Math.max(20, northMax - (zn.zEnd + 16));
          this.spawnWorldEgg(-20 + Math.random() * 40, northMax - Math.random() * span, EGG_MAP[eid], false, zn.id);
        }
      });
    }

    const t = this.clock.elapsedTime;
    for (let i = this.worldEggs.length - 1; i >= 0; i--) {
      const we = this.worldEggs[i];
      if (we.onCarpet) we.x += dt * beltSpeed;
      we.mesh.position.set(we.x, 0.24 + Math.sin(t * 3 + we.uid) * 0.12, we.z);
      we.mesh.rotation.y = t * 1.1 + we.uid;
      we.label.position.set(we.x, 2.85 + Math.sin(t * 3 + we.uid) * 0.1, we.z);
      we.beam.position.set(we.x, 5.6, we.z);

      if (we.onCarpet && we.x > CARPET_LENGTH / 2 - 1) {
        this.scene.remove(we.mesh); this.scene.remove(we.label); this.scene.remove(we.beam);
        disposeLabelSprite(we.label);
        this.worldEggs.splice(i, 1);
      }
    }

    for (let i = this.droppedEggs.length - 1; i >= 0; i--) {
      const de = this.droppedEggs[i];
      de.age += dt;
      if (de.y > 0.1 || de.vy > 0) {
        de.vy -= 22 * dt; de.y += de.vy * dt;
        if (de.y < 0.1) { de.y = 0.1; de.vy = -de.vy * 0.35; if (Math.abs(de.vy) < 1) de.vy = 0; }
      }
      de.mesh.position.set(de.x, de.y + Math.sin(t * 4 + de.uid) * 0.08, de.z);
      de.mesh.rotation.y += dt * 2.4;
      de.label.position.set(de.x, de.y + 2.4, de.z);
      if (de.age > 35) {
        this.scene.remove(de.mesh); this.scene.remove(de.label); disposeLabelSprite(de.label);
        this.droppedEggs.splice(i, 1);
      }
    }

    this.bases.forEach((base) => {
      if (base.shieldActive) {
        const prev = Math.ceil(base.shieldTimer);
        base.shieldTimer -= dt;
        if (base.shieldTimer <= 0) { base.shieldActive = false; base.shieldTimer = 0; base.shieldMesh.visible = false; this.updateShieldLabel(base); }
        else if (Math.ceil(base.shieldTimer) !== prev) this.updateShieldLabel(base);
      } else if (base.shieldCooldown > 0) {
        base.shieldCooldown = Math.max(0, base.shieldCooldown - dt);
        if (base.ownerId !== 'player' && base.shieldCooldown <= 0) {
          base.shieldActive = true; base.shieldTimer = 14 + Math.random() * 6; base.shieldCooldown = 28 + Math.random() * 14;
          base.shieldMesh.visible = true; this.updateShieldLabel(base);
        }
      }
      for (const s of base.pedestals) {
        if (!s.eggDefId || !s.eggMesh) continue;
        s.storedCash += this.computeEggIncome(EGG_MAP[s.eggDefId], base.ownerId === 'player') * dt;
        s.eggMesh.rotation.y += dt * 0.9;
        s.eggMesh.position.y = 0.58 + Math.sin(t * 2.4 + s.index) * 0.08;
      }
    });

    this.petMeshes.forEach((pm, i) => {
      const a = this.pAngle + Math.PI + (i - (this.petMeshes.length - 1) / 2) * 0.72;
      pm.position.x = THREE.MathUtils.damp(pm.position.x, this.px + Math.sin(a) * 2.6, 6, dt);
      pm.position.z = THREE.MathUtils.damp(pm.position.z, this.pz + Math.cos(a) * 2.6, 6, dt);
      pm.position.y = 1.6 + Math.sin(t * 4.2 + i * 1.4) * 0.32;
      pm.rotation.y = this.pAngle;
    });
  }

  private updatePlayer(dt: number) {
    if (this.slapCooldown > 0) this.slapCooldown = Math.max(0, this.slapCooldown - dt);
    if (this.swingTimer > 0) this.swingTimer = Math.max(0, this.swingTimer - dt);
    if (this.stunTimer > 0) this.stunTimer = Math.max(0, this.stunTimer - dt);

    let inX = 0;
    let inZ = 0;
    if (this.stunTimer <= 0) {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inZ -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inZ += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inX -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inX += 1;
    }

    const moving = Math.hypot(inX, inZ) > 0.01;
    if (moving) this.onTreadmill = false;

    // Auto-detect stepping onto Treadmill (scales naturally with bigger upgraded size!)
    const nearTreadmill =
      Math.abs(this.px - this.treadmillPos[0]) < 1.9 * this.treadmillCurScale &&
      Math.abs(this.pz - this.treadmillPos[1]) < 3.0 * this.treadmillCurScale;
    if (nearTreadmill && !moving && !this.onTreadmill) {
      this.onTreadmill = true;
      this.pAngle = Math.PI;
    }

    if (this.onTreadmill) {
      this.px = THREE.MathUtils.damp(this.px, this.treadmillPos[0], 10, dt);
      this.pz = THREE.MathUtils.damp(this.pz, this.treadmillPos[1], 10, dt);
      this.py = 0.48 * this.treadmillCurScale;
      this.treadmillTick -= dt;
      if (this.treadmillTick <= 0) {
        const td = this.getTreadmillDef();
        this.treadmillTick = td.tickInterval;
        const gain = this.getTreadmillTickGain();
        this.speedPoints += gain;
        this.spawnPopup(this.px + (Math.random() - 0.5) * 1.4, 3.8, this.pz, `+${gain}`, td.screenColor);
        sound3d.coin(0);
      }
      this.walkPhase += dt * 16;
      this.animateRig(this.playerRig, this.px, this.py, this.pz, Math.PI, 14, this.swingTimer, Boolean(this.carryingDefId), false, this.walkPhase);
      return;
    }

    const sprinting = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const carrySlow = this.carryingDefId ? 0.9 : 1.0;
    const maxSpeed = this.getPlayerMaxSpeed() * (sprinting ? 1.38 : 1.0) * carrySlow;

    if (moving) {
      const len = Math.hypot(inX, inZ);
      inX /= len; inZ /= len;
      const sin = Math.sin(this.camYaw);
      const cos = Math.cos(this.camYaw);
      const wx = inX * cos + inZ * sin;
      const wz = -inX * sin + inZ * cos;
      this.pvx = THREE.MathUtils.damp(this.pvx, wx * maxSpeed, 12, dt);
      this.pvz = THREE.MathUtils.damp(this.pvz, wz * maxSpeed, 12, dt);
      const targetAngle = Math.atan2(wx, wz);
      let diff = targetAngle - this.pAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.pAngle += diff * Math.min(1, dt * 14);
    } else {
      this.pvx = THREE.MathUtils.damp(this.pvx, 0, 10, dt);
      this.pvz = THREE.MathUtils.damp(this.pvz, 0, 10, dt);
    }

    if (this.keys.has('Space') && this.pGrounded && this.stunTimer <= 0) {
      this.pvy = 12.2; this.pGrounded = false; sound3d.jump();
    }

    this.pvy -= 30 * dt;
    this.py += this.pvy * dt;
    if (this.py <= 0) {
      this.py = 0;
      if (this.stunTimer > 0 && Math.abs(this.pvy) > 5) {
        this.pvy = -this.pvy * 0.4;
        this.spawnBurst(this.px, 0.3, this.pz, '#e2e8f0', 8);
      } else {
        this.pvy = 0;
        this.pGrounded = true;
      }
    }

    this.px = THREE.MathUtils.clamp(this.px + this.pvx * dt, -42, 42);
    this.pz = THREE.MathUtils.clamp(this.pz + this.pvz * dt, -714, 36);

    // Emit equipped glowing 3D Speed Trail particles while running!
    const spd = Math.hypot(this.pvx, this.pvz);
    if (this.equippedTrail && spd > 2.2) {
      const td = TRAIL_MAP[this.equippedTrail];
      this.trailSpawnTimer -= dt;
      if (td && this.trailSpawnTimer <= 0) {
        this.trailSpawnTimer = 0.04;
        const m = new THREE.Mesh(this.particleGeo, new THREE.MeshBasicMaterial({ color: Math.random() > 0.4 ? td.color : td.secondaryColor }));
        m.position.set(this.px + (Math.random() - 0.5) * 0.6, this.py + 0.9 + (Math.random() - 0.5) * 0.8, this.pz + (Math.random() - 0.5) * 0.6);
        this.scene.add(m);
        this.particles.push({ mesh: m, vx: 0, vy: 0.6, vz: 0, life: 0.35, maxLife: 0.35 });
      }
    }

    const pBase = this.bases.get('player')!;
    if (Math.hypot(this.px - pBase.collectPadPos[0], this.pz - pBase.collectPadPos[1]) < 1.9 && pBase.pedestals.reduce((a, s) => a + s.storedCash, 0) >= 1) {
      this.collectPlayerCash();
    }
    if (Math.hypot(this.px - pBase.lockPadPos[0], this.pz - pBase.lockPadPos[1]) < 1.6 && !pBase.shieldActive && pBase.shieldCooldown <= 0) {
      this.lockPlayerBase();
    }

    const maxSlots = this.getUnlockedSlotCount('player');
    if (this.carryingDefId && Math.abs(this.px - pBase.centerX) < PLOT_HALF_W - 0.5 && Math.abs(this.pz - pBase.centerZ) < PLOT_HALF_D - 0.5) {
      const empty = pBase.pedestals.find((s) => s.index < maxSlots && !s.eggDefId);
      if (empty) {
        const eggDef = EGG_MAP[this.carryingDefId];
        this.setPedestalEgg(pBase, empty, this.carryingDefId);
        if (this.carryingFrom && this.carryingFrom !== 'player' && this.carryingFrom !== 'carpet') this.totalSteals++;
        this.showToast(`Placed ${eggDef?.name}!`, '#4ade80');
        this.carryingDefId = null; this.carryingFrom = null;
        this.carryMesh = this.setRigCarriedEgg(this.playerRig, this.carryMesh, null);
        this.calmAllGuardians();
        sound3d.place();
        this.saveGame();
      }
    }

    this.walkPhase += dt * (2 + spd * 0.9);
    if (this.stunTimer > 0 && (this.py > 0.25 || Math.abs(this.pSpinVx) > 0.5)) {
      this.pSpinX += this.pSpinVx * dt;
      this.pSpinZ += this.pSpinVz * dt;
      this.playerRig.root.position.set(this.px, this.py, this.pz);
      this.playerRig.root.rotation.y = this.pAngle;
      this.playerRig.body.rotation.x = this.pSpinX;
      this.playerRig.body.rotation.z = this.pSpinZ;
      this.playerRig.leftArm.rotation.x = -2.8;
      this.playerRig.rightArm.rotation.x = -2.8;
      this.playerRig.leftLeg.rotation.x = 0.6;
      this.playerRig.rightLeg.rotation.x = -0.6;
    } else {
      this.pSpinX = 0;
      this.pSpinZ = 0;
      this.pSpinVx = 0;
      this.pSpinVz = 0;
      this.animateRig(this.playerRig, this.px, this.py, this.pz, this.pAngle, spd, this.swingTimer, Boolean(this.carryingDefId), this.stunTimer > 0, this.walkPhase);
    }
  }

  private animateRig(rig: AvatarRig, x: number, y: number, z: number, angle: number, speed: number, swingTimer: number, carrying: boolean, stunned: boolean, phase: number) {
    rig.root.position.set(x, y, z);
    rig.root.rotation.y = angle;
    const stride = Math.min(1, speed / 9);
    if (stunned) {
      rig.body.rotation.x = 0.35;
      rig.body.rotation.z = Math.sin(this.clock.elapsedTime * 16) * 0.25;
      rig.leftArm.rotation.x = -2.2; rig.rightArm.rotation.x = -2.2;
      return;
    }
    rig.body.rotation.x = stride * 0.1;
    rig.body.rotation.z = Math.sin(phase) * 0.04 * stride;
    rig.leftLeg.rotation.x = Math.sin(phase) * 0.72 * stride;
    rig.rightLeg.rotation.x = -Math.sin(phase) * 0.72 * stride;
    if (carrying) {
      rig.leftArm.rotation.x = -2.65; rig.rightArm.rotation.x = -2.65; rig.bat.visible = false;
    } else {
      rig.bat.visible = true;
      rig.leftArm.rotation.x = -Math.sin(phase) * 0.65 * stride;
      if (swingTimer > 0) {
        const p = 1 - swingTimer / 0.28;
        rig.rightArm.rotation.x = -1.4; rig.rightArm.rotation.z = -1.1 + p * 2.6;
      } else {
        rig.rightArm.rotation.x = Math.sin(phase) * 0.6 * stride - 0.18;
        rig.rightArm.rotation.z = 0;
      }
    }
  }

  /** Aggressive Rival Players — they actively chase & SLAP you when you're near or carrying eggs! */
  private updateRivals(dt: number) {
    const pBase = this.bases.get('player')!;
    for (const r of this.rivals) {
      const rBase = this.bases.get(r.profile.id)!;
      if (r.slapCooldown > 0) r.slapCooldown -= dt;
      if (r.swingTimer > 0) r.swingTimer -= dt;
      if (r.stunTimer > 0) {
        r.stunTimer -= dt;
        r.vy -= 28 * dt;
        r.y += r.vy * dt;
        if (r.y <= 0) {
          r.y = 0;
          if (Math.abs(r.vy) > 4.5) {
            r.vy = -r.vy * 0.42;
            this.spawnBurst(r.x, 0.3, r.z, '#e2e8f0', 6);
          } else {
            r.vy = 0;
          }
        }
        r.x += r.vx * dt;
        r.z += r.vz * dt;
        // Rebound off canyon walls when blasted flying!
        if (r.x < -41 || r.x > 41) { r.x = THREE.MathUtils.clamp(r.x, -41, 41); r.vx *= -0.55; this.spawnBurst(r.x, r.y + 1.5, r.z, '#facc15', 8); }
        if (r.z < -712 || r.z > 34) { r.z = THREE.MathUtils.clamp(r.z, -712, 34); r.vz *= -0.55; this.spawnBurst(r.x, r.y + 1.5, r.z, '#facc15', 8); }

        r.vx = THREE.MathUtils.damp(r.vx, 0, r.y > 0.2 ? 0.8 : 4.2, dt);
        r.vz = THREE.MathUtils.damp(r.vz, 0, r.y > 0.2 ? 0.8 : 4.2, dt);

        // Full 3D mid-air ragdoll spin!
        r.spinX += r.spinVx * dt;
        r.spinZ += r.spinVz * dt;
        r.rig.root.position.set(r.x, r.y, r.z);
        r.rig.root.rotation.y = r.angle;
        r.rig.body.rotation.x = r.spinX;
        r.rig.body.rotation.z = r.spinZ;
        r.rig.leftArm.rotation.x = -2.8;
        r.rig.rightArm.rotation.x = -2.8;
        r.rig.leftLeg.rotation.x = 0.6;
        r.rig.rightLeg.rotation.x = -0.6;
        if (r.stunTimer <= 0) {
          r.spinX = 0;
          r.spinZ = 0;
          r.y = 0;
          r.vy = 0;
        }
        continue;
      }

      // Even a light sprint-bump against a rival sends them flying!
      const dPlayer = Math.hypot(r.x - this.px, r.z - this.pz);
      const playerSpd = Math.hypot(this.pvx, this.pvz);
      if (this.started && !this.onTreadmill && dPlayer < 2.2 && playerSpd > 8.5) {
        this.launchRivalFlying(r, 0.82);
        sound3d.slap(true);
        continue;
      }

      if (r.carryingDefId) r.state = 'return_home';
      else if (this.started && !this.onTreadmill && dPlayer < 14 && r.slapCooldown <= 0.8) {
        // Actively aggro & try to slap the player!
        r.state = 'chase_player';
      } else {
        r.decisionTimer -= dt;
        if (r.decisionTimer <= 0) {
          r.decisionTimer = 2.8 + Math.random() * 2.4;
          const canRaid = this.started && !pBase.shieldActive && pBase.pedestals.some((s) => s.eggDefId !== null);
          if (canRaid && Math.random() < 0.35) r.state = 'to_player';
          else if (this.worldEggs.length > 0 && Math.random() < 0.65) {
            const pick = this.worldEggs.find((w) => w.onCarpet);
            r.targetEggUid = pick ? pick.uid : null;
            r.state = pick ? 'to_carpet' : 'patrol';
          } else r.state = 'patrol';
        }
      }

      let tx = rBase.centerX;
      let tz = rBase.centerZ;
      const moveSpeed = 7.4 + r.profile.skill * 3.4;

      if (r.state === 'patrol') {
        const a = this.clock.elapsedTime * 0.6 + r.profile.plotCenter[0];
        tx = rBase.centerX + Math.cos(a) * 6; tz = rBase.centerZ + Math.sin(a) * 4;
      } else if (r.state === 'to_carpet') {
        const tgt = this.worldEggs.find((c) => c.uid === r.targetEggUid);
        if (!tgt) r.state = 'patrol';
        else {
          tx = tgt.x; tz = tgt.z;
          if (Math.hypot(r.x - tx, r.z - tz) < 2.2) {
            r.carryingDefId = tgt.def.id; r.carryingFrom = 'carpet';
            r.carryMesh = this.setRigCarriedEgg(r.rig, r.carryMesh, tgt.def.id);
            this.removeWorldEgg(tgt.uid);
            r.state = 'return_home';
          }
        }
      } else if (r.state === 'to_player') {
        if (pBase.shieldActive) r.state = 'patrol';
        else {
          const victim = pBase.pedestals.find((s) => s.eggDefId !== null);
          if (!victim) r.state = 'patrol';
          else {
            tx = victim.x; tz = victim.z;
            if (Math.hypot(r.x - tx, r.z - tz) < 2.1) {
              const sid = victim.eggDefId!;
              this.setPedestalEgg(pBase, victim, null);
              r.carryingDefId = sid; r.carryingFrom = 'player';
              r.carryMesh = this.setRigCarriedEgg(r.rig, r.carryMesh, sid);
              r.state = 'return_home';
              sound3d.stealAlarm();
              this.showAlert(`${r.profile.name} STOLE YOUR ${(EGG_MAP[sid]?.name ?? 'EGG').toUpperCase()}!`);
            }
          }
        }
      } else if (r.state === 'chase_player') {
        tx = this.px; tz = this.pz;
        if (dPlayer > 22 || this.onTreadmill) r.state = 'patrol';
        else if (dPlayer < 3.4 && r.slapCooldown <= 0) {
          r.slapCooldown = 2.4;
          r.swingTimer = 0.28;
          const dx = this.px - r.x;
          const dz = this.pz - r.z;
          const dist = Math.max(0.1, Math.hypot(dx, dz));
          this.pvx = (dx / dist) * 16;
          this.pvz = (dz / dist) * 16;
          this.pvy = 7.0;
          this.stunTimer = 0.55;
          sound3d.slap(true);
          this.screenShake = 0.45;
          this.spawnBurst(this.px, 2.0, this.pz, '#fb7185', 14);
          if (this.carryingDefId) {
            this.dropPlayerEgg();
            this.showAlert(`${r.profile.name} HIT YOU & KNOCKED YOUR EGG!`, 2.5);
          } else {
            this.showToast(`${r.profile.name} SLAPPED YOU! Press [F] to fight back!`, '#fb7185');
          }
        }
      } else if (r.state === 'return_home') {
        tx = rBase.centerX; tz = rBase.centerZ;
        if (Math.hypot(r.x - tx, r.z - tz) < 4.5) {
          const empty = rBase.pedestals.find((s) => s.index < 8 && !s.eggDefId);
          if (empty && r.carryingDefId) this.setPedestalEgg(rBase, empty, r.carryingDefId);
          r.carryingDefId = null; r.carryingFrom = null;
          r.carryMesh = this.setRigCarriedEgg(r.rig, r.carryMesh, null);
          r.state = 'patrol';
        }
      }

      const dx = tx - r.x;
      const dz = tz - r.z;
      const dist = Math.hypot(dx, dz);
      let spd = 0;
      if (dist > 0.6) {
        spd = moveSpeed * (r.carryingDefId ? 0.78 : 1);
        r.x = THREE.MathUtils.clamp(r.x + (dx / dist) * spd * dt, -41, 41);
        r.z = THREE.MathUtils.clamp(r.z + (dz / dist) * spd * dt, -712, 34);
        r.angle = Math.atan2(dx, dz);
      }
      r.walkPhase += dt * (2 + spd * 0.9);
      this.animateRig(r.rig, r.x, r.y, r.z, r.angle, spd, r.swingTimer, Boolean(r.carryingDefId), false, r.walkPhase);
    }
  }

  private removeWorldEgg(uid: number) {
    const idx = this.worldEggs.findIndex((c) => c.uid === uid);
    if (idx === -1) return;
    const ce = this.worldEggs[idx];
    this.scene.remove(ce.mesh); this.scene.remove(ce.label); this.scene.remove(ce.beam);
    disposeLabelSprite(ce.label);
    this.worldEggs.splice(idx, 1);
  }

  private updateProximityPrompt() {
    this.currentPrompt = null;
    this.activePromptAction = null;

    if (this.onTreadmill) {
      const nextTm = TREADMILL_LEVELS.find((t) => t.level === this.treadmillLevel + 1);
      if (nextTm) {
        this.currentPrompt = {
          key: 'E',
          text: `Upgrade Treadmill Lv.${nextTm.level} ${nextTm.name} (${formatMoney(nextTm.cost)})`,
          color: nextTm.screenColor,
        };
        this.activePromptAction = () => this.upgradeTreadmill();
      }
      return;
    }
    if (Math.hypot(this.px - this.treadmillPos[0], this.pz - this.treadmillPos[1]) < 4.5 && !this.onTreadmill) {
      this.currentPrompt = { key: 'E', text: `Run on Treadmill Lv.${this.treadmillLevel} (+${this.getTreadmillTickGain()} SPD)`, color: this.getTreadmillDef().screenColor };
      this.activePromptAction = () => this.jumpOnTreadmill();
      return;
    }
    if (Math.hypot(this.px - this.trailShopPos[0], this.pz - this.trailShopPos[1]) < 5.4) {
      this.currentPrompt = { key: 'E', text: 'Open Trail Shop', color: '#e879f9' };
      this.activePromptAction = () => this.onOpenModal('trails');
      return;
    }
    if (Math.hypot(this.px - this.penSignPos[0], this.pz - this.penSignPos[1]) < 4.5) {
      const next = PEN_LEVELS.find((p) => p.level === this.penLevel + 1);
      this.currentPrompt = next ? { key: 'E', text: `Upgrade Pen Lv.${next.level} (${formatMoney(next.cost)})`, color: '#38bdf8' } : { key: 'E', text: 'Pen MAX!', color: '#4ade80' };
      this.activePromptAction = () => this.upgradePen();
      return;
    }
    if (Math.hypot(this.px - this.fusePos[0], this.pz - this.fusePos[1]) < 5.5) {
      this.currentPrompt = { key: 'E', text: `Fuse Machine (${this.fuseSlots.length}/3)`, color: '#38bdf8' };
      this.activePromptAction = () => this.onOpenModal('fuse');
      return;
    }
    if (Math.hypot(this.px - this.shopPos[0], this.pz - this.shopPos[1]) < 5.5) {
      this.currentPrompt = { key: 'E', text: 'Open Shop & Sell', color: '#facc15' };
      this.activePromptAction = () => this.onOpenModal('shop');
      return;
    }

    if (!this.carryingDefId) {
      // Direct E hatch prompt for any egg sitting on a pedestal inside YOUR PEN!
      const pBase = this.bases.get('player')!;
      const maxSlots = this.getUnlockedSlotCount('player');
      const nearOwnEgg = pBase.pedestals.find(
        (s) => s.index < maxSlots && s.eggDefId && Math.hypot(this.px - s.x, this.pz - s.z) < 2.9,
      );
      if (nearOwnEgg && nearOwnEgg.eggDefId) {
        const def = EGG_MAP[nearOwnEgg.eggDefId];
        this.currentPrompt = {
          key: 'E',
          text: `HATCH ${def?.name ?? 'Egg'} → Random Pet!`,
          color: '#e879f9',
        };
        this.activePromptAction = () => this.hatchEgg(nearOwnEgg.index);
        return;
      }

      const drop = this.droppedEggs.find((de) => Math.hypot(this.px - de.x, this.pz - de.z) < 4.2);
      if (drop) {
        this.currentPrompt = { key: 'E', text: `Grab ${drop.def.name}!`, color: RARITY_COLORS[drop.def.rarity] };
        this.activePromptAction = () => {
          this.carryingDefId = drop.def.id; this.carryingFrom = drop.stolenFrom ?? 'drop';
          this.carryMesh = this.setRigCarriedEgg(this.playerRig, this.carryMesh, drop.def.id);
          const idx = this.droppedEggs.indexOf(drop);
          if (idx !== -1) { this.scene.remove(drop.mesh); this.scene.remove(drop.label); disposeLabelSprite(drop.label); this.droppedEggs.splice(idx, 1); }
          sound3d.grab();
          if (drop.stolenFrom && GUARDIAN_BY_ZONE[drop.stolenFrom]) {
            this.triggerGuardianChase(drop.stolenFrom);
          }
        };
        return;
      }

      for (const r of RIVAL_PROFILES) {
        const rb = this.bases.get(r.id)!;
        if (rb.shieldActive) continue;
        for (const s of rb.pedestals) {
          if (s.eggDefId && Math.hypot(this.px - s.x, this.pz - s.z) < 3.6) {
            const def = EGG_MAP[s.eggDefId]!;
            this.currentPrompt = { key: 'E', text: `STEAL ${def.name} from ${r.name}!`, color: '#fb7185' };
            this.activePromptAction = () => {
              this.carryingDefId = def.id; this.carryingFrom = r.id;
              this.carryMesh = this.setRigCarriedEgg(this.playerRig, this.carryMesh, def.id);
              this.setPedestalEgg(rb, s, null);
              const rivalZone = getZoneAtZ(rb.centerZ).id;
              this.triggerGuardianChase(rivalZone);
              this.showAlert(`RUN! ${r.name} & ${GUARDIAN_BY_ZONE[rivalZone]?.name ?? 'GUARDIAN'} ARE CHASING YOU!`, 3.5);
            };
            return;
          }
        }
      }

      const egg = this.worldEggs.find((w) => Math.hypot(this.px - w.x, this.pz - w.z) < 4.8);
      if (egg) {
        this.currentPrompt = {
          key: 'E',
          text: egg.onCarpet ? `Buy ${egg.def.name} (${formatMoney(egg.def.price)})` : `STEAL WILD ${egg.def.name}! (FREE)`,
          color: egg.onCarpet ? (this.cash >= egg.def.price ? '#4ade80' : '#f87171') : '#facc15',
        };
        this.activePromptAction = () => {
          if (egg.onCarpet) {
            if (this.cash < egg.def.price) { sound3d.error(); this.showToast(`Need ${formatMoney(egg.def.price)}!`, '#f87171'); return; }
            this.cash -= egg.def.price;
          }
          this.carryingDefId = egg.def.id; this.carryingFrom = egg.onCarpet ? 'carpet' : egg.zoneId;
          this.carryMesh = this.setRigCarriedEgg(this.playerRig, this.carryMesh, egg.def.id);
          this.removeWorldEgg(egg.uid);
          if (!egg.onCarpet) {
            // Wake up THAT zone's guardian animal to chase you!
            this.triggerGuardianChase(egg.zoneId);
          } else {
            sound3d.grab();
            this.showToast(`Grabbed ${egg.def.name}! Bring to YOUR PEN!`, '#4ade80');
          }
        };
        return;
      }
    }

    // Grab/Shove nearby rival with E if nothing closer to grab!
    const nearRival = this.rivals.find((r) => r.stunTimer <= 0 && Math.hypot(r.x - this.px, r.z - this.pz) < 4.8);
    if (nearRival) {
      this.currentPrompt = { key: 'E', text: `GRAB & THROW ${nearRival.profile.name}!`, color: '#fb7185' };
      this.activePromptAction = () => {
        this.launchRivalFlying(nearRival, 1.25);
        sound3d.slap(true);
      };
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt; p.vy -= 12 * dt;
      p.mesh.position.x += p.vx * dt; p.mesh.position.y += p.vy * dt; p.mesh.position.z += p.vz * dt;
      p.mesh.scale.setScalar(Math.max(0.01, p.life / p.maxLife));
      if (p.life <= 0) { this.scene.remove(p.mesh); this.particles.splice(i, 1); }
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pp = this.popups[i];
      pp.life -= dt;
      pp.sprite.position.y += pp.vy * dt;
      if (pp.life <= 0) { this.scene.remove(pp.sprite); disposeLabelSprite(pp.sprite); this.popups.splice(i, 1); }
    }
  }

  private updateCamera(dt: number) {
    if (!this.started) return;
    const horiz = Math.cos(this.camPitch) * this.camDist;
    const vert = Math.sin(this.camPitch) * this.camDist;
    _v1.set(this.px + Math.sin(this.camYaw) * horiz, this.py + 2.8 + vert, this.pz + Math.cos(this.camYaw) * horiz);
    _v2.set(this.px, this.py + 2.2, this.pz);

    this.camCurrentPos.x = THREE.MathUtils.damp(this.camCurrentPos.x, _v1.x, 9, dt);
    this.camCurrentPos.y = THREE.MathUtils.damp(this.camCurrentPos.y, _v1.y, 9, dt);
    this.camCurrentPos.z = THREE.MathUtils.damp(this.camCurrentPos.z, _v1.z, 9, dt);
    this.camCurrentLook.x = THREE.MathUtils.damp(this.camCurrentLook.x, _v2.x, 11, dt);
    this.camCurrentLook.y = THREE.MathUtils.damp(this.camCurrentLook.y, _v2.y, 11, dt);
    this.camCurrentLook.z = THREE.MathUtils.damp(this.camCurrentLook.z, _v2.z, 11, dt);

    _v3.copy(this.camCurrentPos);
    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - dt * 2.2);
      _v3.x += (Math.random() - 0.5) * this.screenShake;
      _v3.y += (Math.random() - 0.5) * this.screenShake;
    }
    this.camera.position.copy(_v3);
    _lookTarget.copy(this.camCurrentLook);
    this.camera.lookAt(_lookTarget);
  }

  // ===== EVENTS & SAVE =====

  private handleKeyDown = (e: KeyboardEvent) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    this.keys.add(e.code);
    if (!this.started) { if (e.code === 'Enter' || e.code === 'Space') this.startGame(); return; }
    if (e.code === 'KeyE') this.triggerInteract();
    if (e.code === 'KeyF') this.triggerSlap();
    if (e.code === 'KeyL') this.lockPlayerBase();
    if (e.code === 'KeyC') this.collectPlayerCash();
    if (e.code === 'KeyR') this.resetGame();
    if (e.code === 'KeyT') this.jumpOnTreadmill();
  };

  private handleKeyUp = (e: KeyboardEvent) => this.keys.delete(e.code);
  private handleMouseDown = (e: MouseEvent) => {
    if (!this.started) return;
    this.isDragging = true; this.lastDragX = e.clientX; this.lastDragY = e.clientY;
    if (e.button === 0) this.triggerSlap();
  };
  private handleMouseMove = (e: MouseEvent) => {
    if (!this.isDragging) return;
    const dx = e.clientX - this.lastDragX; const dy = e.clientY - this.lastDragY;
    this.lastDragX = e.clientX; this.lastDragY = e.clientY;
    this.camYaw -= dx * 0.0065;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0055, 0.14, 1.02);
  };
  private handleMouseUp = () => { this.isDragging = false; };
  private handleWheel = (e: WheelEvent) => { this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.015, 9, 34); };
  private handleContextMenu = (e: MouseEvent) => e.preventDefault();
  private handleResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.renderer.setSize(w, h);
  };

  private bindEvents() {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('resize', this.handleResize);
    const dom = this.renderer.domElement;
    dom.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mousemove', this.handleMouseMove);
    window.addEventListener('mouseup', this.handleMouseUp);
    dom.addEventListener('wheel', this.handleWheel, { passive: true });
    dom.addEventListener('contextmenu', this.handleContextMenu);
  }

  private saveGame() {
    const base = this.bases.get('player');
    if (!base) return;
    const data: SaveData = {
      cash: Math.floor(this.cash),
      speedPoints: Math.floor(this.speedPoints),
      treadmillLevel: this.treadmillLevel,
      rebirths: this.rebirths,
      penLevel: this.penLevel,
      ownedTrails: Array.from(this.ownedTrails),
      equippedTrail: this.equippedTrail,
      upgrades: { ...this.upgrades },
      pedestals: base.pedestals.slice(0, MAX_PEDESTALS).map((s) => ({ eggId: s.eggDefId, storedCash: Math.floor(s.storedCash) })),
      fuseSlots: [...this.fuseSlots],
      hatchedPets: { ...this.hatchedPets },
      discoveredEggs: Array.from(this.discoveredEggs),
      totalSteals: this.totalSteals,
      totalHatched: this.totalHatched,
    };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch { /* ignore */ }
  }

  private loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw) as Partial<SaveData>;
      if (typeof d.cash === 'number' && Number.isFinite(d.cash)) this.cash = d.cash;
      if (typeof d.speedPoints === 'number' && Number.isFinite(d.speedPoints)) this.speedPoints = d.speedPoints;
      if (typeof d.treadmillLevel === 'number') this.treadmillLevel = Math.max(1, Math.min(TREADMILL_LEVELS.length, d.treadmillLevel));
      if (typeof d.rebirths === 'number') this.rebirths = d.rebirths;
      if (typeof d.penLevel === 'number') this.penLevel = Math.max(1, Math.min(PEN_LEVELS.length, d.penLevel));
      if (Array.isArray(d.ownedTrails)) d.ownedTrails.forEach((id) => { if (TRAIL_MAP[id]) this.ownedTrails.add(id); });
      if (d.equippedTrail && TRAIL_MAP[d.equippedTrail]) this.equippedTrail = d.equippedTrail;
      if (d.upgrades) this.upgrades = { ...this.upgrades, ...d.upgrades };
      if (Array.isArray(d.fuseSlots)) this.fuseSlots = d.fuseSlots.filter((id) => Boolean(EGG_MAP[id])).slice(0, 3);
      if (d.hatchedPets) this.hatchedPets = { ...d.hatchedPets };
      if (Array.isArray(d.discoveredEggs)) d.discoveredEggs.forEach((id) => this.discoveredEggs.add(id));
      if (typeof d.totalSteals === 'number') this.totalSteals = d.totalSteals;
      if (typeof d.totalHatched === 'number') this.totalHatched = d.totalHatched;

      const base = this.bases.get('player')!;
      if (Array.isArray(d.pedestals)) {
        d.pedestals.forEach((p, idx) => {
          if (base.pedestals[idx] && p.eggId && EGG_MAP[p.eggId]) {
            this.setPedestalEgg(base, base.pedestals[idx], p.eggId);
            base.pedestals[idx].storedCash = p.storedCash || 0;
          }
        });
      }
      this.refreshFuseLabel();
    } catch { /* ignore */ }
  }

  private emitHud() {
    const pBase = this.bases.get('player')!;
    const maxSlots = this.getUnlockedSlotCount('player');
    const nextPen = PEN_LEVELS.find((p) => p.level === this.penLevel + 1);
    const zone = getZoneAtZ(this.pz);
    const carriedDef = this.carryingDefId ? EGG_MAP[this.carryingDefId] : null;

    this.onHudUpdate({
      started: this.started,
      cash: Math.floor(this.cash),
      incomePerSec: Math.round(this.getPlayerIncomePerSec()),
      pendingBaseCash: Math.floor(pBase.pedestals.reduce((a, s) => a + s.storedCash, 0)),
      rebirths: this.rebirths,
      rebirthCost: getRebirthCost(this.rebirths),
      multiplier: Number(this.computeMultiplier().toFixed(2)),
      speedPoints: Math.floor(this.speedPoints),
      onTreadmill: this.onTreadmill,
      treadmillLevel: this.treadmillLevel,
      treadmillName: this.getTreadmillDef().name,
      treadmillGain: this.getTreadmillTickGain(),
      treadmillNextCost: TREADMILL_LEVELS.find((t) => t.level === this.treadmillLevel + 1)?.cost ?? null,
      treadmillScreenColor: this.getTreadmillDef().screenColor,
      zoneName: zone.name,
      zoneColor: zone.accentColor,
      penLevel: this.penLevel,
      penSlots: maxSlots,
      penNextCost: nextPen ? nextPen.cost : null,
      shieldActive: pBase.shieldActive,
      shieldTimer: Math.ceil(pBase.shieldTimer),
      shieldCooldown: Math.ceil(pBase.shieldCooldown),
      slapCooldown: this.slapCooldown,
      carriedEgg: carriedDef ? { id: carriedDef.id, name: carriedDef.name, rarity: carriedDef.rarity, stolenFrom: this.carryingFrom } : null,
      pedestals: pBase.pedestals.map((s) => {
        const d = s.eggDefId ? EGG_MAP[s.eggDefId] : null;
        return { index: s.index, unlocked: s.index < maxSlots, eggId: s.eggDefId, eggName: d?.name ?? 'Empty', rarity: d?.rarity ?? 'Common', incomePerSec: d ? Math.round(this.computeEggIncome(d, true)) : 0, storedCash: Math.floor(s.storedCash), price: d?.price ?? 0 };
      }),
      fuseSlots: [...this.fuseSlots],
      slowMode: this.slowMode,
      luckBoostActive: this.luckBoostActive,
      eventTimerSec: Math.max(0, Math.ceil(this.eventTimer)),
      ownedTrails: Array.from(this.ownedTrails),
      equippedTrail: this.equippedTrail,
      upgrades: { ...this.upgrades },
      hatchedPets: { ...this.hatchedPets },
      totalSteals: this.totalSteals,
      totalHatched: this.totalHatched,
      discoveredEggs: Array.from(this.discoveredEggs),
      prompt: this.currentPrompt,
      alert: this.alertText,
      toast: this.toast ? { id: this.toast.id, text: this.toast.text, color: this.toast.color } : null,
      petReveal: this.petReveal
        ? {
            id: this.petReveal.id,
            name: this.petReveal.name,
            tier: this.petReveal.tier,
            tierColor: this.petReveal.tierColor,
            color: this.petReveal.color,
            bonusPct: this.petReveal.bonusPct,
          }
        : null,
      muted: sound3d.muted,
      rivalsSummary: RIVAL_PROFILES.map((r) => {
        const b = this.bases.get(r.id)!;
        return { name: r.name, color: r.shirtColor, eggs: b.pedestals.filter((s) => s.eggDefId !== null).length, locked: b.shieldActive };
      }),
    });
  }

  public dispose() {
    this.disposed = true;
    this.saveGame();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('mousemove', this.handleMouseMove);
    window.removeEventListener('mouseup', this.handleMouseUp);
    const dom = this.renderer.domElement;
    dom.removeEventListener('mousedown', this.handleMouseDown);
    dom.removeEventListener('wheel', this.handleWheel);
    dom.removeEventListener('contextmenu', this.handleContextMenu);
    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mm) => mm.dispose());
        else m.material?.dispose();
      }
    });
    this.renderer.dispose();
    if (dom.parentElement === this.container) this.container.removeChild(dom);
  }
}
