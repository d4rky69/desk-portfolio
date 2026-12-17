import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import gsap from 'gsap';
import './style.css';
import { DESK_LINKS, SITE_INFO, LINK_BY_ID } from './links.js';
import './config.js';
import {
  buildBookshelfPlaceholder,
  buildCatPlaceholder,
  buildChairPlaceholder,
  buildFramePlaceholder,
  buildLampPlaceholder,
  buildMonitorPlaceholder,
  buildMugPlaceholder,
  buildNotebookPlaceholder,
  buildPhonePlaceholder,
  buildPlantPlaceholder,
  buildRoomAndDesk,
} from './scene/placeholders.js';
import { createTerminalTexture } from './scene/terminalTexture.js';
import { createPostProcessing } from './scene/postprocessing.js';
import { buildEnvironment } from './scene/environment.js';
import { createLifeController } from './scene/life.js';
import { initAsciiAccents } from './ui/asciiAccents.js';
import { createCameraStateController } from './scene/cameraStates.js';
import { createTerminalOverlay } from './ui/terminalOverlay.js';
import { createDeskAudio } from './audio/ambientAudio.js';
import {
  RESUME_SECTIONS,
  createBookSpineTexture,
  createFrameBackTexture,
  createFrameFrontTexture,
  createNotebookTexture,
  createPhoneTexture,
  createResumePagesTexture,
} from './scene/objectContent.js';
import { applyRealismPass } from './scene/pbrTextures.js';
import { buildRealismClutter } from './scene/clutter.js';
import { tryLoadOptionalModels } from './scene/modelLoader.js';

document.title = `${SITE_INFO.handle} | ${SITE_INFO.domain}`;

const canvas = document.getElementById('scene');

// Renderer with soft shadows + graceful no-WebGL fallback
let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
} catch {
  // No-WebGL fallback: show plain accessible HTML link list clearly
  document.getElementById('ascii-loader')?.classList.add('is-done');
  const fallback = document.createElement('main');
  fallback.style.cssText =
    'position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:#080b14;color:#e6ecf5;padding:24px;text-align:center;';
  fallback.innerHTML = `<h1>${SITE_INFO.handle}</h1><p>${SITE_INFO.bio}</p><div style="display:flex;gap:16px;flex-wrap:wrap;justify-content:center">${DESK_LINKS.map((l) => `<a href="${l.url}" target="_blank" rel="noopener" style="color:#7dd3fc">${l.name} -&gt;</a>`).join('')}</div>`;
  document.body.appendChild(fallback);
  throw new Error('WebGL unavailable — rendered plain HTML fallback');
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// Scene + subtle RoomEnvironment PMREM for believable glossy reflections
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1020);
const pmrem = new THREE.PMREMGenerator(renderer);
const roomEnv = pmrem.fromScene(new RoomEnvironment(), 0.04);
scene.environment = roomEnv.texture;
scene.environmentIntensity = 0.28;

// Isometric-style narrow-FOV PerspectiveCamera
const camera = new THREE.PerspectiveCamera(
  28,
  window.innerWidth / window.innerHeight,
  0.1,
  60,
);

// Desk & room + all placeholder props (layout unchanged)
const deskGroup = new THREE.Group();
const roomAndDesk = buildRoomAndDesk();
const monitor = buildMonitorPlaceholder();
const notebook = buildNotebookPlaceholder();
const phone = buildPhonePlaceholder();
const frame = buildFramePlaceholder();
const bookshelf = buildBookshelfPlaceholder();
const lamp = buildLampPlaceholder();
const mug = buildMugPlaceholder();
const plant = buildPlantPlaceholder();
const cat = buildCatPlaceholder();
const chair = buildChairPlaceholder();

deskGroup.add(
  roomAndDesk,
  monitor,
  notebook,
  phone,
  frame,
  bookshelf,
  lamp,
  mug,
  plant,
  cat,
  chair,
);
scene.add(deskGroup);

// Add floor plane so soft shadows & room depth read cleanly
const floorMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(18, 18),
  new THREE.MeshStandardMaterial({
    color: 0x141928,
    roughness: 0.92,
    metalness: 0.04,
  }),
);
floorMesh.rotation.x = -Math.PI / 2;
floorMesh.position.set(0, -2.18, 0);
floorMesh.receiveShadow = true;
scene.add(floorMesh);

// =========================================================================
// STAGE 1: LIGHTING (Warm Desk Lamp, Cool Monitor Glow, Moonlight Rim)
// =========================================================================

// 1. Raised Hemisphere + ambient fill so walls, floor, and bookshelf have readable blue-violet depth
const hemiLight = new THREE.HemisphereLight(0x6e8ac4, 0x352942, 1.35);
scene.add(hemiLight);

const ambientFill = new THREE.AmbientLight(0x3a4a75, 0.48);
scene.add(ambientFill);

// 2. Warm Desk Lamp SpotLight (#ffb36b) aimed at the desk with soft shadows
const lampBulb = lamp.getObjectByName('lamp-bulb');
if (lampBulb) {
  lampBulb.material = new THREE.MeshStandardMaterial({
    color: 0xffe6ba,
    emissive: 0xffb36b,
    emissiveIntensity: 3.2,
    roughness: 0.2,
    toneMapped: false,
  });
}

