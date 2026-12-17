import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

function flatMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    flatShading: true,
    roughness: opts.roughness ?? 0.85,
    metalness: opts.metalness ?? 0.05,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
  });
}

function enableShadows(group) {
  group.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  return group;
}

/**
 * Desk surface sits cleanly at y = 0 so every prop rests at y = 0.
 * Desk footprint: width 5.2 (x: -2.6..2.6), depth 2.5 (z: -1.25..1.25).
 */
export function buildRoomAndDesk() {
  const group = new THREE.Group();
  group.name = 'room-and-desk';

  // Dark room walls (back wall + left corner wall)
  const wallMat = flatMat(0x161b29, { roughness: 0.95 });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(14, 8, 0.25), wallMat);
  backWall.position.set(0, 2.2, -1.42);
  backWall.receiveShadow = true;
  group.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 8, 10), wallMat);
  leftWall.position.set(-3.4, 2.2, 2.2);
  leftWall.receiveShadow = true;
  group.add(leftWall);

  // Subtle window recess on the left wall (used for daytime light in Step 6)
  const windowFrameMat = flatMat(0x232a3e, { roughness: 0.85 });
  const windowGlassMat = flatMat(0x111829, { roughness: 0.4, metalness: 0.1 });
  const windowFrame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.3, 2.1), windowFrameMat);
  windowFrame.position.set(-3.26, 2.0, -0.1);
  group.add(windowFrame);

  const windowGlass = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.05, 1.85), windowGlassMat);
  windowGlass.position.set(-3.24, 2.0, -0.1);
  windowGlass.name = 'window-glass';
  group.add(windowGlass);

  // Wooden desk tabletop (top surface at y = 0)
  const woodMat = flatMat(0x6e4b34, { roughness: 0.82 });
  const woodDarkMat = flatMat(0x4d3323, { roughness: 0.88 });

  const top = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.18, 2.5), woodMat);
  top.position.set(0, -0.09, 0);
  group.add(top);

  // Left drawer pedestal
  const drawers = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, 2.2), woodDarkMat);
  drawers.position.set(-1.95, -1.18, -0.05);
  group.add(drawers);

  // Right leg frame
  const legF = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.0, 0.14), woodDarkMat);
  legF.position.set(2.35, -1.18, 0.95);
  group.add(legF);

  const legB = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.0, 0.14), woodDarkMat);
  legB.position.set(2.35, -1.18, -0.95);
  group.add(legB);

  // Subtle desk mat under monitor & keyboard
  const matMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.12, 0.02, 1.12),
    flatMat(0x202636, { roughness: 0.95 }),
  );
  matMesh.position.set(-0.22, 0.01, 0.14);
  group.add(matMesh);

  return enableShadows(group);
}

/** LINKED: Monitor / Laptop -> Projects */
export function buildMonitorPlaceholder() {
  const group = new THREE.Group();
  group.name = 'monitor';
  group.userData = { linkId: 'monitor', baseY: 0 };

  const bodyMat = flatMat(0x272d3d, { roughness: 0.6, metalness: 0.2 });
  const screenMat = flatMat(0x16283a, {
    roughness: 0.35,
    emissive: 0x163852,
    emissiveIntensity: 0.45,
  });

  // Base & neck
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.05, 0.44), bodyMat);
  base.position.set(0, 0.025, -0.1);
  group.add(base);

  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.1), bodyMat);
  neck.position.set(0, 0.25, -0.2);
  group.add(neck);

  // Monitor housing
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.96, 0.08), bodyMat);
  bezel.position.set(0, 0.78, -0.15);
  group.add(bezel);

  // Screen surface (Step 4 replaces its map with live terminal canvas texture)
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.84), screenMat);
  screen.position.set(0, 0.78, -0.105);
  screen.name = 'monitor-screen';
  group.add(screen);

  // Low-poly mechanical keyboard in front
  const kb = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.06, 0.38), flatMat(0x2d3345));
  kb.position.set(-0.08, 0.04, 0.44);
  kb.rotation.x = 0.06;
  group.add(kb);

  // Keycap cluster block
  const keys = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.03, 0.3), flatMat(0x464f68));
  keys.position.set(-0.08, 0.075, 0.44);
  keys.rotation.x = 0.06;
  group.add(keys);

  // Mouse
  const mouse = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.055, 0.25), flatMat(0x363d52));
  mouse.position.set(0.66, 0.035, 0.46);
  group.add(mouse);

  group.position.set(-0.22, 0, -0.22);
  return enableShadows(group);
}

