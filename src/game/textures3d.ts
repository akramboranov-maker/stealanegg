import * as THREE from 'three';

let maxAniso = 4;

export function setTextureAnisotropy(val: number) {
  maxAniso = Math.max(1, val);
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

/** Vivid Roblox-style studded checkerboard texture for any biome */
export function createStudTexture(
  baseHex = '#5cf229',
  repeatX = 14,
  repeatY = 14,
  altHex?: string,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const second = altHex ?? baseHex;
  const cells = 4;
  const cell = 256 / cells;

  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      const cx = x * cell + cell / 2;
      const cy = y * cell + cell / 2;
      const isAlt = (x + y) % 2 === 1;
      ctx.fillStyle = isAlt ? second : baseHex;
      ctx.fillRect(x * cell, y * cell, cell, cell);

      ctx.fillStyle = 'rgba(0,0,0,0.14)';
      ctx.beginPath();
      ctx.arc(cx + 2, cy + 3, 16, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = isAlt ? second : baseHex;
      ctx.beginPath();
      ctx.arc(cx, cy, 16, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.arc(cx - 2, cy - 3, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(0,0,0,0.12)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 16, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  return finalizeTexture(c, repeatX, repeatY);
}

/** Checkerboard wall texture customizable per biome */
export function createDirtWallTexture(
  repeatX = 12,
  repeatY = 3,
  hexA = '#d89b67',
  hexB = '#c98854',
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const cells = 4;
  const s = 256 / cells;
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? hexA : hexB;
      ctx.fillRect(x * s, y * s, s, s);
      ctx.strokeStyle = 'rgba(0,0,0,0.16)';
      ctx.lineWidth = 3;
      ctx.strokeRect(x * s + 2, y * s + 2, s - 4, s - 4);
    }
  }
  return finalizeTexture(c, repeatX, repeatY);
}

/** Animated glowing cyan-arrow Treadmill belt matching image_9ea2def1.png */
export function createTreadmillBeltTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 512);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 512);

  // Glowing side rails
  ctx.fillStyle = '#22d3ee';
  ctx.fillRect(0, 0, 14, 512);
  ctx.fillRect(242, 0, 14, 512);

  // Glowing cyan chevrons scrolling backward as you run
  for (let y = 0; y < 512; y += 128) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(42, y + 36);
    ctx.lineTo(128, y + 92);
    ctx.lineTo(214, y + 36);
    ctx.stroke();

    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(42, y + 36);
    ctx.lineTo(128, y + 92);
    ctx.lineTo(214, y + 36);
    ctx.stroke();
  }
  return finalizeTexture(c, 1, 2);
}

/** Carpet runway texture */
export function createCarpetTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 512, 22);
  ctx.fillRect(0, 234, 512, 22);
  ctx.fillStyle = 'rgba(250, 204, 21, 0.42)';
  for (let x = -64; x < 576; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 42);
    ctx.lineTo(x + 42, 42);
    ctx.lineTo(x + 92, 128);
    ctx.lineTo(x + 42, 214);
    ctx.lineTo(x, 214);
    ctx.lineTo(x + 50, 128);
    ctx.closePath();
    ctx.fill();
  }
  return finalizeTexture(c, 6, 1);
}

/** Stone walkway texture */
export function createStonePathTexture(repeatX = 6, repeatY = 6): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#f1f5f9' : '#cbd5e1';
      ctx.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
    }
  }
  return finalizeTexture(c, repeatX, repeatY);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,0,0,0.42)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.18)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return finalizeTexture(c);
}

export function createUpgradePenSignTexture(level: number, nextCostLabel: string, maxed: boolean): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(384, 240);
  ctx.fillStyle = '#0b1021';
  ctx.fillRect(0, 0, 384, 240);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 368, 224);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 44px "Barlow Condensed", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('UPGRADE PEN', 192, 58);

  ctx.font = '700 32px "DM Sans", sans-serif';
  ctx.fillStyle = '#93c5fd';
  ctx.fillText(maxed ? `Level ${level} (MAX)` : `Level ${level}  >  Level ${level + 1}`, 192, 114);

  ctx.fillStyle = maxed ? '#334155' : '#22c55e';
  ctx.beginPath();
  ctx.roundRect(36, 148, 312, 68, 14);
  ctx.fill();
  ctx.font = '800 36px "JetBrains Mono", monospace';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(maxed ? 'MAXED!' : nextCostLabel, 192, 184);
  return finalizeTexture(c);
}

export function createAvatarFaceTexture(style: 'happy' | 'smirk' | 'rival' | 'cool'): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = 'rgba(251, 113, 133, 0.25)';
  ctx.beginPath();
  ctx.ellipse(72, 148, 22, 12, 0, 0, Math.PI * 2);
  ctx.ellipse(184, 148, 22, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  if (style === 'cool') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(48, 86, 68, 42);
    ctx.fillRect(140, 86, 68, 42);
    ctx.fillRect(114, 98, 28, 12);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.fillRect(58, 92, 22, 14);
    ctx.fillRect(150, 92, 22, 14);
  } else {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(88, 110, 14, 22, 0, 0, Math.PI * 2);
    ctx.ellipse(168, 110, 14, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(83, 102, 5.5, 0, Math.PI * 2);
    ctx.arc(163, 102, 5.5, 0, Math.PI * 2);
    ctx.fill();
    if (style === 'rival') {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(62, 74);
      ctx.lineTo(106, 90);
      ctx.moveTo(194, 74);
      ctx.lineTo(150, 90);
      ctx.stroke();
    }
  }

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (style === 'smirk' || style === 'rival') {
    ctx.moveTo(88, 168);
    ctx.quadraticCurveTo(138, 192, 178, 152);
  } else {
    ctx.arc(128, 142, 42, Math.PI * 0.18, Math.PI * 0.82);
  }
  ctx.stroke();
  return finalizeTexture(c);
}

