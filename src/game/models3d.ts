import * as THREE from 'three';
import {
  PEN_LEVELS,
  PET_TIER_COLORS,
  ZONES,
  formatMoney,
  type EggDef,
  type GuardianDef,
  type PetDef,
} from './eggCatalog';
import {
  createAvatarFaceTexture,
  createBaconFaceTexture,
  createBaconTorsoTexture,
  createContactShadowTexture,
  createDirtWallTexture,
  createJeansTexture,
  createLabelSprite,
  createStudTexture,
  createTreadmillBeltTexture,
  createUpgradePenSignTexture,
} from './textures3d';

let sharedShadowMat: THREE.MeshBasicMaterial | null = null;
const sharedEdgeMat = new THREE.LineBasicMaterial({ color: '#09090b', linewidth: 1 });

export function getShadowMat(): THREE.MeshBasicMaterial {
  if (sharedShadowMat) return sharedShadowMat;
  sharedShadowMat = new THREE.MeshBasicMaterial({
    map: createContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.45,
  });
  return sharedShadowMat;
}

function vox(
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  outlined = true,
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (outlined) {
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), sharedEdgeMat));
  }
  return mesh;
}

function addVoxelWings(
  group: THREE.Group,
  mainMat: THREE.Material,
  tipMat: THREE.Material,
  yBase: number,
  span = 1.0,
  tiltUp = 0.25,
) {
  for (const s of [-1, 1]) {
    const wg = new THREE.Group();
    wg.position.set(s * 0.54, yBase, -0.05);
    wg.rotation.z = s * tiltUp;
    wg.rotation.y = -s * 0.22;
    wg.add(vox(0.46 * span, 0.36, 0.14, mainMat, s * 0.22 * span, 0.08, 0));
    wg.add(vox(0.48 * span, 0.38, 0.14, mainMat, s * 0.58 * span, 0.26, 0));
    wg.add(vox(0.42 * span, 0.26, 0.13, tipMat, s * 0.88 * span, 0.44, 0));
    wg.add(vox(0.28 * span, 0.18, 0.12, tipMat, s * 0.44 * span, -0.08, 0));
    group.add(wg);
  }
}

function addStripedVoxelEgg(
  group: THREE.Group,
  matA: THREE.Material,
  matB: THREE.Material,
  scaleX = 1,
  scaleY = 1,
) {
  const layers: Array<[number, number, number]> = [
    [0.78, 0.24, 0.16],
    [1.06, 0.28, 0.42],
    [1.14, 0.3, 0.7],
    [1.08, 0.28, 0.99],
    [0.9, 0.26, 1.26],
    [0.62, 0.22, 1.5],
  ];
  layers.forEach(([w, h, y], idx) => {
    group.add(vox(w * scaleX, h * scaleY, w * 0.92 * scaleX, idx % 2 === 0 ? matA : matB, 0, y * scaleY, 0));
  });
}