/** LINKED: Notebook + Pen -> Blog (Open 2-page spread for 2048px CanvasTexture) */
export function buildNotebookPlaceholder() {
  const group = new THREE.Group();
  group.name = 'notebook';
  group.userData = { linkId: 'notebook', baseY: 0 };

  // Open hardcover spread
  const cover = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.028, 0.62),
    flatMat(0x8c342b, { roughness: 0.8 }),
  );
  cover.position.set(0, 0.014, 0);
  group.add(cover);

  // Thick paper block
  const pageBlock = new THREE.Mesh(
    new THREE.BoxGeometry(0.78, 0.032, 0.57),
    flatMat(0xebe2cf, { roughness: 0.92 }),
  );
  pageBlock.position.set(0, 0.036, 0);
  group.add(pageBlock);

  // Top printable 2-page spread plane (receives 2048px blog CanvasTexture)
  const pagesPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.78, 0.57),
    flatMat(0xf3ead8, { roughness: 0.9 }),
  );
  pagesPlane.rotation.x = -Math.PI / 2;
  pagesPlane.position.set(0, 0.053, 0);
  pagesPlane.name = 'notebook-pages';
  group.add(pagesPlane);

  // Pen resting neatly beside the right edge of the open spread
  const penBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.016, 0.48, 8),
    flatMat(0x2b3348, { metalness: 0.3, roughness: 0.4 }),
  );
  penBody.rotation.x = Math.PI / 2;
  penBody.rotation.z = 0.14;
  penBody.position.set(0.49, 0.018, 0.02);
  group.add(penBody);

  group.position.set(1.22, 0, 0.46);
  group.rotation.y = -0.22;
  return enableShadows(group);
}

/** LINKED: Phone -> Contact */
export function buildPhonePlaceholder() {
  const group = new THREE.Group();
  group.name = 'phone';
  group.userData = { linkId: 'phone', baseY: 0 };

  // Small angled dock stand
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.22), flatMat(0x2a3040));
  stand.position.set(0, 0.02, 0);
  group.add(stand);

  // Phone body leaning gently back
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.44, 0.03), flatMat(0x1b202e));
  body.position.set(0, 0.23, -0.02);
  body.rotation.x = -0.3;
  group.add(body);

  // Screen surface (receives 2048px lock-screen / contact rows CanvasTexture)
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.2, 0.4),
    flatMat(0x284562, { emissive: 0x1d3b59, emissiveIntensity: 0.45 }),
  );
  screen.position.set(0, 0.232, -0.002);
  screen.rotation.x = -0.3;
  screen.name = 'phone-screen';
  group.add(screen);

  group.position.set(1.82, 0, 0.58);
  group.rotation.y = -0.42;
  return enableShadows(group);
}