// Compute world position of the lamp bulb so the SpotLight sits right inside the shade
lamp.updateMatrixWorld(true);
const bulbWorldPos = new THREE.Vector3();
lampBulb?.getWorldPosition(bulbWorldPos);

const lampSpot = new THREE.SpotLight(0xffb36b, 14.0, 9.0, 0.72, 0.68, 1.5);
lampSpot.position.copy(bulbWorldPos).add(new THREE.Vector3(0.02, 0.04, 0.02));
lampSpot.target.position.set(-0.35, 0.0, 0.25);
lampSpot.castShadow = true;
lampSpot.shadow.mapSize.set(2048, 2048);
lampSpot.shadow.bias = -0.0004;
lampSpot.shadow.normalBias = 0.025;
lampSpot.shadow.radius = 4;
scene.add(lampSpot);
scene.add(lampSpot.target);

// Warm bounce fill under the lamp shade so cat, mug, and plant catch cozy glow
const lampBounce = new THREE.PointLight(0xffb36b, 2.2, 4.2, 1.6);
lampBounce.position.copy(bulbWorldPos).add(new THREE.Vector3(0.05, -0.18, 0.08));
scene.add(lampBounce);

// 3. Emissive Terminal Monitor + Cool Blue Light Spill
const terminal = createTerminalTexture(SITE_INFO.bio);
const monitorScreen = monitor.getObjectByName('monitor-screen');
if (monitorScreen) {
  monitorScreen.material = new THREE.MeshBasicMaterial({
    map: terminal.texture,
    toneMapped: false,
  });
}

// Subtle cool blue fill from monitor (tuned lower with steeper decay so it never overpowers frame/shelf)
const monitorGlow = new THREE.PointLight(0x5cb8ff, 1.55, 2.8, 2.2);
monitorGlow.position.set(-0.22, 0.72, 0.22);
scene.add(monitorGlow);

// Subtle cool screen backlight wash on the back wall behind monitor
const monitorWallGlow = new THREE.PointLight(0x4a9ee8, 0.95, 2.6, 2.2);
monitorWallGlow.position.set(-0.22, 0.85, -0.82);
scene.add(monitorWallGlow);

// 4. Faint Cool Moonlight Rim Light streaming from the left window
const moonRim = new THREE.DirectionalLight(0x88b4ff, 0.95);
moonRim.position.set(-5.8, 4.2, -0.2);
moonRim.target.position.set(0.4, 0.1, 0.1);
moonRim.castShadow = true;
moonRim.shadow.mapSize.set(1024, 1024);
moonRim.shadow.camera.near = 1;
moonRim.shadow.camera.far = 16;
moonRim.shadow.camera.left = -4.5;
moonRim.shadow.camera.right = 4.5;
moonRim.shadow.camera.top = 4.5;
moonRim.shadow.camera.bottom = -4.5;
moonRim.shadow.bias = -0.0005;
moonRim.shadow.normalBias = 0.025;
scene.add(moonRim);
scene.add(moonRim.target);

// Stage 3: Environment (night window, wall posters, fairy lights, floor rug, lamp cone, dust)
const environment = buildEnvironment(scene, roomAndDesk, bulbWorldPos);

// Stage 4: Life (mug ASCII steam, cat breathing/tail twitch, lamp flicker, terminal typing, parallax)
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const life = createLifeController({
  scene,
  mug,
  cat,
  lamp,
  lampSpot,
  lampBounce,
  lampCone: environment.lampCone,
  terminal,
  reducedMotion,
});

// Mouse parallax target (-1..1)
const pointerNorm = { x: 0, y: 0 };
const smoothPointer = { x: 0, y: 0 };
window.addEventListener('pointermove', (e) => {
  pointerNorm.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointerNorm.y = -((e.clientY / window.innerHeight) * 2 - 1);
});

// Stage 5: ASCII Accents (shimmering title, domain subtitle, floating ASCII stars/dust)
const asciiAccents = initAsciiAccents({
  handle: SITE_INFO.handle,
  domain: SITE_INFO.domain,
  reducedMotion,
});

// Part 3: Realism Geometry & PBR Pass (RoundedBoxGeometry, wood/fabric/ceramic PBR, contact shadows)
const maxAniso = renderer.capabilities.getMaxAnisotropy();
let liteMode = false;
applyRealismPass(deskGroup, roomAndDesk, maxAniso);

// Part 5: Realism Clutter & Detail (sticky notes, keycaps, headphones, pen cup, wall clock, corkboard, curtains)
const clutter = buildRealismClutter(scene, monitor);

// Part 6: Auto-load optional CC0 .glb models from /public/models/ if present
const modelController = tryLoadOptionalModels({ chair, cat, plant, mug, lamp });

// Stage 2 & Part 4: Post-processing composer (Bloom, DOF, Chromatic Aberration, Vignette, Grain)
const {
  composer,
  vignette,
  setReadingMode,
  setLiteActive,
  setWorldFocusDistance,
} = createPostProcessing(renderer, scene, camera);

// Part 1: 2048px CanvasTexture Content Inside Desk Objects

// 1a. Notebook open spread (Blog posts)
const notebookContent = createNotebookTexture(maxAniso);
const notebookPagesMesh = notebook.getObjectByName('notebook-pages');
if (notebookPagesMesh) {
  notebookPagesMesh.material = new THREE.MeshStandardMaterial({
    map: notebookContent.texture,
    roughness: 0.9,
    metalness: 0.0,
  });
}

