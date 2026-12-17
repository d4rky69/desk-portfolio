import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

function createStickyNoteTexture(text, bgColor) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.fillRect(0, 0, 128, 18);
  ctx.fillStyle = '#2a221c';
  ctx.font = 'italic 600 22px Georgia, serif';
  ctx.fillText(text, 12, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWallClockTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  function draw() {
    const now = new Date();
    const h = now.getHours() % 12;
    const m = now.getMinutes();
    const s = now.getSeconds();

    ctx.clearRect(0, 0, 256, 256);
    ctx.fillStyle = '#e8e0cf';
    ctx.beginPath();
    ctx.arc(128, 128, 122, 0, Math.PI * 2);
    ctx.fill();

    // Hour ticks
    ctx.strokeStyle = '#2a2624';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.lineWidth = i % 3 === 0 ? 5 : 2.5;
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(a) * 96, 128 + Math.sin(a) * 96);
      ctx.lineTo(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112);
      ctx.stroke();
    }

    // Hour hand
    const hAng = ((h + m / 60) / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(128 + Math.cos(hAng) * 62, 128 + Math.sin(hAng) * 62);
    ctx.stroke();

    // Minute hand
    const mAng = ((m + s / 60) / 60) * Math.PI * 2 - Math.PI / 2;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(128 + Math.cos(mAng) * 88, 128 + Math.sin(mAng) * 88);
    ctx.stroke();

    // Second hand
    const sAng = (s / 60) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(128 + Math.cos(sAng) * 96, 128 + Math.sin(sAng) * 96);
    ctx.stroke();

    ctx.fillStyle = '#1e1b18';
    ctx.beginPath();
    ctx.arc(128, 128, 6, 0, Math.PI * 2);
    ctx.fill();

    tex.needsUpdate = true;
  }

  draw();
  return { texture: tex, draw };
}

function createCorkboardTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#8a6242';
  ctx.fillRect(0, 0, 512, 320);

  // Subtle cork speckle
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(55,34,18,0.2)' : 'rgba(180,140,95,0.16)';
    ctx.fillRect((i * 73) % 512, (i * 41) % 320, 3, 3);
  }

  // Pinned notes
  const notes = [
    [36, 36, 120, 115, '#f6e08c', 'TODO:\n- polish 3D\n- ship'],
    [186, 52, 130, 125, '#c7e9d4', 'ideas:\nlocal-first\nfast UI'],
    [346, 40, 128, 140, '#e8e2d5', ''],
  ];
  for (const [x, y, w, h, col, txt] of notes) {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(x + 4, y + 6, w, h);
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w, h);
    // Red thumbtack
    ctx.fillStyle = '#c83a32';
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 12, 6, 0, Math.PI * 2);
    ctx.fill();
    if (txt) {
      ctx.fillStyle = '#2d241e';
      ctx.font = '600 15px "JetBrains Mono", monospace';
      txt.split('\n').forEach((line, idx) => ctx.fillText(line, x + 10, y + 40 + idx * 22));
    } else {
      ctx.fillStyle = '#2b3e5e';
      ctx.fillRect(x + 12, y + 24, w - 24, h - 52);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildRealismClutter(scene, monitor) {
  const clutter = new THREE.Group();
  clutter.name = 'clutter';

  // 1. Sticky notes stuck to the outer side edges of the monitor bezel (completely clear of the screen!)
  const note1 = new THREE.Mesh(
    new THREE.PlaneGeometry(0.14, 0.14),
    new THREE.MeshStandardMaterial({
      map: createStickyNoteTexture('ship v2!', '#f7df86'),
      roughness: 0.9,
    }),
  );
  note1.position.set(0.81, 0.44, -0.106);
  note1.rotation.z = -0.09;
  monitor.add(note1);

  const note2 = new THREE.Mesh(
    new THREE.PlaneGeometry(0.13, 0.13),
    new THREE.MeshStandardMaterial({
      map: createStickyNoteTexture('coffee', '#b8e6cf'),
      roughness: 0.9,
    }),
  );
  note2.position.set(-0.81, 0.48, -0.106);
  note2.rotation.z = 0.08;
  monitor.add(note2);

  // 2. Faint RGB keyboard underglow strip + individual sculpted keycap rows
  const rgbStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(1.02, 0.34),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.35, 0.85, 1.4),
      transparent: true,
      opacity: 0.35,
      toneMapped: false,
    }),
  );
  rgbStrip.rotation.x = -Math.PI / 2;
  rgbStrip.position.set(-0.08, 0.015, 0.44);
  monitor.add(rgbStrip);

  const keyMat = new THREE.MeshStandardMaterial({ color: 0x3b4358, roughness: 0.65 });
  const accentKeyMat = new THREE.MeshStandardMaterial({ color: 0x9e4238, roughness: 0.6 });
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 12; col++) {
      const cap = new THREE.Mesh(
        new RoundedBoxGeometry(0.062, 0.022, 0.056, 2, 0.006),
        row === 0 && col === 0 ? accentKeyMat : keyMat,
      );
      cap.position.set(-0.5 + col * 0.075, 0.095, 0.33 + row * 0.072);
      cap.rotation.x = 0.06;
      monitor.add(cap);
    }
  }

  // 3. Faint LED bias light strip on back of monitor
  const biasLed = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 0.04, 0.02),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.55, 1.15, 1.85),
      toneMapped: false,
    }),
  );
  biasLed.position.set(0, 0.78, -0.2);
  monitor.add(biasLed);

  // 4. Coiled keyboard cable leading toward monitor
  const cablePts = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    const x = -0.3 + t * 0.14 + Math.sin(i * 1.9) * 0.018;
    const z = 0.04 - t * 0.36;
    cablePts.push(new THREE.Vector3(x, 0.018, z));
  }
  const cableGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cablePts), 32, 0.01, 6, false);
  const cable = new THREE.Mesh(
    cableGeo,
    new THREE.MeshStandardMaterial({ color: 0x262c3a, roughness: 0.7 }),
  );
  clutter.add(cable);

  // 5. Headphones on a sleek stand (left-rear of desk near monitor)
  const hpGroup = new THREE.Group();
  const standMat = new THREE.MeshStandardMaterial({ color: 0x222736, metalness: 0.45, roughness: 0.4 });
  const hpBase = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.025, 12), standMat);
  hpBase.position.y = 0.012;
  hpGroup.add(hpBase);

  const hpStem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.56, 8), standMat);
  hpStem.position.y = 0.29;
  hpGroup.add(hpStem);

  const band = new THREE.Mesh(
    new THREE.TorusGeometry(0.14, 0.022, 8, 16, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x2f3647, roughness: 0.6 }),
  );
  band.position.set(0, 0.45, 0);
  hpGroup.add(band);

  for (const s of [-1, 1]) {
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, 0.055, 12),
      new THREE.MeshStandardMaterial({ color: 0x1b202c, roughness: 0.5 }),
    );
    cup.rotation.z = Math.PI / 2;
    cup.position.set(s * 0.14, 0.41, 0);
    hpGroup.add(cup);
  }
  hpGroup.position.set(-1.35, 0, -0.58);
  hpGroup.rotation.y = 0.45;
  clutter.add(hpGroup);

  // 6. Pen cup with pens (between frame and bookshelf)
  const cupGroup = new THREE.Group();
  const penCup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.068, 0.2, 10),
    new THREE.MeshStandardMaterial({ color: 0x2e3b4e, roughness: 0.6 }),
  );
  penCup.position.y = 0.1;
  cupGroup.add(penCup);

  const penCols = [0xc95a49, 0xd9a84e, 0x5c85b8];
  penCols.forEach((col, i) => {
    const p = new THREE.Mesh(
      new THREE.CylinderGeometry(0.01, 0.01, 0.28, 6),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 }),
    );
    p.position.set((i - 1) * 0.025, 0.18, (i % 2) * 0.02 - 0.01);
    p.rotation.z = (i - 1) * 0.14;
    cupGroup.add(p);
  });
  cupGroup.position.set(1.42, 0, -0.44);
  clutter.add(cupGroup);

  // 7. Subtle coffee ring stain on desk near mug
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.105, 0.122, 24),
    new THREE.MeshBasicMaterial({
      color: 0x2b170b,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(-1.05, 0.005, 0.62);
  clutter.add(ring);

  // 8. Power strip with tiny glowing red LED on floor under desk
  const strip = new THREE.Mesh(
    new RoundedBoxGeometry(0.65, 0.06, 0.14, 2, 0.015),
    new THREE.MeshStandardMaterial({ color: 0x1e222d, roughness: 0.75 }),
  );
  strip.position.set(-0.6, -2.14, -0.55);
  strip.rotation.y = 0.22;
  clutter.add(strip);

  const stripLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.016, 6, 6),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.3, 0.25), toneMapped: false }),
  );
  stripLed.position.set(-0.84, -2.1, -0.5);
  clutter.add(stripLed);

  // 9. Live Analog Wall Clock on back wall (showing visitor's local time)
  const wallClock = createWallClockTexture();
  const clockRim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.06, 24),
    new THREE.MeshStandardMaterial({ color: 0x3b2c26, roughness: 0.7 }),
  );
  clockRim.rotation.x = Math.PI / 2;
  clockRim.position.set(0.18, 2.02, -1.27);
  clutter.add(clockRim);

  const clockFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.29, 24),
    new THREE.MeshStandardMaterial({ map: wallClock.texture, roughness: 0.6 }),
  );
  clockFace.position.set(0.18, 2.02, -1.236);
  clutter.add(clockFace);

  // 10. Mini Corkboard with pinned notes on right back wall above desk
  const corkFrame = new THREE.Mesh(
    new RoundedBoxGeometry(0.96, 0.62, 0.04, 2, 0.01),
    new THREE.MeshStandardMaterial({ color: 0x4f3626, roughness: 0.85 }),
  );
  corkFrame.position.set(0.95, 0.96, -1.27);
  clutter.add(corkFrame);

  const corkFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.88, 0.54),
    new THREE.MeshStandardMaterial({ map: createCorkboardTexture(), roughness: 0.95 }),
  );
  corkFace.position.set(0.95, 0.96, -1.246);
  clutter.add(corkFace);

  // 11. Wooden Baseboard along bottom of back & left walls
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x261d1a, roughness: 0.85 });
  const baseBack = new THREE.Mesh(new THREE.BoxGeometry(14, 0.24, 0.06), baseMat);
  baseBack.position.set(0, -2.06, -1.28);
  clutter.add(baseBack);

  const baseLeft = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 10), baseMat);
  baseLeft.position.set(-3.26, -2.06, 2.2);
  clutter.add(baseLeft);

  // 12. Gently swaying Window Curtains flanking the left window
  const curtainMat = new THREE.MeshStandardMaterial({
    color: 0x28324a,
    roughness: 0.95,
    side: THREE.DoubleSide,
  });
  const curtainL = new THREE.Mesh(new RoundedBoxGeometry(0.08, 2.6, 0.45, 2, 0.02), curtainMat);
  curtainL.position.set(-3.16, 1.92, -1.22);
  clutter.add(curtainL);

  const curtainR = new THREE.Mesh(new RoundedBoxGeometry(0.08, 2.6, 0.45, 2, 0.02), curtainMat);
  curtainR.position.set(-3.16, 1.92, 1.02);
  clutter.add(curtainR);

  // Soft moonlight window-shaped patch cast on the floor
  const moonPatch = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 1.8),
    new THREE.MeshBasicMaterial({
      color: 0x6ea4e8,
      transparent: true,
      opacity: 0.075,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  moonPatch.rotation.x = -Math.PI / 2;
  moonPatch.position.set(-1.3, -2.16, 0.35);
  clutter.add(moonPatch);

  clutter.traverse((c) => {
    if (c.isMesh && !c.material?.transparent) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });

  scene.add(clutter);

  let lastSec = -1;

  return {
    update(elapsed, reducedMotion) {
      const sec = Math.floor(elapsed);
      if (sec !== lastSec) {
        lastSec = sec;
        wallClock.draw();
      }
      if (!reducedMotion) {
        curtainL.rotation.z = Math.sin(elapsed * 0.9) * 0.025;
        curtainR.rotation.z = Math.sin(elapsed * 0.9 + 1.1) * 0.025;
      }
    },
  };
}