/** LINKED: Framed Photo / Badge -> About (front portrait + back bio panel) */
export function buildFramePlaceholder() {
  const group = new THREE.Group();
  group.name = 'frame';
  group.userData = { linkId: 'frame', baseY: 0, baseRotY: -0.28 };

  const frameWood = flatMat(0x8c6244, { roughness: 0.78 });
  const backing = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.68, 0.045), frameWood);
  backing.position.set(0, 0.34, 0);
  backing.rotation.x = -0.16;
  group.add(backing);

  // Front portrait + caption plane
  const frontArt = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.6), flatMat(0xede5d5));
  frontArt.position.set(0, 0.344, 0.025);
  frontArt.rotation.x = -0.16;
  frontArt.name = 'frame-front';
  group.add(frontArt);

  // Back bio card plane (visible when rotated!)
  const backBio = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.6), flatMat(0x332821));
  backBio.position.set(0, 0.336, -0.025);
  backBio.rotation.x = -0.16;
  backBio.rotation.y = Math.PI;
  backBio.name = 'frame-back';
  group.add(backBio);

  // Kickstand behind frame (named so it tucks away when viewing the back bio note)
  const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.38, 0.028), frameWood);
  leg.position.set(0, 0.18, -0.14);
  leg.rotation.x = 0.42;
  leg.name = 'frame-kickstand';
  group.add(leg);

  group.position.set(0.95, 0, -0.66);
  group.rotation.y = -0.28;
  return enableShadows(group);
}

/** LINKED: Small Bookshelf -> Resume (titled section spines + pull-out open book) */
export function buildBookshelfPlaceholder() {
  const group = new THREE.Group();
  group.name = 'bookshelf';
  group.userData = { linkId: 'bookshelf', baseY: 0 };

  const shelfWood = flatMat(0x5b3c28, { roughness: 0.85 });

  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.15, 0.46), shelfWood);
  sideL.position.set(-0.48, 0.575, 0);
  group.add(sideL);

  const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.15, 0.46), shelfWood);
  sideR.position.set(0.48, 0.575, 0);
  group.add(sideR);

  for (const sy of [0.03, 0.58, 1.12]) {
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.06, 0.46), shelfWood);
    board.position.set(0, sy, 0);
    group.add(board);
  }

  const back = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.12, 0.03), flatMat(0x462d1e));
  back.position.set(0, 0.57, -0.215);
  group.add(back);

  // 4 titled resume section books on the bottom shelf
  const sectionSpecs = [
    { id: 'experience', color: 0x8f3f36, w: 0.14, h: 0.44 },
    { id: 'education', color: 0x325d6e, w: 0.14, h: 0.42 },
    { id: 'skills', color: 0xa87832, w: 0.14, h: 0.45 },
    { id: 'projects', color: 0x3e5e41, w: 0.14, h: 0.43 },
  ];

  let bx = -0.34;
  sectionSpecs.forEach((spec, idx) => {
    const bookGroup = new THREE.Group();
    bookGroup.name = `resume-book-${spec.id}`;
    bookGroup.userData = { resumeSection: spec.id, bookIdx: idx, baseZ: 0.02 };

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(spec.w, spec.h, 0.34),
      flatMat(spec.color),
    );
    bookGroup.add(body);

    // Front spine plane for crisp 2048px titled spine CanvasTexture
    const spine = new THREE.Mesh(
      new THREE.PlaneGeometry(spec.w * 0.96, spec.h * 0.96),
      flatMat(spec.color),
    );
    spine.position.set(0, 0, 0.172);
    spine.name = `resume-spine-${spec.id}`;
    bookGroup.add(spine);

    bookGroup.position.set(bx + spec.w / 2, 0.06 + spec.h / 2, 0.02);
    group.add(bookGroup);
    bx += spec.w + 0.03;
  });

  // Top row stacked horizontal books
  const hBook1 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.32), flatMat(0x3b6978));
  hBook1.position.set(-0.15, 0.655, 0.02);
  group.add(hBook1);

  const hBook2 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.08, 0.28), flatMat(0xc79246));
  hBook2.position.set(-0.14, 0.74, 0.02);
  hBook2.rotation.y = 0.12;
  group.add(hBook2);

  // Pull-out open resume book (hidden until a spine is clicked while focused)
  const openBook = new THREE.Group();
  openBook.name = 'resume-open-book';
  openBook.visible = false;

  const openCover = new THREE.Mesh(
    new THREE.BoxGeometry(0.82, 0.56, 0.03),
    flatMat(0x462d1e),
  );
  openBook.add(openCover);

  const openPages = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.52),
    flatMat(0xf5eedc),
  );
  openPages.position.set(0, 0, 0.018);
  openPages.name = 'resume-open-pages';
  openBook.add(openPages);

  openBook.position.set(0, 0.74, 0.56);
  openBook.rotation.set(0, 0, 0);
  group.add(openBook);

  group.position.set(1.92, 0, -0.68);
  group.rotation.y = -0.14;
  return enableShadows(group);
}

