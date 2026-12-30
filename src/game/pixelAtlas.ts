import { SeasonType, TileType, VehicleClass } from './types';

function hash2D(x: number, y: number, seed: number): number {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function adjustHex(hex: string, delta: number): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((ch) => ch + ch).join('') : clean;
  const n = parseInt(full, 16);
  const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + delta));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + delta));
  const b = Math.max(0, Math.min(255, (n & 255) + delta));
  return `rgb(${r},${g},${b})`;
}

// ==================== BAKED 16x16 PIXEL-ART TERRAIN TILES ====================
// Rendered into 32x32 world tiles for crisp chunky 2x2 retro GTA 1/2 pixels!

const tileCache = new Map<string, HTMLCanvasElement>();

export function getTileSprite(tile: TileType, variant: number, season: SeasonType, waterFrame: number): HTMLCanvasElement {
  const v = variant & 3;
  const key = `${tile}_${v}_${season}_${tile === 'water' || tile === 'deep_water' ? waterFrame & 1 : 0}`;
  const cached = tileCache.get(key);
  if (cached) return cached;

  const [c, ctx] = makeCanvas(16, 16);
  const seed = v * 17 + 13;

  const speckle = (colors: string[], chance = 1) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const r = hash2D(x, y, seed);
        if (r < chance) {
          ctx.fillStyle = colors[Math.floor((r / chance) * colors.length) % colors.length];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  };

  switch (tile) {
    case 'road':
      // Classic gritty GTA 1/2 blue-slate asphalt with worn tire tracks & cracks
      speckle(['#2c3b4a', '#314152', '#374859', '#263442', '#3c4d5e']);
      // Subtle dark oil spot on some variants
      if (v === 1) {
        ctx.fillStyle = 'rgba(12,18,26,0.45)';
        ctx.fillRect(4, 5, 4, 3);
        ctx.fillRect(5, 8, 3, 2);
      } else if (v === 2) {
        // Hairline asphalt crack
        ctx.fillStyle = '#18212b';
        ctx.fillRect(3, 2, 1, 4);
        ctx.fillRect(4, 5, 2, 1);
        ctx.fillRect(6, 6, 1, 3);
      }
      // Subtle specular grit
      for (let i = 0; i < 6; i++) {
        const px = Math.floor(hash2D(i, 9, seed) * 16);
        const py = Math.floor(hash2D(9, i, seed) * 16);
        ctx.fillStyle = '#4e6275';
        ctx.fillRect(px, py, 1, 1);
      }
      break;

    case 'highway':
      speckle(['#1f2833', '#242f3d', '#2a3646', '#1b232d']);
      if (v === 0) {
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillRect(0, 3, 16, 2);
        ctx.fillRect(0, 11, 16, 2);
      }
      break;

    case 'sidewalk':
      // Iconic warm sandy-beige GTA 1/2 paving slabs!
      speckle(['#c9ab7e', '#bfa071', '#d4b88c', '#b49566']);
      // Stone slab mortar seams (8x8 grid)
      ctx.fillStyle = '#8b6f47';
      ctx.fillRect(0, 0, 16, 1);
      ctx.fillRect(0, 8, 16, 1);
      ctx.fillRect(0, 0, 1, 16);
      ctx.fillRect(8, 0, 1, 16);
      // Sunlit top-left slab bevel highlights
      ctx.fillStyle = '#e3cca5';
      ctx.fillRect(1, 1, 6, 1);
      ctx.fillRect(1, 1, 1, 6);
      ctx.fillRect(9, 1, 6, 1);
      ctx.fillRect(9, 1, 1, 6);
      ctx.fillRect(1, 9, 6, 1);
      ctx.fillRect(1, 9, 1, 6);
      ctx.fillRect(9, 9, 6, 1);
      ctx.fillRect(9, 9, 1, 6);
      // Occasional tiny grime speck
      if (v === 2) {
        ctx.fillStyle = '#755d3b';
        ctx.fillRect(5, 4, 2, 1);
        ctx.fillRect(11, 12, 1, 2);
      }
      break;

    case 'grass': {
      const pal =
        season === 'autumn'
          ? ['#6e6122', '#7a6c27', '#5c5019', '#8a6d29']
          : season === 'winter'
          ? ['#c8d4e0', '#b7c6d6', '#dce5ee', '#a5b7c9']
          : season === 'spring'
          ? ['#2a7520', '#338528', '#226319', '#3f9932']
          : ['#266b1e', '#2d7a24', '#1d5716', '#388a2b'];
      speckle(pal);
      // Crisp grass tufts
      ctx.fillStyle = season === 'winter' ? '#f1f5f9' : season === 'autumn' ? '#a68232' : '#4ea83b';
      for (let i = 0; i < 4; i++) {
        const tx = Math.floor(hash2D(i, 3, seed) * 14) + 1;
        const ty = Math.floor(hash2D(3, i, seed) * 14) + 1;
        ctx.fillRect(tx, ty, 1, 2);
        ctx.fillRect(tx + 1, ty + 1, 1, 1);
      }
      break;
    }

    case 'sand':
      speckle(['#e6c88a', '#dbb874', '#f0d8a3', '#cfa760']);
      if (v === 1) {
        ctx.fillStyle = '#b88f4c';
        ctx.fillRect(2, 6, 4, 1);
        ctx.fillRect(9, 12, 4, 1);
      }
      break;

    case 'water':
      speckle(waterFrame ? ['#0b6a88', '#0e7898', '#095b75', '#158bb0'] : ['#0d7392', '#0b6784', '#1488ac', '#085872']);
      ctx.fillStyle = '#7dd3fc';
      if (waterFrame === 0) {
        ctx.fillRect(2, 4, 4, 1);
        ctx.fillRect(9, 11, 5, 1);
      } else {
        ctx.fillRect(5, 5, 4, 1);
        ctx.fillRect(2, 12, 4, 1);
      }
      break;

    case 'deep_water':
      speckle(waterFrame ? ['#073b59', '#094566', '#052f47'] : ['#084160', '#063652', '#0a4d70']);
      ctx.fillStyle = '#38bdf8';
      ctx.globalAlpha = 0.25;
      ctx.fillRect(waterFrame ? 3 : 6, 7, 5, 1);
      ctx.globalAlpha = 1;
      break;

    case 'wood_pier':
      ctx.fillStyle = '#5c2d0d';
      ctx.fillRect(0, 0, 16, 16);
      for (let py = 0; py < 16; py += 4) {
        ctx.fillStyle = py % 8 === 0 ? '#8a481a' : '#7a3f16';
        ctx.fillRect(0, py, 16, 3);
        ctx.fillStyle = '#a35d28';
        ctx.fillRect(0, py, 16, 1);
        // Nail heads
        ctx.fillStyle = '#291508';
        ctx.fillRect(2, py + 1, 1, 1);
        ctx.fillRect(13, py + 1, 1, 1);
      }
      break;

    case 'concrete':
      speckle(['#525b66', '#5b6570', '#48515c', '#636e7a']);
      ctx.fillStyle = '#343b42';
      ctx.fillRect(0, 0, 16, 1);
      ctx.fillRect(0, 0, 1, 16);
      if (v === 3) {
        ctx.fillStyle = 'rgba(20,20,25,0.35)';
        ctx.fillRect(5, 5, 5, 4);
      }
      break;

    case 'plaza':
      speckle(['#6f7c8a', '#63707d', '#7c8a99']);
      // Decorative square paving tile grid
      ctx.fillStyle = '#47535e';
      ctx.fillRect(0, 0, 16, 1);
      ctx.fillRect(0, 8, 16, 1);
      ctx.fillRect(0, 0, 1, 16);
      ctx.fillRect(8, 0, 1, 16);
      ctx.fillStyle = '#9aa8b8';
      ctx.fillRect(1, 1, 6, 1);
      ctx.fillRect(9, 9, 6, 1);
      break;

    case 'dirt':
      speckle(['#785636', '#694a2d', '#876240', '#593e24']);
      break;

    case 'mountain':
      speckle(['#57524c', '#666059', '#4a4540', '#756f67']);
      ctx.fillStyle = '#8c857c';
      ctx.fillRect(2, 3, 4, 2);
      ctx.fillRect(9, 10, 4, 2);
      break;

    case 'snow':
      speckle(['#e2e8f0', '#cbd5e1', '#f8fafc', '#d4deea']);
      break;

    case 'runway':
      speckle(['#202630', '#262d38', '#1a2029']);
      break;

    case 'rail':
      speckle(['#5c5349', '#4d453c', '#6b6155']);
      break;
  }

  tileCache.set(key, c);
  return c;
}

