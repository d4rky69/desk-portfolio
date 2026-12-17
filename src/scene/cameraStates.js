import * as THREE from 'three';
import gsap from 'gsap';
import { LINK_BY_ID } from '../links.js';

/**
 * Manages 4 GSAP-driven camera states with dynamic bounding-box fit-to-view framing
 * that works cleanly across 1920x1080, 1366x768, and mobile portrait viewports.
 */
export function createCameraStateController({
  camera,
  vignette,
  linkedObjects,
  monitor,
  reducedMotion,
  onStateChange,
  onSeatedHotspot,
}) {
  let state = 'OVERVIEW'; // 'OVERVIEW' | 'SEATED' | 'FOCUS' | 'SCREEN'
  let returnState = 'OVERVIEW';
  let focusedId = null;
  let customFocusTarget = null; // e.g. opened resume book mesh
  let transitioning = false;
  let activeHotspot = null;

  const overviewTarget = new THREE.Vector3(0.05, 0.42, -0.05);
  const overviewPos = new THREE.Vector3(5.8, 4.9, 7.3);
  const seatedPos = new THREE.Vector3(-0.18, 0.96, 1.88);
  const seatedBaseLook = new THREE.Vector3(-0.2, 0.66, -0.32);
  const currentTarget = overviewTarget.clone();

  /**
   * Computes an exact camera position and lookAt target along an object's facing
   * normal so its full world-space bounding box fits within ~78% of the viewport
   * width and height (reserving space for the top/bottom action controls).
   */
  function fitObjectToView(targetObj, localNormal, targetFov = 30, fillFactor = 0.76) {
    targetObj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(targetObj);
    const center = box.getCenter(new THREE.Vector3());

    const worldQuat = targetObj.getWorldQuaternion(new THREE.Quaternion());
    const dir = localNormal.clone().normalize().applyQuaternion(worldQuat).normalize();

    // Pick a stable up vector (for nearly top-down notebook, use object's local -Z as up)
    let upRef = new THREE.Vector3(0, 1, 0);
    if (Math.abs(dir.y) > 0.88) {
      upRef = new THREE.Vector3(0, 0, -1).applyQuaternion(worldQuat).normalize();
    }

    const camRight = new THREE.Vector3().crossVectors(upRef, dir).normalize();
    const camUp = new THREE.Vector3().crossVectors(dir, camRight).normalize();

    // Project all 8 bounding-box corners onto camera basis to get exact extents
    const xs = [box.min.x, box.max.x];
    const ys = [box.min.y, box.max.y];
    const zs = [box.min.z, box.max.z];
    let halfW = 0;
    let halfH = 0;
    let halfD = 0;
    const corner = new THREE.Vector3();

    for (const x of xs) {
      for (const y of ys) {
        for (const z of zs) {
          corner.set(x, y, z).sub(center);
          halfW = Math.max(halfW, Math.abs(corner.dot(camRight)));
          halfH = Math.max(halfH, Math.abs(corner.dot(camUp)));
          halfD = Math.max(halfD, Math.abs(corner.dot(dir)));
        }
      }
    }

    const aspect = Math.max(0.35, camera.aspect);
    const vFovRad = THREE.MathUtils.degToRad(targetFov);
    const tanHalfV = Math.tan(vFovRad / 2);
    const tanHalfH = tanHalfV * aspect;

    // Reserve extra vertical margin for the top action bar & bottom HUD
    const fillW = aspect < 0.85 ? Math.min(0.86, fillFactor + 0.06) : fillFactor;
    const fillH = aspect < 0.85 ? fillFactor * 0.86 : fillFactor * 0.92;

    const distH = halfH / (tanHalfV * fillH);
    const distW = halfW / (tanHalfH * fillW);
    const dist = Math.max(distH, distW) + halfD * 0.95;

    const pos = center.clone().addScaledVector(dir, dist);
    return { pos, target: center, fov: targetFov };
  }

  function getScreenPose() {
    const screenMesh = monitor.getObjectByName('monitor-screen');
    return fitObjectToView(screenMesh, new THREE.Vector3(0, 0, 1), 28, 0.74);
  }

  function getFocusPose(id, overrideObj = null) {
    if (overrideObj) {
      // Opened resume book: frame directly perpendicular to both open pages
      return fitObjectToView(overrideObj, new THREE.Vector3(0, 0.04, 1), 30, 0.78);
    }

    const obj = linkedObjects[id];
    if (id === 'notebook') {
      // Use the notebook group (unrotated in X) so local (0, 0.92, 0.38) looks cleanly down at both pages!
      return fitObjectToView(obj, new THREE.Vector3(0, 0.92, 0.38), 30, 0.78);
    }
    if (id === 'phone') {
      const screen = obj.getObjectByName('phone-screen') || obj;
      return fitObjectToView(screen, new THREE.Vector3(0, 0, 1), 28, 0.76);
    }
    if (id === 'frame') {
      const front = obj.getObjectByName('frame-front') || obj;
      return fitObjectToView(front, new THREE.Vector3(0, 0, 1), 28, 0.76);
    }
    if (id === 'bookshelf') {
      return fitObjectToView(obj, new THREE.Vector3(0.08, 0.06, 0.99), 30, 0.74);
    }
    return fitObjectToView(obj, new THREE.Vector3(0, 0.3, 1), 30, 0.76);
  }

  function updateOverviewFraming() {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    camera.aspect = aspect;
    const distScale = aspect < 1.15 ? Math.min(1.55, 1.15 / aspect) : 1.08;
    overviewPos.set(5.4 * distScale, 4.6 * distScale, 6.8 * distScale);
    camera.updateProjectionMatrix();

    if (transitioning) return;

    if (state === 'OVERVIEW') {
      camera.fov = 28;
      camera.position.copy(overviewPos);
      currentTarget.copy(overviewTarget);
      camera.lookAt(currentTarget);
      camera.updateProjectionMatrix();
    } else if (state === 'SCREEN') {
      const { pos, target, fov } = getScreenPose();
      camera.fov = fov;
      camera.position.copy(pos);
      currentTarget.copy(target);
      camera.lookAt(currentTarget);
      camera.updateProjectionMatrix();
    } else if (state === 'FOCUS' && focusedId) {
      const { pos, target, fov } = getFocusPose(focusedId, customFocusTarget);
      camera.fov = fov;
      camera.position.copy(pos);
      currentTarget.copy(target);
      camera.lookAt(currentTarget);
      camera.updateProjectionMatrix();
    }
  }

  function animateCameraLinear(targetPos, targetLook, targetFov, duration, targetVignette, onComplete) {
    gsap.killTweensOf(camera.position);
    gsap.killTweensOf(currentTarget);
    gsap.killTweensOf(camera);
    if (vignette) gsap.killTweensOf(vignette);

    if (reducedMotion || duration <= 0) {
      camera.position.copy(targetPos);
      currentTarget.copy(targetLook);
      camera.fov = targetFov;
      camera.updateProjectionMatrix();
      camera.lookAt(currentTarget);
      if (vignette) vignette.darkness = targetVignette;
      transitioning = false;
      onComplete?.();
      return;
    }

    transitioning = true;
    gsap.to(camera.position, {
      x: targetPos.x,
      y: targetPos.y,
      z: targetPos.z,
      duration,
      ease: 'power2.inOut',
    });

    gsap.to(camera, {
      fov: targetFov,
      duration,
      ease: 'power2.inOut',
      onUpdate: () => camera.updateProjectionMatrix(),
    });

    gsap.to(currentTarget, {
      x: targetLook.x,
      y: targetLook.y,
      z: targetLook.z,
      duration,
      ease: 'power2.inOut',
      onUpdate: () => camera.lookAt(currentTarget),
      onComplete: () => {
        transitioning = false;
        camera.lookAt(currentTarget);
        onComplete?.();
      },
    });

    if (vignette) {
      gsap.to(vignette, { darkness: targetVignette, duration, ease: 'power2.inOut' });
    }
  }

  function animateCurvePath(points, endLook, endFov, duration, targetVignette, onComplete) {
    gsap.killTweensOf(camera.position);
    gsap.killTweensOf(currentTarget);
    gsap.killTweensOf(camera);
    if (vignette) gsap.killTweensOf(vignette);

    const curve = new THREE.CatmullRomCurve3(points);
    const startLook = currentTarget.clone();
    const startFov = camera.fov;

    if (reducedMotion || duration <= 0) {
      camera.position.copy(points[points.length - 1]);
      currentTarget.copy(endLook);
      camera.fov = endFov;
      camera.updateProjectionMatrix();
      camera.lookAt(currentTarget);
      if (vignette) vignette.darkness = targetVignette;
      transitioning = false;
      onComplete?.();
      return;
    }

    transitioning = true;
    const progress = { t: 0 };
    gsap.to(progress, {
      t: 1,
      duration,
      ease: 'power2.inOut',
      onUpdate: () => {
        curve.getPoint(progress.t, camera.position);
        currentTarget.lerpVectors(startLook, endLook, progress.t);
        camera.fov = THREE.MathUtils.lerp(startFov, endFov, progress.t);
        camera.updateProjectionMatrix();
        camera.lookAt(currentTarget);
      },
      onComplete: () => {
        transitioning = false;
        camera.lookAt(currentTarget);
        onComplete?.();
      },
    });

    if (vignette) {
      gsap.to(vignette, { darkness: targetVignette, duration, ease: 'power2.inOut' });
    }
  }

  function goOverview() {
    if (state === 'OVERVIEW' && !transitioning) return;
    const wasSeated = state === 'SEATED';
    state = 'OVERVIEW';
    returnState = 'OVERVIEW';
    focusedId = null;
    customFocusTarget = null;
    if (activeHotspot) {
      activeHotspot = null;
      onSeatedHotspot?.(null);
    }
    onStateChange?.({ state, focusedId: null, arrived: false });

    if (wasSeated) {
      const pts = [
        camera.position.clone(),
        new THREE.Vector3(0.4, 2.35, 3.35),
        new THREE.Vector3(3.1, 3.85, 5.4),
        overviewPos.clone(),
      ];
      animateCurvePath(pts, overviewTarget, 28, 1.6, 0.48, () => {
        onStateChange?.({ state: 'OVERVIEW', focusedId: null, arrived: true });
      });
    } else {
      animateCameraLinear(overviewPos, overviewTarget, 28, 1.05, 0.48, () => {
        onStateChange?.({ state: 'OVERVIEW', focusedId: null, arrived: true });
      });
    }
  }

  function goSeated() {
    if (state === 'SEATED' && !transitioning) return;
    const fromOverview = state === 'OVERVIEW';
    state = 'SEATED';
    returnState = 'SEATED';
    focusedId = null;
    customFocusTarget = null;
    onStateChange?.({ state, focusedId: null, arrived: false });

    if (fromOverview) {
      const pts = [
        camera.position.clone(),
        new THREE.Vector3(2.8, 3.65, 5.2),
        new THREE.Vector3(0.25, 2.25, 3.25),
        seatedPos.clone(),
      ];
      animateCurvePath(pts, seatedBaseLook, 55, 1.8, 0.42, () => {
        onStateChange?.({ state: 'SEATED', focusedId: null, arrived: true });
      });
    } else {
      animateCameraLinear(seatedPos, seatedBaseLook, 55, 0.95, 0.42, () => {
        onStateChange?.({ state: 'SEATED', focusedId: null, arrived: true });
      });
    }
  }

  function goFocus(id) {
    if (!LINK_BY_ID[id]) return;
    if (id === 'monitor') {
      goScreen();
      return;
    }
    if (state === 'OVERVIEW' || state === 'SEATED') {
      returnState = state;
    }
    state = 'FOCUS';
    focusedId = id;
    customFocusTarget = null;
    if (activeHotspot) {
      activeHotspot = null;
      onSeatedHotspot?.(null);
    }
    onStateChange?.({ state, focusedId: id, arrived: false });
    const { pos, target, fov } = getFocusPose(id, null);
    animateCameraLinear(pos, target, fov, 1.0, 0.56, () => {
      onStateChange?.({ state: 'FOCUS', focusedId: id, arrived: true });
    });
  }

  /** Smoothly re-frames a sub-target while already in FOCUS (e.g. opened resume book!) */
  function refocusSubTarget(subObj) {
    if (state !== 'FOCUS' || !focusedId) return;
    customFocusTarget = subObj;
    const { pos, target, fov } = getFocusPose(focusedId, customFocusTarget);
    animateCameraLinear(pos, target, fov, 0.65, 0.58);
  }

  function goScreen() {
    if (state === 'OVERVIEW' || state === 'SEATED') {
      returnState = state;
    }
    state = 'SCREEN';
    focusedId = 'monitor';
    customFocusTarget = null;
    if (activeHotspot) {
      activeHotspot = null;
      onSeatedHotspot?.(null);
    }
    onStateChange?.({ state, focusedId: 'monitor', arrived: false });
    const { pos, target, fov } = getScreenPose();
    animateCameraLinear(pos, target, fov, 1.35, 0.72, () => {
      onStateChange?.({ state: 'SCREEN', focusedId: 'monitor', arrived: true });
    });
  }

  function goBack() {
    if (state === 'FOCUS' || state === 'SCREEN') {
      if (returnState === 'SEATED') goSeated();
      else goOverview();
    } else if (state === 'SEATED') {
      goOverview();
    }
  }

  function updateCameraMotion(smoothPointer, elapsed) {
    if (transitioning || reducedMotion) return;

    if (state === 'OVERVIEW') {
      const idleX = Math.sin(elapsed * 0.35) * 0.08;
      const idleY = Math.cos(elapsed * 0.28) * 0.05;
      camera.position.set(
        overviewPos.x + smoothPointer.x * 0.36 + idleX,
        overviewPos.y + smoothPointer.y * 0.2 + idleY,
        overviewPos.z,
      );
      camera.lookAt(currentTarget);
    } else if (state === 'SEATED') {
      const breathY = Math.sin(elapsed * 1.45) * 0.016;
      const swayX = Math.sin(elapsed * 0.45) * 0.015;
      camera.position.set(seatedPos.x + swayX, seatedPos.y + breathY, seatedPos.z);

      const maxYaw = THREE.MathUtils.degToRad(25);
      const maxPitch = THREE.MathUtils.degToRad(15);
      const yaw = -smoothPointer.x * maxYaw;
      const pitch = smoothPointer.y * maxPitch;

      const baseDir = seatedBaseLook.clone().sub(seatedPos).normalize();
      const euler = new THREE.Euler(pitch, yaw, 0, 'YXZ');
      baseDir.applyEuler(euler);

      currentTarget.copy(camera.position).addScaledVector(baseDir, 2.3);
      camera.lookAt(currentTarget);

      let nextHotspot = null;
      if (smoothPointer.x < -0.68) nextHotspot = 'left';
      else if (smoothPointer.x > 0.68) nextHotspot = 'right';
      else if (smoothPointer.y < -0.64) nextHotspot = 'down';

      if (nextHotspot !== activeHotspot) {
        activeHotspot = nextHotspot;
        onSeatedHotspot?.(activeHotspot);
      }
    }
  }

  updateOverviewFraming();

  return {
    getState: () => state,
    getFocusedId: () => focusedId,
    isTransitioning: () => transitioning,
    goOverview,
    goSeated,
    goFocus,
    refocusSubTarget,
    goScreen,
    goBack,
    updateOverviewFraming,
    updateCameraMotion,
  };
}