/** Classic Roblox Bacon Hair smiling face on pale white skin (matching image_423f4487.png) */
export function createBaconFaceTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle side shading like the Roblox head
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, 'rgba(148,163,184,0.28)');
  grad.addColorStop(0.18, 'rgba(255,255,255,0)');
  grad.addColorStop(0.82, 'rgba(255,255,255,0)');
  grad.addColorStop(1, 'rgba(148,163,184,0.28)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Iconic simple vertical pill eyes
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.ellipse(92, 112, 9, 20, 0, 0, Math.PI * 2);
  ctx.ellipse(164, 112, 9, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  // Classic happy Roblox smile
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(128, 138, 42, Math.PI * 0.16, Math.PI * 0.84);
  ctx.stroke();
  return finalizeTexture(c);
}

/** Classic Roblox Bacon Hair torso: open black zip jacket over blue motorcycle graphic tee + red collar */
export function createBaconTorsoTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  // Blue shirt center
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(0, 0, 256, 256);
  const bGrad = ctx.createLinearGradient(0, 0, 0, 256);
  bGrad.addColorStop(0, '#0ea5e9');
  bGrad.addColorStop(1, '#0369a1');
  ctx.fillStyle = bGrad;
  ctx.fillRect(62, 0, 132, 256);

  // Tiny red inner collar peek
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.ellipse(128, 10, 44, 22, 0, 0, Math.PI);
  ctx.fill();

  // Black motorcycle graphic silhouette in center of blue tee
  ctx.fillStyle = '#0f172a';
  // Wheels
  ctx.beginPath();
  ctx.arc(102, 138, 18, 0, Math.PI * 2);
  ctx.arc(158, 138, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0ea5e9';
  ctx.beginPath();
  ctx.arc(102, 138, 9, 0, Math.PI * 2);
  ctx.arc(158, 138, 9, 0, Math.PI * 2);
  ctx.fill();
  // Frame & rider body
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(102, 114, 56, 16);
  ctx.fillRect(114, 98, 22, 20);
  ctx.fillRect(142, 92, 12, 28);
  ctx.fillRect(92, 102, 22, 10);

  // Left & Right open black jacket panels
  ctx.fillStyle = '#18181b';
  ctx.fillRect(0, 0, 74, 256);
  ctx.fillRect(182, 0, 74, 256);
  // Subtle jacket lapel & zipper edge
  ctx.fillStyle = '#27272a';
  ctx.fillRect(64, 0, 14, 256);
  ctx.fillRect(178, 0, 14, 256);
  ctx.fillStyle = '#52525b';
  ctx.fillRect(74, 0, 4, 256);
  ctx.fillRect(178, 0, 4, 256);

  return finalizeTexture(c);
}

/** Dark charcoal/forest-green denim jeans texture matching Bacon Hair legs */
export function createJeansTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 256);
  ctx.fillStyle = '#1e2923';
  ctx.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(134,239,172,0.08)' : 'rgba(0,0,0,0.22)';
    ctx.fillRect((i * 37) % 128, (i * 53) % 210, 4, 9);
  }
  // White cuff stripe & black sneaker ankle
  ctx.fillStyle = '#334139';
  ctx.fillRect(0, 198, 128, 14);
  ctx.fillStyle = '#09090b';
  ctx.fillRect(0, 212, 128, 44);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 240, 128, 16);
  return finalizeTexture(c);
}

export function createLabelSprite(
  topText: string,
  subText: string,
  borderColor = '#facc15',
  bgColor = 'rgba(15, 23, 42, 0.88)',
  subColor = '#4ade80',
): THREE.Sprite {
  const [c, ctx] = makeCanvas(384, 128);
  ctx.clearRect(0, 0, 384, 128);

  ctx.fillStyle = bgColor;
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(14, 14, 356, 100, 26);
  ctx.fill();
  ctx.stroke();

  ctx.font = '800 34px "Barlow Condensed", "DM Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#000000';
  ctx.fillText(topText, 194, subText ? 48 : 66);
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(topText, 192, subText ? 46 : 64);

  if (subText) {
    ctx.font = '700 28px "JetBrains Mono", monospace';
    ctx.fillStyle = '#000000';
    ctx.fillText(subText, 194, 88);
    ctx.fillStyle = subColor;
    ctx.fillText(subText, 192, 86);
  }

  const tex = finalizeTexture(c);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(3.4, 1.13, 1);
  sprite.renderOrder = 20;
  return sprite;
}

export function disposeLabelSprite(sprite: THREE.Sprite) {
  const mat = sprite.material as THREE.SpriteMaterial;
  if (mat.map) mat.map.dispose();
  mat.dispose();
}
