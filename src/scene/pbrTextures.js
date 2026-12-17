import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/**
 * Procedural PBR texture generators (wood grain, fabric weave, brushed metal,
 * soft contact shadow discs). Automatically loads /textures/<name> if present.
 */
export function createWoodTextures(maxAnisotropy = 8) {
  const w = 512;
  const h = 512;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = w;
  colCanvas.height = h;
  const cCtx = colCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rCtx = roughCanvas.getContext('2d');

  cCtx.fillStyle = '#6c4932';
  cCtx.fillRect(0, 0, w, h);
  rCtx.fillStyle = '#a8a8a8';
  rCtx.fillRect(0, 0, w, h);

  for (let y = 0; y < h; y += 2) {
    const wave = Math.sin(y * 0.055) * 14 + Math.sin(y * 0.17) * 5;
    const tone = Math.floor(Math.sin((y + wave) * 0.12) * 16);
    cCtx.fillStyle = `rgb(${106 + tone}, ${72 + Math.floor(tone * 0.7)}, ${49 + Math.floor(tone * 0.5)})`;
    cCtx.fillRect(0, y, w, 2);

    const rVal = 152 + tone * 2;
    rCtx.fillStyle = `rgb(${rVal}, ${rVal}, ${rVal})`;
    rCtx.fillRect(0, y, w, 2);
  }

  // Fine horizontal grain streaks
  for (let i = 0; i < 420; i++) {
    const x = (i * 83) % w;
    const y = (i * 47) % h;
    const len = 45 + (i % 5) * 28;
    cCtx.fillStyle = i % 2 === 0 ? 'rgba(42, 24, 14, 0.14)' : 'rgba(155, 110, 74, 0.1)';
    cCtx.fillRect(x, y, len, 1.5);
  }

  const map = new THREE.CanvasTexture(colCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 1.2);
  map.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2, 1.2);
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, roughnessMap };
}

export function createFabricTexture(maxAnisotropy = 8) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#2d3548';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 4) {
    for (let x = 0; x < 256; x += 4) {
      const alt = (x / 4 + y / 4) % 2 === 0;
      ctx.fillStyle = alt ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect(x, y, 3, 3);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createContactShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  g.addColorStop(0, 'rgba(0, 0, 0, 0.52)');
  g.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/**
 * Upgrades all BoxGeometry meshes inside a scene group to RoundedBoxGeometry
 * and upgrades wood/fabric/glossy materials to MeshPhysicalMaterial with PBR maps.
 */
export function applyRealismPass(deskGroup, roomAndDesk, maxAnisotropy) {
  const wood = createWoodTextures(maxAnisotropy);
  const fabric = createFabricTexture(maxAnisotropy);

  deskGroup.traverse((child) => {
    if (!child.isMesh) return;

    // 1. Replace every BoxGeometry (except giant room walls) with RoundedBoxGeometry
    if (child.geometry?.type === 'BoxGeometry') {
      const p = child.geometry.parameters;
      const isWall = p.height >= 7;
      if (!isWall) {
        const minDim = Math.min(p.width, p.height, p.depth);
        const radius = Math.min(0.028, Math.max(0.005, minDim * 0.16));
        child.geometry.dispose();
        child.geometry = new RoundedBoxGeometry(p.width, p.height, p.depth, 3, radius);
      }
    }

    // 2. Upgrade tabletop wood to MeshPhysicalMaterial with wood grain & clearcoat sheen
    if (child.parent === roomAndDesk && child.geometry?.parameters?.width === 5.2) {
      child.material = new THREE.MeshPhysicalMaterial({
        map: wood.map,
        roughnessMap: wood.roughnessMap,
        bumpMap: wood.roughnessMap,
        bumpScale: 0.008,
        roughness: 0.62,
        metalness: 0.02,
        clearcoat: 0.18,
        clearcoatRoughness: 0.45,
      });
    }

    // 3. Upgrade chair cushions to textured fabric
    if (child.parent?.name === 'chair' && child.material?.color?.getHex() === 0x2b3346) {
      child.material = new THREE.MeshPhysicalMaterial({
        map: fabric,
        roughness: 0.92,
        sheen: 0.35,
        sheenColor: new THREE.Color(0x526080),
      });
    }

    // 4. Glossy ceramic clearcoat on mug
    if (child.parent?.name === 'mug' && child.material?.color?.getHex() === 0xd9cfc1) {
      child.material = new THREE.MeshPhysicalMaterial({
        color: 0xd9cfc1,
        roughness: 0.28,
        clearcoat: 0.65,
        clearcoatRoughness: 0.18,
      });
    }
  });

  // 5. Add soft grounding contact shadows under all small desk props
  const shadowTex = createContactShadowTexture();
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.85,
  });

  const propShadows = [
    [-1.32, 0.42, 0.42, 0.42], // mug
    [-1.92, 0.56, 0.88, 0.72], // cat
    [-2.22, -0.78, 0.56, 0.56], // plant
    [-1.92, -0.58, 0.68, 0.68], // lamp base
    [1.22, 0.46, 1.02, 0.8], // notebook
    [1.82, 0.58, 0.42, 0.42], // phone
    [0.95, -0.66, 0.72, 0.5], // frame
    [1.92, -0.68, 1.18, 0.68], // bookshelf
  ];

  const shadowGroup = new THREE.Group();
  shadowGroup.name = 'contact-shadows';
  for (const [x, z, sx, sz] of propShadows) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), shadowMat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(x, 0.004, z);
    shadowGroup.add(plane);
  }
  deskGroup.add(shadowGroup);
}