// ==================== BAKED PIXEL-ART FOLIA & PROP SPRITES ====================

const propCache = new Map<string, HTMLCanvasElement>();

export function getPropSprite(kind: string, variant: number): HTMLCanvasElement {
  const key = `${kind}_${variant}`;
  const cached = propCache.get(key);
  if (cached) return cached;

  let c: HTMLCanvasElement;
  let ctx: CanvasRenderingContext2D;

  switch (kind) {
    case 'tree': {
      [c, ctx] = makeCanvas(24, 24);
      // Deep outline silhouette clusters (classic GTA 1 leafy tree!)
      const blobs = [
        [12, 11, 8], [7, 13, 5], [16, 12, 5], [10, 7, 5], [15, 8, 5], [12, 16, 5],
      ];
      ctx.fillStyle = '#091f0b';
      for (const [bx, by, r] of blobs) {
        ctx.fillRect(bx - r, by - r + 1, r * 2, r * 2 - 2);
        ctx.fillRect(bx - r + 1, by - r, r * 2 - 2, r * 2);
      }
      // Mid dark green
      ctx.fillStyle = variant === 1 ? '#17541c' : '#1b5e20';
      for (const [bx, by, r] of blobs) {
        ctx.fillRect(bx - r + 1, by - r + 1, r * 2 - 2, r * 2 - 2);
      }
      // Rich pixel leaf clusters
      for (let i = 0; i < 42; i++) {
        const px = 4 + Math.floor(hash2D(i, 1, variant + 3) * 15);
        const py = 3 + Math.floor(hash2D(1, i, variant + 7) * 15);
        ctx.fillStyle = py < 10 && px < 14 ? '#55b83c' : py < 13 ? '#2d8a2d' : '#133d15';
        ctx.fillRect(px, py, 2, 2);
      }
      // Bright sunlit top-left pixel glints
      ctx.fillStyle = '#89db63';
      ctx.fillRect(7, 5, 2, 2);
      ctx.fillRect(10, 4, 2, 1);
      ctx.fillRect(6, 9, 2, 1);
      ctx.fillRect(12, 7, 1, 1);
      break;
    }

    case 'palm': {
      [c, ctx] = makeCanvas(24, 24);
      ctx.fillStyle = '#0a210d';
      // 6 radiating chunky fronds outlined
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI) / 3 + variant * 0.25;
        for (let r = 2; r <= 10; r++) {
          const px = Math.round(12 + Math.cos(ang) * r);
          const py = Math.round(12 + Math.sin(ang) * r);
          ctx.fillStyle = '#0a210d';
          ctx.fillRect(px - 2, py - 2, 4, 4);
        }
      }
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI) / 3 + variant * 0.25;
        for (let r = 1; r <= 9; r++) {
          const px = Math.round(12 + Math.cos(ang) * r);
          const py = Math.round(12 + Math.sin(ang) * r);
          ctx.fillStyle = r < 4 ? '#15803d' : r < 7 ? '#22c55e' : '#86efac';
          ctx.fillRect(px - 1, py - 1, 2, 2);
        }
      }
      // Coconuts center
      ctx.fillStyle = '#5c3416';
      ctx.fillRect(10, 10, 4, 4);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(11, 11, 2, 2);
      break;
    }

    case 'pine': {
      [c, ctx] = makeCanvas(22, 22);
      // Radial layered evergreen
      ctx.fillStyle = '#061a11';
      ctx.fillRect(4, 4, 14, 14);
      ctx.fillRect(2, 7, 18, 8);
      ctx.fillRect(7, 2, 8, 18);
      ctx.fillStyle = '#0c4a32';
      ctx.fillRect(4, 6, 14, 10);
      ctx.fillRect(6, 4, 10, 14);
      ctx.fillStyle = '#146e4b';
      ctx.fillRect(6, 6, 10, 10);
      ctx.fillStyle = '#25a06d';
      ctx.fillRect(8, 7, 6, 6);
      ctx.fillStyle = '#4ad69a';
      ctx.fillRect(9, 8, 3, 3);
      break;
    }

    case 'bush': {
      [c, ctx] = makeCanvas(14, 14);
      ctx.fillStyle = '#09240d';
      ctx.fillRect(2, 3, 10, 8);
      ctx.fillRect(3, 2, 8, 10);
      ctx.fillStyle = '#1c6323';
      ctx.fillRect(3, 3, 8, 8);
      ctx.fillStyle = '#3c9e35';
      ctx.fillRect(4, 4, 5, 4);
      ctx.fillStyle = '#73d455';
      ctx.fillRect(4, 4, 2, 2);
      break;
    }

    case 'crate': {
      [c, ctx] = makeCanvas(16, 16);
      ctx.fillStyle = '#1a0e05';
      ctx.fillRect(1, 1, 14, 14);
      ctx.fillStyle = '#9c5a21';
      ctx.fillRect(2, 2, 12, 12);
      ctx.fillStyle = '#c47b35';
      ctx.fillRect(2, 2, 12, 2);
      ctx.fillRect(2, 2, 2, 12);
      // Planks & cross brace
      ctx.fillStyle = '#5c310e';
      ctx.fillRect(2, 6, 12, 1);
      ctx.fillRect(2, 10, 12, 1);
      for (let i = 0; i < 10; i++) ctx.fillRect(3 + i, 3 + i, 1, 1);
      break;
    }

    case 'barrel': {
      [c, ctx] = makeCanvas(14, 14);
      ctx.fillStyle = '#090b0f';
      ctx.fillRect(3, 2, 8, 10);
      ctx.fillRect(2, 3, 10, 8);
      ctx.fillStyle = variant === 0 ? '#dc2626' : '#0284c7';
      ctx.fillRect(3, 3, 8, 8);
      ctx.fillStyle = variant === 0 ? '#fca5a5' : '#7dd3fc';
      ctx.fillRect(4, 4, 3, 2);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(5, 6, 4, 2);
      break;
    }

    default: {
      [c, ctx] = makeCanvas(14, 14);
      ctx.fillStyle = '#475569';
      ctx.fillRect(2, 2, 10, 10);
      break;
    }
  }

  propCache.set(key, c);
  return c;
}