/** DECORATION: Articulated Desk Lamp */
export function buildLampPlaceholder() {
  const group = new THREE.Group();
  group.name = 'lamp';

  const metalMat = flatMat(0x2f3647, { metalness: 0.35, roughness: 0.5 });
  const shadeMat = flatMat(0x3a4358, { metalness: 0.25, roughness: 0.55 });
  const bulbMat = flatMat(0xffdca0, {
    emissive: 0xffb85c,
    emissiveIntensity: 0.9,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.07, 8), metalMat);
  base.position.set(0, 0.035, 0);
  group.add(base);

  const arm1 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.85, 6), metalMat);
  arm1.position.set(-0.08, 0.44, -0.04);
  arm1.rotation.z = 0.22;
  group.add(arm1);

  const arm2 = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.72, 6), metalMat);
  arm2.position.set(0.12, 1.04, 0.08);
  arm2.rotation.z = -0.62;
  arm2.rotation.x = 0.25;
  group.add(arm2);

  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.3, 8, 1, false), shadeMat);
  shade.position.set(0.38, 1.14, 0.18);
  shade.rotation.z = -0.45;
  shade.rotation.x = 0.25;
  group.add(shade);

  const bulb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.08, 0), bulbMat);
  bulb.position.set(0.41, 1.04, 0.21);
  bulb.name = 'lamp-bulb';
  group.add(bulb);

  group.position.set(-1.92, 0, -0.58);
  group.rotation.y = 0.28;
  return enableShadows(group);
}

/** DECORATION: Coffee Mug */
export function buildMugPlaceholder() {
  const group = new THREE.Group();
  group.name = 'mug';

  const ceramicMat = flatMat(0xd9cfc1, { roughness: 0.55 });
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.115, 0.26, 8), ceramicMat);
  cup.position.set(0, 0.13, 0);
  group.add(cup);

  const coffee = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.02, 8),
    flatMat(0x2e1a10, { roughness: 0.3 }),
  );
  coffee.position.set(0, 0.252, 0);
  group.add(coffee);

  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 5, 8, Math.PI), ceramicMat);
  handle.position.set(0.12, 0.14, 0);
  handle.rotation.z = -Math.PI / 2;
  group.add(handle);

  group.position.set(-1.32, 0, 0.42);
  group.rotation.y = 0.6;
  return enableShadows(group);
}

/** DECORATION: Potted Plant */
export function buildPlantPlaceholder() {
  const group = new THREE.Group();
  group.name = 'plant';

  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.16, 0.32, 7),
    flatMat(0xa8583b, { roughness: 0.85 }),
  );
  pot.position.set(0, 0.16, 0);
  group.add(pot);

  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.19, 0.03, 7),
    flatMat(0x3a281d),
  );
  soil.position.set(0, 0.31, 0);
  group.add(soil);

  const leafColors = [0x3d704a, 0x4b8558, 0x2f5c3c];
  for (let i = 0; i < 7; i++) {
    const ang = (i / 7) * Math.PI * 2;
    const leaf = new THREE.Mesh(
      new THREE.ConeGeometry(0.09, 0.36 + (i % 2) * 0.1, 5),
      flatMat(leafColors[i % leafColors.length]),
    );
    leaf.position.set(Math.cos(ang) * 0.08, 0.46 + (i % 2) * 0.04, Math.sin(ang) * 0.08);
    leaf.rotation.z = -Math.cos(ang) * 0.45;
    leaf.rotation.x = Math.sin(ang) * 0.45;
    group.add(leaf);
  }

  group.position.set(-2.22, 0, -0.78);
  return enableShadows(group);
}

