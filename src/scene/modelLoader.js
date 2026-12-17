import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

/**
 * Optional CC0 model swapper for /public/models/<name>.glb (with Draco support).
 * Auto-normalizes scale and grounds the loaded model at local y = 0 to match
 * the placeholder's desk footprint while preserving position, rotation, and userData.
 */
export function tryLoadOptionalModels(namedGroups, onModelLoaded) {
  const loader = new GLTFLoader();
  const draco = new DRACOLoader();
  draco.setDecoderPath('/draco/');
  loader.setDRACOLoader(draco);

  const mixers = [];

  for (const [name, targetGroup] of Object.entries(namedGroups)) {
    const url = `/models/${name}.glb`;
    fetch(url, { method: 'HEAD' })
      .then((res) => {
        if (!res.ok) return;
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('text/html')) return;

        loader.load(
          url,
          (gltf) => {
            const model = gltf.scene;

            // Measure placeholder's target size so the loaded GLB fits naturally on the desk
            targetGroup.updateMatrixWorld(true);
            const phBox = new THREE.Box3().setFromObject(targetGroup);
            const phSize = phBox.getSize(new THREE.Vector3());
            const targetMaxDim = Math.max(phSize.x, phSize.y, phSize.z, 0.45);

            // Normalize model scale & ground its bottom at local y = 0
            model.updateMatrixWorld(true);
            const mBox = new THREE.Box3().setFromObject(model);
            const mSize = mBox.getSize(new THREE.Vector3());
            const mMaxDim = Math.max(mSize.x, mSize.y, mSize.z, 0.001);
            const scale = targetMaxDim / mMaxDim;
            model.scale.setScalar(scale);

            model.updateMatrixWorld(true);
            const scaledBox = new THREE.Box3().setFromObject(model);
            const center = scaledBox.getCenter(new THREE.Vector3());
            model.position.x -= center.x;
            model.position.z -= center.z;
            model.position.y -= scaledBox.min.y - 0.005;

            model.traverse((c) => {
              if (c.isMesh) {
                c.castShadow = true;
                c.receiveShadow = true;
              }
            });

            while (targetGroup.children.length > 0) {
              targetGroup.remove(targetGroup.children[0]);
            }
            targetGroup.add(model);
            targetGroup.userData.loadedModel = model;
            targetGroup.userData.baseScale = scale;
            targetGroup.userData.baseModelY = model.position.y;

            // Play embedded idle animation if the GLB includes one
            if (gltf.animations && gltf.animations.length > 0) {
              const mixer = new THREE.AnimationMixer(model);
              const action = mixer.clipAction(gltf.animations[0]);
              action.play();
              mixers.push(mixer);
            }

            onModelLoaded?.(name, model, gltf);
          },
          undefined,
          () => {
            // Silently keep placeholder on load error
          },
        );
      })
      .catch(() => {
        // Silently keep placeholder
      });
  }

  return {
    update(dt) {
      for (const m of mixers) m.update(dt);
    },
  };
}