/** ALL 13 iconic voxel eggs matching image_abc0c016.png */
export function buildEggMesh(def: EggDef, scale = 1.0): THREE.Group {
  const group = new THREE.Group();
  const matP = new THREE.MeshStandardMaterial({
    color: def.primaryColor,
    roughness: def.roughness,
    metalness: def.metalness,
    emissive: def.emissiveColor ? new THREE.Color(def.emissiveColor) : new THREE.Color(0x000000),
    emissiveIntensity: def.rarity === 'Secret' ? 0.32 : def.rarity === 'Mythic' ? 0.24 : def.rarity === 'Legendary' ? 0.18 : 0.06,
  });
  const matS = new THREE.MeshStandardMaterial({
    color: def.secondaryColor,
    roughness: Math.max(0.14, def.roughness - 0.1),
    metalness: def.metalness,
    emissive: def.emissiveColor ? new THREE.Color(def.emissiveColor) : new THREE.Color(0x000000),
    emissiveIntensity: def.rarity === 'Secret' || def.rarity === 'Mythic' ? 0.26 : 0.08,
  });
  const matA = new THREE.MeshStandardMaterial({
    color: def.accentColor,
    roughness: 0.35,
    metalness: Math.min(0.8, def.metalness + 0.15),
  });

  switch (def.style) {
    case 'jade_bamboo':
      addStripedVoxelEgg(group, matP, matS, 0.98, 1.0);
      group.add(vox(0.24, 0.56, 0.24, matA, -0.1, 1.72, 0));
      group.add(vox(0.46, 0.18, 0.22, matP, 0.2, 1.9, 0));
      group.add(vox(0.18, 0.22, 0.2, matP, 0.36, 1.76, 0));
      break;
    case 'mossy_golem':
      group.add(vox(1.18, 1.18, 1.12, matP, 0, 0.65, 0));
      group.add(vox(1.24, 0.28, 1.18, matS, 0, 1.24, 0));
      group.add(vox(0.32, 0.5, 0.28, matS, -0.45, 0.94, 0.48));
      group.add(vox(0.28, 0.36, 0.26, matS, 0.38, 1.02, 0.48));
      group.add(vox(0.18, 0.42, 0.18, matA, -0.22, 1.56, 0.1));
      group.add(vox(0.36, 0.16, 0.18, matS, 0.14, 1.66, -0.08));
      break;
    case 'panda_mech':
      addStripedVoxelEgg(group, matP, matS, 1.04, 1.0);
      group.add(vox(0.46, 0.22, 0.46, matA, 0, 1.68, 0));
      group.add(vox(0.26, 0.48, 0.26, matS, 0.18, 1.94, 0));
      group.add(vox(0.36, 0.2, 0.3, matS, 0.34, 2.12, 0));
      break;
    case 'frost_dino':
      addStripedVoxelEgg(group, matP, matS, 1.06, 0.96);
      group.add(vox(0.55, 0.42, 0.5, matP, 0.55, 0.65, 0));
      group.add(vox(0.42, 0.28, 0.46, matS, -0.58, 0.58, 0));
      for (let i = 0; i < 4; i++) {
        group.add(vox(0.16, 0.24, 0.16, matA, -0.3 + i * 0.2, 1.62 - Math.abs(i - 1.5) * 0.06, 0));
      }
      break;
    case 'cloud_angel': {
      addStripedVoxelEgg(group, matP, matS, 1.02, 1.0);
      addVoxelWings(group, matS, matA, 0.85, 1.25, 0.28);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.055, 6, 16), new THREE.MeshBasicMaterial({ color: '#fef08a' }));
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 1.9;
      group.add(halo);
      break;
    }
    case 'unicorn_crystal': {
      group.add(vox(1.12, 0.98, 1.06, matP, 0, 0.55, 0));
      group.add(vox(0.52, 0.42, 0.5, matS, -0.28, 1.2, 0.08));
      group.add(vox(0.48, 0.48, 0.46, matS, 0.26, 1.24, -0.05));
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.15, 6), matA);
      horn.position.set(-0.22, 1.88, 0.06);
      horn.rotation.z = 0.48;
      group.add(horn);
      break;
    }
    case 'warden_stone': {
      group.add(vox(1.18, 1.24, 1.12, matP, 0, 0.68, 0));
      const mouthMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });
      group.add(vox(0.76, 0.34, 0.14, mouthMat, 0, 0.55, 0.54, false));
      for (let i = 0; i < 4; i++) {
        group.add(vox(0.12, 0.14, 0.16, matA, -0.27 + i * 0.18, 0.66, 0.56, false));
      }
      for (const s of [-1, 1]) {
        const ear = new THREE.Group();
        ear.position.set(s * 0.68, 1.12, 0);
        ear.rotation.z = -s * 0.42;
        ear.add(vox(0.52, 0.92, 0.26, matS, s * 0.14, 0.28, 0));
        ear.add(vox(0.28, 0.44, 0.24, matA, s * 0.22, 0.68, 0));
        group.add(ear);
      }
      break;
    }
    case 'shadow_void': {
      addStripedVoxelEgg(group, matP, matS, 1.05, 1.0);
      const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.09, 6, 16, Math.PI * 1.35), new THREE.MeshBasicMaterial({ color: '#fef08a' }));
      crescent.position.set(0.68, 0.9, 0.12);
      crescent.rotation.z = -Math.PI * 0.65;
      group.add(crescent);
      group.add(vox(0.32, 0.48, 0.32, matP, -0.18, 1.72, 0));
      group.add(vox(0.26, 0.38, 0.26, matP, 0.16, 1.66, 0));
      break;
    }
    case 'phoenix_flame':
      addStripedVoxelEgg(group, matP, matS, 1.0, 1.02);
      addVoxelWings(group, matA, matS, 0.9, 1.32, 0.42);
      break;
    case 'demon_bat': {
      addStripedVoxelEgg(group, matP, matS, 1.02, 1.0);
      for (const s of [-1, 1]) {
        const h1 = vox(0.2, 0.46, 0.2, matA, s * 0.34, 1.68, 0);
        h1.rotation.z = -s * 0.45;
        const h2 = vox(0.16, 0.32, 0.16, matA, s * 0.52, 1.98, 0);
        h2.rotation.z = -s * 0.12;
        group.add(h1, h2);
      }
      addVoxelWings(group, matS, matP, 0.88, 1.38, 0.34);
      break;
    }
    case 'lava_moth': {
      addStripedVoxelEgg(group, matA, matS, 1.04, 1.02);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), new THREE.MeshBasicMaterial({ color: '#fef08a' }));
      gem.position.set(0, 0.82, 0.56);
      group.add(gem);
      for (const s of [-1, 1]) {
        const w = vox(0.68, 0.72, 0.14, matP, s * 0.72, 1.38, -0.1);
        w.rotation.z = s * 0.48;
        const dot = vox(0.24, 0.24, 0.18, matA, s * 0.82, 1.48, -0.1, false);
        group.add(w, dot);
      }
      break;
    }
    case 'golden_pharaoh': {
      addStripedVoxelEgg(group, matP, matS, 1.06, 1.04);
      const d = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), new THREE.MeshBasicMaterial({ color: '#fde047' }));
      d.position.set(0, 0.85, 0.58);
      const em = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), new THREE.MeshStandardMaterial({ color: '#4ade80', emissive: '#22c55e', emissiveIntensity: 0.6 }));
      em.position.set(0, 1.82, 0);
      group.add(d, em);
      addVoxelWings(group, matA, matS, 1.02, 1.18, 0.45);
      break;
    }
    case 'antler_core': {
      addStripedVoxelEgg(group, matP, matS, 1.04, 1.08);
      const heart = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), new THREE.MeshBasicMaterial({ color: '#f43f5e' }));
      heart.position.set(0, 0.86, 0.58);
      group.add(heart);
      for (const s of [-1, 1]) {
        const a1 = vox(0.14, 0.78, 0.14, matA, s * 0.52, 1.42, 0.1);
        a1.rotation.z = -s * 0.45;
        const a2 = vox(0.12, 0.52, 0.12, matA, s * 0.72, 1.78, 0.1);
        a2.rotation.z = -s * 0.12;
        const a3 = vox(0.12, 0.36, 0.12, matA, s * 0.46, 1.78, 0.1);
        a3.rotation.z = s * 0.55;
        group.add(a1, a2, a3);
      }
      break;
    }
  }

  const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), getShadowMat());
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.02;
  group.add(sh);

  group.scale.setScalar(scale);
  return group;
}

/** Tiered 3D Pet companion (D -> SS) with wings & halos for rare pets! */
export function buildPetMesh(def: PetDef): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.32, metalness: def.tier === 'SS' ? 0.55 : 0.15 });
  const accMat = new THREE.MeshStandardMaterial({
    color: def.accent,
    roughness: 0.24,
    emissive: def.tier === 'SS' || def.tier === 'S' ? def.accent : '#000000',
    emissiveIntensity: def.tier === 'SS' ? 0.38 : 0.16,
  });

  g.add(vox(0.72, 0.66, 0.72, bodyMat, 0, 0, 0));
  for (const s of [-1, 1]) g.add(vox(0.2, 0.28, 0.16, accMat, s * 0.24, 0.42, 0));

  const eyeMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });
  const hiMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.05), eyeMat);
    eye.position.set(s * 0.16, 0.06, 0.37);
    const hi = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.06), hiMat);
    hi.position.set(s * 0.18, 0.1, 0.375);
    g.add(eye, hi);
  }
  g.add(vox(0.2, 0.2, 0.24, accMat, 0, -0.05, -0.45));

  if (def.hasWings) {
    for (const s of [-1, 1]) {
      const w = vox(0.46, 0.26, 0.1, accMat, s * 0.56, 0.14, -0.08);
      w.rotation.z = s * 0.35;
      g.add(w);
    }
  }
  if (def.hasHalo) {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.05, 6, 16),
      new THREE.MeshBasicMaterial({ color: PET_TIER_COLORS[def.tier] }),
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 0.62;
    g.add(halo);
  }
  return g;
}