// ==================== BAKED PIXEL-ART VEHICLE SPRITES ====================
// True classic GTA 1/2 top-down shaded sprites with 1px black outline,
// curved pixel corners, glossy windshields, hood vents, bumpers & roof decals!

const vehicleCache = new Map<string, HTMLCanvasElement>();

export function getVehicleSprite(specId: string, vClass: VehicleClass, color: string, carIndex?: number): HTMLCanvasElement {
  const key = `${specId}_${vClass}_${color}_${carIndex ?? 0}`;
  const cached = vehicleCache.get(key);
  if (cached) return cached;

  const dark = adjustHex(color, -45);
  const mid = color;
  const light = adjustHex(color, 42);
  const sheen = adjustHex(color, 85);

  let c: HTMLCanvasElement;
  let ctx: CanvasRenderingContext2D;

  // Helper to paint an outlined rounded pixel car chassis facing RIGHT (+X)
  const drawChassis = (w: number, h: number, baseColor = mid, sideDark = dark, roofLight = light) => {
    // 1. 4 dark tires protruding slightly
    ctx.fillStyle = '#07090d';
    ctx.fillRect(3, 0, 5, 2);
    ctx.fillRect(3, h - 2, 5, 2);
    ctx.fillRect(w - 8, 0, 5, 2);
    ctx.fillRect(w - 8, h - 2, 5, 2);

    // 2. Solid black outer pixel silhouette with clipped corners
    ctx.fillStyle = '#050608';
    ctx.fillRect(2, 1, w - 4, h - 2);
    ctx.fillRect(1, 2, w - 2, h - 4);

    // 3. Base shaded body
    ctx.fillStyle = sideDark;
    ctx.fillRect(2, 2, w - 4, h - 4);

    // 4. Mid main body
    ctx.fillStyle = baseColor;
    ctx.fillRect(3, 2, w - 6, h - 5);

    // 5. Specular hood/roof top-lit highlight
    ctx.fillStyle = roofLight;
    ctx.fillRect(4, 3, w - 8, 2);

    // 6. Front chrome grille & bumper
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(w - 2, 3, 1, h - 6);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(1, 3, 1, h - 6);

    // 7. Glossy Headlights & Taillights
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(w - 3, 2, 2, 2);
    ctx.fillRect(w - 3, h - 4, 2, 2);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(1, 2, 2, 2);
    ctx.fillRect(1, h - 4, 2, 2);
  };

  if (vClass === 'helicopter') {
    [c, ctx] = makeCanvas(34, 20);
    // Tail boom & rear stabilizer
    ctx.fillStyle = '#050608';
    ctx.fillRect(1, 8, 16, 4);
    ctx.fillRect(1, 4, 4, 12);
    ctx.fillStyle = dark;
    ctx.fillRect(2, 9, 14, 2);
    ctx.fillRect(2, 5, 2, 10);
    // Skids
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(15, 2, 14, 1);
    ctx.fillRect(15, 17, 14, 1);
    // Main fuselage pod
    ctx.fillStyle = '#050608';
    ctx.fillRect(14, 4, 17, 12);
    ctx.fillRect(16, 3, 13, 14);
    ctx.fillStyle = color;
    ctx.fillRect(15, 5, 15, 10);
    ctx.fillRect(17, 4, 11, 12);
    ctx.fillStyle = light;
    ctx.fillRect(17, 5, 9, 3);
    // Glossy cyan/navy cockpit glass
    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(24, 6, 5, 8);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(26, 7, 2, 3);
    // Rotor hub
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(20, 8, 4, 4);
  } else if (vClass === 'airplane') {
    [c, ctx] = makeCanvas(40, 42);
    // Swept main wings outlined
    ctx.fillStyle = '#050608';
    ctx.fillRect(13, 1, 11, 40);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(14, 2, 9, 38);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(14, 2, 9, 2);
    ctx.fillRect(14, 24, 9, 2);
    // Engine pods on wings
    ctx.fillStyle = '#334155';
    ctx.fillRect(19, 10, 5, 3);
    ctx.fillRect(19, 29, 5, 3);
    // Tail stabilizers
    ctx.fillStyle = '#050608';
    ctx.fillRect(2, 13, 6, 16);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(3, 14, 4, 14);
    // Fuselage
    ctx.fillStyle = '#050608';
    ctx.fillRect(2, 17, 36, 8);
    ctx.fillRect(4, 16, 32, 10);
    ctx.fillStyle = color;
    ctx.fillRect(3, 18, 34, 6);
    ctx.fillStyle = light;
    ctx.fillRect(5, 17, 30, 2);
    // Nose cone & cockpit
    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(28, 19, 5, 4);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(30, 19, 2, 2);
  } else if (vClass === 'boat') {
    [c, ctx] = makeCanvas(34, 16);
    ctx.fillStyle = '#050608';
    ctx.beginPath();
    ctx.moveTo(33, 8);
    ctx.lineTo(22, 1);
    ctx.lineTo(2, 1);
    ctx.lineTo(2, 15);
    ctx.lineTo(22, 15);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(31, 8);
    ctx.lineTo(21, 2);
    ctx.lineTo(3, 2);
    ctx.lineTo(3, 14);
    ctx.lineTo(21, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(10, 4, 9, 8);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(17, 4, 3, 8);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(4, 4, 5, 8);
  } else if (vClass === 'motorcycle' || vClass === 'bicycle') {
    [c, ctx] = makeCanvas(20, 10);
    ctx.fillStyle = '#050608';
    ctx.fillRect(2, 3, 16, 4);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(2, 3, 4, 4);
    ctx.fillRect(14, 3, 4, 4);
    ctx.fillStyle = color;
    ctx.fillRect(5, 2, 10, 6);
    ctx.fillStyle = light;
    ctx.fillRect(7, 3, 6, 2);
    // Rider helmet & shoulders
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(8, 2, 4, 6);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(9, 3, 3, 4);
    // Handlebars
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(13, 1, 1, 8);
  } else if (vClass === 'bus') {
    [c, ctx] = makeCanvas(44, 18);
    drawChassis(44, 18);
    ctx.fillStyle = light;
    ctx.fillRect(4, 3, 36, 12);
    // Panoramic windshield
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(38, 3, 3, 12);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(39, 4, 1, 4);
    // Roof AC pods & ribs
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(8, 5, 8, 8);
    ctx.fillRect(22, 5, 8, 8);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(9, 6, 6, 6);
    ctx.fillRect(23, 6, 6, 6);
  } else if (vClass === 'truck') {
    [c, ctx] = makeCanvas(42, 18);
    drawChassis(42, 18);
    // Heavy corrugated trailer
    ctx.fillStyle = '#050608';
    ctx.fillRect(2, 2, 27, 14);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(3, 3, 25, 12);
    ctx.fillStyle = '#94a3b8';
    for (let x = 6; x < 26; x += 4) ctx.fillRect(x, 3, 1, 12);
    // Cab roof & glass
    ctx.fillStyle = color;
    ctx.fillRect(30, 3, 9, 12);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(36, 4, 3, 10);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(37, 4, 1, 4);
  } else if (vClass === 'train') {
    [c, ctx] = makeCanvas(48, 18);
    ctx.fillStyle = '#050608';
    ctx.fillRect(1, 1, 46, 16);
    ctx.fillStyle = carIndex === 0 ? '#b91c1c' : '#334155';
    ctx.fillRect(2, 2, 44, 14);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(2, 2, 44, 2);
    ctx.fillRect(2, 14, 44, 2);
    ctx.fillStyle = carIndex === 0 ? '#1e293b' : '#cbd5e1';
    ctx.fillRect(6, 5, 34, 8);
    if (carIndex === 0) {
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(45, 7, 2, 4);
    }
  } else if (vClass === 'police') {
    [c, ctx] = makeCanvas(28, 15);
    drawChassis(28, 15, '#0f172a', '#050608', '#334155');
    // Iconic GTA white roof & doors!
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(8, 2, 12, 11);
    // Windshields
    ctx.fillStyle = '#0b1929';
    ctx.fillRect(18, 3, 3, 9);
    ctx.fillRect(6, 3, 3, 9);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(19, 4, 1, 4);
    // Bold red & blue siren lightbar
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(13, 3, 3, 4);
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(13, 8, 3, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(14, 7, 1, 1);
  } else if (vClass === 'ambulance') {
    [c, ctx] = makeCanvas(32, 17);
    drawChassis(32, 17, '#f8fafc', '#cbd5e1', '#ffffff');
    // Red emergency stripe & roof cross
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(3, 2, 19, 1);
    ctx.fillRect(3, 14, 19, 1);
    ctx.fillRect(9, 7, 8, 3);
    ctx.fillRect(11, 5, 3, 7);
    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(25, 3, 3, 11);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(23, 3, 2, 4);
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(23, 10, 2, 4);
  } else if (vClass === 'firetruck') {
    [c, ctx] = makeCanvas(38, 18);
    drawChassis(38, 18, '#dc2626', '#991b1b', '#ef4444');
    // White roof ladder
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(4, 6, 22, 6);
    ctx.fillStyle = '#475569';
    for (let x = 6; x < 24; x += 3) ctx.fillRect(x, 7, 1, 4);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(31, 3, 3, 12);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(32, 4, 1, 5);
  } else {
    // Classic shaded Sports / Supercar / Muscle / Sedan / Taxi / SUV / Pickup
    const isBig = vClass === 'suv' || vClass === 'pickup';
    const w = isBig ? 30 : vClass === 'supercar' ? 28 : 26;
    const h = isBig ? 16 : 14;
    [c, ctx] = makeCanvas(w, h);
    drawChassis(w, h);

    // Cabin / Roof
    ctx.fillStyle = vClass === 'taxi' ? '#fde047' : sheen;
    if (vClass === 'pickup') {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(3, 3, 10, h - 6); // ribbed bed
      ctx.fillStyle = color;
      ctx.fillRect(14, 3, 8, h - 6);
      ctx.fillStyle = '#0b1929';
      ctx.fillRect(21, 3, 3, h - 6);
    } else {
      // Racing stripes for muscle/supercar
      if (vClass === 'muscle' || vClass === 'supercar') {
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.fillRect(2, Math.floor(h / 2) - 2, w - 4, 1);
        ctx.fillRect(2, Math.floor(h / 2) + 1, w - 4, 1);
      }
      // Glossy windshield + rear window
      ctx.fillStyle = '#081826';
      ctx.fillRect(w - 10, 3, 4, h - 6);
      ctx.fillRect(5, 3, 3, h - 6);
      // Cyan window glint
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(w - 9, 4, 1, 4);
      // Elevated roof panel
      ctx.fillStyle = mid;
      ctx.fillRect(8, 3, w - 18, h - 6);
      ctx.fillStyle = light;
      ctx.fillRect(9, 4, w - 20, 2);

      // Taxi roof sign
      if (vClass === 'taxi') {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(11, 5, 4, 4);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(12, 6, 2, 2);
      }
      // Supercar rear spoiler & hood vent
      if (vClass === 'supercar') {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(1, 2, 2, h - 4);
        ctx.fillRect(w - 6, 5, 2, h - 10);
      }
    }
  }

  vehicleCache.set(key, c);
  return c;
}