// 1b. Phone lock screen -> unlocked contact rows
const phoneContent = createPhoneTexture(maxAniso);
const phoneScreenMesh = phone.getObjectByName('phone-screen');
if (phoneScreenMesh) {
  phoneScreenMesh.material = new THREE.MeshBasicMaterial({
    map: phoneContent.texture,
    toneMapped: false,
  });
}

// 1c. Framed photo front portrait + back bio panel
const frameFrontContent = createFrameFrontTexture(maxAniso);
const frameBackContent = createFrameBackTexture(maxAniso);
const frameFrontMesh = frame.getObjectByName('frame-front');
const frameBackMesh = frame.getObjectByName('frame-back');
if (frameFrontMesh) {
  frameFrontMesh.material = new THREE.MeshStandardMaterial({
    map: frameFrontContent.texture,
    roughness: 0.65,
  });
}
if (frameBackMesh) {
  frameBackMesh.material = new THREE.MeshStandardMaterial({
    map: frameBackContent.texture,
    roughness: 0.88,
  });
}

// 1d. Bookshelf titled spines + pull-out open resume book
const resumePagesContent = createResumePagesTexture(maxAniso);
const resumeOpenBook = bookshelf.getObjectByName('resume-open-book');
const resumeOpenPagesMesh = bookshelf.getObjectByName('resume-open-pages');
if (resumeOpenPagesMesh) {
  resumeOpenPagesMesh.material = new THREE.MeshStandardMaterial({
    map: resumePagesContent.texture,
    roughness: 0.9,
  });
}
const resumeBookGroups = [];
for (const sec of RESUME_SECTIONS) {
  const spineMesh = bookshelf.getObjectByName(`resume-spine-${sec.id}`);
  const bookGroup = bookshelf.getObjectByName(`resume-book-${sec.id}`);
  if (spineMesh) {
    spineMesh.material = new THREE.MeshStandardMaterial({
      map: createBookSpineTexture(sec.title, sec.color, maxAniso),
      roughness: 0.78,
    });
  }
  if (bookGroup) resumeBookGroups.push(bookGroup);
}

let frameFlipped = false;
let activeResumeSectionId = null;

function setFrameFlipped(flipped) {
  frameFlipped = flipped;
  const baseY = frame.userData.baseRotY ?? -0.28;
  const kickstand = frame.getObjectByName('frame-kickstand');
  if (kickstand) kickstand.visible = !flipped;
  gsap.to(frame.rotation, {
    y: flipped ? baseY + Math.PI : baseY,
    duration: reducedMotion ? 0 : 0.75,
    ease: 'power2.inOut',
  });
}

function openResumeSection(sectionId) {
  const sec = RESUME_SECTIONS.find((s) => s.id === sectionId);
  if (!sec || !resumeOpenBook) return;
  activeResumeSectionId = sectionId;
  const pageInfo = resumePagesContent.renderSection(sec, 0);

  for (const bg of resumeBookGroups) {
    const isSel = bg.userData.resumeSection === sectionId;
    gsap.to(bg.position, {
      z: isSel ? bg.userData.baseZ + 0.12 : bg.userData.baseZ,
      duration: reducedMotion ? 0 : 0.35,
      ease: 'power2.out',
    });
  }

  resumeOpenBook.visible = true;
  resumeOpenBook.scale.set(1, 1, 1);
  // Fit camera dynamically to the opened 2-page book so BOTH pages fit cleanly in any viewport!
  cameraStates.refocusSubTarget(resumeOpenBook);

  if (focusExtraBtn) {
    if (pageInfo.total > 1) {
      focusExtraBtn.classList.remove('is-hidden');
      focusExtraBtn.textContent = `page ${pageInfo.page}/${pageInfo.total} ->`;
    } else {
      focusExtraBtn.classList.add('is-hidden');
    }
  }
}

function closeResumeBook() {
  activeResumeSectionId = null;
  if (resumeOpenBook) resumeOpenBook.visible = false;
  for (const bg of resumeBookGroups) {
    gsap.to(bg.position, {
      z: bg.userData.baseZ,
      duration: reducedMotion ? 0 : 0.3,
    });
  }
}

// Section 1: GSAP Camera States (OVERVIEW, FOCUS, SCREEN)
const linkedObjects = { monitor, notebook, phone, frame, bookshelf };
const linkedList = Object.values(linkedObjects);

const backBtn = document.getElementById('back-btn');
const asciiHeader = document.getElementById('ascii-header');
const asciiStars = document.getElementById('ascii-stars');
const focusCard = document.getElementById('focus-card');
const focusTitle = document.getElementById('focus-title');
const focusSub = document.getElementById('focus-sub');
const focusExtraBtn = document.getElementById('focus-action-extra');
const focusOpen = document.getElementById('focus-open');
const focusBack = document.getElementById('focus-back');

let terminalOverlay = null;
let phoneUnlockTimer = null;

const FOCUS_HINTS = {
  notebook: 'click a post on the page',
  phone: 'tap a contact row on screen',
  frame: 'flip to read bio on back',
  bookshelf: 'click any titled spine',
};

const seatToggleBtn = document.getElementById('seat-toggle');
const edgeHotspotEl = document.getElementById('edge-hotspot');
let prevRainBeforeLookLeft = null;