export interface AvatarRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Mesh;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  bat: THREE.Group;
  carryAnchor: THREE.Group;
  nameSprite?: THREE.Sprite;
}

export function buildAvatarMesh(opts: {
  name?: string;
  shirtColor: string;
  pantsColor: string;
  skinColor?: string;
  hairColor: string;
  accentColor: string;
  faceStyle: 'happy' | 'smirk' | 'rival' | 'cool' | 'bacon';
  avatarStyle?: 'classic' | 'bacon';
}): AvatarRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const isBacon = opts.avatarStyle === 'bacon';
  const skin = isBacon ? '#f8fafc' : (opts.skinColor ?? '#fde047');
  const skinMat = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.42, metalness: 0.04 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: isBacon ? '#18181b' : opts.shirtColor, roughness: 0.62, metalness: 0.05 });
  const pantsMat = isBacon
    ? new THREE.MeshStandardMaterial({ map: createJeansTexture(), roughness: 0.78, metalness: 0.02 })
    : new THREE.MeshStandardMaterial({ color: opts.pantsColor, roughness: 0.72, metalness: 0.02 });
  const accentMat = new THREE.MeshStandardMaterial({ color: opts.accentColor, roughness: 0.35, metalness: 0.25 });
  const hairMat = new THREE.MeshStandardMaterial({ color: opts.hairColor, roughness: 0.62, metalness: 0.06 });

  if (isBacon) {
    // Classic Roblox Bacon Hair Torso: open black jacket over blue motorcycle graphic shirt!
    const torsoTex = createBaconTorsoTexture();
    const jacketMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.62 });
    const torsoMats = [
      jacketMat, jacketMat, jacketMat, jacketMat,
      new THREE.MeshStandardMaterial({ map: torsoTex, roughness: 0.55 }),
      jacketMat,
    ];
    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.16, 1.24, 0.64), torsoMats);
    torso.position.set(0, 1.66, 0);
    torso.castShadow = true;
    torso.add(new THREE.LineSegments(new THREE.EdgesGeometry(torso.geometry), sharedEdgeMat));
    body.add(torso);
    // Raised black jacket lapels / collar
    body.add(vox(0.26, 1.24, 0.14, jacketMat, -0.44, 1.66, 0.32, false));
    body.add(vox(0.26, 1.24, 0.14, jacketMat, 0.44, 1.66, 0.32, false));
  } else {
    body.add(vox(1.12, 1.18, 0.62, shirtMat, 0, 1.62, 0));
    body.add(vox(1.15, 0.22, 0.65, accentMat, 0, 1.88, 0, false));
    body.add(vox(0.76, 0.78, 0.3, accentMat, 0, 1.64, -0.42));
  }

  const faceTex = isBacon || opts.faceStyle === 'bacon'
    ? createBaconFaceTexture()
    : createAvatarFaceTexture(opts.faceStyle);
  const headMats = [
    skinMat, skinMat, skinMat, skinMat,
    new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.42 }),
    skinMat,
  ];
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.88, 0.84), headMats);
  head.position.y = 2.72;
  head.castShadow = true;
  body.add(head);

  if (isBacon) {
    // Iconic layered wavy chestnut/auburn "Bacon Hair" (Pal Hair) matching image_423f4487.png!
    const hLight = new THREE.MeshStandardMaterial({ color: '#b86825', roughness: 0.55 });
    const hMid = new THREE.MeshStandardMaterial({ color: '#924814', roughness: 0.6 });
    const hDark = new THREE.MeshStandardMaterial({ color: '#6b330c', roughness: 0.65 });

    // Top dome wave tufts
    const tuftConfigs: Array<[number, number, number, number, number, number, number, number, THREE.Material]> = [
      // x, y, z, w, h, d, rotX, rotZ, mat
      [0, 3.22, -0.02, 1.04, 0.26, 0.96, 0.05, 0, hMid],
      [-0.24, 3.3, 0.16, 0.34, 0.34, 0.76, 0.18, 0.26, hLight],
      [0.24, 3.32, 0.16, 0.36, 0.36, 0.78, 0.2, -0.24, hLight],
      [0, 3.34, 0.26, 0.32, 0.28, 0.58, 0.28, 0.08, hLight],
      // Hanging wavy side locks (left & right bacon strips!)
      [-0.5, 2.94, 0.18, 0.22, 0.64, 0.36, 0.12, 0.18, hMid],
      [-0.56, 2.72, 0.02, 0.2, 0.58, 0.34, -0.08, 0.24, hDark],
      [0.5, 2.94, 0.18, 0.22, 0.64, 0.36, 0.12, -0.18, hMid],
      [0.56, 2.72, 0.02, 0.2, 0.58, 0.34, -0.08, -0.24, hDark],
      // Bangs drooping slightly on forehead sides
      [-0.3, 3.04, 0.44, 0.24, 0.32, 0.18, 0.22, 0.28, hLight],
      [0.26, 3.06, 0.44, 0.24, 0.3, 0.18, 0.22, -0.25, hMid],
      // Thick wavy back hair
      [0, 2.86, -0.44, 1.06, 0.78, 0.28, -0.12, 0, hDark],
      [-0.32, 2.74, -0.5, 0.32, 0.66, 0.22, -0.2, 0.14, hMid],
      [0.32, 2.74, -0.5, 0.32, 0.66, 0.22, -0.2, -0.14, hMid],
    ];
    for (const [tx, ty, tz, tw, th, td, rx, rz, mat] of tuftConfigs) {
      const strip = vox(tw, th, td, mat, tx, ty, tz, false);
      strip.rotation.set(rx, 0, rz);
      body.add(strip);
    }
  } else {
    body.add(vox(0.94, 0.28, 0.92, hairMat, 0, 3.18, -0.02));
    body.add(vox(0.94, 0.56, 0.26, hairMat, 0, 2.9, -0.38));
    body.add(vox(0.9, 0.1, 0.36, accentMat, 0, 3.04, 0.46, false));
  }

  const shoeWhiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 });
  const makeLeg = (x: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 1.06, 0);
    pivot.add(vox(0.5, 1.02, 0.54, pantsMat, 0, -0.5, 0, !isBacon));
    if (isBacon) {
      // Rounded white Roblox sneakers with black cuff (matching image_423f4487.png)
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.2, 0.68), shoeWhiteMat);
      shoe.position.set(0, -0.96, 0.08);
      shoe.castShadow = true;
      pivot.add(shoe);
    } else {
      pivot.add(vox(0.54, 0.2, 0.64, accentMat, 0, -0.92, 0.06, false));
    }
    body.add(pivot);
    return pivot;
  };
  const leftLeg = makeLeg(-0.3);
  const rightLeg = makeLeg(0.3);

  const makeArm = (x: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 2.16, 0);
    // Short black jacket sleeve + white forearms
    pivot.add(vox(0.46, 0.48, 0.5, shirtMat, 0, -0.22, 0, !isBacon));
    pivot.add(vox(0.4, 0.56, 0.42, skinMat, 0, -0.68, 0, !isBacon));
    if (isBacon) {
      // Iconic white curved Roblox C-hand claw!
      const palm = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.075, 6, 12, Math.PI * 1.45), skinMat);
      palm.rotation.z = Math.PI * 0.78;
      palm.rotation.y = Math.PI / 2;
      palm.position.set(0, -1.06, 0.02);
      pivot.add(palm);
    }
    body.add(pivot);
    return pivot;
  };
  const leftArm = makeArm(-0.82);
  const rightArm = makeArm(0.82);

  const bat = new THREE.Group();
  bat.position.set(0, -0.95, 0.14);
  bat.rotation.x = Math.PI * 0.48;
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.55, 8), new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.7 }));
  handle.position.y = 0.28;
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.075, 1.05, 10), new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.4, roughness: 0.24 }));
  barrel.position.y = 1.05;
  barrel.castShadow = true;
  const batTip = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.28 }));
  batTip.position.y = 1.56;
  bat.add(handle, barrel, batTip);
  rightArm.add(bat);

  const carryAnchor = new THREE.Group();
  carryAnchor.position.set(0, 3.65, 0.05);
  body.add(carryAnchor);

  const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), getShadowMat());
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.03;
  root.add(sh);

  let nameSprite: THREE.Sprite | undefined;
  if (opts.name) {
    nameSprite = createLabelSprite(opts.name, '', opts.accentColor, 'rgba(15, 23, 42, 0.82)');
    nameSprite.scale.set(2.8, 0.85, 1);
    nameSprite.position.set(0, 4.4, 0);
    root.add(nameSprite);
  }

  return { root, body, head, leftArm, rightArm, leftLeg, rightLeg, bat, carryAnchor, nameSprite };
}

