import * as THREE from 'three';
import gsap from 'gsap';

function createAsciiGlyphTexture(glyph, color = '#f5e6d3') {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 64, 64);
  ctx.font = '600 42px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(glyph, 32, 34);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Adds living micro-animations & interactive reactions to the cozy desk:
 * - Rising "~ ' ." ASCII steam sprites over the coffee mug (swirls on click)
 * - Slow cat breathing + tail twitch + stretch & "z z z" on click + head lift on hover
 * - Very subtle warm lamp flicker + smooth on/off toggle
 * - Live terminal typing loop + blinking cursor
 */
export function createLifeController({
  scene,
  mug,
  cat,
  lamp,
  lampSpot,
  lampBounce,
  lampCone,
  terminal,
  reducedMotion,
}) {
  // 1. Mug Steam ("~", "'", ".") ASCII Sprites
  const steamGroup = new THREE.Group();
  steamGroup.name = 'mug-steam';
  mug.updateMatrixWorld(true);
  const mugPos = new THREE.Vector3();
  mug.getWorldPosition(mugPos);

  const glyphs = ['~', "'", '.'];
  const glyphTextures = glyphs.map((g) => createAsciiGlyphTexture(g, '#f8ead8'));
  const steamParticles = [];

  for (let i = 0; i < 9; i++) {
    const mat = new THREE.SpriteMaterial({
      map: glyphTextures[i % glyphTextures.length],
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(0.14, 0.14, 1);
    steamGroup.add(sprite);
    steamParticles.push({
      sprite,
      mat,
      offset: i / 9,
      driftPhase: i * 1.4,
      xJitter: ((i % 3) - 1) * 0.035,
    });
  }
  scene.add(steamGroup);

  // 2. Cat "z z z" ASCII Sprites (spawned when cat is clicked)
  const zTex = createAsciiGlyphTexture('z', '#fde68a');
  const zSprites = [];
  cat.updateMatrixWorld(true);
  const catPos = new THREE.Vector3();
  cat.getWorldPosition(catPos);

  for (let i = 0; i < 3; i++) {
    const mat = new THREE.SpriteMaterial({
      map: zTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(0.11, 0.11, 1);
    scene.add(sp);
    zSprites.push({ sp, mat, delay: i * 0.25 });
  }

  // Cat parts
  const catBody = cat.getObjectByName('cat-body');
  const catHead = cat.getObjectByName('cat-head');
  const catTail = cat.children.find(
    (c) => c.isMesh && c.geometry?.type === 'TorusGeometry',
  );

  const lampBulb = lamp.getObjectByName('lamp-bulb');
  const baseLampSpot = lampSpot.intensity;
  const baseLampBounce = lampBounce.intensity;
  const baseConeOpacity = lampCone.material.uniforms.uOpacity.value;
  const lampState = { factor: 1.0, on: true };

  // Interactive reaction states
  const mugState = { swirl: 0 };
  const catState = { stretch: 0, headLift: 0 };
  let zAnimActive = false;
  let zAnimStart = 0;

  // 3. Terminal typing state
  const charsPerSec = 14;
  const holdSeconds = 5.5;
  const typeDuration = terminal.fullChars / charsPerSec;
  const cycleDuration = typeDuration + holdSeconds;
  let termTime = typeDuration - 0.5;

  function setLampOn(on) {
    lampState.on = on;
    gsap.killTweensOf(lampState);
    gsap.to(lampState, {
      factor: on ? 1.0 : 0.0,
      duration: reducedMotion ? 0 : 0.55,
      ease: 'power2.inOut',
    });
    if (lampBulb?.material) {
      gsap.to(lampBulb.material, {
        emissiveIntensity: on ? 3.2 : 0.05,
        duration: reducedMotion ? 0 : 0.45,
      });
    }
  }

  function triggerMugSwirl() {
    gsap.killTweensOf(mugState);
    mugState.swirl = 1.0;
    gsap.to(mugState, {
      swirl: 0,
      duration: 3.4,
      ease: 'power2.out',
    });
  }

  function setCatAlert(alert) {
    gsap.killTweensOf(catState, 'headLift');
    gsap.to(catState, {
      headLift: alert ? 1.0 : 0.0,
      duration: reducedMotion ? 0 : 0.4,
      ease: 'power2.out',
    });
  }

  function triggerCatStretch(elapsedNow) {
    gsap.killTweensOf(catState, 'stretch');
    gsap
      .timeline()
      .to(catState, { stretch: 1.0, duration: 0.45, ease: 'power2.out' })
      .to(catState, { stretch: 0.0, duration: 0.85, ease: 'power2.inOut', delay: 0.35 });

    zAnimActive = true;
    zAnimStart = elapsedNow;
  }

  function update(elapsed, dt) {
    // 1. Update mug steam (swirls harder when clicked!)
    const swirlBoost = mugState.swirl;
    for (const p of steamParticles) {
      const speed = 0.24 + swirlBoost * 0.35;
      const progress = reducedMotion
        ? p.offset
        : (elapsed * speed + p.offset) % 1.0;
      const y = mugPos.y + 0.28 + progress * (0.62 + swirlBoost * 0.32);
      const amp = 0.045 + swirlBoost * 0.095;
      const swayX = Math.sin(elapsed * (1.6 + swirlBoost * 3.8) + p.driftPhase) * amp * progress;
      const swayZ = Math.cos(elapsed * (1.3 + swirlBoost * 3.5) + p.driftPhase) * amp * 0.7 * progress;
      p.sprite.position.set(mugPos.x + p.xJitter + swayX, y, mugPos.z + swayZ);

      const fadeIn = Math.min(1, progress * 3.5);
      const fadeOut = Math.max(0, 1 - Math.pow(progress, 1.6));
      p.mat.opacity = fadeIn * fadeOut * (0.58 + swirlBoost * 0.3);
      const sc = (0.1 + progress * 0.08) * (1 + swirlBoost * 0.22);
      p.sprite.scale.set(sc, sc, 1);
    }

    // 2. Cat "z z z" sprites
    if (zAnimActive) {
      let anyAlive = false;
      for (const z of zSprites) {
        const age = elapsed - zAnimStart - z.delay;
        if (age >= 0 && age < 1.8) {
          anyAlive = true;
          const p = age / 1.8;
          z.sp.position.set(
            catPos.x + 0.22 + Math.sin(p * 5 + z.delay) * 0.06,
            catPos.y + 0.42 + p * 0.55,
            catPos.z + 0.12,
          );
          z.mat.opacity = Math.sin(p * Math.PI) * 0.85;
        } else {
          z.mat.opacity = 0;
        }
      }
      if (!anyAlive && elapsed - zAnimStart > 2.4) {
        zAnimActive = false;
      }
    }

    if (!reducedMotion) {
      // Cat slow breathing + stretch + head lift (works for both GLB model & placeholder!)
      const breath = Math.sin(elapsed * 1.55);
      const st = catState.stretch;
      const loadedCat = cat.userData?.loadedModel;

      if (loadedCat) {
        const bs = cat.userData.baseScale || 1;
        const baseY = cat.userData.baseModelY ?? 0;
        loadedCat.scale.set(
          bs * (1 + breath * 0.025 + st * 0.12),
          bs * (1 + breath * 0.035 + st * 0.16),
          bs * (1 + breath * 0.02 - st * 0.06),
        );
        loadedCat.rotation.x = -catState.headLift * 0.12;
        loadedCat.position.y = baseY + Math.max(0, st * 0.06);
      } else {
        if (catBody) {
          catBody.scale.set(
            1.25 + breath * 0.03 + st * 0.28,
            0.62 + breath * 0.045 + st * 0.14,
            0.98 + breath * 0.025 - st * 0.08,
          );
        }
        if (catHead) {
          catHead.position.y = 0.22 + breath * 0.012 + catState.headLift * 0.09 + st * 0.05;
          catHead.rotation.x = -catState.headLift * 0.25;
        }

        // Occasional tail twitch
        if (catTail) {
          const cycle = elapsed % 6.5;
          const twitch =
            cycle > 5.4 && cycle < 6.0
              ? Math.sin((cycle - 5.4) * Math.PI * 5.0) * 0.16
              : 0;
          catTail.rotation.z = 0.8 + twitch + st * 0.25;
        }
      }

      // Subtle warm analog lamp flicker scaled by on/off factor
      const flicker =
        1.0 +
        Math.sin(elapsed * 7.3) * 0.012 +
        Math.sin(elapsed * 19.7) * 0.008;
      lampSpot.intensity = baseLampSpot * flicker * lampState.factor;
      lampBounce.intensity = baseLampBounce * flicker * lampState.factor;
      lampCone.material.uniforms.uOpacity.value =
        baseConeOpacity * flicker * lampState.factor;

      // Live terminal typing loop + blinking cursor
      termTime = (termTime + dt) % cycleDuration;
      const revealed =
        termTime < typeDuration ? termTime * charsPerSec : terminal.fullChars;
      const cursorOn = Math.floor(elapsed * 2.0) % 2 === 0;
      terminal.setState(revealed, cursorOn);
    } else {
      lampSpot.intensity = baseLampSpot * lampState.factor;
      lampBounce.intensity = baseLampBounce * lampState.factor;
      lampCone.material.uniforms.uOpacity.value = baseConeOpacity * lampState.factor;
    }
  }

  return {
    update,
    setLampOn,
    isLampOn: () => lampState.on,
    triggerMugSwirl,
    setCatAlert,
    triggerCatStretch,
  };
}