/** DECORATION: Sleeping Cat */
export function buildCatPlaceholder() {
  const group = new THREE.Group();
  group.name = 'cat';

  const furMat = flatMat(0xb87d52, { roughness: 0.9 });
  const earInnerMat = flatMat(0xd99b9b, { roughness: 0.9 });

  // Curled sleeping body (animated to breathe gently in later steps)
  const body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 1), furMat);
  body.scale.set(1.25, 0.62, 0.98);
  body.position.set(0, 0.16, 0);
  body.name = 'cat-body';
  group.add(body);

  // Tucked head
  const headGroup = new THREE.Group();
  headGroup.name = 'cat-head';
  headGroup.position.set(0.24, 0.22, 0.12);

  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 1), furMat);
  head.scale.set(1.05, 0.9, 0.95);
  headGroup.add(head);

  // Ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.12, 4), furMat);
    ear.position.set(side * 0.075, 0.15, -0.02);
    ear.rotation.z = -side * 0.22;
    headGroup.add(ear);

    const earIn = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.07, 4), earInnerMat);
    earIn.position.set(side * 0.075, 0.145, 0.015);
    earIn.rotation.z = -side * 0.22;
    headGroup.add(earIn);
  }
  group.add(headGroup);

  // Curled tail
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.042, 5, 9, Math.PI * 1.15), furMat);
  tail.rotation.x = Math.PI / 2;
  tail.rotation.z = 0.8;
  tail.position.set(-0.04, 0.055, 0.06);
  group.add(tail);

  group.position.set(-1.92, 0, 0.56);
  group.rotation.y = 0.55;
  return enableShadows(group);
}

/** SEATED POV: Rounded-geometry ergonomic desk chair pulled out slightly behind desk */
export function buildChairPlaceholder() {
  const group = new THREE.Group();
  group.name = 'chair';

  const fabricMat = flatMat(0x2b3346, { roughness: 0.92, metalness: 0.02 });
  const frameMat = flatMat(0x1b202c, { roughness: 0.5, metalness: 0.45 });

  // Seat cushion (floor is at y = -2.18, seat height ~ 1.05 above floor -> y = -1.12)
  const seat = new THREE.Mesh(new RoundedBoxGeometry(1.12, 0.14, 1.04, 4, 0.04), fabricMat);
  seat.position.set(0, 1.02, 0);
  group.add(seat);

  // Curved ergonomic backrest
  const back = new THREE.Mesh(new RoundedBoxGeometry(1.04, 1.24, 0.13, 4, 0.04), fabricMat);
  back.position.set(0, 1.68, 0.48);
  back.rotation.x = 0.1;
  group.add(back);

  // Spine bracket connecting seat & backrest
  const spine = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.72, 0.1, 3, 0.02), frameMat);
  spine.position.set(0, 1.25, 0.52);
  spine.rotation.x = 0.08;
  group.add(spine);

  // Armrests
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new RoundedBoxGeometry(0.07, 0.46, 0.08, 2, 0.015), frameMat);
    post.position.set(side * 0.56, 1.24, 0.08);
    group.add(post);

    const pad = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.06, 0.56, 3, 0.02), fabricMat);
    pad.position.set(side * 0.56, 1.48, 0.06);
    group.add(pad);
  }

  // Pneumatic center cylinder
  const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.86, 12), frameMat);
  cylinder.position.set(0, 0.54, 0);
  group.add(cylinder);

  // 5-star rolling base & casters
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    const leg = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.07, 0.62, 2, 0.02), frameMat);
    leg.position.set(Math.sin(ang) * 0.28, 0.14, Math.cos(ang) * 0.28);
    leg.rotation.y = ang;
    group.add(leg);

    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 10), frameMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(Math.sin(ang) * 0.54, 0.055, Math.cos(ang) * 0.54);
    group.add(wheel);
  }

  group.position.set(-0.18, -2.18, 2.05);
  group.rotation.y = 0.16;
  return enableShadows(group);
}