/** Iconic glowing 3D Speed Treadmill matching image_9ea2def1.png! */
export interface TreadmillRig {
  group: THREE.Group;
  beltTex: THREE.CanvasTexture;
  screenMat: THREE.MeshBasicMaterial;
  frameMat: THREE.MeshStandardMaterial;
  signSprite: THREE.Sprite;
  sideRails: THREE.Group;
  turboPods: THREE.Group;
  warpArch: THREE.Mesh;
}

export function buildTreadmill(x: number, z: number): TreadmillRig {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const frameMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.28, metalness: 0.48 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5, metalness: 0.35 });
  const beltTex = createTreadmillBeltTexture();
  const beltMat = new THREE.MeshBasicMaterial({ map: beltTex });

  // Base platform
  g.add(vox(3.6, 0.45, 6.2, frameMat, 0, 0.22, 0));
  // Glowing animated belt top
  const belt = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.4), beltMat);
  belt.rotation.x = -Math.PI / 2;
  belt.position.set(0, 0.47, 0);
  g.add(belt);

  // Side handrails & tall console arch (matching image_9ea2def1.png!)
  for (const s of [-1, 1]) {
    g.add(vox(0.32, 3.2, 0.42, frameMat, s * 1.55, 1.85, -2.5));
    g.add(vox(0.28, 0.28, 3.2, frameMat, s * 1.55, 2.35, -1.0));
    g.add(vox(0.28, 1.4, 0.28, frameMat, s * 1.55, 1.0, 0.55));
  }
  g.add(vox(3.5, 1.35, 0.55, darkMat, 0, 3.4, -2.5));
  g.add(vox(3.8, 0.4, 0.72, frameMat, 0, 4.15, -2.5));

  // Glowing screen panel (updates color on upgrade!)
  const screenMat = new THREE.MeshBasicMaterial({ color: '#22d3ee' });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.9), screenMat);
  screen.position.set(0, 3.4, -2.21);
  g.add(screen);

  // Lv.2+ Upgrade Attachment: glowing side neon speed rails
  const sideRails = new THREE.Group();
  for (const s of [-1, 1]) {
    sideRails.add(vox(0.28, 0.24, 6.4, screenMat, s * 1.9, 0.48, 0, false));
  }
  sideRails.visible = false;
  g.add(sideRails);

  // Lv.4+ Upgrade Attachment: twin side turbo thruster pods
  const turboPods = new THREE.Group();
  for (const s of [-1, 1]) {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 2.8, 10), darkMat);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(s * 2.35, 0.95, 0.2);
    const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.35, 10), screenMat);
    glow.rotation.x = Math.PI / 2;
    glow.position.set(s * 2.35, 0.95, 1.65);
    turboPods.add(pod, glow);
  }
  turboPods.visible = false;
  g.add(turboPods);

  // Lv.6+ Upgrade Attachment: towering spinning warp energy halo
  const warpArch = new THREE.Mesh(
    new THREE.TorusGeometry(2.75, 0.18, 10, 28),
    screenMat,
  );
  warpArch.position.set(0, 3.2, -2.7);
  warpArch.visible = false;
  g.add(warpArch);

  const signSprite = createLabelSprite('TREADMILL Lv.1', 'Run for +SPEED!', '#22d3ee', 'rgba(8, 47, 73, 0.92)', '#67e8f9');
  signSprite.position.set(0, 5.45, -1.5);
  signSprite.scale.set(4.4, 1.35, 1);
  g.add(signSprite);

  return { group: g, beltTex, screenMat, frameMat, signSprite, sideRails, turboPods, warpArch };
}