const cameraStates = createCameraStateController({
  camera,
  vignette,
  linkedObjects,
  monitor,
  reducedMotion,
  onSeatedHotspot(dir) {
    if (!edgeHotspotEl) return;
    edgeHotspotEl.classList.remove('pos-left', 'pos-right', 'pos-down');
    if (!dir) {
      edgeHotspotEl.classList.add('is-hidden');
      if (prevRainBeforeLookLeft !== null) {
        environment.windowSky.setRainMode(prevRainBeforeLookLeft);
        deskAudio.setRainMode(prevRainBeforeLookLeft);
        prevRainBeforeLookLeft = null;
      }
      return;
    }
    if (dir === 'left') {
      edgeHotspotEl.textContent = '<- look · window (rain)';
      edgeHotspotEl.classList.add('pos-left');
      if (prevRainBeforeLookLeft === null) {
        prevRainBeforeLookLeft = environment.windowSky.getRainMode();
        environment.windowSky.setRainMode('heavy');
        deskAudio.setRainMode('heavy');
      }
    } else if (dir === 'right') {
      edgeHotspotEl.textContent = 'look · shelf & radio ->';
      edgeHotspotEl.classList.add('pos-right');
    } else if (dir === 'down') {
      edgeHotspotEl.textContent = 'look down · notebook & phone';
      edgeHotspotEl.classList.add('pos-down');
    }
    edgeHotspotEl.classList.remove('is-hidden');
  },
  onStateChange({ state, focusedId, arrived }) {
    const inSubState = state !== 'OVERVIEW';
    backBtn?.classList.toggle('is-hidden', !inSubState);
    if (backBtn) {
      backBtn.innerHTML =
        state === 'SEATED'
          ? '&lt;- stand up <span class="key-hint">[esc]</span>'
          : '&lt;- back <span class="key-hint">[esc]</span>';
    }
    if (seatToggleBtn) {
      seatToggleBtn.textContent = state === 'SEATED' ? 'stand up' : 'sit down';
    }
    asciiHeader?.classList.toggle('is-dimmed', state !== 'OVERVIEW');
    asciiStars?.classList.toggle('is-dimmed', state === 'SCREEN');

    if (phoneUnlockTimer) {
      window.clearTimeout(phoneUnlockTimer);
      phoneUnlockTimer = null;
    }

    if (state === 'SCREEN' && arrived) {
      terminalOverlay?.show();
    } else {
      terminalOverlay?.hide();
    }

    // Fix 1: Completely disable DOF, chromatic aberration & film grain while reading focused content
    setReadingMode(state === 'FOCUS' || state === 'SCREEN');

    if (state !== 'FOCUS') {
      phoneContent.setUnlocked(false);
      notebookContent.setHovered(-1);
      if (frameFlipped) setFrameFlipped(false);
      if (activeResumeSectionId) closeResumeBook();
    }

    if (state === 'FOCUS' && focusedId && arrived) {
      const info = LINK_BY_ID[focusedId];
      if (info && focusCard) {
        focusTitle.textContent = info.name;
        focusSub.textContent = `· ${FOCUS_HINTS[focusedId] || ''}`;
        focusOpen.href = info.url;
        if (focusExtraBtn) {
          focusExtraBtn.classList.toggle('is-hidden', focusedId !== 'frame');
          focusExtraBtn.textContent = frameFlipped ? 'show photo ->' : 'flip frame ->';
        }
        focusCard.classList.remove('is-hidden');
      }

      if (focusedId === 'phone') {
        phoneContent.refreshClock();
        phoneUnlockTimer = window.setTimeout(() => {
          phoneContent.setUnlocked(true);
        }, reducedMotion ? 0 : 450);
      }
    } else {
      focusCard?.classList.add('is-hidden');
    }
  },
});

seatToggleBtn?.addEventListener('click', () => {
  markInteracted();
  deskAudio.playChairCreak();
  if (cameraStates.getState() === 'SEATED') {
    cameraStates.goOverview();
  } else {
    cameraStates.goSeated();
  }
});

// Subtle keyboard click audio while typing in the terminal
document.getElementById('term-input')?.addEventListener('keydown', () => {
  deskAudio.playKeyClick();
});

// Part 6: Lite mode toggle + rolling FPS auto-quality monitor
const liteToggleBtn = document.getElementById('lite-toggle');

function setLiteMode(enabled, reason = '') {
  liteMode = enabled;
  if (liteToggleBtn) {
    liteToggleBtn.textContent = `lite: ${enabled ? 'on' : 'off'}`;
    liteToggleBtn.setAttribute('aria-pressed', String(enabled));
  }
  setLiteActive(enabled);
  renderer.setPixelRatio(enabled ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
  if (reason) showToast(reason);
}

liteToggleBtn?.addEventListener('click', () => {
  setLiteMode(!liteMode, !liteMode ? 'lite mode: on (max fps)' : 'lite mode: off');
});

focusExtraBtn?.addEventListener('click', () => {
  const fid = cameraStates.getFocusedId();
  if (fid === 'frame') {
    setFrameFlipped(!frameFlipped);
    if (focusExtraBtn) {
      focusExtraBtn.textContent = frameFlipped ? 'show photo ->' : 'flip frame ->';
    }
  } else if (fid === 'bookshelf' && activeResumeSectionId) {
    const info = resumePagesContent.nextPage();
    if (focusExtraBtn) {
      focusExtraBtn.textContent = `page ${info.page}/${info.total} ->`;
    }
  }
});

terminalOverlay = createTerminalOverlay({
  monitor,
  camera,
  reducedMotion,
  onExit: () => cameraStates.goOverview(),
});

backBtn?.addEventListener('click', () => cameraStates.goBack());
focusBack?.addEventListener('click', () => cameraStates.goBack());

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && cameraStates.getState() !== 'OVERVIEW') {
    cameraStates.goBack();
  }
});

