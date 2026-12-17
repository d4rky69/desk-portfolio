import * as THREE from 'three';

/**
 * Animated night-sky window canvas: starry gradient, glowing moon,
 * distant hill/rooftop silhouette, and gentle rain streaks.
 */
function createWindowNightTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const stars = Array.from({ length: 42 }, (_, i) => ({
    x: ((i * 73) % 300) + 10,
    y: ((i * 47) % 210) + 12,
    r: i % 5 === 0 ? 1.8 : 1.1,
    phase: i * 0.9,
  }));

  const raindrops = Array.from({ length: 56 }, (_, i) => ({
    x: ((i * 37) % 310) + 5,
    y: (i * 29) % 360,
    len: 14 + (i % 4) * 6,
    speed: 90 + (i % 5) * 28,
  }));

  let rainMode = 'light'; // 'light' | 'heavy' | 'off'

  // Ambient shooting star & distant building window flicker state
  let nextStarAt = 7.0;
  let starStart = -10;
  let starX0 = 40;
  let starY0 = 30;

  function update(elapsed) {
    // Deep blue-violet night sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
    sky.addColorStop(0, '#0a1228');
    sky.addColorStop(0.55, '#152547');
    sky.addColorStop(1, '#22355c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Moon halo & luminous crescent/full moon
    const mx = 228;
    const my = 78;
    const halo = ctx.createRadialGradient(mx, my, 8, mx, my, 76);
    halo.addColorStop(0, 'rgba(210, 232, 255, 0.55)');
    halo.addColorStop(0.45, 'rgba(130, 178, 255, 0.18)');
    halo.addColorStop(1, 'rgba(130, 178, 255, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(mx - 80, my - 80, 160, 160);

    ctx.fillStyle = '#e8f3ff';
    ctx.beginPath();
    ctx.arc(mx, my, 18, 0, Math.PI * 2);
    ctx.fill();

    // Twinkling stars
    for (const s of stars) {
      const alpha = 0.35 + 0.65 * Math.abs(Math.sin(elapsed * 1.4 + s.phase));
      ctx.fillStyle = `rgba(225, 240, 255, ${alpha.toFixed(2)})`;
      ctx.fillRect(s.x, s.y, s.r, s.r);
    }

    // Occasional shooting star across the night sky
    if (elapsed > nextStarAt) {
      starStart = elapsed;
      starX0 = 35 + ((elapsed * 53) % 140);
      starY0 = 26 + ((elapsed * 31) % 70);
      nextStarAt = elapsed + 13 + ((elapsed * 17) % 10);
    }
    const starAge = elapsed - starStart;
    if (starAge >= 0 && starAge < 0.75) {
      const p = starAge / 0.75;
      const sx = starX0 + p * 125;
      const sy = starY0 + p * 52;
      const alpha = Math.sin(p * Math.PI) * 0.9;
      ctx.strokeStyle = `rgba(235, 246, 255, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - 24, sy - 10);
      ctx.stroke();
    }

    // Distant rolling hill silhouette
    ctx.fillStyle = '#0d172c';
    ctx.beginPath();
    ctx.moveTo(0, 290);
    ctx.quadraticCurveTo(90, 245, 190, 275);
    ctx.quadraticCurveTo(265, 295, 320, 260);
    ctx.lineTo(320, 360);
    ctx.lineTo(0, 360);
    ctx.closePath();
    ctx.fill();

    // Distant rooftop silhouettes + tiny warm lit windows (one flickers occasionally)
    ctx.fillStyle = '#080e1c';
    const roofs = [
      [14, 286, 48, 74],
      [68, 270, 42, 90],
      [118, 294, 54, 66],
      [182, 278, 44, 82],
      [234, 264, 58, 96],
    ];
    for (const [rx, ry, rw, rh] of roofs) {
      ctx.fillRect(rx, ry, rw, rh);
    }
    ctx.fillStyle = 'rgba(255, 206, 128, 0.72)';
    ctx.fillRect(28, 302, 5, 6);
    ctx.fillRect(82, 288, 5, 6);
    if (Math.sin(elapsed * 0.65) > -0.72) {
      ctx.fillRect(92, 288, 5, 6);
    }
    ctx.fillRect(198, 296, 5, 6);
    ctx.fillRect(252, 282, 6, 7);
    ctx.fillRect(266, 298, 5, 6);

    // Subtle rain streaks sliding down the glass (respects rainMode: light | heavy | off)
    if (rainMode !== 'off') {
      const count = rainMode === 'heavy' ? raindrops.length : 24;
      const speedMul = rainMode === 'heavy' ? 1.65 : 1.0;
      ctx.strokeStyle =
        rainMode === 'heavy'
          ? 'rgba(196, 228, 255, 0.36)'
          : 'rgba(186, 222, 255, 0.22)';
      ctx.lineWidth = rainMode === 'heavy' ? 1.5 : 1.2;
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const d = raindrops[i];
        const y = ((d.y + elapsed * d.speed * speedMul) % (canvas.height + 30)) - 20;
        ctx.moveTo(d.x, y);
        ctx.lineTo(d.x - (rainMode === 'heavy' ? 5 : 3), y + d.len);
      }
      ctx.stroke();
    }

    // Cozy window mullions
    ctx.fillStyle = '#1d2438';
    ctx.fillRect(canvas.width / 2 - 4, 0, 8, canvas.height);
    ctx.fillRect(0, canvas.height * 0.52 - 4, canvas.width, 8);

    texture.needsUpdate = true;
  }

  update(0);
  return {
    texture,
    update,
    setRainMode(mode) {
      rainMode = mode;
    },
    getRainMode() {
      return rainMode;
    },
  };
}

/** Subtle vertical blue-violet wall gradient so walls never look flat black */
function createWallGradientTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#161d33');
  grad.addColorStop(0.55, '#1d253f');
  grad.addColorStop(1, '#131728');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Cozy geometric woven rug texture for the floor */
function createRugTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#2d2438';
  ctx.fillRect(0, 0, 256, 192);

  // Outer warm border
  ctx.strokeStyle = '#73424a';
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 232, 168);

  // Inner cream accent line
  ctx.strokeStyle = '#bfa68a';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, 208, 144);

  // Subtle geometric diamond pattern
  ctx.strokeStyle = 'rgba(214, 178, 138, 0.32)';
  ctx.lineWidth = 2;
  for (let x = 56; x <= 200; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 68);
    ctx.lineTo(x + 20, 96);
    ctx.lineTo(x, 124);
    ctx.lineTo(x - 20, 96);
    ctx.closePath();
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Minimalist geometric wall poster textures */
function createPosterTexture(variant) {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 220;
  const ctx = canvas.getContext('2d');

  if (variant === 'moon') {
    ctx.fillStyle = '#182238';
    ctx.fillRect(0, 0, 160, 220);
    ctx.fillStyle = '#e8c492';
    ctx.beginPath();
    ctx.arc(80, 76, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#283656';
    ctx.beginPath();
    ctx.moveTo(0, 178);
    ctx.lineTo(54, 118);
    ctx.lineTo(106, 165);
    ctx.lineTo(138, 132);
    ctx.lineTo(160, 158);
    ctx.lineTo(160, 220);
    ctx.lineTo(0, 220);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#1b1f33';
    ctx.fillRect(0, 0, 160, 220);
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 2;
    for (let y = 44; y <= 172; y += 18) {
      ctx.beginPath();
      for (let x = 20; x <= 140; x += 8) {
        const wave = Math.sin((x - 20) * 0.06 + y * 0.1) * 7;
        if (x === 20) ctx.moveTo(x, y + wave);
        else ctx.lineTo(x, y + wave);
      }
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildEnvironment(scene, roomAndDesk, bulbWorldPos) {
  const envGroup = new THREE.Group();
  envGroup.name = 'environment';

  // 1. Apply subtle blue-violet gradient to room walls so they have depth
  const wallTex = createWallGradientTexture();
  roomAndDesk.traverse((child) => {
    if (child.isMesh && child.geometry.type === 'BoxGeometry') {
      const p = child.geometry.parameters;
      if (p.height === 8) {
        child.material = new THREE.MeshStandardMaterial({
          map: wallTex,
          roughness: 0.94,
          metalness: 0.02,
        });
      }
    }
  });

  // 2. Live Night Sky + Moon + Rain Window Pane
  const windowSky = createWindowNightTexture();
  const windowGlass = roomAndDesk.getObjectByName('window-glass');
  if (windowGlass) {
    windowGlass.material = new THREE.MeshBasicMaterial({
      map: windowSky.texture,
      toneMapped: false,
    });
  }

  // 3. Framed Wall Posters on Back Wall (z = -1.28)
  const addPoster = (x, y, w, h, variant) => {
    const pGroup = new THREE.Group();
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x3b2c26, flatShading: true, roughness: 0.85 }),
    );
    pGroup.add(frame);
    const art = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({
        map: createPosterTexture(variant),
        roughness: 0.8,
      }),
    );
    art.position.z = 0.022;
    pGroup.add(art);
    pGroup.position.set(x, y, -1.27);
    envGroup.add(pGroup);
  };

  addPoster(-1.42, 1.56, 0.64, 0.86, 'moon');
  addPoster(-0.56, 1.62, 0.58, 0.78, 'wave');

  // 4. Small Wall Shelf + Draped String of Warm Glowing Fairy Lights
  const shelfY = 1.62;
  const shelfMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.07, 0.34),
    new THREE.MeshStandardMaterial({ color: 0x5c3e2b, flatShading: true, roughness: 0.84 }),
  );
  shelfMesh.position.set(1.38, shelfY, -1.14);
  shelfMesh.castShadow = true;
  shelfMesh.receiveShadow = true;
  envGroup.add(shelfMesh);

  // Tiny decor on the wall shelf (mini cube + tiny potted succulent)
  const miniBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.22, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x456380, flatShading: true }),
  );
  miniBox.position.set(0.75, shelfY + 0.145, -1.12);
  miniBox.rotation.y = 0.3;
  envGroup.add(miniBox);

  const miniPot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.07, 0.14, 6),
    new THREE.MeshStandardMaterial({ color: 0xb06142, flatShading: true }),
  );
  miniPot.position.set(2.05, shelfY + 0.1, -1.12);
  envGroup.add(miniPot);
  const miniLeaf = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.11, 0),
    new THREE.MeshStandardMaterial({ color: 0x3e754c, flatShading: true }),
  );
  miniLeaf.position.set(2.05, shelfY + 0.22, -1.12);
  envGroup.add(miniLeaf);

  // Small retro radio / speaker on the floating wall shelf (click to toggle lo-fi audio)
  const radioGroup = new THREE.Group();
  radioGroup.name = 'radio';
  radioGroup.userData = { interactId: 'radio' };

  const radioBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.24, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x3a4358, flatShading: true, roughness: 0.7 }),
  );
  radioGroup.add(radioBody);

  const radioGrill = new THREE.Mesh(
    new THREE.PlaneGeometry(0.24, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x1e2433, roughness: 0.9 }),
  );
  radioGrill.position.set(-0.06, 0, 0.102);
  radioGroup.add(radioGrill);

  const radioLedMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0.35, 0.45, 0.55),
    toneMapped: false,
  });
  const radioLed = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), radioLedMat);
  radioLed.position.set(0.13, 0.04, 0.102);
  radioGroup.add(radioLed);

  const antenna = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.008, 0.28, 5),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6, roughness: 0.3 }),
  );
  antenna.position.set(0.16, 0.22, -0.02);
  antenna.rotation.z = -0.25;
  radioGroup.add(antenna);

  radioGroup.position.set(1.38, shelfY + 0.155, -1.12);
  envGroup.add(radioGroup);

  // Warm fairy lights draped gently along the front edge of the wall shelf
  const fairyGroup = new THREE.Group();
  fairyGroup.name = 'fairy-lights';
  fairyGroup.userData = { interactId: 'fairy' };

  const fairyLights = [];
  const fairyGeo = new THREE.SphereGeometry(0.028, 6, 6);
  const fairyCount = 11;
  for (let i = 0; i < fairyCount; i++) {
    const t = i / (fairyCount - 1);
    const fx = 0.38 + t * 2.0;
    const droop = Math.sin(t * Math.PI) * 0.14;
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(2.2, 1.55, 0.72),
      toneMapped: false,
    });
    const dot = new THREE.Mesh(fairyGeo, mat);
    dot.position.set(fx, shelfY - 0.04 - droop, -0.96);
    fairyGroup.add(dot);
    fairyLights.push({ mesh: dot, mat, idx: i });
  }
  // Invisible easy-hit bar along the fairy string so clicking it feels effortless
  const fairyHit = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 0.24, 0.18),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  fairyHit.position.set(1.38, shelfY - 0.08, -0.96);
  fairyGroup.add(fairyHit);
  envGroup.add(fairyGroup);

  // Gentle warm spill light from the fairy lights onto the wall & bookshelf
  const fairyLight = new THREE.PointLight(0xffbe73, 2.1, 4.5, 1.6);
  fairyLight.position.set(1.45, shelfY - 0.12, -0.78);
  envGroup.add(fairyLight);

  // Distant car headlight sweep light (occasional ambient event across back wall)
  const carHeadlight = new THREE.SpotLight(0xfff0cc, 0.0, 10, 0.45, 0.85, 1.5);
  carHeadlight.position.set(-3.1, 1.8, -0.1);
  carHeadlight.target.position.set(0, 1.4, -1.3);
  envGroup.add(carHeadlight);
  envGroup.add(carHeadlight.target);

  let fairyPattern = 'steady'; // 'steady' | 'twinkle' | 'wave' | 'breathe'
  let nextHeadlightAt = 16.0;
  let headlightStart = -10;

  // 5. Cozy Floor Rug with Subtle Warm Light Spill
  const rug = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 3.2),
    new THREE.MeshStandardMaterial({
      map: createRugTexture(),
      roughness: 0.95,
    }),
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0.2, -2.165, 0.6);
  rug.receiveShadow = true;
  envGroup.add(rug);

  const floorSpill = new THREE.PointLight(0xffb470, 1.15, 5.2, 1.7);
  floorSpill.position.set(0.1, -1.2, 1.1);
  envGroup.add(floorSpill);

  // 6. Faint Volumetric Light Cone under the Desk Lamp
  const coneGeo = new THREE.ConeGeometry(1.15, 1.45, 24, 1, true);
  const coneMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(0xffb86b) },
      uOpacity: { value: 0.085 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float verticalFade = smoothstep(0.0, 0.78, vUv.y) * smoothstep(1.0, 0.85, vUv.y);
        float edgeSoft = pow(abs(dot(vNormal, vViewDir)), 1.35);
        gl_FragColor = vec4(uColor, verticalFade * edgeSoft * uOpacity);
      }
    `,
  });
  const lampCone = new THREE.Mesh(coneGeo, coneMat);
  lampCone.position.copy(bulbWorldPos).add(new THREE.Vector3(0.24, -0.62, 0.14));
  lampCone.rotation.z = 0.36;
  lampCone.rotation.x = 0.18;
  envGroup.add(lampCone);

  // 7. Atmospheric Scene Fog
  scene.fog = new THREE.FogExp2(0x0b1020, 0.028);

  // 8. Floating Dust Particles drifting gently through the warm lamp & moonlight
  const dustCount = 90;
  const dustPos = new Float32Array(dustCount * 3);
  const dustSeeds = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3 + 0] = (Math.random() - 0.5) * 6.5;
    dustPos[i * 3 + 1] = -0.6 + Math.random() * 3.8;
    dustPos[i * 3 + 2] = -1.1 + Math.random() * 3.4;
    dustSeeds[i] = Math.random() * Math.PI * 2;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0xffdfba,
    size: 0.032,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  envGroup.add(dustPoints);

  scene.add(envGroup);

  return {
    windowSky,
    lampCone,
    fairyLight,
    radioGroup,
    fairyGroup,
    setRadioActive(on) {
      radioLedMat.color.setRGB(on ? 0.45 : 0.3, on ? 2.1 : 0.4, on ? 1.2 : 0.5);
    },
    cycleFairyPattern() {
      const order = ['steady', 'twinkle', 'wave', 'breathe'];
      fairyPattern = order[(order.indexOf(fairyPattern) + 1) % order.length];
      return fairyPattern;
    },
    cycleRainMode() {
      const order = ['light', 'heavy', 'off'];
      const next = order[(order.indexOf(windowSky.getRainMode()) + 1) % order.length];
      windowSky.setRainMode(next);
      return next;
    },
    update(elapsed, dt) {
      windowSky.update(elapsed);

      // Animate fairy lights according to active pattern
      let avgBright = 0;
      for (const f of fairyLights) {
        let b = 1.0;
        if (fairyPattern === 'twinkle') {
          b = 0.45 + 0.65 * Math.abs(Math.sin(elapsed * 2.8 + f.idx * 1.7));
        } else if (fairyPattern === 'wave') {
          b = 0.4 + 0.75 * (0.5 + 0.5 * Math.sin(elapsed * 3.0 - f.idx * 0.65));
        } else if (fairyPattern === 'breathe') {
          b = 0.5 + 0.6 * (0.5 + 0.5 * Math.sin(elapsed * 1.4));
        }
        f.mat.color.setRGB(2.2 * b, 1.55 * b, 0.72 * b);
        avgBright += b;
      }
      fairyLight.intensity = 2.1 * (avgBright / fairyLights.length);

      // Occasional distant car headlights sweeping softly across the back wall
      if (elapsed > nextHeadlightAt) {
        headlightStart = elapsed;
        nextHeadlightAt = elapsed + 22 + ((elapsed * 13) % 14);
      }
      const hAge = elapsed - headlightStart;
      if (hAge >= 0 && hAge < 2.6) {
        const p = hAge / 2.6;
        carHeadlight.intensity = Math.sin(p * Math.PI) * 3.2;
        carHeadlight.target.position.set(-2.2 + p * 5.2, 1.35, -1.3);
      } else {
        carHeadlight.intensity = 0;
      }

      const posArr = dustGeo.attributes.position.array;
      for (let i = 0; i < dustCount; i++) {
        posArr[i * 3 + 0] += Math.sin(elapsed * 0.35 + dustSeeds[i]) * dt * 0.05;
        posArr[i * 3 + 1] += dt * 0.028;
        if (posArr[i * 3 + 1] > 3.2) {
          posArr[i * 3 + 1] = -0.5;
        }
      }
      dustGeo.attributes.position.needsUpdate = true;
    },
  };
}