/** Iconic Neon Purple Trail Shop Stall */
export function buildTrailShopStall(x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const darkMat = new THREE.MeshStandardMaterial({ color: '#3b0764', roughness: 0.5, metalness: 0.3 });
  const neonMat = new THREE.MeshStandardMaterial({ color: '#e879f9', emissive: '#a855f7', emissiveIntensity: 0.55, roughness: 0.2 });

  g.add(vox(6.0, 0.28, 4.2, darkMat, 0, 0.14, 0, false));
  g.add(vox(5.0, 1.3, 1.3, darkMat, 0, 0.9, 0.8));
  for (const px of [-2.4, 2.4]) {
    for (const pz of [-1.5, 1.5]) g.add(vox(0.32, 3.5, 0.32, neonMat, px, 2.0, pz, false));
  }
  for (let i = 0; i < 6; i++) {
    const mat = new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? '#a855f7' : '#22d3ee', roughness: 0.35 });
    const plank = vox(0.95, 0.34, 4.4, mat, -2.4 + i * 0.96, 3.9, 0, false);
    plank.rotation.x = 0.12;
    g.add(plank);
  }
  const sign = createLabelSprite('TRAIL SHOP', 'Press E / Click', '#e879f9', 'rgba(30, 10, 56, 0.94)', '#67e8f9');
  sign.position.set(0, 5.2, 0);
  sign.scale.set(4.1, 1.28, 1);
  g.add(sign);
  return g;
}

/** Giant Striped Desert Snake Guardian inspired by image_b7aa5a62.png! */
export interface SnakeRig {
  root: THREE.Group;
  segments: THREE.Mesh[];
}

export function buildGiantSnake(x: number, z: number): SnakeRig {
  const root = new THREE.Group();
  root.position.set(x, 0, z);
  const segs: THREE.Mesh[] = [];
  const yellow = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.45 });
  const brown = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.5 });

  // Head
  const head = vox(2.3, 1.55, 2.8, yellow, 0, 1.0, 0);
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#fef08a' });
  const tongueMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
  head.add(vox(0.45, 0.32, 0.2, eyeMat, -0.85, 0.38, 1.32, false));
  head.add(vox(0.45, 0.32, 0.2, eyeMat, 0.85, 0.38, 1.32, false));
  head.add(vox(0.32, 0.12, 1.4, tongueMat, 0, -0.35, 1.9, false));
  root.add(head);
  segs.push(head);

  // 10 trailing striped body segments
  for (let i = 1; i <= 10; i++) {
    const s = 1 - i * 0.065;
    const seg = vox(1.9 * s, 1.25 * s, 1.85, i % 2 === 0 ? yellow : brown, 0, 0.72 * s, -i * 1.7);
    root.add(seg);
    segs.push(seg);
  }
  return { root, segments: segs };
}

export interface GuardianRig {
  root: THREE.Group;
  body: THREE.Group;
  segments: THREE.Mesh[];
  leftLeg?: THREE.Group;
  rightLeg?: THREE.Group;
  leftWing?: THREE.Group;
  rightWing?: THREE.Group;
  label: THREE.Sprite;
}