// Section 3: Scene Interactions (Hover lift/glow/labels, Lamp, Cat, Mug, Window, Fairy, Radio)
const deskAudio = createDeskAudio();
const clockLabel = document.getElementById('clock-label');
const soundToggleBtn = document.getElementById('sound-toggle');
const statusToast = document.getElementById('status-toast');
const hoverLabelEl = document.getElementById('hover-label');

let toastTimer = null;
function showToast(msg) {
  if (!statusToast) return;
  statusToast.textContent = msg;
  statusToast.classList.remove('is-hidden');
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    statusToast.classList.add('is-hidden');
  }, 2200);
}

function updateClockLabel() {
  if (!clockLabel) return;
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const h = now.getHours();
  const phase =
    h >= 5 && h < 8 ? 'dawn' : h >= 8 && h < 17 ? 'day' : h >= 17 && h < 21 ? 'evening' : 'night';
  clockLabel.textContent = `${hh}:${mm} · ${phase}`;
}
updateClockLabel();
window.setInterval(updateClockLabel, 15000);

function toggleSound() {
  const on = deskAudio.toggle();
  if (soundToggleBtn) {
    soundToggleBtn.textContent = `sound: ${on ? 'on' : 'off'}`;
    soundToggleBtn.setAttribute('aria-pressed', String(on));
  }
  environment.setRadioActive(on);
  showToast(on ? 'radio: lo-fi & rain on' : 'radio: off');
}
soundToggleBtn?.addEventListener('click', toggleSound);

// Tag decorative interactive props
lamp.userData.interactId = 'lamp';
cat.userData.interactId = 'cat';
mug.userData.interactId = 'mug';
const windowGlassObj = roomAndDesk.getObjectByName('window-glass');
if (windowGlassObj) windowGlassObj.userData.interactId = 'window';

const interactiveProps = [
  ...linkedList,
  lamp,
  cat,
  mug,
  environment.radioGroup,
  environment.fairyGroup,
  ...(windowGlassObj ? [windowGlassObj] : []),
];

const INTERACT_LABELS = {
  lamp: 'toggle lamp',
  cat: 'pet cat',
  mug: 'swirl steam',
  window: 'rain: light / heavy / off',
  fairy: 'cycle fairy lights',
  radio: 'toggle radio',
};

const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
let hoveredKey = null;
let hoveredObj = null;

function findInteractiveTarget(object) {
  let curr = object;
  while (curr) {
    if (curr.userData?.linkId) {
      return { type: 'link', id: curr.userData.linkId, root: curr };
    }
    if (curr.userData?.interactId) {
      return { type: 'prop', id: curr.userData.interactId, root: curr };
    }
    curr = curr.parent;
  }
  return null;
}

function setLinkedHoverVisual(root, active) {
  if (!root) return;
  const baseY = root.userData?.baseY ?? 0;
  gsap.to(root.position, {
    y: active ? baseY + 0.055 : baseY,
    duration: reducedMotion ? 0 : 0.24,
    ease: 'power2.out',
  });
  root.traverse((child) => {
    if (child.isMesh && child.material && child.material.emissive && child.name !== 'monitor-screen') {
      if (child.userData.origEmissive === undefined) {
        child.userData.origEmissive = child.material.emissive.getHex();
        child.userData.origEmissiveInt = child.material.emissiveIntensity ?? 0;
      }
      child.material.emissive.setHex(active ? 0x3a6a9c : child.userData.origEmissive);
      child.material.emissiveIntensity = active ? 0.55 : child.userData.origEmissiveInt;
    }
  });
}

function positionHoverLabel(root, text) {
  if (!hoverLabelEl || !root) return;
  const box = new THREE.Box3().setFromObject(root);
  const anchor = new THREE.Vector3(
    (box.min.x + box.max.x) * 0.5,
    box.max.y + 0.12,
    (box.min.z + box.max.z) * 0.5,
  );
  anchor.project(camera);
  const x = (anchor.x * 0.5 + 0.5) * window.innerWidth;
  const y = (-anchor.y * 0.5 + 0.5) * window.innerHeight;
  hoverLabelEl.textContent = text;
  hoverLabelEl.style.left = `${Math.round(x)}px`;
  hoverLabelEl.style.top = `${Math.round(y)}px`;
  hoverLabelEl.classList.remove('is-hidden');
}

function clearHover() {
  if (hoveredObj && hoveredObj.type === 'link') {
    setLinkedHoverVisual(hoveredObj.root, false);
  }
  if (hoveredKey === 'prop:cat') {
    life.setCatAlert(false);
  }
  hoveredKey = null;
  hoveredObj = null;
  canvas.style.cursor = 'default';
  hoverLabelEl?.classList.add('is-hidden');
}

canvas.addEventListener('pointermove', (e) => {
  const rect = canvas.getBoundingClientRect();
  pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

  // In FOCUS state: hover interactive UV regions on notebook, phone, or bookshelf spines
  if (cameraStates.getState() === 'FOCUS' && !cameraStates.isTransitioning()) {
    const fid = cameraStates.getFocusedId();
    raycaster.setFromCamera(pointerNDC, camera);
    if (fid === 'notebook' && notebookPagesMesh) {
      const hits = raycaster.intersectObject(notebookPagesMesh, false);
      const hb = hits.length > 0 && hits[0].uv ? notebookContent.hitTest(hits[0].uv) : null;
      notebookContent.setHovered(hb ? hb.index : -1);
      canvas.style.cursor = hb ? 'pointer' : 'default';
    } else if (fid === 'phone' && phoneScreenMesh) {
      const hits = raycaster.intersectObject(phoneScreenMesh, false);
      const hb = hits.length > 0 && hits[0].uv ? phoneContent.hitTest(hits[0].uv) : null;
      phoneContent.setHovered(hb ? hb.index : -1);
      canvas.style.cursor = hb ? 'pointer' : 'default';
    } else if (fid === 'bookshelf') {
      const hits = raycaster.intersectObjects(resumeBookGroups, true);
      canvas.style.cursor = hits.length > 0 ? 'pointer' : 'default';
    } else if (fid === 'frame') {
      const hits = raycaster.intersectObject(frame, true);
      canvas.style.cursor = hits.length > 0 ? 'pointer' : 'default';
    }
    return;
  }

  if (
    (cameraStates.getState() !== 'OVERVIEW' && cameraStates.getState() !== 'SEATED') ||
    cameraStates.isTransitioning()
  ) {
    if (hoveredKey) clearHover();
    return;
  }

  raycaster.setFromCamera(pointerNDC, camera);

  // In FOCUS state: allow clicking notebook post lines, phone rows, frame flip, or resume book spines
  if (cameraStates.getState() === 'FOCUS') {
    const fid = cameraStates.getFocusedId();
    if (fid === 'notebook' && notebookPagesMesh) {
      const nbHits = raycaster.intersectObject(notebookPagesMesh, false);
      if (nbHits.length > 0 && nbHits[0].uv) {
        const hb = notebookContent.hitTest(nbHits[0].uv);
        if (hb) {
          showToast(`opening: ${hb.post.title}`);
          window.open(hb.post.url, '_blank', 'noopener,noreferrer');
          return;
        }
        return; // clicked on notebook margin, stay focused
      }
    } else if (fid === 'phone' && phoneScreenMesh) {
      const phHits = raycaster.intersectObject(phoneScreenMesh, false);
      if (phHits.length > 0 && phHits[0].uv) {
        const hb = phoneContent.hitTest(phHits[0].uv);
        if (hb) {
          showToast(`contact: ${hb.row.label}`);
          window.open(hb.row.url, '_blank', 'noopener,noreferrer');
          return;
        }
        phoneContent.setUnlocked(true);
        return;
      }
    } else if (fid === 'frame') {
      const frHits = raycaster.intersectObject(frame, true);
      if (frHits.length > 0) {
        setFrameFlipped(!frameFlipped);
        if (focusExtraBtn) {
          focusExtraBtn.textContent = frameFlipped ? 'show photo ->' : 'flip frame ->';
        }
        return;
      }
    } else if (fid === 'bookshelf') {
      const bkHits = raycaster.intersectObjects(resumeBookGroups, true);
      if (bkHits.length > 0) {
        let curr = bkHits[0].object;
        while (curr && !curr.userData?.resumeSection) curr = curr.parent;
        if (curr?.userData?.resumeSection) {
          openResumeSection(curr.userData.resumeSection);
          showToast(`resume: ${curr.userData.resumeSection}`);
          return;
        }
      }
      if (resumeOpenBook && resumeOpenBook.visible) {
        const openHits = raycaster.intersectObject(resumeOpenBook, true);
        if (openHits.length > 0) return;
      }
    }
    // Clicked empty space in FOCUS -> return to OVERVIEW
    cameraStates.goOverview();
    return;
  }

  const hits = raycaster.intersectObjects(interactiveProps, true);
  const hit = hits.length > 0 ? findInteractiveTarget(hits[0].object) : null;
  const nextKey = hit ? `${hit.type}:${hit.id}` : null;

  if (nextKey !== hoveredKey) {
    if (hoveredObj && hoveredObj.type === 'link') {
      setLinkedHoverVisual(hoveredObj.root, false);
    }
    if (hoveredKey === 'prop:cat') {
      life.setCatAlert(false);
    }

    hoveredKey = nextKey;
    hoveredObj = hit;

    if (hit) {
      canvas.style.cursor = 'pointer';
      if (hit.type === 'link') {
        setLinkedHoverVisual(hit.root, true);
        positionHoverLabel(hit.root, LINK_BY_ID[hit.id].hoverLabel);
      } else {
        if (hit.id === 'cat') life.setCatAlert(true);
        positionHoverLabel(hit.root, INTERACT_LABELS[hit.id] || hit.id);
      }
    } else {
      canvas.style.cursor = 'default';
      hoverLabelEl?.classList.add('is-hidden');
    }
  } else if (hit) {
    const labelText =
      hit.type === 'link'
        ? LINK_BY_ID[hit.id].hoverLabel
        : INTERACT_LABELS[hit.id] || hit.id;
    positionHoverLabel(hit.root, labelText);
  }
});