/** Build a distinct chunky Roblox-style 3D guardian animal for each of the 6 zones */
export function buildZoneGuardian(def: GuardianDef): GuardianRig {
  const root = new THREE.Group();
  root.position.set(def.homeX, 0, def.homeZ);
  const body = new THREE.Group();
  root.add(body);
  const segments: THREE.Mesh[] = [];
  let leftLeg: THREE.Group | undefined;
  let rightLeg: THREE.Group | undefined;
  let leftWing: THREE.Group | undefined;
  let rightWing: THREE.Group | undefined;

  const pMat = new THREE.MeshStandardMaterial({ color: def.primaryColor, roughness: 0.55, metalness: def.species === 'dragon' || def.species === 'alien' ? 0.3 : 0.08 });
  const sMat = new THREE.MeshStandardMaterial({
    color: def.secondaryColor,
    roughness: 0.42,
    emissive: def.species === 'dragon' || def.species === 'alien' ? new THREE.Color(def.secondaryColor) : new THREE.Color('#000000'),
    emissiveIntensity: def.species === 'dragon' || def.species === 'alien' ? 0.4 : 0.0,
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: def.eyeColor });
  const darkMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });

  if (def.species === 'snake') {
    const head = vox(2.3, 1.55, 2.8, pMat, 0, 1.0, 0);
    const tongueMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
    head.add(vox(0.45, 0.32, 0.2, eyeMat, -0.85, 0.38, 1.32, false));
    head.add(vox(0.45, 0.32, 0.2, eyeMat, 0.85, 0.38, 1.32, false));
    head.add(vox(0.32, 0.12, 1.4, tongueMat, 0, -0.35, 1.9, false));
    body.add(head);
    segments.push(head);
    for (let i = 1; i <= 10; i++) {
      const s = 1 - i * 0.065;
      const seg = vox(1.9 * s, 1.25 * s, 1.85, i % 2 === 0 ? pMat : sMat, 0, 0.72 * s, -i * 1.7);
      body.add(seg);
      segments.push(seg);
    }
  } else {
    // Chunky bipedal / winged guardian body
    body.add(vox(2.4, 2.2, 2.0, pMat, 0, 2.1, 0));
    body.add(vox(1.6, 1.4, 0.5, sMat, 0, 2.0, 0.96, false)); // belly patch

    // Head
    const head = vox(1.95, 1.65, 1.85, pMat, 0, 3.6, 0.35);
    head.add(vox(0.38, 0.28, 0.16, eyeMat, -0.52, 0.2, 0.94, false));
    head.add(vox(0.38, 0.28, 0.16, eyeMat, 0.52, 0.2, 0.94, false));
    head.add(vox(0.75, 0.45, 0.55, sMat, 0, -0.35, 1.05)); // snout
    head.add(vox(0.34, 0.18, 0.18, darkMat, 0, -0.2, 1.34, false)); // nose

    if (def.species === 'bear') {
      for (const s of [-1, 1]) head.add(vox(0.46, 0.46, 0.32, sMat, s * 0.78, 0.88, -0.1));
    } else if (def.species === 'yeti') {
      for (const s of [-1, 1]) {
        const horn = vox(0.34, 0.95, 0.34, sMat, s * 0.95, 0.82, 0.1);
        horn.rotation.z = -s * 0.4;
        head.add(horn);
      }
    } else if (def.species === 'dragon' || def.species === 'alien') {
      for (const s of [-1, 1]) {
        const horn = vox(0.32, 1.25, 0.32, sMat, s * 0.72, 1.12, -0.2);
        horn.rotation.x = -0.35;
        horn.rotation.z = -s * 0.25;
        head.add(horn);
      }
    } else if (def.species === 'griffin') {
      head.add(vox(0.55, 0.45, 0.85, new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.3 }), 0, -0.12, 1.28)); // golden beak
    }
    body.add(head);

    // Legs
    const mkLeg = (x: number) => {
      const p = new THREE.Group();
      p.position.set(x, 1.25, 0);
      p.add(vox(0.85, 1.25, 0.95, pMat, 0, -0.62, 0));
      p.add(vox(0.95, 0.35, 1.15, sMat, 0, -1.1, 0.15, false));
      body.add(p);
      return p;
    };
    leftLeg = mkLeg(-0.72);
    rightLeg = mkLeg(0.72);

    // Heavy arms
    for (const s of [-1, 1]) {
      const arm = vox(0.78, 1.9, 0.82, pMat, s * 1.62, 2.05, 0.25);
      arm.rotation.x = -0.45;
      body.add(arm);
    }

    // Wings for Dragon / Griffin / Alien
    if (def.species === 'dragon' || def.species === 'griffin' || def.species === 'alien') {
      const mkWing = (s: number) => {
        const wg = new THREE.Group();
        wg.position.set(s * 1.1, 2.8, -0.8);
        wg.add(vox(2.4, 1.35, 0.22, sMat, s * 1.25, 0.35, 0));
        wg.add(vox(1.4, 0.95, 0.2, pMat, s * 2.55, 0.65, 0));
        body.add(wg);
        return wg;
      };
      leftWing = mkWing(-1);
      rightWing = mkWing(1);
    }

    // Tail
    const tail = vox(0.65, 0.65, 2.0, sMat, 0, 1.35, -1.65);
    tail.rotation.x = -0.3;
    body.add(tail);
  }

  const sh = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 3.8), getShadowMat());
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.04;
  root.add(sh);

  const label = createLabelSprite(def.name, 'Zone Guardian', def.secondaryColor, 'rgba(15,23,42,0.88)', '#fef08a');
  label.position.set(0, def.species === 'snake' ? 3.5 : 5.7, 0);
  label.scale.set(3.8, 1.15, 1);
  root.add(label);

  root.scale.setScalar(def.scale);
  return { root, body, segments, leftLeg, rightLeg, leftWing, rightWing, label };
}

export function buildWoodenFence(halfW: number, halfD: number, gateOnNorth: boolean): THREE.Group {
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: '#5c2d16', roughness: 0.86 });
  const railMat = new THREE.MeshStandardMaterial({ color: '#9a5226', roughness: 0.82 });

  const addRun = (x1: number, z1: number, x2: number, z2: number) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const steps = Math.max(2, Math.round(len / 3.4));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      g.add(vox(0.46, 2.05, 0.46, postMat, x1 + (x2 - x1) * t, 1.02, z1 + (z2 - z1) * t, false));
    }
    const midX = (x1 + x2) / 2;
    const midZ = (z1 + z2) / 2;
    const ang = Math.atan2(x2 - x1, z2 - z1);
    for (const ry of [0.68, 1.48]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, len), railMat);
      rail.position.set(midX, ry, midZ);
      rail.rotation.y = ang;
      rail.castShadow = true;
      g.add(rail);
    }
  };

  addRun(-halfW, -halfD, -halfW, halfD);
  addRun(halfW, -halfD, halfW, halfD);
  if (gateOnNorth) {
    addRun(-halfW, halfD, halfW, halfD);
    addRun(-halfW, -halfD, -3.4, -halfD);
    addRun(3.4, -halfD, halfW, -halfD);
  } else {
    addRun(-halfW, -halfD, halfW, -halfD);
    addRun(-halfW, halfD, -3.4, halfD);
    addRun(3.4, halfD, halfW, halfD);
  }
  return g;
}

export function buildUpgradePenSign(
  x: number,
  z: number,
  penLevel: number,
): { group: THREE.Group; screenMat: THREE.MeshBasicMaterial } {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const frameMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5, metalness: 0.3 });
  g.add(vox(0.45, 2.0, 0.45, frameMat, 0, 1.0, 0));
  g.add(vox(3.2, 2.05, 0.36, frameMat, 0, 2.25, 0));

  const next = PEN_LEVELS.find((p) => p.level === penLevel + 1);
  const screenMat = new THREE.MeshBasicMaterial({
    map: createUpgradePenSignTexture(penLevel, next ? formatMoney(next.cost) : 'MAX', !next),
  });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(2.96, 1.84), screenMat);
  front.position.set(0, 2.25, 0.19);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(2.96, 1.84), screenMat);
  back.position.set(0, 2.25, -0.19);
  back.rotation.y = Math.PI;
  g.add(front, back);
  return { group: g, screenMat };
}

export function buildFuseMachine(x: number, z: number): { group: THREE.Group; label: THREE.Sprite } {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const blueMat = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.35, metalness: 0.25 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.5, metalness: 0.35 });

  g.add(vox(5.2, 0.5, 4.2, darkMat, 0, 0.25, 0));
  g.add(vox(4.6, 3.6, 3.2, blueMat, 0, 2.2, -0.2));
  g.add(vox(0.8, 1.3, 0.8, darkMat, -1.2, 4.5, -0.2));
  g.add(vox(0.8, 1.7, 0.8, darkMat, 0, 4.7, -0.2));
  g.add(vox(0.8, 1.1, 0.8, darkMat, 1.2, 4.4, -0.2));
  const portal = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.5, 0.3), new THREE.MeshBasicMaterial({ color: '#e0f2fe' }));
  portal.position.set(0, 1.8, 1.45);
  g.add(portal);

  const label = createLabelSprite('Fuse Machine', '0/3 • Press E', '#38bdf8', 'rgba(15, 23, 42, 0.9)', '#bae6fd');
  label.position.set(0, 6.2, 0);
  label.scale.set(4.2, 1.32, 1);
  g.add(label);
  return { group: g, label };
}