canvas.addEventListener('pointerleave', clearHover);

canvas.addEventListener('click', (e) => {
  if (cameraStates.isTransitioning()) return;
  const rect = canvas.getBoundingClientRect();
  pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(pointerNDC, camera);

  // In FOCUS state: allow clicking notebook post lines, phone rows, frame flip, or resume book spines
  if (cameraStates.getState() === 'FOCUS') {
    const fid = cameraStates.getFocusedId();
    if (fid === 'notebook' && notebookPagesMesh) {
      const nbHits = raycaster.intersectObject(notebookPagesMesh, false);
      if (nbHits.length > 0 && nbHits[0].uv) {
        const hb = notebookContent.hitTest(nbHits[0].uv);
        if (hb) {
          showToast(`opening: ${hb.post.title}`);
          window.open(hb.post.url, '_blank', 'noopener,noreferrer');
          return;
        }
        return; // clicked on notebook margin, stay focused
      }
    } else if (fid === 'phone' && phoneScreenMesh) {
      const phHits = raycaster.intersectObject(phoneScreenMesh, false);
      if (phHits.length > 0 && phHits[0].uv) {
        const hb = phoneContent.hitTest(phHits[0].uv);
        if (hb) {
          showToast(`contact: ${hb.row.label}`);
          window.open(hb.row.url, '_blank', 'noopener,noreferrer');
          return;
        }
        phoneContent.setUnlocked(true);
        return;
      }
    } else if (fid === 'frame') {
      const frHits = raycaster.intersectObject(frame, true);
      if (frHits.length > 0) {
        setFrameFlipped(!frameFlipped);
        if (focusExtraBtn) {
          focusExtraBtn.textContent = frameFlipped ? 'show photo ->' : 'flip frame ->';
        }
        return;
      }
    } else if (fid === 'bookshelf') {
      const bkHits = raycaster.intersectObjects(resumeBookGroups, true);
      if (bkHits.length > 0) {
        let curr = bkHits[0].object;
        while (curr && !curr.userData?.resumeSection) curr = curr.parent;
        if (curr?.userData?.resumeSection) {
          openResumeSection(curr.userData.resumeSection);
          showToast(`resume: ${curr.userData.resumeSection}`);
          return;
        }
      }
      if (resumeOpenBook && resumeOpenBook.visible) {
        const openHits = raycaster.intersectObject(resumeOpenBook, true);
        if (openHits.length > 0) return;
      }
    }
    // Clicked empty space in FOCUS -> return to OVERVIEW
    cameraStates.goOverview();
    return;
  }

  const hits = raycaster.intersectObjects(interactiveProps, true);
  const hit = hits.length > 0 ? findInteractiveTarget(hits[0].object) : null;

  if (hit && hit.type === 'link') {
    markInteracted();
    clearHover();
    if (hit.id === 'monitor') {
      cameraStates.goScreen();
    } else {
      cameraStates.goFocus(hit.id);
    }
  } else if (
    hit &&
    hit.type === 'prop' &&
    (cameraStates.getState() === 'OVERVIEW' || cameraStates.getState() === 'SEATED')
  ) {
    markInteracted();
    switch (hit.id) {
      case 'lamp': {
        const nextOn = !life.isLampOn();
        life.setLampOn(nextOn);
        showToast(nextOn ? 'lamp: on' : 'lamp: off');
        break;
      }
      case 'cat':
        life.triggerCatStretch(clock.elapsedTime);
        deskAudio.playCatPurr();
        showToast('cat: purrr... z z z');
        break;
      case 'mug':
        life.triggerMugSwirl();
        showToast('coffee: still warm');
        break;
      case 'window': {
        const mode = environment.cycleRainMode();
        deskAudio.setRainMode(mode);
        showToast(`rain: ${mode}`);
        break;
      }
      case 'fairy': {
        const pattern = environment.cycleFairyPattern();
        showToast(`fairy lights: ${pattern}`);
        break;
      }
      case 'radio':
        toggleSound();
        break;
    }
  } else if (cameraStates.getState() === 'FOCUS') {
    cameraStates.goOverview();
  }
});

// Section 4: Polish — ASCII preloader, hint line, accessible links, keyboard Tab/Enter nav, privacy modal
const loaderEl = document.getElementById('ascii-loader');
const loaderTextEl = document.getElementById('ascii-loader-text');
const hintLine = document.getElementById('hint-line');
const kbdRingEl = document.getElementById('kbd-focus-ring');
const a11yListEl = document.getElementById('a11y-links-list');
const footerCopyEl = document.getElementById('footer-copy');
const privacyBtn = document.getElementById('privacy-btn');
const privacyDialog = document.getElementById('privacy-dialog');
const privacyClose = document.getElementById('privacy-close');

if (footerCopyEl) {
  footerCopyEl.textContent = `© ${SITE_INFO.year} ${SITE_INFO.copyrightName}`;
}

privacyBtn?.addEventListener('click', () => privacyDialog?.showModal());
privacyClose?.addEventListener('click', () => privacyDialog?.close());

let interacted = false;
function markInteracted() {
  if (interacted) return;
  interacted = true;
  hintLine?.classList.add('is-hidden');
}

// Populate plain HTML accessible link list (Tab-focusable + screen-reader & no-WebGL friendly)
if (a11yListEl) {
  for (const item of DESK_LINKS) {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = item.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = `${item.name} (${item.slug})`;
    li.appendChild(a);
    a11yListEl.appendChild(li);
  }
}

// Keyboard Tab cycling across the 5 3D linked objects in OVERVIEW state
const kbdOrder = ['monitor', 'notebook', 'phone', 'frame', 'bookshelf'];
let kbdIndex = -1;

function syncKbdFocusVisual() {
  if (kbdIndex < 0 || cameraStates.getState() !== 'OVERVIEW') {
    kbdRingEl?.classList.add('is-hidden');
    return;
  }
  const id = kbdOrder[kbdIndex];
  const root = linkedObjects[id];
  if (!root || !kbdRingEl) return;
  const box = new THREE.Box3().setFromObject(root);
  const center = box.getCenter(new THREE.Vector3());
  center.project(camera);
  const x = (center.x * 0.5 + 0.5) * window.innerWidth;
  const y = (-center.y * 0.5 + 0.5) * window.innerHeight;
  kbdRingEl.style.left = `${Math.round(x)}px`;
  kbdRingEl.style.top = `${Math.round(y)}px`;
  kbdRingEl.classList.remove('is-hidden');
  positionHoverLabel(root, LINK_BY_ID[id].hoverLabel);
}

window.addEventListener('keydown', (e) => {
  if (cameraStates.getState() === 'OVERVIEW' && !privacyDialog?.open) {
    if (e.key === 'Tab') {
      e.preventDefault();
      markInteracted();
      if (kbdIndex >= 0) setLinkedHoverVisual(linkedObjects[kbdOrder[kbdIndex]], false);
      kbdIndex = e.shiftKey
        ? (kbdIndex - 1 + kbdOrder.length) % kbdOrder.length
        : (kbdIndex + 1) % kbdOrder.length;
      setLinkedHoverVisual(linkedObjects[kbdOrder[kbdIndex]], true);
      syncKbdFocusVisual();
    } else if (e.key === 'Enter' && kbdIndex >= 0) {
      e.preventDefault();
      const id = kbdOrder[kbdIndex];
      setLinkedHoverVisual(linkedObjects[id], false);
      kbdIndex = -1;
      kbdRingEl?.classList.add('is-hidden');
      hoverLabelEl?.classList.add('is-hidden');
      if (id === 'monitor') cameraStates.goScreen();
      else cameraStates.goFocus(id);
    }
  }
});

// Tiny ASCII loading bar on first load
function runPreloader() {
  if (!loaderEl || !loaderTextEl) return;
  const frames = [
    'booting desk [##........] 20%',
    'booting desk [#####.....] 50%',
    'booting desk [########..] 80%',
    'booting desk [##########] 100%',
  ];
  if (reducedMotion) {
    loaderTextEl.textContent = frames[3];
    loaderEl.classList.add('is-done');
    return;
  }
  let idx = 0;
  const step = () => {
    loaderTextEl.textContent = frames[idx];
    idx++;
    if (idx < frames.length) {
      window.setTimeout(step, 95);
    } else {
      window.setTimeout(() => loaderEl.classList.add('is-done'), 160);
    }
  };
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(step);
  } else {
    step();
  }
}
runPreloader();

// Resize handler
window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
  cameraStates.updateOverviewFraming();
  if (terminalOverlay.isVisible()) {
    terminalOverlay.syncProjection();
  }
});

// Render loop with per-frame center raycast DOF focus + rolling FPS auto-quality detection
const clock = new THREE.Clock();
const centerRaycaster = new THREE.Raycaster();
const centerNdc = new THREE.Vector2(0, 0);
let fpsFrames = 0;
let fpsAccum = 0;
let autoDowngraded = false;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  const elapsed = clock.elapsedTime;

  environment.update(elapsed, dt);
  life.update(elapsed, dt);
  modelController.update(dt);
  clutter.update(elapsed, reducedMotion);
  asciiAccents.update(elapsed);

  smoothPointer.x += (pointerNorm.x - smoothPointer.x) * 0.045;
  smoothPointer.y += (pointerNorm.y - smoothPointer.y) * 0.045;
  cameraStates.updateCameraMotion(smoothPointer, elapsed);

  // Per-frame screen-center raycast to nearest surface point for DOF in OVERVIEW/SEATED
  if (!liteMode && (cameraStates.getState() === 'OVERVIEW' || cameraStates.getState() === 'SEATED')) {
    centerRaycaster.setFromCamera(centerNdc, camera);
    const centerHits = centerRaycaster.intersectObjects(linkedList, true);
    if (centerHits.length > 0) {
      setWorldFocusDistance(centerHits[0].distance);
    }
  }

  if (liteMode) {
    renderer.render(scene, camera);
  } else {
    composer.render();
  }

  // Auto-detect sustained low FPS (< 36fps over 3s) and step down DOF/pixelRatio
  if (!liteMode && !autoDowngraded && elapsed > 4) {
    fpsFrames++;
    fpsAccum += dt;
    if (fpsAccum >= 3.0) {
      const avgFps = fpsFrames / fpsAccum;
      if (avgFps < 36) {
        autoDowngraded = true;
        setLiteActive(true);
        renderer.setPixelRatio(1);
        renderer.setSize(window.innerWidth, window.innerHeight);
        composer.setSize(window.innerWidth, window.innerHeight);
      }
      fpsFrames = 0;
      fpsAccum = 0;
    }
  }
}
animate();