export function buildShopStall(x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const woodMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.82 });
  const counterMat = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.65 });

  g.add(vox(6.0, 0.28, 4.2, woodMat, 0, 0.14, 0, false));
  g.add(vox(5.0, 1.3, 1.3, counterMat, 0, 0.9, 0.8));
  for (const px of [-2.4, 2.4]) {
    for (const pz of [-1.5, 1.5]) g.add(vox(0.32, 3.5, 0.32, woodMat, px, 2.0, pz, false));
  }
  for (let i = 0; i < 6; i++) {
    const stripeMat = new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? '#ef4444' : '#ffffff', roughness: 0.55 });
    const plank = vox(0.96, 0.34, 4.4, stripeMat, -2.4 + i * 0.96, 3.9, 0, false);
    plank.rotation.x = 0.12;
    g.add(plank);
  }
  const sign = createLabelSprite('SHOP & SELL', 'Press E / Click', '#ef4444', 'rgba(15, 23, 42, 0.92)', '#fde047');
  sign.position.set(0, 5.2, 0);
  sign.scale.set(4.1, 1.28, 1);
  g.add(sign);
  return g;
}

/** Build the HUGE 6-zone corridor: FOREST -> DESERT -> ICE -> VOLCANO -> SKY HEAVEN -> ALIEN PLANET! */
export function buildMultiZoneWorld(scene: THREE.Scene): THREE.Object3D[] {
  const created: THREE.Object3D[] = [];
  const halfX = 44;
  const wallH = 18;

  ZONES.forEach((zn) => {
    const len = zn.zStart - zn.zEnd;
    const midZ = (zn.zStart + zn.zEnd) / 2;

    // Ground slab with crisp zone studs
    const gTex = createStudTexture(zn.groundHex, 14, Math.max(6, Math.round(len / 4)), zn.groundAltHex);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(halfX * 2 + 4, len),
      new THREE.MeshStandardMaterial({ map: gTex, roughness: 0.74, metalness: zn.id === 'ice' ? 0.18 : 0.02 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, midZ);
    ground.receiveShadow = true;
    scene.add(ground);
    created.push(ground);

    // Side canyon walls matched to biome
    const wTex = createDirtWallTexture(Math.max(4, Math.round(len / 5)), 3, zn.wallHex, zn.wallLipHex);
    const wMat = new THREE.MeshStandardMaterial({ map: wTex, roughness: 0.86 });
    const lipMat = new THREE.MeshStandardMaterial({ color: zn.wallLipHex, roughness: 0.55 });
    for (const s of [-1, 1]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(5, wallH, len), wMat);
      wall.position.set(s * (halfX + 2.5), wallH / 2 - 0.2, midZ);
      scene.add(wall);
      const lip = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.4, len + 0.2), lipMat);
      lip.position.set(s * (halfX + 2.5), wallH + 0.5, midZ);
      scene.add(lip);
      created.push(wall, lip);
    }

    // Zone Arch Gate at entrance (zStart, except Forest)
    if (zn.id !== 'forest') {
      const arch = new THREE.Group();
      arch.position.set(0, 0, zn.zStart);
      const pMat = new THREE.MeshStandardMaterial({ color: zn.accentColor, emissive: zn.accentColor, emissiveIntensity: 0.25, roughness: 0.3 });
      arch.add(vox(2.4, 11.5, 2.4, pMat, -halfX + 1.2, 5.75, 0, false));
      arch.add(vox(2.4, 11.5, 2.4, pMat, halfX - 1.2, 5.75, 0, false));
      const sign = createLabelSprite(zn.name, 'Rarer Eggs Ahead!', zn.accentColor, 'rgba(15,23,42,0.9)', '#fef08a');
      sign.position.set(0, 9.2, 0);
      sign.scale.set(10.5, 3.1, 1);
      arch.add(sign);
      scene.add(arch);
      created.push(arch);
    }

    // Distinct Biome Landmarks repeated all down the HUGE 110–140 unit zones!
    if (zn.id === 'forest') {
      const trunkMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.88 });
      const leafMat = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.72 });
      const leafAltMat = new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.72 });
      for (let z = -10; z >= zn.zEnd + 10; z -= 18) {
        for (const s of [-1, 1]) {
          const tx = s * (30 + ((Math.abs(z) * 7) % 8));
          scene.add(vox(1.5, 4.6, 1.5, trunkMat, tx, 2.3, z, false));
          scene.add(vox(5.2, 3.0, 5.2, leafMat, tx, 5.4, z, false));
          scene.add(vox(3.6, 2.2, 3.6, leafAltMat, tx, 7.6, z, false));
        }
      }
      // Subtle center dirt racing lane leading players north through the huge world
      const lane = new THREE.Mesh(
        new THREE.PlaneGeometry(11, Math.abs(zn.zEnd) + 2),
        new THREE.MeshStandardMaterial({ color: '#3bc91a', roughness: 0.85 }),
      );
      lane.rotation.x = -Math.PI / 2;
      lane.position.set(0, 0.02, zn.zEnd / 2);
      scene.add(lane);
    } else if (zn.id === 'desert') {
      const sandMat = new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.88 });
      const cactusMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.78 });
      const oasisMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
      for (let z = zn.zStart - 22; z >= zn.zEnd + 14; z -= 32) {
        for (const s of [-1, 1]) {
          const pyr = new THREE.Mesh(new THREE.ConeGeometry(10, 15, 4), sandMat);
          pyr.position.set(s * 30, 7.5, z);
          pyr.rotation.y = Math.PI / 4;
          scene.add(pyr);
          const cac = vox(1.4, 5.8, 1.4, cactusMat, s * 17, 2.9, z + s * 8);
          scene.add(cac);
          scene.add(vox(0.9, 2.2, 0.9, cactusMat, s * 17 + 1.1, 4.0, z + s * 8));
        }
      }
      // Desert Oasis pool
      const pool = new THREE.Mesh(new THREE.CircleGeometry(7.5, 16), oasisMat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(-18, 0.06, midZ);
      scene.add(pool);
    } else if (zn.id === 'ice') {
      const crystalMat = new THREE.MeshStandardMaterial({ color: '#e0f2fe', emissive: '#38bdf8', emissiveIntensity: 0.35, roughness: 0.15, metalness: 0.4 });
      const snowMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.65 });
      for (let z = zn.zStart - 16; z >= zn.zEnd + 12; z -= 20) {
        for (const s of [-1, 1]) {
          const sp = new THREE.Mesh(new THREE.ConeGeometry(3.2, 10 + (Math.abs(z) % 5), 5), crystalMat);
          sp.position.set(s * (22 + (Math.abs(z) % 10)), 5, z);
          scene.add(sp);
          scene.add(vox(6, 1.4, 6, snowMat, s * 32, 0.7, z + 5, false));
        }
      }
    } else if (zn.id === 'volcano') {
      const lavaMat = new THREE.MeshBasicMaterial({ color: '#f97316' });
      const obsMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.45, metalness: 0.3 });
      for (const s of [-1, 1]) {
        const river = new THREE.Mesh(new THREE.PlaneGeometry(8.5, len - 4), lavaMat);
        river.rotation.x = -Math.PI / 2;
        river.position.set(s * 28, 0.06, midZ);
        scene.add(river);
      }
      for (let z = zn.zStart - 18; z >= zn.zEnd + 12; z -= 26) {
        for (const s of [-1, 1]) {
          scene.add(vox(3.2, 9 + (Math.abs(z) % 4), 3.2, obsMat, s * 19, 4.5, z));
        }
      }
    } else if (zn.id === 'sky') {
      const goldMat = new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.8, roughness: 0.2 });
      const marbleMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35 });
      for (let z = zn.zStart - 18; z >= zn.zEnd + 14; z -= 26) {
        for (const s of [-1, 1]) {
          scene.add(vox(2.8, 12.5, 2.8, marbleMat, s * 28, 6.25, z));
          const ring = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.45, 8, 24), goldMat);
          ring.position.set(s * 28, 13.8, z);
          scene.add(ring);
          // Puffy floating voxel clouds
          scene.add(vox(8, 2.2, 6, marbleMat, s * 20, 10 + (Math.abs(z) % 4), z + 10, false));
        }
      }
    } else if (zn.id === 'alien') {
      const ufoMat = new THREE.MeshStandardMaterial({ color: '#22d3ee', emissive: '#06b6d4', emissiveIntensity: 0.5, metalness: 0.7, roughness: 0.2 });
      const saucer = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 13, 2.8, 18), ufoMat);
      saucer.position.set(0, 16, midZ - 16);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(6, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#e879f9' }));
      dome.position.set(0, 17.2, midZ - 16);
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(3, 11, 16, 14, 1, true),
        new THREE.MeshBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }),
      );
      beam.position.set(0, 8, midZ - 16);
      scene.add(saucer, dome, beam);

      // Glowing Alien Mushrooms & Neon Spires along the whole 140-unit planet
      const mushMat = new THREE.MeshStandardMaterial({ color: '#e879f9', emissive: '#c084fc', emissiveIntensity: 0.48, roughness: 0.3 });
      const spireMat = new THREE.MeshStandardMaterial({ color: '#22d3ee', emissive: '#0891b2', emissiveIntensity: 0.45, roughness: 0.25 });
      for (let z = zn.zStart - 16; z >= zn.zEnd + 16; z -= 24) {
        for (const s of [-1, 1]) {
          const mx = s * (22 + (Math.abs(z) % 8));
          scene.add(vox(1.4, 5.2, 1.4, new THREE.MeshStandardMaterial({ color: '#e2e8f0' }), mx, 2.6, z));
          const cap = new THREE.Mesh(new THREE.ConeGeometry(4.5, 2.8, 8), mushMat);
          cap.position.set(mx, 6.0, z);
          scene.add(cap);
          const sp = new THREE.Mesh(new THREE.OctahedronGeometry(2.2, 0), spireMat);
          sp.position.set(s * 34, 4.0, z + 10);
          scene.add(sp);
        }
      }
    }
  });

  // South & North end walls closing the GIANT 758-unit corridor
  const southWall = new THREE.Mesh(
    new THREE.BoxGeometry(halfX * 2 + 12, wallH, 6),
    new THREE.MeshStandardMaterial({ map: createDirtWallTexture(16, 3, '#d89b67', '#c98854'), roughness: 0.88 }),
  );
  southWall.position.set(0, wallH / 2 - 0.2, 41);
  scene.add(southWall);

  const alienBackWall = new THREE.Mesh(
    new THREE.BoxGeometry(halfX * 2 + 12, wallH, 6),
    new THREE.MeshStandardMaterial({ map: createDirtWallTexture(16, 3, '#0f172a', '#3b0764'), roughness: 0.6 }),
  );
  alienBackWall.position.set(0, wallH / 2 - 0.2, -723);
  scene.add(alienBackWall);

  return created;
}

/** Glowing Safe Zone border line + signs protecting all 5 players' pens */
export function buildSafeZoneLine(z: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(0, 0, z);
  const stripMat = new THREE.MeshBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.85 });
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(88, 1.15), stripMat);
  strip.rotation.x = -Math.PI / 2;
  strip.position.y = 0.08;
  g.add(strip);

  const glow = new THREE.Mesh(
    new THREE.BoxGeometry(88, 0.22, 0.35),
    new THREE.MeshBasicMaterial({ color: '#4ade80' }),
  );
  glow.position.y = 0.14;
  g.add(glow);

  for (const sx of [-28, 0, 28]) {
    const sign = createLabelSprite('SAFE ZONE', 'All Pens Protected!', '#4ade80', 'rgba(6,78,59,0.92)', '#67e8f9');
    sign.position.set(sx, sx === 0 ? 7.8 : 6.0, 0);
    sign.scale.set(sx === 0 ? 7.2 : 4.8, sx === 0 ? 2.1 : 1.5, 1);
    g.add(sign);
  }
  return g;
}
